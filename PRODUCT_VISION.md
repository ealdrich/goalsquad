# GoalSquad - Product Vision

## The Problem
Goals are hard. New Year's resolutions have a 9% success rate. Why? Because we try to achieve them alone, in silence, with no accountability.

## The Insight
When you tell a friend "I'm going to run every day this month" and they say "me too, let's do it together" — that goal suddenly feels different. It has weight. Someone's watching. Someone's *with* you.

## The Solution: GoalSquad
A social platform where goals become shared adventures. Create a goal, invite friends, track progress together, and compete on leaderboards.

## Core Concepts

### Goal Rooms
The atomic unit of GoalSquad. A Goal Room is:
- A specific, measurable goal ("Run 100 miles this month", "Read 12 books this year", "Meditate daily for 30 days")
- A deadline
- A group of friends working toward it together
- A leaderboard showing who's ahead
- A feed of check-ins and encouragement

### Progress Check-ins
Log your progress with a number and optional note/photo. "Ran 3.2 miles today 🏃‍♂️ Beautiful morning!" Check-ins are visible to everyone in the Goal Room.

### The Leaderboard
Real-time ranking within each Goal Room. Friendly competition drives engagement. See who's crushing it, who needs encouragement, who's on a streak.

### Cheers
One-tap encouragement. See a friend's check-in? Give them a cheer. Low friction, high warmth.

### Achievements
Badges for milestones: first check-in, 7-day streak, hitting 50% of goal, completing a goal, etc. Collectible and shareable.

## User Journey

1. **Onboarding**: Sign up, set profile pic and username
2. **First Goal**: Create a goal or get invited to one
3. **Daily Loop**: Open app → See friends' progress → Log your own → Cheer others
4. **Weekly Loop**: Check leaderboard standing → Push harder or encourage stragglers
5. **Completion**: Celebrate together when goal deadline hits

## MVP Scope
- User auth (email/password)
- Create/join Goal Rooms
- Daily progress check-ins
- Leaderboards per room
- Cheers on check-ins
- Basic achievement badges
- Friend system (add by username)

---

*Built with: React Native (mobile), Django (backend), PostgreSQL (database)*
