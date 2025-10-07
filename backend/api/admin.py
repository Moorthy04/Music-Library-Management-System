from django.contrib import admin
from django.contrib.auth import get_user_model
from .models import Artist,Album,Song
from .forms import ArtistForm

User = get_user_model()

@admin.register(Artist)
class ArtistAdmin(admin.ModelAdmin):
    form = ArtistForm
    list_display = ("artist_name", "user", "bio")

    def save_model(self, request, obj, form, change):
        if not obj.pk:  # only when creating a new Artist
            password = form.cleaned_data["password"]
            email = form.cleaned_data["email"]

            # Create a new User with artist role
            user = User.objects.create_user(
                username=obj.artist_name.lower().replace(" ", "_"),
                email=email,
                password=password,
                role="artist"
            )
            obj.user = user
        super().save_model(request, obj, form, change)

admin.site.register(Album)
admin.site.register(Song)
