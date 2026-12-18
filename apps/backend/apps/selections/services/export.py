
import os

from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.selections.models import (
    SelectionSession,
    SelectionExport,
    SelectionExportItem,
)


def prepare_selection_export(session_id):
    destination_folder_id = os.environ.get(
        "MEMORY_MAKER_SELECTED_PHOTOS_FOLDER_ID",
        "",
    ).strip()

    if not destination_folder_id:
        raise ValidationError(
            "The selected photos destination folder is not configured."
        )

    with transaction.atomic():
        try:
            session = (
                SelectionSession.objects
                .select_for_update()
                .get(id=session_id)
            )
        except SelectionSession.DoesNotExist:
            raise ValidationError("Selection session does not exist.")

        if session.status != SelectionSession.Status.SUBMITTED:
            raise ValidationError(
                "Only submitted selection sessions can be exported."
            )

        existing_export = (
            SelectionExport.objects
            .filter(session=session)
            .first()
        )

        if existing_export:
            return existing_export, False

        selected_entries = list(
            session.selected_photos
            .select_related("photo")
            .order_by("selected_at", "id")
        )

        if not selected_entries:
            raise ValidationError(
                "Cannot export a selection with no selected photos."
            )

        missing_drive_ids = [
            entry.photo.original_filename
            for entry in selected_entries
            if not entry.photo.drive_file_id
        ]

        if missing_drive_ids:
            raise ValidationError({
                "detail": (
                    "Some selected photos do not have Google Drive file IDs."
                ),
                "photos": missing_drive_ids,
            })

        export = SelectionExport.objects.create(
            session=session,
            destination_folder_id=destination_folder_id,
            status=SelectionExport.Status.PENDING,
            total_photos=len(selected_entries),
        )

        export_items = [
            SelectionExportItem(
                export=export,
                photo=entry.photo,
                source_drive_file_id=entry.photo.drive_file_id,
                source_md5=entry.photo.drive_md5,
                status=SelectionExportItem.Status.PENDING,
            )
            for entry in selected_entries
        ]

        SelectionExportItem.objects.bulk_create(export_items)

        return export, True
