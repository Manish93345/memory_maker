
from django.urls import path

from apps.galleries.views import GalleryPhotosView


urlpatterns = [
    path(
        "galleries/<uuid:gallery_id>/photos/",
        GalleryPhotosView.as_view(),
        name="gallery-photos",
    ),
]
