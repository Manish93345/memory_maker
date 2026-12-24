from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.photos.models import Gallery
from apps.selections.models import (
    SelectionExport,
    SelectionExportItem,
    SelectionSession,
)


class OwnerGalleryListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        galleries = (
            Gallery.objects.select_related("project")
            .annotate(
                photo_count=Count("photos", distinct=True),
                selectable_photo_count=Count(
                    "photos",
                    filter=Q(photos__thumbnail_drive_file_id__gt=""),
                    distinct=True,
                ),
            )
            .order_by("-created_at")
        )
        return Response(
            [
                {
                    "id": str(gallery.id),
                    "name": gallery.name,
                    "project_code": gallery.project.project_code,
                    "photo_count": gallery.photo_count,
                    "selectable_photo_count": gallery.selectable_photo_count,
                }
                for gallery in galleries
            ]
        )


class OwnerSelectionSessionListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        sessions = (
            SelectionSession.objects.select_related(
                "gallery", "gallery__project", "export"
            )
            .annotate(
                selected_count=Count("selected_photos", distinct=True),
                pending_photos=Count(
                    "export__items",
                    filter=Q(
                        export__items__status=SelectionExportItem.Status.PENDING
                    ),
                    distinct=True,
                ),
                running_photos=Count(
                    "export__items",
                    filter=Q(
                        export__items__status=SelectionExportItem.Status.RUNNING
                    ),
                    distinct=True,
                ),
                failed_photos=Count(
                    "export__items",
                    filter=Q(
                        export__items__status=SelectionExportItem.Status.FAILED
                    ),
                    distinct=True,
                ),
            )
            .order_by("-created_at")[:100]
        )

        data = []
        for session in sessions:
            export = getattr(session, "export", None)
            data.append(
                {
                    "session_id": str(session.id),
                    "gallery_name": session.gallery.name,
                    "project_code": session.gallery.project.project_code,
                    "selection_limit": session.selection_limit,
                    "selected_count": session.selected_count,
                    "status": session.status,
                    "expires_at": session.expires_at,
                    "created_at": session.created_at,
                    "export": (
                        {
                            "export_id": str(export.id),
                            "status": export.status,
                            "total_photos": export.total_photos,
                            "exported_photos": export.exported_photos,
                            "pending_photos": session.pending_photos,
                            "running_photos": session.running_photos,
                            "failed_photos": session.failed_photos,
                            "error_message": export.error_message,
                        }
                        if export
                        else None
                    ),
                }
            )
        return Response(data)



class OwnerSelectionSessionDetailView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, session_id):
        session = get_object_or_404(
            SelectionSession.objects.select_related(
                "gallery", "gallery__project", "export"
            )
            .annotate(
                selected_count=Count("selected_photos", distinct=True),
                pending_photos=Count(
                    "export__items",
                    filter=Q(
                        export__items__status=SelectionExportItem.Status.PENDING
                    ),
                    distinct=True,
                ),
                running_photos=Count(
                    "export__items",
                    filter=Q(
                        export__items__status=SelectionExportItem.Status.RUNNING
                    ),
                    distinct=True,
                ),
                failed_photos=Count(
                    "export__items",
                    filter=Q(
                        export__items__status=SelectionExportItem.Status.FAILED
                    ),
                    distinct=True,
                ),
            ),
            id=session_id,
        )

        export = getattr(session, "export", None)
        return Response(
            {
                "session_id": str(session.id),
                "gallery_name": session.gallery.name,
                "project_code": session.gallery.project.project_code,
                "selection_limit": session.selection_limit,
                "selected_count": session.selected_count,
                "status": session.status,
                "expires_at": session.expires_at,
                "created_at": session.created_at,
                "export": (
                    {
                        "export_id": str(export.id),
                        "status": export.status,
                        "total_photos": export.total_photos,
                        "exported_photos": export.exported_photos,
                        "pending_photos": session.pending_photos,
                        "running_photos": session.running_photos,
                        "failed_photos": session.failed_photos,
                        "error_message": export.error_message,
                    }
                    if export
                    else None
                ),
            }
        )



class OwnerSelectionSessionReopenView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, session_id):
        with transaction.atomic():
            session = get_object_or_404(
                SelectionSession.objects.select_for_update(),
                id=session_id,
            )

            if session.status != SelectionSession.Status.SUBMITTED:
                raise ValidationError(
                    "Only submitted selection sessions can be reopened."
                )

            if session.expires_at and session.expires_at <= timezone.now():
                raise ValidationError(
                    "This selection session has expired and cannot be reopened."
                )

            if SelectionExport.objects.filter(session=session).exists():
                raise ValidationError(
                    "This selection cannot be reopened because an export has already been prepared."
                )

            session.status = SelectionSession.Status.DRAFT
            session.submitted_at = None
            session.save(update_fields=["status", "submitted_at"])

            selected_count = session.selected_photos.count()

        return Response({
            "session_id": str(session.id),
            "status": session.status,
            "selected_count": selected_count,
            "submitted_at": None,
            "message": (
                "Selection reopened. Existing selected photos have been preserved."
            ),
        })
