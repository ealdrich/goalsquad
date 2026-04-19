"""
GoalSquad API Serializers
"""
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db.models import Sum
from .models import (
    Friendship, GoalRoom, GoalMembership, CheckIn, 
    Cheer, Achievement, GoalInvite
)

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Basic user serializer for public profiles."""
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'avatar', 'bio',
            'total_checkins', 'total_goals_completed',
            'current_streak', 'longest_streak', 'created_at'
        ]
        read_only_fields = ['id', 'total_checkins', 'total_goals_completed', 
                           'current_streak', 'longest_streak', 'created_at']


class UserDetailSerializer(UserSerializer):
    """Extended user serializer with email for own profile."""
    friends_count = serializers.SerializerMethodField()
    active_goals_count = serializers.SerializerMethodField()
    
    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields + [
            'email', 'friends_count', 'active_goals_count'
        ]
    
    def get_friends_count(self, obj):
        return Friendship.objects.filter(
            status='accepted'
        ).filter(
            models.Q(from_user=obj) | models.Q(to_user=obj)
        ).count()
    
    def get_active_goals_count(self, obj):
        return obj.goal_memberships.filter(
            goal_room__end_date__gte=timezone.now().date()
        ).count()


class RegisterSerializer(serializers.ModelSerializer):
    """User registration serializer."""
    password = serializers.CharField(
        write_only=True, 
        required=True, 
        validators=[validate_password]
    )
    password_confirm = serializers.CharField(write_only=True, required=True)
    
    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'password_confirm']
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError({
                "password": "Password fields didn't match."
            })
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password_confirm')
        user = User.objects.create_user(**validated_data)
        return user


class FriendshipSerializer(serializers.ModelSerializer):
    """Friendship serializer."""
    from_user = UserSerializer(read_only=True)
    to_user = UserSerializer(read_only=True)
    to_username = serializers.CharField(write_only=True, required=False)
    
    class Meta:
        model = Friendship
        fields = ['id', 'from_user', 'to_user', 'to_username', 'status', 'created_at']
        read_only_fields = ['id', 'from_user', 'to_user', 'status', 'created_at']
    
    def create(self, validated_data):
        to_username = validated_data.pop('to_username', None)
        if to_username:
            try:
                to_user = User.objects.get(username=to_username)
            except User.DoesNotExist:
                raise serializers.ValidationError({"to_username": "User not found"})
            validated_data['to_user'] = to_user
        validated_data['from_user'] = self.context['request'].user
        return super().create(validated_data)


class GoalRoomSerializer(serializers.ModelSerializer):
    """Goal room serializer."""
    created_by = UserSerializer(read_only=True)
    member_count = serializers.SerializerMethodField()
    is_member = serializers.SerializerMethodField()
    my_progress = serializers.SerializerMethodField()
    days_remaining = serializers.ReadOnlyField()
    is_active = serializers.ReadOnlyField()
    
    class Meta:
        model = GoalRoom
        fields = [
            'id', 'title', 'description', 'emoji', 'goal_type',
            'target_value', 'unit', 'start_date', 'end_date',
            'created_by', 'is_public', 'allow_join_requests',
            'member_count', 'is_member', 'my_progress',
            'days_remaining', 'is_active', 'created_at'
        ]
        read_only_fields = ['id', 'created_by', 'created_at']
    
    def get_member_count(self, obj):
        return obj.memberships.count()
    
    def get_is_member(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.memberships.filter(user=request.user).exists()
        return False
    
    def get_my_progress(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            membership = obj.memberships.filter(user=request.user).first()
            if membership:
                return {
                    'total_progress': float(membership.total_progress),
                    'progress_percentage': membership.progress_percentage,
                    'checkin_count': membership.checkin_count,
                    'current_streak': membership.current_streak
                }
        return None
    
    def create(self, validated_data):
        user = self.context['request'].user
        validated_data['created_by'] = user
        goal_room = super().create(validated_data)
        
        # Auto-join creator as owner
        GoalMembership.objects.create(
            user=user,
            goal_room=goal_room,
            role=GoalMembership.Role.OWNER
        )
        return goal_room


class GoalMembershipSerializer(serializers.ModelSerializer):
    """Goal membership serializer for leaderboard."""
    user = UserSerializer(read_only=True)
    progress_percentage = serializers.ReadOnlyField()
    rank = serializers.SerializerMethodField()
    
    class Meta:
        model = GoalMembership
        fields = [
            'id', 'user', 'role', 'total_progress', 'checkin_count',
            'current_streak', 'last_checkin_date', 'progress_percentage',
            'rank', 'joined_at'
        ]
        read_only_fields = fields
    
    def get_rank(self, obj):
        # Rank within goal room
        return GoalMembership.objects.filter(
            goal_room=obj.goal_room,
            total_progress__gt=obj.total_progress
        ).count() + 1


class CheckInSerializer(serializers.ModelSerializer):
    """Check-in serializer."""
    user = serializers.SerializerMethodField()
    goal_room = serializers.SerializerMethodField()
    has_cheered = serializers.SerializerMethodField()
    
    class Meta:
        model = CheckIn
        fields = [
            'id', 'value', 'note', 'photo', 'cheer_count',
            'user', 'goal_room', 'has_cheered', 'created_at'
        ]
        read_only_fields = ['id', 'cheer_count', 'user', 'goal_room', 'has_cheered', 'created_at']
    
    def get_user(self, obj):
        return UserSerializer(obj.membership.user).data
    
    def get_goal_room(self, obj):
        return {
            'id': obj.membership.goal_room.id,
            'title': obj.membership.goal_room.title,
            'emoji': obj.membership.goal_room.emoji,
            'unit': obj.membership.goal_room.unit
        }
    
    def get_has_cheered(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.cheers.filter(user=request.user).exists()
        return False


class CheckInCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating check-ins."""
    goal_room_id = serializers.IntegerField(write_only=True)
    
    class Meta:
        model = CheckIn
        fields = ['goal_room_id', 'value', 'note', 'photo']
    
    def create(self, validated_data):
        goal_room_id = validated_data.pop('goal_room_id')
        user = self.context['request'].user
        
        try:
            membership = GoalMembership.objects.get(
                user=user,
                goal_room_id=goal_room_id
            )
        except GoalMembership.DoesNotExist:
            raise serializers.ValidationError({
                "goal_room_id": "You're not a member of this goal room"
            })
        
        validated_data['membership'] = membership
        return super().create(validated_data)


class CheerSerializer(serializers.ModelSerializer):
    """Cheer serializer."""
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = Cheer
        fields = ['id', 'user', 'emoji', 'created_at']
        read_only_fields = ['id', 'user', 'created_at']


class AchievementSerializer(serializers.ModelSerializer):
    """Achievement serializer."""
    emoji = serializers.ReadOnlyField()
    description = serializers.ReadOnlyField()
    display_name = serializers.CharField(source='get_achievement_type_display', read_only=True)
    
    class Meta:
        model = Achievement
        fields = [
            'id', 'achievement_type', 'display_name', 
            'emoji', 'description', 'goal_room', 'earned_at'
        ]


class GoalInviteSerializer(serializers.ModelSerializer):
    """Goal invite serializer."""
    goal_room = GoalRoomSerializer(read_only=True)
    invited_by = UserSerializer(read_only=True)
    invited_user = UserSerializer(read_only=True)
    invited_username = serializers.CharField(write_only=True, required=False)
    goal_room_id = serializers.IntegerField(write_only=True, required=False)
    
    class Meta:
        model = GoalInvite
        fields = [
            'id', 'goal_room', 'goal_room_id', 'invited_by', 
            'invited_user', 'invited_username', 'status', 
            'created_at', 'responded_at'
        ]
        read_only_fields = ['id', 'invited_by', 'invited_user', 'status', 
                           'created_at', 'responded_at']
    
    def create(self, validated_data):
        invited_username = validated_data.pop('invited_username', None)
        goal_room_id = validated_data.pop('goal_room_id', None)
        
        if invited_username:
            try:
                invited_user = User.objects.get(username=invited_username)
            except User.DoesNotExist:
                raise serializers.ValidationError({"invited_username": "User not found"})
            validated_data['invited_user'] = invited_user
        
        if goal_room_id:
            try:
                goal_room = GoalRoom.objects.get(id=goal_room_id)
            except GoalRoom.DoesNotExist:
                raise serializers.ValidationError({"goal_room_id": "Goal room not found"})
            validated_data['goal_room'] = goal_room
        
        validated_data['invited_by'] = self.context['request'].user
        return super().create(validated_data)


# Import for serializer method
from django.db import models
from django.utils import timezone
