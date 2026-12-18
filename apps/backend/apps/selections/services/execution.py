
from datetime import timedelta

from django.db import transaction
from django.db.models import F
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.selections.models import (
    SelectionExport,
    SelectionExportItem,
)
from integrations.google_drive.drive_copy import copy_drive_file


CLAIM_TIMEOUT = timedelta(minutes=30)
MAX_ATTEMPTS = 3
MAX_BATCH_SIZE = 50


def execute_selection_export_batch(export_id, batch_size=10):
    if isinstance(batch_size, bool) or not isinstance(batch_size, int):
        raise ValidationError("Batch size must be an integer.")

    if not 1 <= batch_size <= MAX_BATCH_SIZE:
        raise ValidationError("Batch size must be between 1 and 50.")

    now = timezone.now()

    with transaction.atomic():
        try:
            export = (
                SelectionExport.objects
                .select_for_update()
                .get(id=export_id)
            )
        except SelectionExport.DoesNotExist:
            raise ValidationError("Selection export does not exist.")

        if export.status == SelectionExport.Status.COMPLETED:
            return _build_result(export, 0, 0, 0)

        if export.status == SelectionExport.Status.FAILED:
            raise ValidationError(
                "This export has failed. Manual review is required."
            )

        if export.status == SelectionExport.Status.PENDING:
            export.status = SelectionExport.Status.RUNNING
            export.started_at = now
            export.error_message = ""
            export.save(
                update_fields=["status", "started_at", "error_message"]
            )

        stale_items = SelectionExportItem.objects.filter(
            export=export,
            status=SelectionExportItem.Status.RUNNING,
            claimed_at__lt=now - CLAIM_TIMEOUT,
        )

        stale_items.filter(
            attempt_count__lt=MAX_ATTEMPTS,
        ).update(
            status=SelectionExportItem.Status.FAILED,
            claimed_at=None,
            error_message="Previous execution claim expired. Retry available.",
        )

        stale_items.filter(
            attempt_count__gte=MAX_ATTEMPTS,
        ).update(
            status=SelectionExportItem.Status.FAILED,
            claimed_at=None,
            error_message="Execution claim expired after maximum attempts.",
        )

    copied_count = 0
    failed_count = 0
    skipped_count = 0

    # Prevent the same item from being retried within this batch.
    attempted_item_ids = set()

    for _ in range(batch_size):
        with transaction.atomic():
            try:
                export = (
                    SelectionExport.objects
                    .select_for_update()
                    .get(id=export_id)
                )
            except SelectionExport.DoesNotExist:
                raise ValidationError("Selection export does not exist.")

            if export.status in (
                SelectionExport.Status.COMPLETED,
                SelectionExport.Status.FAILED,
            ):
                break

            item_query = SelectionExportItem.objects.filter(
                export=export,
                status__in=[
                    SelectionExportItem.Status.PENDING,
                    SelectionExportItem.Status.FAILED,
                ],
                attempt_count__lt=MAX_ATTEMPTS,
            )

            if attempted_item_ids:
                item_query = item_query.exclude(
                    id__in=attempted_item_ids
                )

            item = (
                item_query
                .select_for_update(skip_locked=True)
                .order_by("id")
                .first()
            )

            if item is None:
                break

            claim_time = timezone.now()

            item.status = SelectionExportItem.Status.RUNNING
            item.claimed_at = claim_time
            item.attempt_count = F("attempt_count") + 1
            item.error_message = ""

            item.save(
                update_fields=[
                    "status",
                    "claimed_at",
                    "attempt_count",
                    "error_message",
                ]
            )

            item.refresh_from_db(fields=["attempt_count"])

            item_id = item.id
            attempted_item_ids.add(item_id)

            source_file_id = item.source_drive_file_id
            source_md5 = item.source_md5
            destination_folder_id = export.destination_folder_id

        try:
            result = copy_drive_file(
                source_file_id=source_file_id,
                destination_folder_id=destination_folder_id,
                expected_md5=source_md5,
                idempotency_key=str(item_id),
            )

            if not result["checksum_verified"]:
                raise RuntimeError(
                    "Drive copy checksum was not verified."
                )

            updated = SelectionExportItem.objects.filter(
                id=item_id,
                status=SelectionExportItem.Status.RUNNING,
                claimed_at=claim_time,
            ).update(
                status=SelectionExportItem.Status.COPIED,
                destination_drive_file_id=result["destination_file_id"],
                destination_md5=result["destination_md5"],
                copied_at=timezone.now(),
                claimed_at=None,
                error_message="",
            )

            if updated:
                copied_count += 1
            else:
                skipped_count += 1

        except Exception as error:
            message = f"{type(error).__name__}: {error}"[:2000]

            updated = SelectionExportItem.objects.filter(
                id=item_id,
                status=SelectionExportItem.Status.RUNNING,
                claimed_at=claim_time,
            ).update(
                status=SelectionExportItem.Status.FAILED,
                claimed_at=None,
                error_message=message,
            )

            if updated:
                failed_count += 1
            else:
                skipped_count += 1

    with transaction.atomic():
        export = (
            SelectionExport.objects
            .select_for_update()
            .get(id=export_id)
        )

        total = export.items.count()

        copied = export.items.filter(
            status=SelectionExportItem.Status.COPIED
        ).count()

        pending = export.items.filter(
            status=SelectionExportItem.Status.PENDING
        ).count()

        running = export.items.filter(
            status=SelectionExportItem.Status.RUNNING
        ).count()

        retryable_failed = export.items.filter(
            status=SelectionExportItem.Status.FAILED,
            attempt_count__lt=MAX_ATTEMPTS,
        ).count()

        exhausted_failed = export.items.filter(
            status=SelectionExportItem.Status.FAILED,
            attempt_count__gte=MAX_ATTEMPTS,
        ).count()

        export.total_photos = total
        export.exported_photos = copied

        if total > 0 and copied == total:
            export.status = SelectionExport.Status.COMPLETED
            export.completed_at = timezone.now()
            export.error_message = ""

        elif (
            pending == 0
            and running == 0
            and retryable_failed == 0
            and exhausted_failed > 0
        ):
            export.status = SelectionExport.Status.FAILED
            export.error_message = (
                f"{exhausted_failed} photo(s) exhausted "
                "the maximum attempt count."
            )

        else:
            export.status = SelectionExport.Status.RUNNING
            export.error_message = ""

        export.save(
            update_fields=[
                "total_photos",
                "exported_photos",
                "status",
                "completed_at",
                "error_message",
            ]
        )

    return _build_result(
        export,
        copied_count,
        failed_count,
        skipped_count,
    )


def _build_result(export, copied_count, failed_count, skipped_count):
    return {
        "export_id": str(export.id),
        "status": export.status,
        "total_photos": export.total_photos,
        "exported_photos": export.exported_photos,
        "copied_this_batch": copied_count,
        "failed_this_batch": failed_count,
        "skipped_this_batch": skipped_count,
        "remaining_photos": export.items.exclude(
            status=SelectionExportItem.Status.COPIED
        ).count(),
    }
