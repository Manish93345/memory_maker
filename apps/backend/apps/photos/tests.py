from unittest.mock import patch

from django.test import SimpleTestCase

from apps.photos.management.commands.scan_drive_project import Command


class FakeRequest:
    def __init__(self, payload):
        self.payload = payload

    def execute(self):
        return self.payload


class FakeFiles:
    def __init__(self, pages):
        self.pages = pages
        self.calls = []

    def list(self, **kwargs):
        self.calls.append(kwargs)
        return FakeRequest(self.pages[len(self.calls) - 1])


class FakeDrive:
    def __init__(self, pages):
        self.files_api = FakeFiles(pages)

    def files(self):
        return self.files_api


class ScanDriveProjectCommandTests(SimpleTestCase):
    def setUp(self):
        self.command = Command()

    def test_list_children_follows_every_page(self):
        drive = FakeDrive([
            {
                "files": [{"id": "one", "name": "one.jpg"}],
                "nextPageToken": "page-2",
            },
            {
                "files": [{"id": "two", "name": "two.jpg"}],
            },
        ])

        result = self.command.list_children(drive, "folder")

        self.assertEqual([item["id"] for item in result], ["one", "two"])
        self.assertEqual(drive.files_api.calls[0]["pageToken"], None)
        self.assertEqual(drive.files_api.calls[1]["pageToken"], "page-2")
        self.assertEqual(drive.files_api.calls[0]["pageSize"], 1000)

    def test_collect_folder_keeps_nested_jpegs_and_counts_other_files(self):
        root_items = [
            {
                "id": "nested",
                "name": "104NZ_50",
                "mimeType": "application/vnd.google-apps.folder",
            },
            {
                "id": "video",
                "name": "clip.mp4",
                "mimeType": "video/mp4",
            },
        ]
        nested_items = [
            {
                "id": "photo",
                "name": "DSC_0001.JPG",
                "mimeType": "image/jpeg",
            },
        ]
        photos = []
        stats = {"skipped": 0}

        with patch.object(
            self.command,
            "list_children",
            side_effect=[root_items, nested_items],
        ):
            self.command.collect_folder(None, "gallery", "", photos, stats)

        self.assertEqual(len(photos), 1)
        self.assertEqual(photos[0][0]["id"], "photo")
        self.assertEqual(photos[0][1], "104NZ_50")
        self.assertEqual(stats["skipped"], 1)

    def test_jpeg_detection_requires_jpeg_mime_and_extension(self):
        self.assertTrue(
            self.command.is_jpeg(
                {"mimeType": "image/jpeg", "name": "photo.JpG"}
            )
        )
        self.assertFalse(
            self.command.is_jpeg(
                {"mimeType": "image/png", "name": "photo.jpg"}
            )
        )
        self.assertFalse(
            self.command.is_jpeg(
                {"mimeType": "image/jpeg", "name": "clip.mp4"}
            )
        )
