from django.urls import path
from .views import (
    CustomTokenObtainPairView,
    RegisterView,
    get_user,
    artist_request_list_create,
    artist_request_approve_reject,
    verify_password,
    admin_users_list,
    admin_users_update_role,
)
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path("register/", RegisterView.as_view()),
    path('login/', CustomTokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('user/', get_user, name='get_user'),
    path('artist-requests/', artist_request_list_create, name='artist_request_list_create'),
    path('artist-requests/<int:pk>/', artist_request_approve_reject, name='artist_request_approve_reject'),
    path('verify-password/', verify_password, name='verify_password'),
    path('admin/users/', admin_users_list, name='admin_users_list'),
    path('admin/users/<int:pk>/', admin_users_update_role, name='admin_users_update_role'),
]
