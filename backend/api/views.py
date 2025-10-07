from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from rest_framework.exceptions import PermissionDenied
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from .models import Artist, Album, Song, Favorite, Playlist, PlaylistSong, Notification
from .serializers import (
    ArtistSerializer, ArtistCreateSerializer,
    AlbumSerializer,
    SongSerializer, SongDetailSerializer, SongCreateSerializer,
    FavoriteSerializer, PlaylistSerializer, PlaylistSongSerializer, NotificationSerializer,
)
from .permissions import IsAdminOrReadOnly, IsArtistOwnerOrReadOnly

class ArtistViewSet(viewsets.ModelViewSet):
    queryset = Artist.objects.filter(user__role='artist')
    serializer_class = ArtistSerializer
    permission_classes = [IsAuthenticatedOrReadOnly, IsArtistOwnerOrReadOnly]

    def get_serializer_class(self):
        if self.action == 'create':
            return ArtistCreateSerializer
        return ArtistSerializer
    
    def perform_create(self, serializer):
        serializer.save()

    @action(detail=True, methods=['post'])
    def remove_access(self, request, pk=None):
        """Admin-only: revoke artist access.
        This will demote the linked user to 'user' and delete the Artist profile,
        which cascade-deletes albums and songs.
        """
        user = request.user
        if getattr(user, "role", None) != "admin":
            raise PermissionDenied("Only admin can perform this action.")
        artist = self.get_object()
        reason = (request.data.get('reason') or '').strip()
        # Notify the user
        Notification.objects.create(
            user=artist.user,
            title="Artist access removed",
            message=f"Your artist access has been revoked by admin. Your artist profile and related content were removed.{f' Reason: {reason}' if reason else ''}"
        )
        artist.delete()
        return Response({"removed": True})



class AlbumViewSet(viewsets.ModelViewSet):
    queryset = Album.objects.all()
    serializer_class = AlbumSerializer
    permission_classes = [IsArtistOwnerOrReadOnly]

    def perform_create(self, serializer):
        user = self.request.user
        if getattr(user, "role", None) == "artist":
            serializer.save(artist=user.artist_profile)
        elif getattr(user, "role", None) == "admin":
            serializer.save()
        else:
            raise PermissionDenied("Only artists or admins can create albums.")

    def perform_update(self, serializer):
        user = self.request.user
        if getattr(user, "role", None) == "artist":
            serializer.save(artist=user.artist_profile)
        else:
            serializer.save()

    @action(detail=True, methods=['post'])
    def admin_delete(self, request, pk=None):
        user = request.user
        if getattr(user, "role", None) != "admin":
            raise PermissionDenied("Only admin can perform this action.")
        reason = (request.data.get('reason') or '').strip()
        album = self.get_object()
        Notification.objects.create(
            user=album.artist.user,
            title="Album deleted",
            message=f"Your album '{album.title}' was deleted by admin. Reason: {reason or 'No reason provided.'}"
        )
        album.delete()
        return Response({"deleted": True})
    



class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).order_by('-created_at')

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        Notification.objects.filter(user=request.user, read=False).update(read=True)
        return Response({"marked": "all"})


class FavoriteViewSet(viewsets.ModelViewSet):
    queryset = Favorite.objects.all()
    serializer_class = FavoriteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Favorite.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class PlaylistViewSet(viewsets.ModelViewSet):
    queryset = Playlist.objects.all()
    serializer_class = PlaylistSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Playlist.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def add_song(self, request, pk=None):
        playlist = self.get_object()
        song_id = request.data.get('song')
        order = request.data.get('order', 0)
        if not song_id:
            return Response({"detail": "song is required"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            song = Song.objects.get(pk=song_id)
        except Song.DoesNotExist:
            return Response({"detail": "song not found"}, status=status.HTTP_404_NOT_FOUND)
        item, created = PlaylistSong.objects.get_or_create(playlist=playlist, song=song, defaults={"order": order})
        if not created:
            item.order = order
            item.save(update_fields=["order"])
        return Response(PlaylistSongSerializer(item).data)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def remove_song(self, request, pk=None):
        playlist = self.get_object()
        song_id = request.data.get('song')
        if not song_id:
            return Response({"detail": "song is required"}, status=status.HTTP_400_BAD_REQUEST)
        PlaylistSong.objects.filter(playlist=playlist, song_id=song_id).delete()
        return Response({"removed": True})


class SongViewSet(viewsets.ModelViewSet):
    queryset = Song.objects.all()
    serializer_class = SongDetailSerializer
    permission_classes = [IsArtistOwnerOrReadOnly]

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return SongCreateSerializer
        return SongDetailSerializer

    def perform_create(self, serializer):
        user = self.request.user
        if getattr(user, "role", None) == "artist":
            serializer.save(artist=user.artist_profile)
        elif getattr(user, "role", None) == "admin":
            serializer.save()
        else:
            raise PermissionDenied("Only artists or admins can create songs.")

    def perform_update(self, serializer):
        user = self.request.user
        if getattr(user, "role", None) == "artist":
            serializer.save(artist=user.artist_profile)
        else:
            serializer.save()

    @action(detail=True, methods=['post'])
    def admin_delete(self, request, pk=None):
        user = request.user
        if getattr(user, "role", None) != "admin":
            raise PermissionDenied("Only admin can perform this action.")
        reason = (request.data.get('reason') or '').strip()
        song = self.get_object()
        Notification.objects.create(
            user=song.artist.user,
            title="Song deleted",
            message=f"Your song '{song.title}' was deleted by admin. Reason: {reason or 'No reason provided.'}"
        )
        song.delete()
        return Response({"deleted": True})
    queryset = Song.objects.all()
    serializer_class = SongDetailSerializer
    permission_classes = [IsArtistOwnerOrReadOnly]

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return SongCreateSerializer
        return SongDetailSerializer

    def perform_create(self, serializer):
        user = self.request.user
        if getattr(user, "role", None) == "artist":
            serializer.save(artist=user.artist_profile)
        elif getattr(user, "role", None) == "admin":
            serializer.save()
        else:
            raise PermissionDenied("Only artists or admins can create songs.")

    def perform_update(self, serializer):
        user = self.request.user
        if getattr(user, "role", None) == "artist":
            serializer.save(artist=user.artist_profile)
        else:
            serializer.save()
