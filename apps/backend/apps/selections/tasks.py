
from celery import shared_task

from apps.selections.models import SelectionExport
from apps.selections.services.execution import (
    execute_selection_export_batch,
)


@shared_task(
    bind=True,
    name="apps.selections.process_selection_export",
)
def process_selection_export(self, export_id, batch_size=10):
    while True:
        result = execute_selection_export_batch(
            export_id=export_id,
            batch_size=batch_size,
        )

        if result["status"] in (
            SelectionExport.Status.COMPLETED,
            SelectionExport.Status.FAILED,
        ):
            return result

        if result["remaining_photos"] == 0:
            return result

        # Schedule failed items for a separate execution.
        # This prevents immediate repeated attempts in the same task.
        if result["failed_this_batch"] > 0:
            process_selection_export.apply_async(
                args=[export_id, batch_size],
                countdown=30,
            )

            return {
                **result,
                "retry_scheduled": True,
            }

        # Another worker may currently own the remaining items.
        if (
            result["copied_this_batch"] == 0
            and result["skipped_this_batch"] == 0
        ):
            return result
