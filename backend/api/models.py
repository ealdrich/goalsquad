"""
GoalSquad Data Models

Core entities:
- User: Extended Django user with profile info
- Friendship: Bidirectional friend connections
- GoalRoom: A shared goal with participants
- GoalMembership: User's participation in a goal room
- CheckIn: Progress log entry
- Cheer: Encouragement on check-ins
- Achievement: Badges earned by users
"""
from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import MinValueValidator
from django.utils import timezone


class User(AbstractUser):
    """Extended user model with profile information."""
    
    # Profile fields
    avatar = models.ImageField(upload_to='avatars/', null=True, blank=True)
    bio = models.CharField(max_length=200, blank=True)
    
    # Stats (denormalized for performance)
    total_checkins = models.PositiveIntegerField(default=0)
    total_goals_completed = models.PositiveIntegerField(default=0)
    current_streak = models.PositiveIntegerField(default=0)
    longest_streak = models.PositiveIntegerField(default=0)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return self.username


class Friendship(models.Model):
    """
    Friendship connection between users.
    Stored as directional but queried bidirectionally.
    """
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        ACCEPTED = 'accepted', 'Accepted'
        DECLINED = 'declined', 'Declined'
    
    from_user = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='friendships_sent'
    )
    to_user = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='friendships_received'
    )
    status = models.CharField(
        max_length=20, 
        choices=Status.choices, 
        default=Status.PENDING
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        unique_together = ['from_user', 'to_user']
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.from_user.username} -> {self.to_user.username} ({self.status})"


class GoalRoom(models.Model):
    """
    A shared goal that multiple users work toward together.
    """
    class GoalType(models.TextChoices):
        CUMULATIVE = 'cumulative', 'Cumulative'  # Sum up progress (e.g., run 100 miles)
        STREAK = 'streak', 'Streak'              # Maintain daily habit (e.g., meditate daily)
        MILESTONE = 'milestone', 'Milestone'     # Hit specific targets (e.g., read 12 books)
    
    # Basic info
    title = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    emoji = models.CharField(max_length=10, default='🎯')
    
    # Goal configuration
    goal_type = models.CharField(
        max_length=20, 
        choices=GoalType.choices, 
        default=GoalType.CUMULATIVE
    )
    target_value = models.DecimalField(
        max_digits=10, 
        decimal_places=2,
        validators=[MinValueValidator(0.01)]
    )
    unit = models.CharField(max_length=30)  # "miles", "books", "days", etc.
    
    # Timing
    start_date = models.DateField()
    end_date = models.DateField()
    
    # Ownership
    created_by = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='created_goal_rooms'
    )
    
    # Settings
    is_public = models.BooleanField(default=False)  # Can be discovered
    allow_join_requests = models.BooleanField(default=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.emoji} {self.title}"
    
    @property
    def is_active(self):
        """Check if goal is currently running."""
        today = timezone.now().date()
        return self.start_date <= today <= self.end_date
    
    @property
    def days_remaining(self):
        """Days until goal ends."""
        today = timezone.now().date()
        if today > self.end_date:
            return 0
        return (self.end_date - today).days


class GoalMembership(models.Model):
    """
    User's participation in a goal room.
    Tracks their individual progress within the shared goal.
    """
    class Role(models.TextChoices):
        OWNER = 'owner', 'Owner'
        MEMBER = 'member', 'Member'
    
    user = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='goal_memberships'
    )
    goal_room = models.ForeignKey(
        GoalRoom, 
        on_delete=models.CASCADE, 
        related_name='memberships'
    )
    role = models.CharField(
        max_length=20, 
        choices=Role.choices, 
        default=Role.MEMBER
    )
    
    # Progress tracking (denormalized)
    total_progress = models.DecimalField(
        max_digits=10, 
        decimal_places=2, 
        default=0
    )
    checkin_count = models.PositiveIntegerField(default=0)
    current_streak = models.PositiveIntegerField(default=0)
    last_checkin_date = models.DateField(null=True, blank=True)
    
    # Timestamps
    joined_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['user', 'goal_room']
        ordering = ['-total_progress']  # Leaderboard ordering
    
    def __str__(self):
        return f"{self.user.username} in {self.goal_room.title}"
    
    @property
    def progress_percentage(self):
        """Progress toward goal as percentage."""
        if self.goal_room.target_value == 0:
            return 100
        return min(100, float(self.total_progress / self.goal_room.target_value * 100))


class CheckIn(models.Model):
    """
    A progress log entry for a user in a goal room.
    """
    membership = models.ForeignKey(
        GoalMembership, 
        on_delete=models.CASCADE, 
        related_name='checkins'
    )
    
    # Progress
    value = models.DecimalField(
        max_digits=10, 
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )
    note = models.CharField(max_length=500, blank=True)
    photo = models.ImageField(upload_to='checkins/', null=True, blank=True)
    
    # Engagement (denormalized)
    cheer_count = models.PositiveIntegerField(default=0)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.membership.user.username}: +{self.value} {self.membership.goal_room.unit}"
    
    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        
        if is_new:
            # Update membership stats
            membership = self.membership
            membership.total_progress += self.value
            membership.checkin_count += 1
            
            # Update streak
            today = timezone.now().date()
            if membership.last_checkin_date:
                days_diff = (today - membership.last_checkin_date).days
                if days_diff == 1:
                    membership.current_streak += 1
                elif days_diff > 1:
                    membership.current_streak = 1
                # Same day check-in doesn't change streak
            else:
                membership.current_streak = 1
            
            membership.last_checkin_date = today
            membership.save()
            
            # Update user stats
            user = membership.user
            user.total_checkins += 1
            if membership.current_streak > user.longest_streak:
                user.longest_streak = membership.current_streak
            user.current_streak = membership.current_streak
            user.save()


class Cheer(models.Model):
    """
    An encouragement reaction on a check-in.
    One cheer per user per check-in.
    """
    checkin = models.ForeignKey(
        CheckIn, 
        on_delete=models.CASCADE, 
        related_name='cheers'
    )
    user = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='cheers_given'
    )
    emoji = models.CharField(max_length=10, default='👏')
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        unique_together = ['checkin', 'user']
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.user.username} cheered {self.checkin}"
    
    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        
        if is_new:
            # Update cheer count on check-in
            self.checkin.cheer_count += 1
            self.checkin.save(update_fields=['cheer_count'])


class Achievement(models.Model):
    """
    Badges that users can earn.
    """
    class AchievementType(models.TextChoices):
        FIRST_CHECKIN = 'first_checkin', 'First Check-in'
        STREAK_7 = 'streak_7', '7-Day Streak'
        STREAK_30 = 'streak_30', '30-Day Streak'
        STREAK_100 = 'streak_100', '100-Day Streak'
        GOAL_50 = 'goal_50', 'Halfway There'
        GOAL_COMPLETE = 'goal_complete', 'Goal Crusher'
        CHEERS_10 = 'cheers_10', 'Cheerleader'
        CHEERS_100 = 'cheers_100', 'Super Fan'
        ROOMS_5 = 'rooms_5', 'Squad Builder'
        EARLY_BIRD = 'early_bird', 'Early Bird'
    
    ACHIEVEMENT_DETAILS = {
        'first_checkin': {'emoji': '🌟', 'description': 'Logged your first check-in'},
        'streak_7': {'emoji': '🔥', 'description': 'Maintained a 7-day streak'},
        'streak_30': {'emoji': '💪', 'description': 'Maintained a 30-day streak'},
        'streak_100': {'emoji': '🏆', 'description': 'Maintained a 100-day streak'},
        'goal_50': {'emoji': '⭐', 'description': 'Reached 50% of a goal'},
        'goal_complete': {'emoji': '🎉', 'description': 'Completed a goal'},
        'cheers_10': {'emoji': '📣', 'description': 'Gave 10 cheers'},
        'cheers_100': {'emoji': '🎊', 'description': 'Gave 100 cheers'},
        'rooms_5': {'emoji': '👥', 'description': 'Joined 5 goal rooms'},
        'early_bird': {'emoji': '🌅', 'description': 'Checked in before 6 AM'},
    }
    
    user = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='achievements'
    )
    achievement_type = models.CharField(
        max_length=30, 
        choices=AchievementType.choices
    )
    earned_at = models.DateTimeField(auto_now_add=True)
    
    # Optional context (e.g., which goal room)
    goal_room = models.ForeignKey(
        GoalRoom, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True
    )
    
    class Meta:
        unique_together = ['user', 'achievement_type', 'goal_room']
        ordering = ['-earned_at']
    
    def __str__(self):
        return f"{self.user.username} earned {self.achievement_type}"
    
    @property
    def emoji(self):
        return self.ACHIEVEMENT_DETAILS.get(self.achievement_type, {}).get('emoji', '🏅')
    
    @property
    def description(self):
        return self.ACHIEVEMENT_DETAILS.get(self.achievement_type, {}).get('description', '')


class GoalInvite(models.Model):
    """
    Invitation to join a goal room.
    """
    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        ACCEPTED = 'accepted', 'Accepted'
        DECLINED = 'declined', 'Declined'
    
    goal_room = models.ForeignKey(
        GoalRoom, 
        on_delete=models.CASCADE, 
        related_name='invites'
    )
    invited_by = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='invites_sent'
    )
    invited_user = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='invites_received'
    )
    status = models.CharField(
        max_length=20, 
        choices=Status.choices, 
        default=Status.PENDING
    )
    created_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        unique_together = ['goal_room', 'invited_user']
        ordering = ['-created_at']
    
    def __str__(self):
        return f"Invite to {self.goal_room.title} for {self.invited_user.username}"
