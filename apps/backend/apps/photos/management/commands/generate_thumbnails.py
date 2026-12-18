
from io import BytesIO

from django.core.management.base import BaseCommand, CommandError

from googleapiclient.http import MediaIoBaseDownload
from PIL import Image, ImageOps, UnidentifiedImageError

from apps.projects.models import Project
from apps.photos.models import Photo
from integrations.google_drive.authenticate import (
    get_drive_service,
    get_or_create_drive_folder,
    upload_thumbnail_to_drive,
    update_thumbnail_in_drive,
)


class Command(BaseCommand):
    help = "Generate and upload private WebP thumbnails to Google Drive."

    def add_arguments(self, parser):
        parser.add_argument("--project-code", required=True)
        parser.add_argument(
            "--force",
            action="store_true",
            help="Regenerate existing thumbnails.",
        )

    def handle(self, *args, **options):
        project_code = options["project_code"]
        force = options["force"]

        try:
            project = Project.objects.get(project_code=project_code)
        except Project.DoesNotExist:
            raise CommandError(f"Project not found: {project_code}")

        photos = (
            Photo.objects
            .filter(gallery__project=project)
            .exclude(drive_file_id="")
            .exclude(drive_file_id__isnull=True)
            .select_related("gallery")
            .order_by("original_filename")
        )

        if not force:
            photos = photos.filter(thumbnail_drive_file_id="")

        total = photos.count()

        if total == 0:
            self.stdout.write("No photos require thumbnail generation.")
            return

        self.stdout.write(f"Photos to process: {total}")

        service = get_drive_service()

        # root_folder_id = project.galleries.first().drive_folder_id

        # if not root_folder_id:
        #     raise CommandError(
        #         "Gallery Drive folder ID is missing. "
        #         "Cannot determine the private thumbnail destination."
        #     )

        # thumbnail_root_id = get_or_create_drive_folder(
        #     service,
        #     "_thumbnails",
        #     root_folder_id,
        # )

        generated = 0
        failed = 0
        gallery_thumbnail_folders = {}

        for photo in photos.iterator():
            try:
                request = service.files().get_media(
                    fileId=photo.drive_file_id
                )

                image_bytes = BytesIO()
                downloader = MediaIoBaseDownload(
                    image_bytes,
                    request,
                    chunksize=1024 * 1024,
                )

                done = False
                while not done:
                    _, done = downloader.next_chunk()

                image_bytes.seek(0)

                with Image.open(image_bytes) as original:
                    original = ImageOps.exif_transpose(original)
                    original.thumbnail(
                        (480, 480),
                        Image.Resampling.LANCZOS,
                    )
                    thumbnail = original.convert("RGB")

                    output = BytesIO()
                    thumbnail.save(
                        output,
                        format="WEBP",
                        quality=78,
                        method=6,
                    )

                thumbnail_bytes = output.getvalue()


                gallery_folder_id = photo.gallery.drive_folder_id

                if not gallery_folder_id:
                    raise ValueError(
                        f"Drive folder ID missing for gallery "
                        f"{photo.gallery_id}"
                    )

                if photo.gallery_id not in gallery_thumbnail_folders:
                    thumbnail_root_id = get_or_create_drive_folder(
                        service,
                        "_thumbnails",
                        gallery_folder_id,
                    )

                    thumbnail_folder_id = get_or_create_drive_folder(
                        service,
                        "webp",
                        thumbnail_root_id,
                    )

                    gallery_thumbnail_folders[photo.gallery_id] = (
                        thumbnail_folder_id
                    )

                thumbnail_folder_id = gallery_thumbnail_folders[
                    photo.gallery_id
                ]

                if photo.thumbnail_drive_file_id:
                    uploaded = update_thumbnail_in_drive(
                        service,
                        photo.thumbnail_drive_file_id,
                        thumbnail_bytes,
                    )
                else:
                    uploaded = upload_thumbnail_to_drive(
                        service,
                        thumbnail_bytes,
                        f"{photo.pk}.webp",
                        thumbnail_folder_id,
                    )

                photo.thumbnail_drive_file_id = uploaded["id"]
                photo.save(update_fields=["thumbnail_drive_file_id"])


                generated += 1

                self.stdout.write(
                    self.style.SUCCESS(
                        f"Uploaded: {photo.original_filename}"
                    )
                )

            except (
                UnidentifiedImageError,
                OSError,
                ValueError,
            ) as error:
                failed += 1
                self.stderr.write(
                    f"Image processing failed: "
                    f"{photo.original_filename}: {error}"
                )

            except Exception as error:
                failed += 1
                self.stderr.write(
                    f"Processing failed: "
                    f"{photo.original_filename}: {error}"
                )

        self.stdout.write("")
        self.stdout.write(
            self.style.SUCCESS(
                f"Thumbnail generation completed. "
                f"Uploaded: {generated}, Failed: {failed}"
            )
        )
