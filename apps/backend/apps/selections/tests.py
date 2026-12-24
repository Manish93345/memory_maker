
import hashlib
import secrets
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APIClient, APITestCase

from apps.projects.models import Project, Event
from apps.photos.models import Gallery, Photo
from apps.selections.models import (
    SelectionSession,
    SelectedPhoto,
    SelectionExport,
    SelectionExportItem,
)
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from django.db import close_old_connections, connections
from django.test import TransactionTestCase

from rest_framework.test import APIClient

from unittest.mock import patch




class SelectionAPITests(APITestCase):

    def setUp(self):
        User = get_user_model()

        self.admin = User.objects.create_user(
            username="selection_admin",
            password="test-password-123",
            is_staff=True,
        )

        project = Project.objects.create(
            project_code="TEST-001",
            project_name="Test Wedding",
        )

        event = Event.objects.create(
            project=project,
            name="MEHENDI",
        )

        self.gallery = Gallery.objects.create(
            project=project,
            event=event,
            name="Mehendi Gallery",
        )

        self.photo1 = Photo.objects.create(
            gallery=self.gallery,
            original_filename="photo1.jpg",
            relative_path="MEHENDI/photo1.jpg",
            file_size=1000,
            thumbnail_path="thumbnails/photo1.webp",
            thumbnail_drive_file_id="thumbnail-photo1",
        )

        self.photo2 = Photo.objects.create(
            gallery=self.gallery,
            original_filename="photo2.jpg",
            relative_path="MEHENDI/photo2.jpg",
            file_size=1000,
            thumbnail_path="thumbnails/photo2.webp",
            thumbnail_drive_file_id="thumbnail-photo2",
        )

        self.raw_token = secrets.token_urlsafe(32)

        self.session = SelectionSession.objects.create(
            gallery=self.gallery,
            selection_limit=1,
            access_token_hash=hashlib.sha256(
                self.raw_token.encode()
            ).hexdigest(),
            expires_at=timezone.now() + timedelta(days=7),
        )

        self.session_url = (
            f"/api/selections/{self.session.id}/"
        )

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.raw_token}"
        )

    def test_customer_can_view_session(self):
        response = self.client.get(self.session_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["selection_limit"], 1)

    def test_customer_can_view_gallery_photos(self):
        response = self.client.get(
            self.session_url + "photos/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)

    def test_selected_filter_returns_selections_from_entire_gallery(self):
        for index in range(55):
            Photo.objects.create(
                gallery=self.gallery,
                original_filename=f"photo-{index:03}.jpg",
                relative_path=f"WEDDING/photo-{index:03}.jpg",
                file_size=1000,
                thumbnail_drive_file_id=f"thumbnail-{index:03}",
            )

        selected_photo = Photo.objects.create(
            gallery=self.gallery,
            original_filename="zz-selected.jpg",
            relative_path="WEDDING/zz-selected.jpg",
            file_size=1000,
            thumbnail_drive_file_id="thumbnail-zz-selected",
        )
        SelectedPhoto.objects.create(
            session=self.session,
            photo=selected_photo,
        )

        first_page = self.client.get(
            self.session_url + "photos/?page=1"
        )
        selected_page = self.client.get(
            self.session_url + "photos/?filter=selected&page=1"
        )

        self.assertEqual(first_page.status_code, status.HTTP_200_OK)
        self.assertNotIn(
            str(selected_photo.id),
            [row["id"] for row in first_page.data["results"]],
        )
        self.assertEqual(selected_page.status_code, status.HTTP_200_OK)
        self.assertEqual(selected_page.data["count"], 1)
        self.assertEqual(
            selected_page.data["results"][0]["id"],
            str(selected_photo.id),
        )

    def test_customer_can_select_photo(self):
        response = self.client.post(
            self.session_url + "photos/",
            {"photo_id": str(self.photo1.id)},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )
        self.assertEqual(
            SelectedPhoto.objects.filter(
                session=self.session
            ).count(),
            1,
        )

    def test_selection_limit_is_enforced(self):
        self.client.post(
            self.session_url + "photos/",
            {"photo_id": str(self.photo1.id)},
            format="json",
        )

        response = self.client.post(
            self.session_url + "photos/",
            {"photo_id": str(self.photo2.id)},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_duplicate_selection_is_idempotent(self):
        url = self.session_url + "photos/"
        payload = {"photo_id": str(self.photo1.id)}

        first = self.client.post(url, payload, format="json")
        second = self.client.post(url, payload, format="json")

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertEqual(
            SelectedPhoto.objects.filter(
                session=self.session,
                photo=self.photo1,
            ).count(),
            1,
        )

    def test_customer_can_deselect_photo(self):
        SelectedPhoto.objects.create(
            session=self.session,
            photo=self.photo1,
        )

        response = self.client.delete(
            self.session_url + f"photos/{self.photo1.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(
            SelectedPhoto.objects.filter(
                session=self.session,
                photo=self.photo1,
            ).exists()
        )

    def test_photo_from_another_gallery_is_rejected(self):
        other_gallery = Gallery.objects.create(
            project=self.gallery.project,
            name="Other Gallery",
        )

        other_photo = Photo.objects.create(
            gallery=other_gallery,
            original_filename="other.jpg",
            relative_path="other.jpg",
            file_size=1000,
            thumbnail_path="thumbnails/other.webp",
        )

        response = self.client.post(
            self.session_url + "photos/",
            {"photo_id": str(other_photo.id)},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_submitted_session_cannot_be_modified(self):
        response = self.client.post(
            self.session_url + "submit/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        second_response = self.client.post(
            self.session_url + "photos/",
            {"photo_id": str(self.photo1.id)},
            format="json",
        )

        self.assertEqual(
            second_response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_invalid_token_is_rejected(self):
        self.client.credentials(
            HTTP_AUTHORIZATION="Bearer invalid-token"
        )

        response = self.client.get(self.session_url)

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_admin_can_reset_session_access_code(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            f"/api/selections/{self.session.id}/access-code/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        new_token = response.data["access_token"]
        self.session.refresh_from_db()
        self.assertNotEqual(new_token, self.raw_token)
        self.assertEqual(
            self.session.access_token_hash,
            hashlib.sha256(new_token.encode()).hexdigest(),
        )

        self.client.force_authenticate(user=None)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.raw_token}"
        )
        old_token_response = self.client.get(self.session_url)
        self.assertEqual(
            old_token_response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {new_token}"
        )
        new_token_response = self.client.get(self.session_url)
        self.assertEqual(
            new_token_response.status_code,
            status.HTTP_200_OK,
        )

    def test_non_admin_cannot_reset_session_access_code(self):
        User = get_user_model()
        normal_user = User.objects.create_user(
            username="no_access_code_reset",
            password="test-password-123",
            is_staff=False,
        )
        self.client.force_authenticate(user=normal_user)

        response = self.client.post(
            f"/api/selections/{self.session.id}/access-code/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_create_session(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            "/api/selections/",
            {
                "gallery_id": str(self.gallery.id),
                "selection_limit": 2,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        raw_token = response.data["access_token"]

        created_session = SelectionSession.objects.get(
            id=response.data["session_id"]
        )

        self.assertEqual(
            created_session.access_token_hash,
            hashlib.sha256(raw_token.encode()).hexdigest(),
        )

        self.assertNotEqual(
            created_session.access_token_hash,
            raw_token,
        )

    
    def test_expired_session_token_is_rejected(self):
        self.session.expires_at = timezone.now() - timedelta(minutes=1)
        self.session.save(update_fields=["expires_at"])

        response = self.client.get(self.session_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_non_admin_cannot_create_session(self):
        User = get_user_model()

        normal_user = User.objects.create_user(
            username="normal_customer",
            password="test-password-123",
            is_staff=False,
        )

        self.client.force_authenticate(user=normal_user)

        response = self.client.post(
            "/api/selections/",
            {
                "gallery_id": str(self.gallery.id),
                "selection_limit": 2,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_missing_authorization_header_is_rejected(self):
        self.client.credentials()

        response = self.client.get(self.session_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_malformed_authorization_header_is_rejected(self):
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Token {self.raw_token}"
        )

        response = self.client.get(self.session_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_submitted_session_cannot_be_deselected(self):
        SelectedPhoto.objects.create(
            session=self.session,
            photo=self.photo1,
        )

        submit_response = self.client.post(
            self.session_url + "submit/",
            {},
            format="json",
        )

        self.assertEqual(
            submit_response.status_code,
            status.HTTP_200_OK,
        )

        delete_response = self.client.delete(
            self.session_url + f"photos/{self.photo1.id}/"
        )

        self.assertEqual(
            delete_response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertTrue(
            SelectedPhoto.objects.filter(
                session=self.session,
                photo=self.photo1,
            ).exists()
        )


class SelectionExportPreparationTests(APITestCase):

    def setUp(self):
        User = get_user_model()

        self.admin = User.objects.create_user(
            username="export_admin",
            password="test-password-123",
            is_staff=True,
        )

        self.normal_user = User.objects.create_user(
            username="export_customer",
            password="test-password-123",
            is_staff=False,
        )

        project = Project.objects.create(
            project_code="EXPORT-001",
            project_name="Export Test Wedding",
        )

        event = Event.objects.create(
            project=project,
            name="WEDDING",
        )

        self.gallery = Gallery.objects.create(
            project=project,
            event=event,
            name="Export Test Gallery",
        )

        self.photo1 = Photo.objects.create(
            gallery=self.gallery,
            original_filename="wedding1.jpg",
            relative_path="WEDDING/wedding1.jpg",
            file_size=1000,
            drive_file_id="source-drive-file-001",
            drive_md5="11111111111111111111111111111111",
        )

        self.photo2 = Photo.objects.create(
            gallery=self.gallery,
            original_filename="wedding2.jpg",
            relative_path="WEDDING/wedding2.jpg",
            file_size=2000,
            drive_file_id="source-drive-file-002",
            drive_md5="22222222222222222222222222222222",
        )

        self.session = SelectionSession.objects.create(
            gallery=self.gallery,
            selection_limit=10,
            access_token_hash=hashlib.sha256(
                secrets.token_urlsafe(32).encode()
            ).hexdigest(),
            status=SelectionSession.Status.SUBMITTED,
            submitted_at=timezone.now(),
        )

        SelectedPhoto.objects.create(
            session=self.session,
            photo=self.photo1,
        )

        SelectedPhoto.objects.create(
            session=self.session,
            photo=self.photo2,
        )

        self.url = f"/api/selections/{self.session.id}/export/"

        self.client.force_authenticate(user=self.admin)

    def test_admin_can_prepare_submitted_selection_export(self):
        with patch.dict(
            "os.environ",
            {
                "MEMORY_MAKER_SELECTED_PHOTOS_FOLDER_ID":
                    "destination-folder-test"
            },
        ):
            response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["created"])
        self.assertEqual(response.data["total_photos"], 2)
        self.assertEqual(response.data["exported_photos"], 0)
        self.assertEqual(response.data["status"], "pending")
        self.assertEqual(
            response.data["destination_folder_id"],
            "destination-folder-test",
        )

        export = SelectionExport.objects.get(session=self.session)

        self.assertEqual(export.items.count(), 2)

    def test_export_manifest_preserves_source_drive_metadata(self):
        with patch.dict(
            "os.environ",
            {
                "MEMORY_MAKER_SELECTED_PHOTOS_FOLDER_ID":
                    "destination-folder-test"
            },
        ):
            response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        export = SelectionExport.objects.get(session=self.session)

        item1 = export.items.get(photo=self.photo1)
        item2 = export.items.get(photo=self.photo2)

        self.assertEqual(
            item1.source_drive_file_id,
            "source-drive-file-001",
        )
        self.assertEqual(
            item1.source_md5,
            "11111111111111111111111111111111",
        )
        self.assertEqual(
            item2.source_drive_file_id,
            "source-drive-file-002",
        )

        self.assertEqual(
            item1.status,
            SelectionExportItem.Status.PENDING,
        )

    def test_repeated_request_does_not_create_duplicate_export(self):
        with patch.dict(
            "os.environ",
            {
                "MEMORY_MAKER_SELECTED_PHOTOS_FOLDER_ID":
                    "destination-folder-test"
            },
        ):
            first = self.client.post(self.url, {}, format="json")
            second = self.client.post(self.url, {}, format="json")

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_200_OK)

        self.assertTrue(first.data["created"])
        self.assertFalse(second.data["created"])

        self.assertEqual(
            SelectionExport.objects.filter(session=self.session).count(),
            1,
        )

        self.assertEqual(
            SelectionExportItem.objects.filter(
                export__session=self.session
            ).count(),
            2,
        )

        self.assertEqual(
            first.data["export_id"],
            second.data["export_id"],
        )

    def test_draft_session_export_is_rejected(self):
        self.session.status = SelectionSession.Status.DRAFT
        self.session.save(update_fields=["status"])

        with patch.dict(
            "os.environ",
            {
                "MEMORY_MAKER_SELECTED_PHOTOS_FOLDER_ID":
                    "destination-folder-test"
            },
        ):
            response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            SelectionExport.objects.filter(session=self.session).exists()
        )

    def test_empty_selection_export_is_rejected(self):
        empty_session = SelectionSession.objects.create(
            gallery=self.gallery,
            selection_limit=10,
            access_token_hash=hashlib.sha256(
                secrets.token_urlsafe(32).encode()
            ).hexdigest(),
            status=SelectionSession.Status.SUBMITTED,
            submitted_at=timezone.now(),
        )

        url = f"/api/selections/{empty_session.id}/export/"

        with patch.dict(
            "os.environ",
            {
                "MEMORY_MAKER_SELECTED_PHOTOS_FOLDER_ID":
                    "destination-folder-test"
            },
        ):
            response = self.client.post(url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            SelectionExport.objects.filter(session=empty_session).exists()
        )

    def test_missing_drive_file_id_is_rejected(self):
        self.photo2.drive_file_id = None
        self.photo2.save(update_fields=["drive_file_id"])

        with patch.dict(
            "os.environ",
            {
                "MEMORY_MAKER_SELECTED_PHOTOS_FOLDER_ID":
                    "destination-folder-test"
            },
        ):
            response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            SelectionExport.objects.filter(session=self.session).exists()
        )

    def test_non_admin_cannot_prepare_export(self):
        self.client.force_authenticate(user=self.normal_user)

        with patch.dict(
            "os.environ",
            {
                "MEMORY_MAKER_SELECTED_PHOTOS_FOLDER_ID":
                    "destination-folder-test"
            },
        ):
            response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(
            SelectionExport.objects.filter(session=self.session).exists()
        )

    def test_export_rejected_when_destination_is_not_configured(self):
        with patch.dict("os.environ", {}, clear=True):
            response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(
            SelectionExport.objects.filter(session=self.session).exists()
        )


class SelectionConcurrencyTests(TransactionTestCase):

    reset_sequences = True

    def setUp(self):
        self.assertEqual(
            connections["default"].vendor,
            "postgresql",
            "Concurrency test must run on PostgreSQL.",
        )

        project = Project.objects.create(
            project_code="CONCURRENCY-001",
            project_name="Concurrency Test",
        )

        event = Event.objects.create(
            project=project,
            name="WEDDING",
        )

        self.gallery = Gallery.objects.create(
            project=project,
            event=event,
            name="Concurrency Gallery",
        )

        self.photo1 = Photo.objects.create(
            gallery=self.gallery,
            original_filename="photo1.jpg",
            relative_path="WEDDING/photo1.jpg",
            file_size=1000,
        )

        self.photo2 = Photo.objects.create(
            gallery=self.gallery,
            original_filename="photo2.jpg",
            relative_path="WEDDING/photo2.jpg",
            file_size=1000,
        )

        self.raw_token = secrets.token_urlsafe(32)

        self.session = SelectionSession.objects.create(
            gallery=self.gallery,
            selection_limit=1,
            access_token_hash=hashlib.sha256(
                self.raw_token.encode("utf-8")
            ).hexdigest(),
            expires_at=timezone.now() + timedelta(days=7),
        )

        self.session_url = (
            f"/api/selections/{self.session.id}/photos/"
        )

    def test_concurrent_selections_respect_selection_limit(self):

        barrier = Barrier(2)

        def select_photo(photo_id):
            close_old_connections()

            try:
                client = APIClient()
                client.credentials(
                    HTTP_AUTHORIZATION=f"Bearer {self.raw_token}"
                )

                barrier.wait(timeout=10)

                response = client.post(
                    self.session_url,
                    {"photo_id": str(photo_id)},
                    format="json",
                )

                return response.status_code

            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as executor:
            future1 = executor.submit(
                select_photo,
                self.photo1.id,
            )

            future2 = executor.submit(
                select_photo,
                self.photo2.id,
            )

            results = [
                future1.result(timeout=30),
                future2.result(timeout=30),
            ]

        self.assertCountEqual(
            results,
            [201, 400],
        )

        selected_count = SelectedPhoto.objects.filter(
            session=self.session
        ).count()

        self.assertEqual(selected_count, 1)



class SelectionExportExecutionTests(APITestCase):

    def setUp(self):
        project = Project.objects.create(
            project_code="EXECUTION-001",
            project_name="Execution Test Wedding",
        )

        event = Event.objects.create(
            project=project,
            name="WEDDING",
        )

        self.gallery = Gallery.objects.create(
            project=project,
            event=event,
            name="Execution Test Gallery",
        )

        self.photo = Photo.objects.create(
            gallery=self.gallery,
            original_filename="wedding.jpg",
            relative_path="WEDDING/wedding.jpg",
            file_size=1000,
            drive_file_id="source-drive-file-001",
            drive_md5="11111111111111111111111111111111",
        )

        self.session = SelectionSession.objects.create(
            gallery=self.gallery,
            selection_limit=10,
            access_token_hash=hashlib.sha256(
                secrets.token_urlsafe(32).encode()
            ).hexdigest(),
            status=SelectionSession.Status.SUBMITTED,
            submitted_at=timezone.now(),
        )

        self.export = SelectionExport.objects.create(
            session=self.session,
            destination_folder_id="destination-folder-test",
            status=SelectionExport.Status.PENDING,
            total_photos=1,
        )

        self.item = SelectionExportItem.objects.create(
            export=self.export,
            photo=self.photo,
            source_drive_file_id=self.photo.drive_file_id,
            source_md5=self.photo.drive_md5,
            status=SelectionExportItem.Status.PENDING,
        )

        self.successful_copy_result = {
            "destination_file_id": "destination-file-001",
            "destination_md5": self.photo.drive_md5,
            "checksum_verified": True,
            "reused_existing": False,
        }

    @patch("apps.selections.services.execution.copy_drive_file")
    def test_successful_copy_marks_item_and_export_completed(
        self, mock_copy
    ):
        from apps.selections.services.execution import (
            execute_selection_export_batch,
        )

        mock_copy.return_value = self.successful_copy_result

        result = execute_selection_export_batch(self.export.id)

        self.item.refresh_from_db()
        self.export.refresh_from_db()

        self.assertEqual(
            self.item.status,
            SelectionExportItem.Status.COPIED,
        )
        self.assertEqual(
            self.item.destination_drive_file_id,
            "destination-file-001",
        )
        self.assertEqual(
            self.item.destination_md5,
            self.photo.drive_md5,
        )
        self.assertIsNone(self.item.claimed_at)

        self.assertEqual(
            self.export.status,
            SelectionExport.Status.COMPLETED,
        )
        self.assertEqual(self.export.exported_photos, 1)

        self.assertEqual(result["copied_this_batch"], 1)
        self.assertEqual(result["remaining_photos"], 0)

        mock_copy.assert_called_once()

    @patch("apps.selections.services.execution.copy_drive_file")
    def test_temporary_failure_can_be_retried(
        self, mock_copy
    ):
        from apps.selections.services.execution import (
            execute_selection_export_batch,
        )

        mock_copy.side_effect = [
            RuntimeError("Temporary Drive API failure"),
            self.successful_copy_result,
        ]

        first_result = execute_selection_export_batch(
            self.export.id
        )

        self.item.refresh_from_db()
        self.export.refresh_from_db()

        self.assertEqual(
            self.item.status,
            SelectionExportItem.Status.FAILED,
        )
        self.assertEqual(self.item.attempt_count, 1)
        self.assertEqual(
            self.export.status,
            SelectionExport.Status.RUNNING,
        )
        self.assertEqual(first_result["failed_this_batch"], 1)

        second_result = execute_selection_export_batch(
            self.export.id
        )

        self.item.refresh_from_db()
        self.export.refresh_from_db()

        self.assertEqual(
            self.item.status,
            SelectionExportItem.Status.COPIED,
        )
        self.assertEqual(self.item.attempt_count, 2)
        self.assertEqual(
            self.export.status,
            SelectionExport.Status.COMPLETED,
        )
        self.assertEqual(second_result["copied_this_batch"], 1)

        self.assertEqual(mock_copy.call_count, 2)

    @patch("apps.selections.services.execution.copy_drive_file")
    def test_export_fails_after_maximum_attempts(
        self, mock_copy
    ):
        from apps.selections.services.execution import (
            execute_selection_export_batch,
        )
        from rest_framework.exceptions import ValidationError

        mock_copy.side_effect = RuntimeError(
            "Persistent Drive API failure"
        )

        for attempt in range(3):
            result = execute_selection_export_batch(
                self.export.id
            )

            self.item.refresh_from_db()
            self.export.refresh_from_db()

            self.assertEqual(
                self.item.attempt_count,
                attempt + 1,
            )

        self.assertEqual(
            self.item.status,
            SelectionExportItem.Status.FAILED,
        )
        self.assertIsNone(self.item.claimed_at)

        self.assertEqual(
            self.export.status,
            SelectionExport.Status.FAILED,
        )

        self.assertEqual(result["failed_this_batch"], 1)
        self.assertEqual(mock_copy.call_count, 3)

        with self.assertRaises(ValidationError):
            execute_selection_export_batch(self.export.id)

        self.assertEqual(mock_copy.call_count, 3)

    @patch("apps.selections.services.execution.copy_drive_file")
    def test_stale_claim_is_recovered_and_retried(
        self, mock_copy
    ):
        from apps.selections.services.execution import (
            CLAIM_TIMEOUT,
            execute_selection_export_batch,
        )

        mock_copy.return_value = self.successful_copy_result

        self.item.status = SelectionExportItem.Status.RUNNING
        self.item.attempt_count = 1
        self.item.claimed_at = (
            timezone.now() - CLAIM_TIMEOUT - timedelta(seconds=1)
        )
        self.item.save(
            update_fields=[
                "status",
                "attempt_count",
                "claimed_at",
            ]
        )

        result = execute_selection_export_batch(self.export.id)

        self.item.refresh_from_db()
        self.export.refresh_from_db()

        self.assertEqual(
            self.item.status,
            SelectionExportItem.Status.COPIED,
        )
        self.assertEqual(self.item.attempt_count, 2)
        self.assertEqual(
            self.export.status,
            SelectionExport.Status.COMPLETED,
        )
        self.assertEqual(result["copied_this_batch"], 1)

        mock_copy.assert_called_once()

    @patch("apps.selections.services.execution.copy_drive_file")
    def test_already_copied_item_is_not_copied_again(
        self, mock_copy
    ):
        from apps.selections.services.execution import (
            execute_selection_export_batch,
        )

        self.item.status = SelectionExportItem.Status.COPIED
        self.item.destination_drive_file_id = "existing-destination"
        self.item.destination_md5 = self.photo.drive_md5
        self.item.copied_at = timezone.now()
        self.item.save()

        result = execute_selection_export_batch(self.export.id)

        self.item.refresh_from_db()
        self.export.refresh_from_db()

        self.assertEqual(
            self.item.status,
            SelectionExportItem.Status.COPIED,
        )
        self.assertEqual(
            self.item.destination_drive_file_id,
            "existing-destination",
        )
        self.assertEqual(
            self.export.status,
            SelectionExport.Status.COMPLETED,
        )

        self.assertEqual(result["copied_this_batch"], 0)
        self.assertEqual(result["remaining_photos"], 0)

        mock_copy.assert_not_called()

    def test_invalid_batch_size_is_rejected(self):
        from apps.selections.services.execution import (
            execute_selection_export_batch,
        )
        from rest_framework.exceptions import ValidationError

        for batch_size in [0, -1, 51]:
            with self.subTest(batch_size=batch_size):
                with self.assertRaises(ValidationError):
                    execute_selection_export_batch(
                        self.export.id,
                        batch_size=batch_size,
                    )

    def test_missing_export_is_rejected(self):
        from apps.selections.services.execution import (
            execute_selection_export_batch,
        )
        from rest_framework.exceptions import ValidationError
        import uuid

        with self.assertRaises(ValidationError):
            execute_selection_export_batch(uuid.uuid4())


class SelectionExportExecutionAPITests(APITestCase):

    def setUp(self):
        User = get_user_model()

        self.admin = User.objects.create_user(
            username="execution_api_admin",
            password="test-password-123",
            is_staff=True,
        )

        self.normal_user = User.objects.create_user(
            username="execution_api_customer",
            password="test-password-123",
            is_staff=False,
        )

        project = Project.objects.create(
            project_code="EXEC-API-001",
            project_name="Execution API Wedding",
        )

        event = Event.objects.create(
            project=project,
            name="WEDDING",
        )

        gallery = Gallery.objects.create(
            project=project,
            event=event,
            name="Execution API Gallery",
        )

        photo = Photo.objects.create(
            gallery=gallery,
            original_filename="api-photo.jpg",
            relative_path="WEDDING/api-photo.jpg",
            file_size=1000,
            drive_file_id="api-source-file-001",
            drive_md5="11111111111111111111111111111111",
        )

        session = SelectionSession.objects.create(
            gallery=gallery,
            selection_limit=10,
            access_token_hash=hashlib.sha256(
                secrets.token_urlsafe(32).encode()
            ).hexdigest(),
            status=SelectionSession.Status.SUBMITTED,
            submitted_at=timezone.now(),
        )

        self.export = SelectionExport.objects.create(
            session=session,
            destination_folder_id="api-destination-folder",
            status=SelectionExport.Status.PENDING,
            total_photos=1,
        )

        SelectionExportItem.objects.create(
            export=self.export,
            photo=photo,
            source_drive_file_id=photo.drive_file_id,
            source_md5=photo.drive_md5,
            status=SelectionExportItem.Status.PENDING,
        )

        self.url = (
            f"/api/selections/exports/{self.export.id}/execute/"
        )

        self.client.force_authenticate(user=self.admin)

    @patch("apps.selections.views.process_selection_export")
    def test_admin_can_execute_export(self, mock_execute):
        mock_execute.delay.return_value.id = "test-celery-task-id"

        response = self.client.post(
            self.url,
            {"batch_size": 10},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )

        self.assertEqual(
            response.data["task_id"],
            "test-celery-task-id",
        )

        self.assertEqual(
            response.data["export_id"],
            str(self.export.id),
        )

        mock_execute.delay.assert_called_once_with(
            export_id=str(self.export.id),
            batch_size=10,
        )

    @patch("apps.selections.views.process_selection_export")
    def test_default_batch_size_is_used(self, mock_execute):
        mock_execute.delay.return_value.id = "default-batch-task-id"

        response = self.client.post(
            self.url,
            {},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_202_ACCEPTED,
        )

        mock_execute.delay.assert_called_once_with(
            export_id=str(self.export.id),
            batch_size=10,
        )

    def test_normal_user_cannot_execute_export(self):
        self.client.force_authenticate(user=self.normal_user)

        with patch(
            "apps.selections.views.process_selection_export"
        ) as mock_execute:
            response = self.client.post(
                self.url,
                {"batch_size": 10},
                format="json",
            )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        mock_execute.delay.assert_not_called()

    def test_unauthenticated_user_cannot_execute_export(self):
        self.client.force_authenticate(user=None)

        with patch(
            "apps.selections.views.process_selection_export"
        ) as mock_execute:
            response = self.client.post(
                self.url,
                {"batch_size": 10},
                format="json",
            )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

        mock_execute.delay.assert_not_called()

    @patch("apps.selections.views.process_selection_export")
    def test_invalid_batch_sizes_are_rejected(self, mock_execute):
        invalid_values = [0, -1, 51, "10", True, None]

        for batch_size in invalid_values:
            with self.subTest(batch_size=batch_size):
                response = self.client.post(
                    self.url,
                    {"batch_size": batch_size},
                    format="json",
                )

                self.assertEqual(
                    response.status_code,
                    status.HTTP_400_BAD_REQUEST,
                )

        mock_execute.delay.assert_not_called()

    @patch("apps.selections.views.process_selection_export")
    def test_completed_export_is_not_queued(self, mock_execute):
        self.export.status = SelectionExport.Status.COMPLETED
        self.export.save(update_fields=["status"])

        response = self.client.post(
            self.url,
            {"batch_size": 10},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            response.data["status"],
            SelectionExport.Status.COMPLETED,
        )

        mock_execute.delay.assert_not_called()

    @patch("apps.selections.views.process_selection_export")
    def test_failed_export_cannot_be_queued(self, mock_execute):
        self.export.status = SelectionExport.Status.FAILED
        self.export.save(update_fields=["status"])

        response = self.client.post(
            self.url,
            {"batch_size": 10},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        mock_execute.delay.assert_not_called()



    def test_admin_can_view_export_status(self):
        response = self.client.get(
            f"/api/selections/exports/{self.export.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["export_id"], str(self.export.id))
        self.assertEqual(response.data["status"], SelectionExport.Status.PENDING)
        self.assertEqual(response.data["total_photos"], 1)
        self.assertEqual(response.data["exported_photos"], 0)
        self.assertEqual(response.data["pending_photos"], 1)
        self.assertEqual(response.data["running_photos"], 0)
        self.assertEqual(response.data["failed_photos"], 0)

    def test_normal_user_cannot_view_export_status(self):
        self.client.force_authenticate(user=self.normal_user)

        response = self.client.get(
            f"/api/selections/exports/{self.export.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_user_cannot_view_export_status(self):
        self.client.force_authenticate(user=None)

        response = self.client.get(
            f"/api/selections/exports/{self.export.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_missing_export_status_returns_404(self):
        import uuid

        response = self.client.get(
            f"/api/selections/exports/{uuid.uuid4()}/"
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class OwnerOperationsListAPITests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.admin = User.objects.create_user(
            username="owner_dashboard_admin",
            password="test-password-123",
            is_staff=True,
        )
        self.normal_user = User.objects.create_user(
            username="owner_dashboard_customer",
            password="test-password-123",
            is_staff=False,
        )

        project = Project.objects.create(
            project_code="OWNER-001",
            project_name="Owner Dashboard Test",
        )
        self.gallery = Gallery.objects.create(
            project=project,
            name="Owner Test Gallery",
        )
        self.photo_ready = Photo.objects.create(
            gallery=self.gallery,
            original_filename="ready.jpg",
            relative_path="ready.jpg",
            file_size=1000,
            thumbnail_drive_file_id="thumbnail-ready",
        )
        Photo.objects.create(
            gallery=self.gallery,
            original_filename="not-ready.jpg",
            relative_path="not-ready.jpg",
            file_size=1000,
        )

        self.session = SelectionSession.objects.create(
            gallery=self.gallery,
            selection_limit=10,
            access_token_hash=hashlib.sha256(
                secrets.token_urlsafe(32).encode()
            ).hexdigest(),
            status=SelectionSession.Status.SUBMITTED,
            submitted_at=timezone.now(),
        )
        SelectedPhoto.objects.create(
            session=self.session,
            photo=self.photo_ready,
        )

        self.export = SelectionExport.objects.create(
            session=self.session,
            destination_folder_id="owner-test-destination",
            status=SelectionExport.Status.RUNNING,
            total_photos=3,
            exported_photos=1,
            error_message="One item needs retry.",
        )
        SelectionExportItem.objects.create(
            export=self.export,
            photo=self.photo_ready,
            source_drive_file_id="source-ready",
            status=SelectionExportItem.Status.COPIED,
        )
        SelectionExportItem.objects.create(
            export=self.export,
            photo=Photo.objects.create(
                gallery=self.gallery,
                original_filename="pending.jpg",
                relative_path="pending.jpg",
                file_size=1000,
            ),
            source_drive_file_id="source-pending",
            status=SelectionExportItem.Status.PENDING,
        )
        SelectionExportItem.objects.create(
            export=self.export,
            photo=Photo.objects.create(
                gallery=self.gallery,
                original_filename="failed.jpg",
                relative_path="failed.jpg",
                file_size=1000,
            ),
            source_drive_file_id="source-failed",
            status=SelectionExportItem.Status.FAILED,
        )

    def test_admin_can_list_galleries_with_photo_counts(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/owner/galleries/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["photo_count"], 4)
        self.assertEqual(response.data[0]["selectable_photo_count"], 1)

    def test_admin_can_list_sessions_with_export_progress(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/owner/selections/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        row = response.data[0]
        self.assertEqual(row["session_id"], str(self.session.id))
        self.assertEqual(row["selected_count"], 1)
        self.assertEqual(row["export"]["status"], "running")
        self.assertEqual(row["export"]["pending_photos"], 1)
        self.assertEqual(row["export"]["running_photos"], 0)
        self.assertEqual(row["export"]["failed_photos"], 1)
        self.assertEqual(
            row["export"]["error_message"],
            "One item needs retry.",
        )

    def test_admin_can_check_individual_session(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get(
            f"/api/owner/selections/{self.session.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["session_id"], str(self.session.id))
        self.assertEqual(response.data["selected_count"], 1)
        self.assertEqual(response.data["status"], SelectionSession.Status.SUBMITTED)
        self.assertEqual(response.data["export"]["status"], SelectionExport.Status.RUNNING)
        self.assertEqual(response.data["export"]["pending_photos"], 1)
        self.assertEqual(response.data["export"]["failed_photos"], 1)

    def test_missing_owner_session_returns_404(self):
        import uuid

        self.client.force_authenticate(user=self.admin)
        response = self.client.get(
            f"/api/owner/selections/{uuid.uuid4()}/"
        )

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_non_admin_cannot_list_owner_data(self):
        self.client.force_authenticate(user=self.normal_user)

        for url in ["/api/owner/galleries/", "/api/owner/selections/", f"/api/owner/selections/{self.session.id}/"]:
            with self.subTest(url=url):
                response = self.client.get(url)
                self.assertEqual(
                    response.status_code,
                    status.HTTP_403_FORBIDDEN,
                )

    def test_unauthenticated_user_cannot_list_owner_data(self):
        self.client.force_authenticate(user=None)

        for url in ["/api/owner/galleries/", "/api/owner/selections/"]:
            with self.subTest(url=url):
                response = self.client.get(url)
                self.assertEqual(
                    response.status_code,
                    status.HTTP_403_FORBIDDEN,
                )


class OwnerSelectionSessionReopenAPITests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.admin = User.objects.create_user(
            username="selection_reopen_admin",
            password="test-password-123",
            is_staff=True,
        )
        self.normal_user = User.objects.create_user(
            username="selection_reopen_customer",
            password="test-password-123",
            is_staff=False,
        )

        project = Project.objects.create(
            project_code="REOPEN-001",
            project_name="Selection Reopen Test",
        )
        self.gallery = Gallery.objects.create(
            project=project,
            name="Reopen Test Gallery",
        )
        self.selected_photo = Photo.objects.create(
            gallery=self.gallery,
            original_filename="already-selected.jpg",
            relative_path="already-selected.jpg",
            file_size=1000,
            thumbnail_drive_file_id="thumbnail-selected",
        )
        self.additional_photo = Photo.objects.create(
            gallery=self.gallery,
            original_filename="additional.jpg",
            relative_path="additional.jpg",
            file_size=1000,
            thumbnail_drive_file_id="thumbnail-additional",
        )

        self.raw_token = secrets.token_urlsafe(32)
        self.session = SelectionSession.objects.create(
            gallery=self.gallery,
            selection_limit=10,
            access_token_hash=hashlib.sha256(
                self.raw_token.encode()
            ).hexdigest(),
            status=SelectionSession.Status.SUBMITTED,
            submitted_at=timezone.now(),
            expires_at=timezone.now() + timedelta(days=7),
        )
        SelectedPhoto.objects.create(
            session=self.session,
            photo=self.selected_photo,
        )
        self.url = (
            f"/api/owner/selections/{self.session.id}/reopen/"
        )

    def test_admin_can_reopen_and_customer_can_continue_existing_selection(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], SelectionSession.Status.DRAFT)
        self.assertEqual(response.data["selected_count"], 1)
        self.assertIsNone(response.data["submitted_at"])

        self.session.refresh_from_db()
        self.assertEqual(self.session.status, SelectionSession.Status.DRAFT)
        self.assertIsNone(self.session.submitted_at)
        self.assertTrue(
            SelectedPhoto.objects.filter(
                session=self.session,
                photo=self.selected_photo,
            ).exists()
        )

        self.client.force_authenticate(user=None)
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {self.raw_token}"
        )
        customer_response = self.client.post(
            f"/api/selections/{self.session.id}/photos/",
            {"photo_id": str(self.additional_photo.id)},
            format="json",
        )

        self.assertEqual(
            customer_response.status_code,
            status.HTTP_201_CREATED,
        )
        self.assertEqual(
            customer_response.data["selected_count"],
            2,
        )

    def test_non_admin_cannot_reopen_selection(self):
        self.client.force_authenticate(user=self.normal_user)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.session.refresh_from_db()
        self.assertEqual(
            self.session.status,
            SelectionSession.Status.SUBMITTED,
        )

    def test_unauthenticated_user_cannot_reopen_selection(self):
        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.session.refresh_from_db()
        self.assertEqual(
            self.session.status,
            SelectionSession.Status.SUBMITTED,
        )

    def test_session_cannot_be_reopened_after_export_is_prepared(self):
        SelectionExport.objects.create(
            session=self.session,
            destination_folder_id="prepared-export-destination",
            status=SelectionExport.Status.PENDING,
            total_photos=1,
        )
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertIn(
            "export has already been prepared",
            str(response.data).lower(),
        )
        self.session.refresh_from_db()
        self.assertEqual(
            self.session.status,
            SelectionSession.Status.SUBMITTED,
        )

    def test_expired_session_cannot_be_reopened(self):
        self.session.expires_at = timezone.now() - timedelta(minutes=1)
        self.session.save(update_fields=["expires_at"])
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.session.refresh_from_db()
        self.assertEqual(
            self.session.status,
            SelectionSession.Status.SUBMITTED,
        )

    def test_draft_session_cannot_be_reopened(self):
        self.session.status = SelectionSession.Status.DRAFT
        self.session.submitted_at = None
        self.session.save(update_fields=["status", "submitted_at"])
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.session.refresh_from_db()
        self.assertEqual(
            self.session.status,
            SelectionSession.Status.DRAFT,
        )
