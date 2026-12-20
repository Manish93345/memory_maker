from django.db.models import Count, Q
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.photos.models import Gallery
from apps.selections.models import SelectionSession

class OwnerGalleryListView(APIView):
    permission_classes = [IsAdminUser]
    def get(self, request):
        rows = Gallery.objects.select_related("project").annotate(
            photo_count=Count("photos", distinct=True),
            selectable_photo_count=Count("photos", filter=Q(photos__thumbnail_drive_file_id__gt=""), distinct=True),
        ).order_by("-created_at")
        return Response([{"id":str(g.id),"name":g.name,"project_code":g.project.project_code,"photo_count":g.photo_count,"selectable_photo_count":g.selectable_photo_count} for g in rows])

class OwnerSelectionSessionListView(APIView):
    permission_classes = [IsAdminUser]
    def get(self, request):
        rows = SelectionSession.objects.select_related("gallery","gallery__project","export").prefetch_related("selected_photos").order_by("-created_at")[:100]
        data=[]
        for s in rows:
            export=getattr(s,"export",None)
            data.append({"session_id":str(s.id),"gallery_name":s.gallery.name,"project_code":s.gallery.project.project_code,"selection_limit":s.selection_limit,"selected_count":len(s.selected_photos.all()),"status":s.status,"expires_at":s.expires_at,"created_at":s.created_at,"export":({"export_id":str(export.id),"status":export.status,"total_photos":export.total_photos,"exported_photos":export.exported_photos} if export else None)})
        return Response(data)
