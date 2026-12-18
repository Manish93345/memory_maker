from integrations.google_drive.authenticate import get_drive_service

service = get_drive_service()

project_id = "1ktqCp6DrkkXs5JgMur6IGCuznv2k-9sW"

response = service.files().list(
    q=f"'{project_id}' in parents and "
      "mimeType='application/vnd.google-apps.folder' "
      "and trashed=false",
    pageSize=100,
    fields="files(id,name,mimeType,parents)"
).execute()

folders = response.get("files", [])

print("\nPROJECT FOLDERS:")
for folder in folders:
    print(f"{folder['name']} | {folder['id']}")

print("\nDESTINATION MATCH:")
matches = [
    folder for folder in folders
    if folder["name"] == "02_SELECTED_PHOTOS"
]

if matches:
    for folder in matches:
        print("Folder ID:", folder["id"])
else:
    print("02_SELECTED_PHOTOS folder not found.")
