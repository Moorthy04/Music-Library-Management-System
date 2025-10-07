from django.shortcuts import render
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import CustomTokenObtainPairSerializer, RegisterSerializer, UserSerializer, ArtistRequestSerializer
from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from .models import User, ArtistRequest
from rest_framework import status
from api.models import Artist, Notification

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = (AllowAny,)
    serializer_class = RegisterSerializer

@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def get_user(request):
    if request.method == 'GET':
        serializer = UserSerializer(request.user)
        return Response(serializer.data)
    # PATCH
    serializer = UserSerializer(request.user, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def artist_request_list_create(request):
    # Users: GET = own requests, POST = create a pending request (if not exists)
    # Admins: GET = all requests
    user = request.user
    if request.method == 'GET':
        if user.role == 'admin':
            qs = ArtistRequest.objects.all().order_by('-created_at')
        else:
            qs = ArtistRequest.objects.filter(user=user).order_by('-created_at')
        return Response(ArtistRequestSerializer(qs, many=True).data)

    # POST
    if user.role == 'admin':
        return Response({"detail": "Admins cannot request artist role."}, status=status.HTTP_400_BAD_REQUEST)
    existing = ArtistRequest.objects.filter(user=user, status='pending').first()
    if existing:
        return Response(ArtistRequestSerializer(existing).data, status=status.HTTP_200_OK)
    ar = ArtistRequest.objects.create(user=user, status='pending', reason=request.data.get('reason', ''))
    return Response(ArtistRequestSerializer(ar).data, status=status.HTTP_201_CREATED)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def artist_request_approve_reject(request, pk):
    # Admin only
    if request.user.role != 'admin':
        return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
    try:
        ar = ArtistRequest.objects.get(pk=pk)
    except ArtistRequest.DoesNotExist:
        return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)

    status_val = request.data.get('status')
    reason = request.data.get('reason', '')
    if status_val not in ['approved', 'rejected']:
        return Response({"detail": "Invalid status"}, status=status.HTTP_400_BAD_REQUEST)

    ar.status = status_val
    ar.reason = reason
    ar.save()

    if status_val == 'approved':
        # Promote user to artist
        target = ar.user
        if target.role != 'artist':
            target.role = 'artist'
            target.save(update_fields=['role'])
        # Ensure Artist profile exists
        Artist.objects.get_or_create(user=target, defaults={"artist_name": target.username})
        # Send a positive notification to the user (green signal)
        Notification.objects.create(
            user=ar.user,
            title="Artist request approved",
            message="Congratulations! Your artist request has been approved. You now have artist access."
        )
    elif status_val == 'rejected':
        # Send a notification to the user with the rejection reason
        Notification.objects.create(
            user=ar.user,
            title="Artist request rejected",
            message=f"Your artist request was rejected.{f' Reason: {reason}' if reason else ''}"
        )

    return Response(ArtistRequestSerializer(ar).data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def admin_users_list(request):
    # Admin only
    if request.user.role != 'admin':
        return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
    users = User.objects.all().order_by('id')
    return Response(UserSerializer(users, many=True).data)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def admin_users_update_role(request, pk):
    # Admin only
    if request.user.role != 'admin':
        return Response({"detail": "Forbidden"}, status=status.HTTP_403_FORBIDDEN)
    try:
        target = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({"detail": "Not found"}, status=status.HTTP_404_NOT_FOUND)
    
    if request.method == 'DELETE':
        # prevent deleting other admins for safety
        if target.role == 'admin':
            return Response({"detail": "Cannot delete admin accounts"}, status=status.HTTP_400_BAD_REQUEST)
        target.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    # PATCH flow (update role)
    new_role = request.data.get('role')
    if new_role not in ['admin', 'artist']:
        return Response({"detail": "Only promoting to 'admin' or 'artist' is supported here"}, status=status.HTTP_400_BAD_REQUEST)

    target.role = new_role
    target.save(update_fields=['role'])

    if new_role == 'artist':
        Artist.objects.get_or_create(user=target, defaults={"artist_name": target.username})

    return Response(UserSerializer(target).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def verify_password(request):
    password = request.data.get('password')
    if not password:
        return Response({"detail": "Password is required"}, status=status.HTTP_400_BAD_REQUEST)
    if request.user.check_password(password):
        return Response({"ok": True})
    return Response({"detail": "Invalid password"}, status=status.HTTP_400_BAD_REQUEST)
