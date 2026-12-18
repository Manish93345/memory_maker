
import hashlib

from django.utils import timezone
from rest_framework.exceptions import NotFound
from rest_framework.permissions import BasePermission

from apps.selections.models import SelectionSession


class HasSelectionSessionToken(BasePermission):
    def has_permission(self, request, view):
        authorization = request.headers.get("Authorization", "")
        parts = authorization.split()

        if len(parts) != 2 or parts[0].lower() != "bearer":
            raise NotFound("Selection session not found.")

        raw_token = parts[1]

        token_hash = hashlib.sha256(
            raw_token.encode("utf-8")
        ).hexdigest()

        session_id = view.kwargs.get("session_id")

        try:
            session = SelectionSession.objects.get(
                id=session_id,
                access_token_hash=token_hash,
            )
        except (SelectionSession.DoesNotExist, ValueError):
            raise NotFound("Selection session not found.")

        if session.expires_at and session.expires_at <= timezone.now():
            raise NotFound("Selection session not found.")

        view.selection_session = session
        return True
