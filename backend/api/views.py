"""
GoalSquad API Views
"""
from rest_framework import viewsets, status, generics, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView
from django.contrib.auth import get_user_model
from django.db.models import Q, Count, Sum
from django.utils import timezone
from django.shortcuts import get_object_or_404

from .models import (
    Friendship, GoalRoom, GoalMembership, CheckIn, 
    Cheer, Achievement, GoalInvite
)
from .serializers import (
    UserSerializer, UserDetailSerializer, RegisterSerializer,
    FriendshipSerializer, GoalRoomSerializer, GoalMembershipSerializer,
    CheckInSerializer, CheckInCreateSerializer, CheerSerializer,
    AchievementSerializer, GoalInviteSerializer
)

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    """User registration endpoint."""
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer


class MeView(generics.RetrieveUpdateAPIView):
    """Get or update current user's profile."""
    serializer_class = UserDetailSerializer
    
    def get_object(self):
        return self.request.user


class UserViewSet(viewsets.ReadOnlyModelViewSet):
    """User lookup and profile viewing."""
    queryset = User.objects.all()
    serializer_class = UserSerializer
    
    @action(detail=False, methods=['get'])
    def search(self, request):
        """Search users by username."""
        query = request.query_params.get('q', '')
        if len(query) < 2:
            return Response([])
        
        users = User.objects.filter(
            username__icontains=query
        ).exclude(
            id=request.user.id
        )[:20]
        
        serializer = self.get_serializer(users, many=True)
        return Response(serializer.data)


class FriendshipViewSet(viewsets.ModelViewSet):
    """Friend request and friendship management."""
    serializer_class = FriendshipSerializer
    
    def get_queryset(self):
        user = self.request.user
        return Friendship.objects.filter(
            Q(from_user=user) | Q(to_user=user)
        )
    
    @action(detail=False, methods=['get'])
    def friends(self, request):
        """Get list of accepted friends."""
        user = request.user
        friendships = Friendship.objects.filter(
            Q(from_user=user) | Q(to_user=user),
            status='accepted'
        )
        
        friends = []
        for f in friendships:
            friend = f.to_user if f.from_user == user else f.from_user
            friends.append(friend)
        
        serializer = UserSerializer(friends, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def pending(self, request):
        """Get pending friend requests received."""
        friendships = Friendship.objects.filter(
            to_user=request.user,
            status='pending'
        )
        serializer = self.get_serializer(friendships, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def accept(self, request, pk=None):
        """Accept a friend request."""
        friendship = self.get_object()
        if friendship.to_user != request.user:
            return Response(
                {"error": "Can't accept your own request"},
                status=status.HTTP_403_FORBIDDEN
            )
        friendship.status = 'accepted'
        friendship.save()
        return Response(self.get_serializer(friendship).data)
    
    @action(detail=True, methods=['post'])
    def decline(self, request, pk=None):
        """Decline a friend request."""
        friendship = self.get_object()
        if friendship.to_user != request.user:
            return Response(
                {"error": "Can't decline your own request"},
                status=status.HTTP_403_FORBIDDEN
            )
        friendship.status = 'declined'
        friendship.save()
        return Response(self.get_serializer(friendship).data)


class GoalRoomViewSet(viewsets.ModelViewSet):
    """Goal room CRUD and membership management."""
    serializer_class = GoalRoomSerializer
    
    def get_queryset(self):
        user = self.request.user
        # Show rooms user is a member of, or public rooms
        return GoalRoom.objects.filter(
            Q(memberships__user=user) | Q(is_public=True)
        ).distinct()
    
    @action(detail=False, methods=['get'])
    def my_rooms(self, request):
        """Get rooms the user is a member of."""
        rooms = GoalRoom.objects.filter(
            memberships__user=request.user
        ).distinct()
        serializer = self.get_serializer(rooms, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def active(self, request):
        """Get active goal rooms the user is part of."""
        today = timezone.now().date()
        rooms = GoalRoom.objects.filter(
            memberships__user=request.user,
            start_date__lte=today,
            end_date__gte=today
        ).distinct()
        serializer = self.get_serializer(rooms, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def leaderboard(self, request, pk=None):
        """Get leaderboard for a goal room."""
        goal_room = self.get_object()
        memberships = goal_room.memberships.all().order_by('-total_progress')
        serializer = GoalMembershipSerializer(memberships, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def join(self, request, pk=None):
        """Join a goal room."""
        goal_room = self.get_object()
        
        if goal_room.memberships.filter(user=request.user).exists():
            return Response(
                {"error": "Already a member"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check for invite or if public
        has_invite = GoalInvite.objects.filter(
            goal_room=goal_room,
            invited_user=request.user,
            status='pending'
        ).exists()
        
        if not goal_room.is_public and not has_invite:
            return Response(
                {"error": "This goal room requires an invite"},
                status=status.HTTP_403_FORBIDDEN
            )
        
        membership = GoalMembership.objects.create(
            user=request.user,
            goal_room=goal_room
        )
        
        # Mark invite as accepted if exists
        GoalInvite.objects.filter(
            goal_room=goal_room,
            invited_user=request.user,
            status='pending'
        ).update(status='accepted', responded_at=timezone.now())
        
        # Check for achievements
        check_achievements(request.user)
        
        return Response(GoalMembershipSerializer(membership).data)
    
    @action(detail=True, methods=['post'])
    def leave(self, request, pk=None):
        """Leave a goal room."""
        goal_room = self.get_object()
        membership = goal_room.memberships.filter(user=request.user).first()
        
        if not membership:
            return Response(
                {"error": "Not a member"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if membership.role == 'owner' and goal_room.memberships.count() > 1:
            # Transfer ownership to next most active member
            next_owner = goal_room.memberships.exclude(
                user=request.user
            ).order_by('-total_progress').first()
            if next_owner:
                next_owner.role = 'owner'
                next_owner.save()
        
        membership.delete()
        return Response({"status": "left"})
    
    @action(detail=True, methods=['get'])
    def feed(self, request, pk=None):
        """Get check-in feed for a goal room."""
        goal_room = self.get_object()
        checkins = CheckIn.objects.filter(
            membership__goal_room=goal_room
        ).select_related('membership__user', 'membership__goal_room')[:50]
        
        serializer = CheckInSerializer(
            checkins, many=True, context={'request': request}
        )
        return Response(serializer.data)


class CheckInViewSet(viewsets.ModelViewSet):
    """Check-in management."""
    
    def get_serializer_class(self):
        if self.action == 'create':
            return CheckInCreateSerializer
        return CheckInSerializer
    
    def get_queryset(self):
        user = self.request.user
        # Get check-ins from user's goal rooms
        return CheckIn.objects.filter(
            membership__goal_room__memberships__user=user
        ).select_related(
            'membership__user', 'membership__goal_room'
        ).distinct()
    
    def perform_create(self, serializer):
        checkin = serializer.save()
        # Check achievements
        check_achievements(self.request.user, checkin=checkin)
    
    @action(detail=False, methods=['get'])
    def feed(self, request):
        """Get activity feed across all user's goal rooms."""
        checkins = self.get_queryset()[:50]
        serializer = CheckInSerializer(
            checkins, many=True, context={'request': request}
        )
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def cheer(self, request, pk=None):
        """Cheer a check-in."""
        checkin = self.get_object()
        
        if checkin.membership.user == request.user:
            return Response(
                {"error": "Can't cheer your own check-in"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        emoji = request.data.get('emoji', '👏')
        
        cheer, created = Cheer.objects.get_or_create(
            checkin=checkin,
            user=request.user,
            defaults={'emoji': emoji}
        )
        
        if not created:
            # Update emoji if already cheered
            cheer.emoji = emoji
            cheer.save()
        
        # Check achievements
        check_achievements(request.user)
        
        return Response(CheerSerializer(cheer).data)
    
    @action(detail=True, methods=['delete'])
    def uncheer(self, request, pk=None):
        """Remove cheer from a check-in."""
        checkin = self.get_object()
        
        deleted, _ = Cheer.objects.filter(
            checkin=checkin,
            user=request.user
        ).delete()
        
        if deleted:
            checkin.cheer_count = max(0, checkin.cheer_count - 1)
            checkin.save(update_fields=['cheer_count'])
        
        return Response({"status": "uncheered"})


class GoalInviteViewSet(viewsets.ModelViewSet):
    """Goal room invitation management."""
    serializer_class = GoalInviteSerializer
    
    def get_queryset(self):
        user = self.request.user
        return GoalInvite.objects.filter(
            Q(invited_by=user) | Q(invited_user=user)
        )
    
    @action(detail=False, methods=['get'])
    def pending(self, request):
        """Get pending invites received."""
        invites = GoalInvite.objects.filter(
            invited_user=request.user,
            status='pending'
        )
        serializer = self.get_serializer(invites, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def accept(self, request, pk=None):
        """Accept an invite."""
        invite = self.get_object()
        
        if invite.invited_user != request.user:
            return Response(
                {"error": "Not your invite"},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if invite.status != 'pending':
            return Response(
                {"error": "Invite already responded to"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Create membership
        membership, created = GoalMembership.objects.get_or_create(
            user=request.user,
            goal_room=invite.goal_room
        )
        
        invite.status = 'accepted'
        invite.responded_at = timezone.now()
        invite.save()
        
        # Check achievements
        check_achievements(request.user)
        
        return Response(self.get_serializer(invite).data)
    
    @action(detail=True, methods=['post'])
    def decline(self, request, pk=None):
        """Decline an invite."""
        invite = self.get_object()
        
        if invite.invited_user != request.user:
            return Response(
                {"error": "Not your invite"},
                status=status.HTTP_403_FORBIDDEN
            )
        
        invite.status = 'declined'
        invite.responded_at = timezone.now()
        invite.save()
        
        return Response(self.get_serializer(invite).data)


class AchievementViewSet(viewsets.ReadOnlyModelViewSet):
    """View achievements."""
    serializer_class = AchievementSerializer
    
    def get_queryset(self):
        return Achievement.objects.filter(user=self.request.user)


def check_achievements(user, checkin=None):
    """Check and award achievements for a user."""
    from .models import Achievement
    
    def award(achievement_type, goal_room=None):
        Achievement.objects.get_or_create(
            user=user,
            achievement_type=achievement_type,
            goal_room=goal_room
        )
    
    # First check-in
    if user.total_checkins == 1:
        award('first_checkin')
    
    # Streak achievements
    if user.current_streak >= 7:
        award('streak_7')
    if user.current_streak >= 30:
        award('streak_30')
    if user.current_streak >= 100:
        award('streak_100')
    
    # Check room-specific achievements
    if checkin:
        membership = checkin.membership
        goal_room = membership.goal_room
        
        # 50% progress
        if membership.progress_percentage >= 50:
            award('goal_50', goal_room)
        
        # Goal complete
        if membership.progress_percentage >= 100:
            award('goal_complete', goal_room)
            user.total_goals_completed += 1
            user.save()
    
    # Cheers given
    cheers_given = Cheer.objects.filter(user=user).count()
    if cheers_given >= 10:
        award('cheers_10')
    if cheers_given >= 100:
        award('cheers_100')
    
    # Rooms joined
    rooms_joined = GoalMembership.objects.filter(user=user).count()
    if rooms_joined >= 5:
        award('rooms_5')
    
    # Early bird (check-in before 6 AM)
    if checkin and checkin.created_at.hour < 6:
        award('early_bird')
