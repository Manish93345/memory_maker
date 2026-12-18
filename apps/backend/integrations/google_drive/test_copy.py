
from datetime import datetime, timezone
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image
from googleapiclient.http import MediaFileUpload

from integrations.google_drive.authenticate import get_drive_service
from integrations.google_drive.drive_copy import copy_drive_file


def main():
    service = get_drive_service()

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    test_folder_name = f"MM_AUTOMATION_TEST_{timestamp}"

    # Create an isolated test folder in Google Drive root.
    folder = service.files().create(
        body={
            "name": test_folder_name,
            "mimeType": "application/vnd.google-apps.folder",
        },
        fields="id,name",
    ).execute()

    folder_id = folder["id"]

    print("Test folder created:", folder["name"])
    print("Test folder ID:", folder_id)

    # Generate a tiny local JPEG test image.
    with TemporaryDirectory() as temp_dir:
        image_path = Path(temp_dir) / "test_source.jpg"

        image = Image.new("RGB", (64, 64), color=(220, 180, 120))
        image.save(image_path, format="JPEG", quality=90)

        # Upload the test image into the isolated folder.
        uploaded = service.files().create(
            body={
                "name": "test_source.jpg",
                "parents": [folder_id],
            },
            media_body=MediaFileUpload(
                str(image_path),
                mimetype="image/jpeg",
                resumable=True,
            ),
            fields="id,name,md5Checksum",
        ).execute()

        source_id = uploaded["id"]
        source_md5 = uploaded["md5Checksum"]

        print("Test source uploaded:", uploaded["name"])

        # Copy the test image into the same isolated folder.
        
        idempotency_key = f"test-{timestamp}"

        # First request: should create a new copy.
        result = copy_drive_file(
            source_file_id=source_id,
            destination_folder_id=folder_id,
            expected_md5=source_md5,
            idempotency_key=idempotency_key,
        )

        print("\nFIRST COPY RESULT")
        print("Destination ID:", result["destination_file_id"])
        print("Checksum verified:", result["checksum_verified"])
        print("Reused existing:", result["reused_existing"])

        if result["reused_existing"]:
            raise RuntimeError("First request unexpectedly reused an existing copy.")

        # Second request: should reuse the same copy.
        retry_result = copy_drive_file(
            source_file_id=source_id,
            destination_folder_id=folder_id,
            expected_md5=source_md5,
            idempotency_key=idempotency_key,
        )

        print("\nRETRY RESULT")
        print("Destination ID:", retry_result["destination_file_id"])
        print("Checksum verified:", retry_result["checksum_verified"])
        print("Reused existing:", retry_result["reused_existing"])

        if retry_result["destination_file_id"] != result["destination_file_id"]:
            raise RuntimeError("Retry created a different destination file.")

        if not retry_result["reused_existing"]:
            raise RuntimeError("Retry did not reuse the existing copy.")

        if not retry_result["checksum_verified"]:
            raise RuntimeError("Retry checksum verification failed.")

        print("\nIDEMPOTENCY TEST PASSED.")


        if not result["checksum_verified"]:
            raise RuntimeError("Test copy verification failed.")

        print("\nGoogle Drive copy test PASSED.")
        print("Test folder retained for manual inspection.")


if __name__ == "__main__":
    main()
