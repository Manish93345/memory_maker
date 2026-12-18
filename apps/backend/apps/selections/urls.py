
from django.urls import path

from apps.selections.views import (
    SelectionSessionCreateView,
    SelectionSessionDetailView,
    SelectionPhotosView,
    SelectionPhotoDeleteView,
    SelectionSubmitView,
    SelectionExportPrepareView,
    SelectionExportExecutionView,
    SelectionExportStatusView,
    SelectionPhotoThumbnailView,
)

urlpatterns = [
    path(
        "selections/",
        SelectionSessionCreateView.as_view(),
        name="selection-create",
    ),
    path(
        "selections/<uuid:session_id>/",
        SelectionSessionDetailView.as_view(),
        name="selection-detail",
    ),
    path(
        "selections/<uuid:session_id>/photos/",
        SelectionPhotosView.as_view(),
        name="selection-photos",
    ),
    path(
        "selections/<uuid:session_id>/photos/<uuid:photo_id>/",
        SelectionPhotoDeleteView.as_view(),
        name="selection-photo-delete",
    ),
    path(
        "selections/<uuid:session_id>/submit/",
        SelectionSubmitView.as_view(),
        name="selection-submit",
    ),
    path(
        "selections/<uuid:session_id>/export/",
        SelectionExportPrepareView.as_view(),
        name="selection-export-prepare",
    ),
    path(
        "selections/exports/<uuid:export_id>/execute/",
        SelectionExportExecutionView.as_view(),
        name="selection-export-execute",
    ),
    path(
        "selections/exports/<uuid:export_id>/",
        SelectionExportStatusView.as_view(),
        name="selection-export-status",
    ),
    path(
        "selections/<uuid:session_id>/photos/<uuid:photo_id>/thumbnail/",
        SelectionPhotoThumbnailView.as_view(),
        name="selection-photo-thumbnail",
    ),
]
