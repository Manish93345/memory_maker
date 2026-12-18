- start backend from docker 
    - `docker compose -f apps/backend/docker-compose.yml up -d redis web`
    - `docker compose -f apps/backend/docker-compose.yml ps`
- start frontend  
    - `cd "D:\Study\LISA_PROJECT\Memory Maker\apps\frontend"`
    - `npm run dev`
- run this from project root
@'
from rest_framework.test import APIClient

client = APIClient()
user = __import__("django.contrib.auth", fromlist=["get_user_model"]).get_user_model().objects.get(username="Lisa")
client.force_authenticate(user=user)

response = client.post(
    "/api/selections/",
    {
        "gallery_id": "5e31e95d-f3f6-47c0-85e5-805d5cfdec19",
        "selection_limit": 1,
    },
    format="json",
)

print("HTTP STATUS:", response.status_code)
print("RESPONSE:", response.data)
'@ | docker compose -f apps/backend/docker-compose.yml run --rm -T web python manage.py shell