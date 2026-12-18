
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated

from apps.photos.models import Photo
from apps.galleries.serializers import PhotoSerializer


class GalleryPhotosView(ListAPIView):
    serializer_class = PhotoSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Photo.objects
            .filter(
                gallery_id=self.kwargs["gallery_id"],
                thumbnail_path__gt="",
            )
            .order_by("original_filename")
        )
