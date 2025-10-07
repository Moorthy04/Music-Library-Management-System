from rest_framework.permissions import BasePermission, SAFE_METHODS

class IsAdminOrReadOnly(BasePermission):
    """
    Admin can do anything, others can only read.
    """
    def has_permission(self, request, view):
        if request.user.is_authenticated and request.user.role == "admin":
            return True
        return request.method in SAFE_METHODS


class IsArtistOwnerOrReadOnly(BasePermission):
    """
    Artist can manage only their own songs/albums.
    Admin can manage everything.
    Users can only read.
    """
    def has_permission(self, request, view):
        if request.user.is_authenticated and request.user.role in ["admin", "artist"]:
            return True
        return request.method in SAFE_METHODS

    def has_object_permission(self, request, view, obj):
        # Allow read-only access to anyone
        if request.method in SAFE_METHODS:
            return True

        # Guard against AnonymousUser lacking a 'role' attribute
        role = getattr(request.user, "role", None)
        if role == "admin":
            return True

        if role == "artist":
            if hasattr(obj, "artist"):
                return obj.artist.user == request.user
            if hasattr(obj, "user"):
                return obj.user == request.user
        return False
