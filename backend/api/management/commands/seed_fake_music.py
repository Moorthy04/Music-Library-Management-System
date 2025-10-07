from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from api.models import Artist, Album, Song
from faker import Faker
import random
from datetime import datetime, timedelta
from django.db import IntegrityError, transaction

User = get_user_model()

class Command(BaseCommand):
    help = (
        "Seed the database with fake artists, albums, and songs.\n"
        "Defaults: 10-15 artists, 1-2 albums/artist, 6-10 songs/album.\n"
        "Examples:\n"
        "  python manage.py seed_fake_music\n"
        "  python manage.py seed_fake_music --pictures\n"
        "  python manage.py seed_fake_music --artists-min 12 --artists-max 15 --albums-min 1 --albums-max 2 --songs-min 6 --songs-max 12\n"
    )

    def add_arguments(self, parser):
        # Ranges (defaults to the requested ranges)
        parser.add_argument('--artists-min', type=int, default=10, help='Minimum artists to create')
        parser.add_argument('--artists-max', type=int, default=15, help='Maximum artists to create')
        parser.add_argument('--albums-min', type=int, default=1, help='Minimum albums per artist')
        parser.add_argument('--albums-max', type=int, default=2, help='Maximum albums per artist')
        parser.add_argument('--songs-min', type=int, default=6, help='Minimum songs per album (must be > 5)')
        parser.add_argument('--songs-max', type=int, default=10, help='Maximum songs per album')
        parser.add_argument('--pictures', action='store_true', help='Attach placeholder pictures (people) when possible')

    def handle(self, *args, **options):
        fake = Faker()
        artists_min = max(1, int(options['artists_min']))
        artists_max = max(artists_min, int(options['artists_max']))
        albums_min = max(1, int(options['albums_min']))
        albums_max = max(albums_min, int(options['albums_max']))
        songs_min = max(6, int(options['songs_min']))  # enforce > 5
        songs_max = max(songs_min, int(options['songs_max']))

        num_artists = random.randint(artists_min, artists_max)
        use_pictures = options['pictures']

        created = {"artists": 0, "albums": 0, "songs": 0}

        for _ in range(num_artists):
            # Generate an artist name less than 20 characters
            name = self._generate_artist_name(fake)
            username_base = ''.join(ch for ch in name.lower() if ch.isalnum())
            username = username_base or fake.user_name()
            suffix = 1
            while User.objects.filter(username=username).exists():
                suffix += 1
                username = f"{username_base}{suffix}"

            # Default password pattern name+@123
            default_password = f"{username_base}@123" if username_base else "artist@123"

            user = User.objects.create_user(username=username, email=fake.safe_email(), password=default_password, role='artist')

            # Bio: 10-15 words
            bio_words = random.randint(10, 15)
            bio = fake.sentence(nb_words=bio_words)

            image_url = None
            if use_pictures:
                # Placeholder portrait (can be replaced later)
                # Using pravatar.cc which returns person photos
                image_url = f"https://i.pravatar.cc/300?u={username}"

            # Safeguard: if an Artist for this user already exists (e.g., previous partial seed), reuse it
            try:
                with transaction.atomic():
                    artist, _created = Artist.objects.get_or_create(
                        user=user,
                        defaults={
                            'artist_name': name,
                            'bio': bio,
                            'image_url': image_url,
                        },
                    )
            except IntegrityError:
                # Skip this artist and continue
                self.stderr.write(self.style.WARNING(f"Skipped artist for user {user.id} due to integrity constraint."))
                continue
            created["artists"] += 1

            albums_per_artist = random.randint(albums_min, albums_max)
            for _ in range(albums_per_artist):
                album_title = fake.catch_phrase()[:50]
                cover_url = None
                if use_pictures:
                    # A generic image placeholder (you can replace later)
                    cover_url = f"https://picsum.photos/seed/{username}{random.randint(1,9999)}/400"
                album = Album.objects.create(title=album_title, cover_url=cover_url, artist=artist)
                created["albums"] += 1

                songs_per_album = random.randint(songs_min, songs_max)
                for _ in range(songs_per_album):
                    song_title = fake.sentence(nb_words=random.randint(2, 5)).rstrip('.')[:60]
                    duration_ms = random.randint(90_000, 300_000)
                    preview_url = None
                    if use_pictures:
                        # placeholder not applicable; keep None or a generic link
                        preview_url = ""
                    release_date = datetime.today().date() - timedelta(days=random.randint(0, 3650))
                    Song.objects.create(
                        title=song_title,
                        duration_ms=duration_ms,
                        preview_url=preview_url,
                        release_date=release_date,
                        album=album,
                        artist=artist,
                    )
                    created["songs"] += 1

        self.stdout.write(self.style.SUCCESS(
            f"Seeded {created['artists']} artists, {created['albums']} albums, {created['songs']} songs."
        ))

    def _generate_artist_name(self, fake: Faker) -> str:
        # Try to keep < 20 chars. Use name or company and trim/simplify.
        for _ in range(10):
            candidate = fake.name()  # includes spaces
            candidate = candidate.replace('-', ' ').split(' ')[0:2]
            candidate = ' '.join(candidate)
            if len(candidate) < 20:
                return candidate
        # Fallback: random string
        return fake.first_name()[:18]
