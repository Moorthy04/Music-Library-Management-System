from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.utils import timezone
from .models import Artist, Album, Song, Favorite, Playlist, PlaylistSong, Notification

User = get_user_model()


class SongSerializer(serializers.ModelSerializer):
    class Meta:
        model = Song
        fields = [
            "id", "title", "duration_ms", "preview_url", "release_date", "album", "artist", "play_count"
        ]


class ArtistSerializer(serializers.ModelSerializer):
    user = serializers.IntegerField(source="user.id", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    songs = SongSerializer(many=True, read_only=True)

    class Meta:
        model = Artist
        fields = ["id", "user", "artist_name", "username", "email", "bio", "image_url", "songs"]


class ArtistCreateSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(write_only=True, required=False, allow_blank=True)
    username = serializers.CharField(write_only=True, required=False, allow_blank=True)
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Artist
        fields = ["artist_name", "bio", "image_url", "email"]

    def create(self, validated_data):
        from django.contrib.auth import get_user_model
        User = get_user_model()

        # Pop optional fields (ignored for creation logic)
        _ = validated_data.pop('password', None)
        _ = validated_data.pop('username', None)  # we don't ask username separately
        email = validated_data.pop('email', '').strip() or None
        # Use the single provided name for BOTH username and artist_name
        raw_name = (validated_data.get('artist_name') or '').strip() or 'artist'
        base_username = raw_name

        username = base_username
        suffix = 1
        while User.objects.filter(username=username).exists():
            suffix += 1
            username = f"{base_username}{suffix}"

        # Create user 
        user = User.objects.create_user(
            username=username,
            email=email,
            role='artist'
        )
        # Retrieve or create Artist
        artist, _created = Artist.objects.get_or_create(user=user)
        # Update artist fields from payload
        for field in ("artist_name", "bio", "image_url"):
            if field in validated_data:
                setattr(artist, field, validated_data[field])
        artist.save()
        return artist
    

class AlbumSerializer(serializers.ModelSerializer):
    artist = ArtistSerializer(read_only=True)
    artist_id = serializers.PrimaryKeyRelatedField(
        queryset=Artist.objects.all(), source="artist", write_only=True, required=False
    )
    songs = SongSerializer(many=True, read_only=True)

    class Meta:
        model = Album
        fields = ["id", "title", "cover_url", "artist", "artist_id", "songs"]

    def get_fields(self):
        fields = super().get_fields()
        user = self.context["request"].user if "request" in self.context else None

        if not user or not user.is_authenticated:
            fields.pop("artist_id", None)
        elif getattr(user, "role", None) == "user":
            fields.pop("artist_id", None)

        return fields


class SongDetailSerializer(serializers.ModelSerializer):
    artist = ArtistSerializer(read_only=True)
    album = AlbumSerializer(read_only=True)

    class Meta:
        model = Song
        fields = [
            "id", "title", "duration_ms", "preview_url", "release_date",
            "album", "artist", "play_count"
        ]


class SongCreateSerializer(serializers.ModelSerializer):
    # Allow admin to pass artist id; for artists this is optional and view will set it
    artist = serializers.PrimaryKeyRelatedField(queryset=Artist.objects.all(), required=False)

    class Meta:
        model = Song
        fields = [
            "id", "title", "duration_ms", "preview_url", "release_date",
            "album", "artist"
        ]
        extra_kwargs = {
            "album": {"required": False, "allow_null": True},
        }

    def validate_release_date(self, value):
        """Disallow future dates for song release_date."""
        if value is not None:
            today = timezone.now().date()
            if value > today:
                raise serializers.ValidationError("Release date cannot be in the future.")
        return value


class FavoriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Favorite
        fields = ["id", "user", "song"]
        read_only_fields = ["user"]


class PlaylistSongSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlaylistSong
        fields = ["id", "song", "order"]


class PlaylistSerializer(serializers.ModelSerializer):
    items = PlaylistSongSerializer(many=True, read_only=True)

    class Meta:
        model = Playlist
        fields = ["id", "name", "created_at", "items"]


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ["id", "title", "message", "created_at", "read"]
