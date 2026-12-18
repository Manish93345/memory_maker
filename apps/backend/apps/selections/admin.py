
from django.contrib import admin

from apps.selections.models import (
    SelectionSession,
    SelectedPhoto,
    SelectionExport,
    SelectionExportItem,
)


class SelectedPhotoInline(admin.TabularInline):
    model = SelectedPhoto
    extra = 0
    readonly_fields = ("selected_at",)


@admin.register(SelectionSession)
class SelectionSessionAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "gallery",
        "selection_limit",
        "status",
        "expires_at",
        "created_at",
    )

    list_filter = ("status", "created_at")
    search_fields = ("id", "gallery__name")
    readonly_fields = (
        "id",
        "access_token_hash",
        "created_at",
        "submitted_at",
    )

    inlines = [SelectedPhotoInline]


@admin.register(SelectedPhoto)
class SelectedPhotoAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "session",
        "photo",
        "selected_at",
    )

    search_fields = (
        "session__id",
        "photo__original_filename",
    )

    readonly_fields = ("id", "selected_at")


class SelectionExportItemInline(admin.TabularInline):
    model = SelectionExportItem
    extra = 0
    can_delete = False
    readonly_fields = (
        "photo",
        "source_drive_file_id",
        "destination_drive_file_id",
        "source_md5",
        "destination_md5",
        "status",
        "attempt_count",
        "error_message",
        "copied_at",
    )


@admin.register(SelectionExport)
class SelectionExportAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "session",
        "status",
        "total_photos",
        "exported_photos",
        "created_at",
        "completed_at",
    )

    list_filter = ("status", "created_at")
    search_fields = ("id", "session__id", "session__gallery__name")

    readonly_fields = (
        "id",
        "session",
        "destination_folder_id",
        "status",
        "total_photos",
        "exported_photos",
        "error_message",
        "created_at",
        "started_at",
        "completed_at",
    )

    inlines = [SelectionExportItemInline]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(SelectionExportItem)
class SelectionExportItemAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "export",
        "photo",
        "status",
        "attempt_count",
        "copied_at",
    )

    list_filter = ("status",)
    search_fields = (
        "photo__original_filename",
        "source_drive_file_id",
        "destination_drive_file_id",
    )

    readonly_fields = (
        "id",
        "export",
        "photo",
        "source_drive_file_id",
        "destination_drive_file_id",
        "source_md5",
        "destination_md5",
        "status",
        "attempt_count",
        "error_message",
        "copied_at",
    )

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
