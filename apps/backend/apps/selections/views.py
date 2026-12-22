
import hashlib
import secrets

from django.db import transaction
from django.db.models import Count
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status
from rest_framework.exceptions import (
    APIException,
    NotFound,
    ValidationError,
)
from rest_framework.generics import GenericAPIView
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.photos.models import Photo
from apps.selections.models import (
    SelectionSession,
    SelectedPhoto,
    SelectionExport,
    SelectionExportItem,
)
from apps.selections.permissions import HasSelectionSessionToken
from apps.selections.serializers import (
    SelectionSessionCreateSerializer,
    PhotoSelectionInputSerializer,
    SelectionGalleryPhotoSerializer,
)

from apps.selections.services.export import prepare_selection_export
from apps.selections.tasks import process_selection_export

from io import BytesIO

from django.http import HttpResponse
from rest_framework.exceptions import APIException

from googleapiclient.http import MediaIoBaseDownload

from integrations.google_drive.authenticate import get_drive_service

import logging

logger = logging.getLogger(__name__)


def get_locked_session(session_id):
    return SelectionSession.objects.select_for_update().get(
        id=session_id
    )


def ensure_session_is_draft(session):
    if session.status != SelectionSession.Status.DRAFT:
        raise ValidationError("This selection has already been submitted.")

    if session.expires_at and session.expires_at <= timezone.now():
        raise NotFound("Selection session not found.")


class SelectionSessionCreateView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        serializer = SelectionSessionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        raw_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(
            raw_token.encode("utf-8")
        ).hexdigest()

        session = serializer.save(
            access_token_hash=token_hash
        )

        return Response(
            {
                "session_id": str(session.id),
                "access_token": raw_token,
                "selection_limit": session.selection_limit,
                "expires_at": session.expires_at,
                "status": session.status,
            },
            status=status.HTTP_201_CREATED,
        )


class SelectionAccessCodeResetView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, session_id):
        with transaction.atomic():
            session = get_object_or_404(
                SelectionSession.objects.select_for_update(),
                id=session_id,
            )

            if session.expires_at and session.expires_at <= timezone.now():
                raise ValidationError("This selection session has expired.")

            raw_token = secrets.token_urlsafe(32)
            session.access_token_hash = hashlib.sha256(
                raw_token.encode("utf-8")
            ).hexdigest()
            session.save(update_fields=["access_token_hash"])

        return Response({
            "session_id": str(session.id),
            "access_token": raw_token,
            "message": "A new access code was generated. The previous code is no longer valid.",
        })


class SelectionSessionDetailView(APIView):
    permission_classes = [AllowAny, HasSelectionSessionToken]

    def get(self, request, session_id):
        session = self.selection_session

        return Response({
            "session_id": str(session.id),
            "gallery_id": str(session.gallery_id),
            "gallery_name": session.gallery.name,
            "selection_limit": session.selection_limit,
            "selected_count": session.selected_photos.count(),
            "status": session.status,
            "expires_at": session.expires_at,
        })


class SelectionPhotosView(GenericAPIView):
    permission_classes = [AllowAny, HasSelectionSessionToken]
    serializer_class = SelectionGalleryPhotoSerializer
    pagination_class = PageNumberPagination

    def get(self, request, session_id):
        session = self.selection_session

        photos = Photo.objects.filter(
            gallery_id=session.gallery_id,
            thumbnail_drive_file_id__gt="",
        ).order_by("original_filename", "id")

        selected_ids = set(
            session.selected_photos.values_list(
                "photo_id", flat=True
            )
        )

        if request.query_params.get("filter") == "selected":
            photos = photos.filter(id__in=selected_ids)

        page = self.paginate_queryset(photos)

        serializer = self.get_serializer(
            page,
            many=True,
            context={
                "request": request,
                "selected_photo_ids": selected_ids,
                "session_id": session.id,
            },
        )

        return self.get_paginated_response(serializer.data)

    def post(self, request, session_id):
        session = self.selection_session

        serializer = PhotoSelectionInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        photo_id = serializer.validated_data["photo_id"]

        with transaction.atomic():
            session = get_locked_session(session.id)
            ensure_session_is_draft(session)

            photo = get_object_or_404(
                Photo,
                id=photo_id,
                gallery_id=session.gallery_id,
            )

            existing = SelectedPhoto.objects.filter(
                session=session,
                photo=photo,
            ).first()

            if existing:
                return Response({
                    "message": "Photo already selected.",
                    "selected": True,
                    "selected_count": session.selected_photos.count(),
                    "selection_limit": session.selection_limit,
                })

            selected_count = session.selected_photos.count()

            if selected_count >= session.selection_limit:
                raise ValidationError({
                    "detail": "Selection limit reached.",
                    "selection_limit": session.selection_limit,
                })

            SelectedPhoto.objects.create(
                session=session,
                photo=photo,
            )

            selected_count += 1

        return Response(
            {
                "message": "Photo selected successfully.",
                "selected": True,
                "selected_count": selected_count,
                "selection_limit": session.selection_limit,
            },
            status=status.HTTP_201_CREATED,
        )

class ThumbnailStorageError(APIException):
    status_code = 502
    default_detail = "Unable to retrieve photo thumbnail."

class SelectionPhotoThumbnailView(APIView):
    permission_classes = [AllowAny, HasSelectionSessionToken]

    def get(self, request, session_id, photo_id):
        session = self.selection_session

        photo = get_object_or_404(
            Photo,
            id=photo_id,
            gallery_id=session.gallery_id,
        )

        if not photo.thumbnail_drive_file_id:
            raise NotFound("Photo thumbnail not found.")

        try:
            service = get_drive_service()

            drive_request = service.files().get_media(
                fileId=photo.thumbnail_drive_file_id
            )

            image_bytes = BytesIO()

            downloader = MediaIoBaseDownload(
                image_bytes,
                drive_request,
                chunksize=1024 * 1024,
            )

            done = False

            while not done:
                _, done = downloader.next_chunk()

            response = HttpResponse(
                image_bytes.getvalue(),
                content_type="image/webp",
            )

            response["Cache-Control"] = "private, no-store"
            response["X-Content-Type-Options"] = "nosniff"

            return response

        except Exception:
            logger.exception(
                "Failed to retrieve thumbnail for photo_id=%s",
                photo.id,
            )
            raise ThumbnailStorageError()



class SelectionPhotoDeleteView(APIView):
    permission_classes = [AllowAny, HasSelectionSessionToken]

    def delete(self, request, session_id, photo_id):
        session = self.selection_session

        with transaction.atomic():
            session = get_locked_session(session.id)
            ensure_session_is_draft(session)

            selected_photo = get_object_or_404(
                SelectedPhoto,
                session=session,
                photo_id=photo_id,
            )

            selected_photo.delete()
            selected_count = session.selected_photos.count()

        return Response({
            "message": "Photo deselected successfully.",
            "selected": False,
            "selected_count": selected_count,
            "selection_limit": session.selection_limit,
        })


class SelectionSubmitView(APIView):
    permission_classes = [AllowAny, HasSelectionSessionToken]

    def post(self, request, session_id):
        session = self.selection_session

        with transaction.atomic():
            session = get_locked_session(session.id)
            ensure_session_is_draft(session)

            selected_count = session.selected_photos.count()

            session.status = SelectionSession.Status.SUBMITTED
            session.submitted_at = timezone.now()
            session.save(
                update_fields=["status", "submitted_at"]
            )

        return Response({
            "message": "Selection submitted successfully.",
            "session_id": str(session.id),
            "selected_count": selected_count,
            "status": session.status,
            "submitted_at": session.submitted_at,
        })



class SelectionExportPrepareView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, session_id):
        export, created = prepare_selection_export(session_id)

        items = list(
            export.items.order_by("id").values(
                "id",
                "photo_id",
                "source_drive_file_id",
                "source_md5",
                "status",
            )
        )

        return Response(
            {
                "export_id": str(export.id),
                "session_id": str(export.session_id),
                "status": export.status,
                "destination_folder_id": export.destination_folder_id,
                "total_photos": export.total_photos,
                "exported_photos": export.exported_photos,
                "created": created,
                "items": [
                    {
                        "id": str(item["id"]),
                        "photo_id": str(item["photo_id"]),
                        "source_drive_file_id": item["source_drive_file_id"],
                        "source_md5": item["source_md5"],
                        "status": item["status"],
                    }
                    for item in items
                ],
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )




class SelectionExportExecutionView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, export_id):
        batch_size = request.data.get("batch_size", 10)

        if isinstance(batch_size, bool) or not isinstance(batch_size, int):
            raise ValidationError({
                "batch_size": "Batch size must be an integer."
            })

        if not 1 <= batch_size <= 50:
            raise ValidationError({
                "batch_size": "Batch size must be between 1 and 50."
            })

        export = get_object_or_404(SelectionExport, id=export_id)

        if export.status == SelectionExport.Status.COMPLETED:
            return Response({
                "export_id": str(export.id),
                "status": export.status,
                "message": "Export is already completed.",
            })

        if export.status == SelectionExport.Status.FAILED:
            raise ValidationError(
                "This export has failed. Manual review is required."
            )

        task = process_selection_export.delay(
            export_id=str(export.id),
            batch_size=batch_size,
        )

        return Response(
            {
                "export_id": str(export.id),
                "task_id": task.id,
                "status": export.status,
                "message": "Export queued successfully.",
            },
            status=status.HTTP_202_ACCEPTED,
        )


class SelectionExportStatusView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, export_id):
        export = get_object_or_404(SelectionExport, id=export_id)

        items = export.items

        return Response({
            "export_id": str(export.id),
            "session_id": str(export.session_id),
            "status": export.status,
            "total_photos": export.total_photos,
            "exported_photos": export.exported_photos,
            "pending_photos": items.filter(
                status=SelectionExportItem.Status.PENDING
            ).count(),
            "running_photos": items.filter(
                status=SelectionExportItem.Status.RUNNING
            ).count(),
            "failed_photos": items.filter(
                status=SelectionExportItem.Status.FAILED
            ).count(),
            "destination_folder_id": export.destination_folder_id,
            "error_message": export.error_message,
            "created_at": export.created_at,
            "started_at": export.started_at,
            "completed_at": export.completed_at,
        })

    

