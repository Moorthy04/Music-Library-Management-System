from django.db import models
from django.conf import settings

User = settings.AUTH_USER_MODEL

class Artist(models.Model):
    def delete(self, *args, **kwargs):
        # When removing artist access, keep the underlying user account
        # and demote their role back to 'user'. Related albums/songs will
        # be cascade-deleted due to FK on_delete=CASCADE.
        user = self.user
        # Demote role before deleting the Artist profile
        try:
            if getattr(user, 'role', None) != 'user':
                user.role = 'user'
                user.save(update_fields=['role'])
        except Exception:
            # Even if role update fails, attempt to proceed with artist deletion
            pass
        super().delete(*args, **kwargs)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="artist_profile")
    artist_name = models.CharField(max_length=255, unique=False)
    bio = models.TextField(blank=True, null=True)
    image_url = models.URLField(blank=True, null=True)

    def __str__(self):
        return self.artist_name


class Album(models.Model):
    title = models.CharField(max_length=255)
    cover_url = models.URLField(blank=True, null=True)
    artist = models.ForeignKey(Artist, on_delete=models.CASCADE, related_name="albums")

    def __str__(self):
        return self.title


class Song(models.Model):
    title = models.CharField(max_length=255)
    duration_ms = models.IntegerField(blank=True, null=True)
    preview_url = models.URLField(blank=True, null=True)
    release_date = models.DateField(blank=True, null=True) 
    album = models.ForeignKey(Album, on_delete=models.CASCADE, related_name="songs", null=True, blank=True)
    artist = models.ForeignKey(Artist, on_delete=models.CASCADE, related_name="songs")
    play_count = models.IntegerField(default=0)

    def __str__(self):
        return f"{self.title} ({self.artist.user.username})"


class Favorite(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="favorites")
    song = models.ForeignKey(Song, on_delete=models.CASCADE, related_name="favorited_by")

    class Meta:
        unique_together = ("user", "song")


class Playlist(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="playlists")
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.user})"


class PlaylistSong(models.Model):
    playlist = models.ForeignKey(Playlist, on_delete=models.CASCADE, related_name="items")
    song = models.ForeignKey(Song, on_delete=models.CASCADE)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        unique_together = ("playlist", "song")
        ordering = ("order", "id")


class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="notifications")
    title = models.CharField(max_length=255)
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    read = models.BooleanField(default=False)

    def __str__(self):
        return f"Notification to {self.user}: {self.title}"
