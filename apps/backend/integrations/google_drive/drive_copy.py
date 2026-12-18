
import re

from googleapiclient.errors import HttpError

from integrations.google_drive.authenticate import get_drive_service


FOLDER_MIME_TYPE = "application/vnd.google-apps.folder"
EXPORT_ITEM_PROPERTY = "mm_export_item_id"


def copy_drive_file(
    source_file_id: str,
    destination_folder_id: str,
    expected_md5: str = "",
    idempotency_key: str = "",
) -> dict:
    """
    Copy a Google Drive file and verify its MD5.

    The export item UUID is stored in private Drive appProperties.
    A retry can find and reuse an existing copy instead of
    creating another duplicate.
    """

    if not source_file_id.strip():
        raise ValueError("Source Drive file ID is required.")

    if not destination_folder_id.strip():
        raise ValueError("Destination folder ID is required.")

    if not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", idempotency_key):
        raise ValueError("A valid export item idempotency key is required.")

    service = get_drive_service()

    try:
        source = (
            service.files()
            .get(
                fileId=source_file_id,
                fields="id,name,mimeType,md5Checksum,trashed",
                supportsAllDrives=True,
            )
            .execute()
        )

        if source.get("trashed"):
            raise ValueError("Source file is in the trash.")

        if source.get("mimeType") == FOLDER_MIME_TYPE:
            raise ValueError("Source must be a file, not a folder.")

        source_md5 = source.get("md5Checksum", "")

        if not source_md5:
            raise ValueError("Source file does not have an MD5 checksum.")

        if expected_md5 and source_md5.lower() != expected_md5.lower():
            raise ValueError(
                "Source MD5 does not match registered photo metadata."
            )

        destination = (
            service.files()
            .get(
                fileId=destination_folder_id,
                fields="id,name,mimeType,trashed",
                supportsAllDrives=True,
            )
            .execute()
        )

        if destination.get("trashed"):
            raise ValueError("Destination folder is in the trash.")

        if destination.get("mimeType") != FOLDER_MIME_TYPE:
            raise ValueError("Destination ID is not a Google Drive folder.")

        # Search for a copy created by an earlier attempt.
        query = (
            f"'{destination_folder_id}' in parents "
            f"and appProperties has {{ key='{EXPORT_ITEM_PROPERTY}' "
            f"and value='{idempotency_key}' }} "
            "and trashed = false"
        )

        existing_response = (
            service.files()
            .list(
                q=query,
                pageSize=10,
                fields="files(id,name,mimeType,md5Checksum,parents,appProperties)",
                supportsAllDrives=True,
                includeItemsFromAllDrives=True,
            )
            .execute()
        )

        existing_files = existing_response.get("files", [])

        if len(existing_files) > 1:
            raise RuntimeError(
                "Multiple copies found for the same export item. "
                "Manual investigation is required."
            )

        if existing_files:
            copied_file = existing_files[0]

            if copied_file.get("md5Checksum", "").lower() != source_md5.lower():
                raise RuntimeError(
                    "Existing export copy has an MD5 mismatch."
                )

            if copied_file.get("name") != source["name"]:
                raise RuntimeError(
                    "Existing export copy has an unexpected filename."
                )

            return {
                "source_file_id": source["id"],
                "destination_file_id": copied_file["id"],
                "filename": copied_file["name"],
                "source_md5": source_md5,
                "destination_md5": copied_file["md5Checksum"],
                "checksum_verified": True,
                "destination_folder_id": destination_folder_id,
                "reused_existing": True,
            }

        copied_file = (
            service.files()
            .copy(
                fileId=source_file_id,
                body={
                    "name": source["name"],
                    "parents": [destination_folder_id],
                    "appProperties": {
                        EXPORT_ITEM_PROPERTY: idempotency_key,
                    },
                },
                fields="id,name,mimeType,md5Checksum,parents,appProperties",
                supportsAllDrives=True,
            )
            .execute()
        )

        destination_md5 = copied_file.get("md5Checksum", "")

        if not destination_md5:
            raise RuntimeError(
                "Copied file has no MD5 checksum. "
                "Manual verification is required."
            )

        if source_md5.lower() != destination_md5.lower():
            raise RuntimeError(
                "MD5 mismatch after copy. Investigation is required."
            )

        return {
            "source_file_id": source["id"],
            "destination_file_id": copied_file["id"],
            "filename": copied_file["name"],
            "source_md5": source_md5,
            "destination_md5": destination_md5,
            "checksum_verified": True,
            "destination_folder_id": destination_folder_id,
            "reused_existing": False,
        }

    except HttpError:
        raise
