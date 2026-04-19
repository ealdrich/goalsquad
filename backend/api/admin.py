"""
GoalSquad Admin Configuration
"""
from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import (
    User, Friendship, GoalRoom, GoalMembership,
    CheckIn, Cheer, Achievement, GoalInvite
)


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ['username', 'email', 'total_checkins', 'current_streak', 'created_at']
    list_filter = ['is_staff', 'is_active', 'created_at']
    fieldsets = UserAdmin.fieldsets + (
        ('Profile', {'fields': ('avatar', 'bio')}),
        ('Stats', {'fields': ('total_checkins', 'total_goals_completed', 
                              'current_streak', 'longest_streak')}),
    )


@admin.register(Friendship)
class FriendshipAdmin(admin.ModelAdmin):
    list_display = ['from_user', 'to_user', 'status', 'created_at']
    list_filter = ['status', 'created_at']


@admin.register(GoalRoom)
class GoalRoomAdmin(admin.ModelAdmin):
    list_display = ['title', 'emoji', 'goal_type', 'target_value', 'unit', 
                    'start_date', 'end_date', 'created_by']
    list_filter = ['goal_type', 'is_public', 'created_at']
    search_fields = ['title', 'description']


@admin.register(GoalMembership)
class GoalMembershipAdmin(admin.ModelAdmin):
    list_display = ['user', 'goal_room', 'role', 'total_progress', 
                    'checkin_count', 'current_streak']
    list_filter = ['role', 'joined_at']


@admin.register(CheckIn)
class CheckInAdmin(admin.ModelAdmin):
    list_display = ['membership', 'value', 'cheer_count', 'created_at']
    list_filter = ['created_at']


@admin.register(Cheer)
class CheerAdmin(admin.ModelAdmin):
    list_display = ['user', 'checkin', 'emoji', 'created_at']


@admin.register(Achievement)
class AchievementAdmin(admin.ModelAdmin):
    list_display = ['user', 'achievement_type', 'earned_at']
    list_filter = ['achievement_type', 'earned_at']


@admin.register(GoalInvite)
class GoalInviteAdmin(admin.ModelAdmin):
    list_display = ['goal_room', 'invited_by', 'invited_user', 'status', 'created_at']
    list_filter = ['status', 'created_at']
