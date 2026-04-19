"""
GoalSquad API URL Configuration
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from .views import (
    RegisterView, MeView, UserViewSet,
    FriendshipViewSet, GoalRoomViewSet, CheckInViewSet,
    GoalInviteViewSet, AchievementViewSet
)

router = DefaultRouter()
router.register(r'users', UserViewSet, basename='user')
router.register(r'friendships', FriendshipViewSet, basename='friendship')
router.register(r'goals', GoalRoomViewSet, basename='goalroom')
router.register(r'checkins', CheckInViewSet, basename='checkin')
router.register(r'invites', GoalInviteViewSet, basename='invite')
router.register(r'achievements', AchievementViewSet, basename='achievement')

urlpatterns = [
    # Auth endpoints
    path('auth/register/', RegisterView.as_view(), name='register'),
    path('auth/login/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('auth/me/', MeView.as_view(), name='me'),
    
    # Router URLs
    path('', include(router.urls)),
]
