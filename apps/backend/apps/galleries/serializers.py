
from django.conf import settings
from rest_framework import serializers

from apps.photos.models import Photo


class PhotoSerializer(serializers.ModelSerializer):
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = Photo
        fields = [
            "id",
            "original_filename",
            "width",
            "height",
            "thumbnail_url",
        ]

    def get_thumbnail_url(self, obj):
        if not obj.thumbnail_path:
            return None

        request = self.context.get("request")

        url = f"{settings.MEDIA_URL}{obj.thumbnail_path}"

        if request:
            return request.build_absolute_uri(url)

        return url
