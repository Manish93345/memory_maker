
import uuid

from django.db import models


class SelectionSession(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SUBMITTED = "submitted", "Submitted"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    gallery = models.ForeignKey(
        "photos.Gallery",
        on_delete=models.CASCADE,
        related_name="selection_sessions",
    )

    selection_limit = models.PositiveIntegerField(default=250)

    access_token_hash = models.CharField(
        max_length=64,
        unique=True,
    )

    expires_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    submitted_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Selection for {self.gallery.name}"


class SelectedPhoto(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    session = models.ForeignKey(
        SelectionSession,
        on_delete=models.CASCADE,
        related_name="selected_photos",
    )

    photo = models.ForeignKey(
        "photos.Photo",
        on_delete=models.CASCADE,
        related_name="selection_entries",
    )

    selected_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["session", "photo"],
                name="unique_photo_per_selection_session",
            ),
        ]

    def __str__(self):
        return f"{self.photo.original_filename} - {self.session_id}"




class SelectionExport(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        RUNNING = "running", "Running"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    session = models.OneToOneField(
        SelectionSession,
        on_delete=models.PROTECT,
        related_name="export",
    )

    destination_folder_id = models.CharField(max_length=255)

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    total_photos = models.PositiveIntegerField(default=0)
    exported_photos = models.PositiveIntegerField(default=0)

    error_message = models.TextField(blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Export for {self.session_id} ({self.status})"


class SelectionExportItem(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        RUNNING = "running", "Running"
        COPIED = "copied", "Copied"
        FAILED = "failed", "Failed"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )

    export = models.ForeignKey(
        SelectionExport,
        on_delete=models.CASCADE,
        related_name="items",
    )

    photo = models.ForeignKey(
        "photos.Photo",
        on_delete=models.PROTECT,
        related_name="export_items",
    )

    source_drive_file_id = models.CharField(max_length=255)
    destination_drive_file_id = models.CharField(
        max_length=255,
        blank=True,
        default="",
    )

    source_md5 = models.CharField(max_length=32, blank=True, default="")
    destination_md5 = models.CharField(max_length=32, blank=True, default="")

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    attempt_count = models.PositiveIntegerField(default=0)
    claimed_at = models.DateTimeField(
        null=True,
        blank=True,
    )
    error_message = models.TextField(blank=True, default="")

    copied_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["export", "photo"],
                name="unique_photo_per_selection_export",
            )
        ]

    def __str__(self):
        return f"{self.photo.original_filename} - {self.status}"

