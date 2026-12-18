
from django.utils import timezone
from rest_framework import serializers

from apps.photos.models import Gallery, Photo
from apps.selections.models import SelectionSession
from django.urls import reverse


class SelectionSessionCreateSerializer(serializers.Serializer):
    gallery_id = serializers.PrimaryKeyRelatedField(
        source="gallery",
        queryset=Gallery.objects.all(),
    )
    selection_limit = serializers.IntegerField(
        min_value=1,
        max_value=10000,
        default=250,
    )
    expires_at = serializers.DateTimeField(
        required=False,
        allow_null=True,
    )

    def validate_expires_at(self, value):
        if value is not None and value <= timezone.now():
            raise serializers.ValidationError(
                "Expiry must be in the future."
            )
        return value

    def create(self, validated_data):
        return SelectionSession.objects.create(**validated_data)


class PhotoSelectionInputSerializer(serializers.Serializer):
    photo_id = serializers.UUIDField()


class SelectionGalleryPhotoSerializer(serializers.ModelSerializer):
    thumbnail_url = serializers.SerializerMethodField()
    is_selected = serializers.SerializerMethodField()

    class Meta:
        model = Photo
        fields = [
            "id",
            "original_filename",
            "width",
            "height",
            "thumbnail_url",
            "is_selected",
        ]

    def get_thumbnail_url(self, obj):
        session_id = self.context.get("session_id")

        if not obj.thumbnail_drive_file_id or not session_id:
            return None

        return reverse(
            "selection-photo-thumbnail",
            kwargs={
                "session_id": session_id,
                "photo_id": obj.id,
            },
        )

    def get_is_selected(self, obj):
        selected_ids = self.context.get("selected_photo_ids", set())
        return obj.id in selected_ids
