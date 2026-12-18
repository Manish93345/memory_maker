
import json
import os
from pathlib import Path

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.http import MediaInMemoryUpload


# Private Google Drive credentials
SECRETS_DIR = Path(
    os.environ.get(
        "MEMORY_MAKER_GOOGLE_SECRETS_DIR",
        r"D:\MemoryMakerSecrets",
    )
)

CLIENT_SECRET_FILE = Path(
    os.environ.get(
        "MEMORY_MAKER_GOOGLE_CLIENT_SECRET_FILE",
        str(SECRETS_DIR / "client_secret.json"),
    )
)

TOKEN_FILE = Path(
    os.environ.get(
        "MEMORY_MAKER_GOOGLE_TOKEN_FILE",
        str(SECRETS_DIR / "token.json"),
    )
)

# Full Google Drive access for copying selected photos
SCOPES = ["https://www.googleapis.com/auth/drive"]



def get_drive_service():
    credentials = None
    token_changed = False

    if TOKEN_FILE.exists():
        credentials = Credentials.from_authorized_user_file(
            str(TOKEN_FILE),
            SCOPES,
        )

    if credentials and credentials.expired and credentials.refresh_token:
        credentials.refresh(Request())
        token_changed = True

    if not credentials or not credentials.valid:
        headless = (
            os.environ.get("MEMORY_MAKER_GOOGLE_HEADLESS", "").lower()
            == "true"
        )

        if headless:
            raise RuntimeError(
                "Google Drive credentials are unavailable or invalid. "
                "Refresh the OAuth token from the host environment."
            )

        if not CLIENT_SECRET_FILE.exists():
            raise FileNotFoundError(
                f"OAuth client file not found: {CLIENT_SECRET_FILE}"
            )

        flow = InstalledAppFlow.from_client_secrets_file(
            str(CLIENT_SECRET_FILE),
            SCOPES,
        )

        credentials = flow.run_local_server(
            host="localhost",
            port=0,
            access_type="offline",
            prompt="consent",
        )
        token_changed = True

    if token_changed:
        TOKEN_FILE.parent.mkdir(parents=True, exist_ok=True)
        TOKEN_FILE.write_text(
            credentials.to_json(),
            encoding="utf-8",
        )

    return build("drive", "v3", credentials=credentials)




def find_memory_maker_folder(service):
    response = service.files().list(
        q=(
            "name = 'MEMORY_MAKER' "
            "and mimeType = 'application/vnd.google-apps.folder' "
            "and trashed = false"
        ),
        pageSize=100,
        fields="files(id, name, mimeType, parents)",
    ).execute()

    folders = response.get("files", [])

    if not folders:
        print("MEMORY_MAKER folder not found.")
        return

    print(f"Matching folders found: {len(folders)}")

    for folder in folders:
        print(f"Folder: {folder['name']}")
        print(f"ID: {folder['id']}")
        print("-" * 40)



def list_memory_maker_contents(service, folder_id):
    response = service.files().list(
        q=f"'{folder_id}' in parents and trashed = false",
        pageSize=100,
        orderBy="folder,name",
        fields="nextPageToken, files(id, name, mimeType, parents)",
    ).execute()

    items = response.get("files", [])

    if not items:
        print("MEMORY_MAKER folder is empty.")
        return

    print(f"\nItems inside MEMORY_MAKER: {len(items)}\n")

    for item in items:
        item_type = (
            "Folder"
            if item["mimeType"] == "application/vnd.google-apps.folder"
            else "File"
        )

        print(f"{item_type}: {item['name']}")
        print(f"ID: {item['id']}")
        print("-" * 40)




if __name__ == "__main__":
    try:
        drive = get_drive_service()

        folder_id = "1ktqCp6DrkkXs5JgMur6IGCuznv2k-9sW"
        list_memory_maker_contents(drive, folder_id)

    except Exception as error:
        print(f"Google Drive connection failed: {error}")
        raise


def get_or_create_drive_folder(service, folder_name, parent_folder_id):
    escaped_name = (
        folder_name
        .replace("\\", "\\\\")
        .replace("'", "\\'")
    )

    response = service.files().list(
        q=(
            f"name = '{escaped_name}' "
            "and mimeType = 'application/vnd.google-apps.folder' "
            f"and '{parent_folder_id}' in parents "
            "and trashed = false"
        ),
        pageSize=100,
        fields="files(id, name)",
    ).execute()

    folders = response.get("files", [])

    if folders:
        return folders[0]["id"]

    folder_metadata = {
        "name": folder_name,
        "mimeType": "application/vnd.google-apps.folder",
        "parents": [parent_folder_id],
    }

    folder = service.files().create(
        body=folder_metadata,
        fields="id",
    ).execute()

    return folder["id"]



def upload_thumbnail_to_drive(
    service,
    thumbnail_bytes,
    filename,
    parent_folder_id,
):
    escaped_name = (
        filename.replace("\\", "\\\\").replace("'", "\\'")
    )

    response = service.files().list(
        q=(
            f"name = '{escaped_name}' "
            f"and '{parent_folder_id}' in parents "
            "and trashed = false"
        ),
        pageSize=100,
        fields="files(id, name)",
    ).execute()

    existing_files = response.get("files", [])

    media = MediaInMemoryUpload(
        thumbnail_bytes,
        mimetype="image/webp",
        resumable=False,
    )

    if existing_files:
        return service.files().update(
            fileId=existing_files[0]["id"],
            media_body=media,
            fields="id, name, mimeType, size",
        ).execute()

    return service.files().create(
        body={
            "name": filename,
            "mimeType": "image/webp",
            "parents": [parent_folder_id],
        },
        media_body=media,
        fields="id, name, mimeType, size",
    ).execute()



def update_thumbnail_in_drive(service, file_id, thumbnail_bytes):
    media = MediaInMemoryUpload(
        thumbnail_bytes,
        mimetype="image/webp",
        resumable=False,
    )

    return service.files().update(
        fileId=file_id,
        media_body=media,
        fields="id, name, mimeType, size",
    ).execute()
