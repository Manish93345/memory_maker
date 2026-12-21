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
        parser.add_argument(
            "--gallery-folder-id",
            help=(
                "Optional exact folder directly under 01_ORIGINALS. "
                "Use this to restrict an import to one gallery."
            ),
        )
        parser.add_argument(
            "--expected-photo-count",
            type=int,
            help="Abort before database writes unless this many JPEGs are found.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Discover and count files without writing project/gallery/photo records.",
        )

    def handle(self, *args, **options):
        project_code = options["project_code"].strip()
        project_name = options["project_name"].strip()
        project_folder_id = options["project_folder_id"].strip()
        gallery_folder_id = options.get("gallery_folder_id")
        expected_photo_count = options.get("expected_photo_count")
        dry_run = options["dry_run"]

        if not project_code or not project_name:
            raise CommandError("Project code and project name must not be blank.")
        if expected_photo_count is not None and expected_photo_count < 0:
            raise CommandError("--expected-photo-count cannot be negative.")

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

        stats = {"folders": 0, "photos": 0, "updated": 0, "skipped": 0}
        gallery_scans = []
        root_photos = []

        root_items = self.list_children(service, originals["id"])

        if gallery_folder_id:
            gallery_folder = self.get_file(service, gallery_folder_id)
            if gallery_folder.get("mimeType") != FOLDER_MIME:
                raise CommandError("--gallery-folder-id is not a Drive folder.")
            if originals["id"] not in gallery_folder.get("parents", []):
                raise CommandError(
                    "The requested gallery folder is not a direct child of 01_ORIGINALS."
                )
            if not any(
                item.get("id") == gallery_folder_id
                and item.get("mimeType") == FOLDER_MIME
                for item in root_items
            ):
                raise CommandError(
                    "The requested gallery folder was not found directly under 01_ORIGINALS."
                )
            event_folders = [gallery_folder]
        else:
            event_folders = [
                item for item in root_items
                if item.get("mimeType") == FOLDER_MIME
            ]

        for item in root_items:
            if item.get("mimeType") == FOLDER_MIME:
                continue
            if self.is_jpeg(item):
                if not gallery_folder_id:
                    root_photos.append((item, ""))
            else:
                stats["skipped"] += 1

        # Complete the entire Drive discovery before making any database changes.
        # This prevents a partial registration if a later Drive page/folder fails.
        for folder in event_folders:
            photos = []
            self.collect_folder(service, folder["id"], "", photos, stats)
            gallery_scans.append((folder, photos))
            stats["folders"] += 1

        all_photos = [
            photo
            for _, photos in gallery_scans
            for photo in photos
        ] + root_photos

        file_ids = [item["id"] for item, _ in all_photos]
        if len(file_ids) != len(set(file_ids)):
            raise CommandError(
                "Drive discovery returned a duplicate file ID. "
                "No database changes were made."
            )

        if expected_photo_count is not None and len(all_photos) != expected_photo_count:
            raise CommandError(
                f"Expected {expected_photo_count} JPEGs but discovered "
                f"{len(all_photos)}. No database changes were made."
            )

        existing_ids = set(
            Photo.objects.filter(drive_file_id__in=file_ids)
            .values_list("drive_file_id", flat=True)
        )
        new_count = len(file_ids) - len(existing_ids)
        update_count = len(existing_ids)

        project_exists = Project.objects.filter(
            project_code=project_code
        ).exists()

        self.stdout.write("")
        self.stdout.write(f"Project: {project_code} ({'existing' if project_exists else 'new'})")
        self.stdout.write(f"Gallery folders discovered: {stats['folders']}")
        for folder, photos in gallery_scans:
            self.stdout.write(f"  - {folder['name']}: {len(photos)} JPEGs")
        if root_photos:
            self.stdout.write(f"  - General: {len(root_photos)} JPEGs")
        self.stdout.write(f"JPEG files discovered: {len(all_photos)}")
        self.stdout.write(f"New photo records: {new_count}")
        self.stdout.write(f"Existing photo records to update: {update_count}")
        self.stdout.write(f"Unsupported files skipped: {stats['skipped']}")

        if dry_run:
            self.stdout.write(
                self.style.SUCCESS(
                    "Dry run completed. No project, gallery, or photo records were changed."
                )
            )
            return

        with transaction.atomic():
            project, project_created = Project.objects.get_or_create(
                project_code=project_code,
                defaults={"project_name": project_name},
            )

            for folder, photos in gallery_scans:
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
                self.register_photos(photos, gallery, stats)

            if root_photos:
                gallery, _ = Gallery.objects.update_or_create(
                    drive_folder_id=originals["id"],
                    defaults={
                        "project": project,
                        "event": None,
                        "name": "General",
                    },
                )
                self.register_photos(root_photos, gallery, stats)

        self.stdout.write(
            self.style.SUCCESS("\nDrive scan completed successfully.")
        )
        self.stdout.write(
            f"Project {'created' if project_created else 'found'}: {project}"
        )
        self.stdout.write(f"Event galleries scanned: {stats['folders']}")
        self.stdout.write(f"Photos registered: {stats['photos']}")
        self.stdout.write(f"Existing records updated: {stats['updated']}")
        self.stdout.write(f"Unsupported files skipped: {stats['skipped']}")

    def get_file(self, service, file_id):
        return service.files().get(
            fileId=file_id,
            fields="id,name,mimeType,parents",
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
                    "imageMediaMetadata(width,height),parents)"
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

    def collect_folder(self, service, folder_id, relative_dir, photos, stats):
        for item in self.list_children(service, folder_id):
            if item.get("mimeType") == FOLDER_MIME:
                nested_path = posixpath.join(relative_dir, item["name"])
                self.collect_folder(
                    service,
                    item["id"],
                    nested_path,
                    photos,
                    stats,
                )
            elif self.is_jpeg(item):
                photos.append((item, relative_dir))
            else:
                stats["skipped"] += 1

    def register_photos(self, files, gallery, stats):
        for item, relative_dir in files:
            metadata = item.get("imageMediaMetadata", {})
            relative_path = posixpath.join(relative_dir, item["name"])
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
            _, created = Photo.objects.update_or_create(
                drive_file_id=item["id"],
                defaults=defaults,
            )
            if created:
                stats["photos"] += 1
            else:
                stats["updated"] += 1
