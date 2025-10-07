from django import forms
from .models import Artist

class ArtistForm(forms.ModelForm):
    password = forms.CharField(widget=forms.PasswordInput, required=True)
    email = forms.EmailField(required=True)

    class Meta:
        model = Artist
        fields = ("artist_name", "password", "email", "bio", "image_url")

