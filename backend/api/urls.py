from rest_framework.routers import DefaultRouter
from .views import ArtistViewSet, AlbumViewSet, SongViewSet, FavoriteViewSet, PlaylistViewSet, NotificationViewSet
from django.urls import path, include

router = DefaultRouter()
router.register(r"artists", ArtistViewSet, basename="artist")
router.register(r"albums", AlbumViewSet, basename="album")
router.register(r"songs", SongViewSet, basename="song")
router.register(r"favorites", FavoriteViewSet, basename="favorite")
router.register(r"playlists", PlaylistViewSet, basename="playlist")
router.register(r"notifications", NotificationViewSet, basename="notification")

urlpatterns = [
    path("", include(router.urls)),
]
