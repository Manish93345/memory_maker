
import posixpath

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.projects.models import Project, Event
from apps.photos.models import Gallery, Photo
from integrations.google_drive.authenticate import get_drive_service


FOLDER_MIME = "application/vnd.google-apps.folder"
JPEG_MIME = "image/jpeg"


class Command(BaseCommand):
    help = "Scan a Google Drive project and register original JPEG metadata."

    def add_arguments(self, parser):
        parser.add_argument("--project-code", required=True)
        parser.add_argument("--project-name", required=True)
        parser.add_argument("--project-folder-id", required=True)

    def handle(self, *args, **options):
        project_code = options["project_code"]
        project_name = options["project_name"]
        project_folder_id = options["project_folder_id"]

        self.stdout.write("Connecting to Google Drive...")
        service = get_drive_service()

        project_folder = self.get_file(service, project_folder_id)

        if project_folder.get("mimeType") != FOLDER_MIME:
            raise CommandError("The supplied project folder ID is not a folder.")

        if project_folder.get("name") != project_code:
            raise CommandError(
                f"Folder name mismatch. Expected {project_code}, "
                f"found {project_folder.get('name')}."
            )

        originals = self.find_child_folder(
            service, project_folder_id, "01_ORIGINALS"
        )

        if not originals:
            raise CommandError("01_ORIGINALS folder was not found.")

        with transaction.atomic():
            project, created = Project.objects.get_or_create(
                project_code=project_code,
                defaults={"project_name": project_name},
            )

        self.stdout.write(
            f"Project {'created' if created else 'found'}: {project}"
        )

        stats = {"folders": 0, "photos": 0, "updated": 0, "skipped": 0}

        root_items = self.list_children(service, originals["id"])

        event_folders = [
            item for item in root_items
            if item.get("mimeType") == FOLDER_MIME
        ]

        root_photos = [
            item for item in root_items
            if self.is_jpeg(item)
        ]

        for folder in event_folders:
            event, _ = Event.objects.get_or_create(
                project=project,
                name=folder["name"],
            )

            gallery, _ = Gallery.objects.update_or_create(
                drive_folder_id=folder["id"],
                defaults={
                    "project": project,
                    "event": event,
                    "name": folder["name"],
                },
            )

            stats["folders"] += 1

            self.stdout.write(f"\nScanning event: {folder['name']}")

            self.scan_folder(
                service,
                folder["id"],
                "",
                gallery,
                stats,
            )

        # Support JPEG files placed directly inside 01_ORIGINALS.
        if root_photos:
            gallery, _ = Gallery.objects.update_or_create(
                drive_folder_id=originals["id"],
                defaults={
                    "project": project,
                    "event": None,
                    "name": "General",
                },
            )

            self.register_photos(
                root_photos,
                "",
                gallery,
                stats,
            )

        self.stdout.write(self.style.SUCCESS(
            "\nDrive scan completed successfully."
        ))
        self.stdout.write(f"Event galleries scanned: {stats['folders']}")
        self.stdout.write(f"Photos registered: {stats['photos']}")
        self.stdout.write(f"Existing records updated: {stats['updated']}")
        self.stdout.write(f"Unsupported files skipped: {stats['skipped']}")

    def get_file(self, service, file_id):
        return service.files().get(
            fileId=file_id,
            fields="id,name,mimeType",
        ).execute()

    def find_child_folder(self, service, parent_id, folder_name):
        for item in self.list_children(service, parent_id):
            if (
                item.get("mimeType") == FOLDER_MIME
                and item.get("name") == folder_name
            ):
                return item
        return None

    def list_children(self, service, folder_id):
        items = []
        page_token = None

        while True:
            response = service.files().list(
                q=f"'{folder_id}' in parents and trashed = false",
                pageSize=1000,
                pageToken=page_token,
                fields=(
                    "nextPageToken,files("
                    "id,name,mimeType,size,md5Checksum,"
                    "imageMediaMetadata(width,height))"
                ),
            ).execute()

            items.extend(response.get("files", []))
            page_token = response.get("nextPageToken")

            if not page_token:
                break

        return items

    def is_jpeg(self, item):
        return (
            item.get("mimeType") == JPEG_MIME
            and item.get("name", "").lower().endswith((".jpg", ".jpeg"))
        )

    def scan_folder(self, service, folder_id, relative_dir, gallery, stats):
        items = self.list_children(service, folder_id)

        photos = [
            item for item in items
            if self.is_jpeg(item)
        ]

        self.register_photos(photos, relative_dir, gallery, stats)

        for folder in items:
            if folder.get("mimeType") != FOLDER_MIME:
                if not self.is_jpeg(folder):
                    stats["skipped"] += 1
                continue

            nested_path = posixpath.join(relative_dir, folder["name"])

            self.scan_folder(
                service,
                folder["id"],
                nested_path,
                gallery,
                stats,
            )

    def register_photos(self, files, relative_dir, gallery, stats):
        for item in files:
            metadata = item.get("imageMediaMetadata", {})

            relative_path = posixpath.join(
                relative_dir,
                item["name"],
            )

            defaults = {
                "gallery": gallery,
                "original_filename": item["name"],
                "relative_path": relative_path,
                "mime_type": item.get("mimeType", JPEG_MIME),
                "file_size": int(item.get("size", 0)),
                "drive_md5": item.get("md5Checksum", ""),
                "width": metadata.get("width"),
                "height": metadata.get("height"),
            }

            with transaction.atomic():
                _, created = Photo.objects.update_or_create(
                    drive_file_id=item["id"],
                    defaults=defaults,
                )

            if created:
                stats["photos"] += 1
            else:
                stats["updated"] += 1
