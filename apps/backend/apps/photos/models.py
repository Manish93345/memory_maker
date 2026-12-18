
import uuid

from django.db import models


class Gallery(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    drive_folder_id = models.CharField(
        max_length=255,
        unique=True,
        null=True,
        blank=True,
    )

    project = models.ForeignKey(
        "projects.Project",
        on_delete=models.CASCADE,
        related_name="galleries",
    )

    event = models.ForeignKey(
        "projects.Event",
        on_delete=models.CASCADE,
        related_name="galleries",
        null=True,
        blank=True,
    )

    name = models.CharField(max_length=150)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Photo(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    gallery = models.ForeignKey(
        Gallery,
        on_delete=models.CASCADE,
        related_name="photos",
    )

    original_filename = models.CharField(max_length=255)
    relative_path = models.CharField(max_length=1000)

    mime_type = models.CharField(max_length=100, default="image/jpeg")
    file_size = models.PositiveBigIntegerField()
    sha256 = models.CharField(max_length=64, blank=True, default="")

    drive_md5 = models.CharField(max_length=32, blank=True, default="")

    thumbnail_path = models.CharField(
        max_length=500,
        blank=True,
        default="",
    )

    thumbnail_drive_file_id = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )

    width = models.PositiveIntegerField(null=True, blank=True)
    height = models.PositiveIntegerField(null=True, blank=True)

    drive_file_id = models.CharField(
        max_length=255,
        unique=True,
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["gallery", "relative_path"],
                name="unique_photo_path_per_gallery",
            )
        ]
        indexes = [
            models.Index(fields=["gallery", "original_filename"]),
            models.Index(fields=["sha256"]),
        ]

    def __str__(self):
        return self.original_filename
