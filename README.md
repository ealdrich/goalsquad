# 🎯 GoalSquad

A social goal achievement platform where friends connect around goals, collaborate to achieve them, and compete on leaderboards.

## Features

### Core Functionality
- **Goal Rooms** - Create shared goals and invite friends
- **Progress Check-ins** - Log daily progress with notes and photos
- **Leaderboards** - See who's crushing it in each goal room
- **Cheers** - Encourage friends with one-tap support
- **Achievements** - Earn badges for milestones and streaks

### Goal Types
- **Cumulative** - Add up progress over time (e.g., "Run 100 miles")
- **Streak** - Maintain daily habits (e.g., "Meditate every day")
- **Milestone** - Hit specific targets (e.g., "Read 12 books")

## Tech Stack

### Backend
- **Django 4.2** - Python web framework
- **Django REST Framework** - API layer
- **PostgreSQL** - Database
- **JWT** - Authentication via SimpleJWT

### Mobile
- **React Native** - Cross-platform mobile (iOS + Android)
- **Expo** - Development tooling
- **React Navigation** - Navigation library
- **Axios** - HTTP client

## Project Structure

```
goalsquad/
├── backend/                 # Django backend
│   ├── api/                # Main API app
│   │   ├── models.py      # Data models
│   │   ├── serializers.py # API serializers
│   │   ├── views.py       # API views
│   │   └── urls.py        # URL routing
│   ├── goalsquad/         # Django project settings
│   └── requirements.txt
├── mobile/                  # React Native app
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── screens/       # App screens
│   │   ├── context/       # React contexts
│   │   ├── services/      # API services
│   │   ├── navigation/    # Navigation config
│   │   └── utils/         # Theme, helpers
│   ├── App.js
│   └── package.json
├── docker-compose.yml
└── PRODUCT_VISION.md
```

## Getting Started

### Backend Setup

1. **Start with Docker Compose** (recommended):
```bash
docker-compose up -d
```

Or manually:

2. **Create virtual environment**:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
```

3. **Install dependencies**:
```bash
pip install -r requirements.txt
```

4. **Configure database** (edit settings.py or use environment variables):
```bash
export DB_NAME=goalsquad
export DB_USER=goalsquad
export DB_PASSWORD=goalsquad
export DB_HOST=localhost
```

5. **Run migrations**:
```bash
python manage.py migrate
```

6. **Create superuser** (optional):
```bash
python manage.py createsuperuser
```

7. **Run server**:
```bash
python manage.py runserver
```

API available at: http://localhost:8000/api/

### Mobile Setup

1. **Install dependencies**:
```bash
cd mobile
npm install
```

2. **Start Expo**:
```bash
npm start
```

3. **Run on device**:
- Scan QR code with Expo Go app (iOS/Android)
- Press `i` for iOS simulator
- Press `a` for Android emulator

## API Endpoints

### Authentication
- `POST /api/auth/register/` - Register new user
- `POST /api/auth/login/` - Get JWT tokens
- `POST /api/auth/refresh/` - Refresh access token
- `GET /api/auth/me/` - Get current user profile

### Users
- `GET /api/users/search/?q=` - Search users by username

### Goals
- `GET /api/goals/` - List all visible goal rooms
- `GET /api/goals/my_rooms/` - List user's goal rooms
- `GET /api/goals/active/` - List active goal rooms
- `POST /api/goals/` - Create goal room
- `GET /api/goals/{id}/` - Get goal details
- `GET /api/goals/{id}/leaderboard/` - Get leaderboard
- `GET /api/goals/{id}/feed/` - Get goal activity feed
- `POST /api/goals/{id}/join/` - Join goal room
- `POST /api/goals/{id}/leave/` - Leave goal room

### Check-ins
- `GET /api/checkins/feed/` - Get activity feed
- `POST /api/checkins/` - Create check-in
- `POST /api/checkins/{id}/cheer/` - Cheer a check-in
- `DELETE /api/checkins/{id}/uncheer/` - Remove cheer

### Friendships
- `GET /api/friendships/friends/` - List friends
- `GET /api/friendships/pending/` - List pending requests
- `POST /api/friendships/` - Send friend request
- `POST /api/friendships/{id}/accept/` - Accept request
- `POST /api/friendships/{id}/decline/` - Decline request

### Invites
- `GET /api/invites/pending/` - List pending goal invites
- `POST /api/invites/` - Send goal invite
- `POST /api/invites/{id}/accept/` - Accept invite
- `POST /api/invites/{id}/decline/` - Decline invite

### Achievements
- `GET /api/achievements/` - List user's achievements

## Data Models

### User
Extended Django user with:
- Profile (avatar, bio)
- Stats (check-ins, completed goals, streaks)

### GoalRoom
A shared goal with:
- Title, description, emoji
- Goal type (cumulative/streak/milestone)
- Target value and unit
- Start/end dates
- Privacy settings

### GoalMembership
Links users to goal rooms with:
- Role (owner/member)
- Progress tracking
- Streak tracking

### CheckIn
Progress log entry with:
- Value logged
- Optional note and photo
- Cheer count

### Achievement
Badges earned for:
- First check-in
- Streaks (7, 30, 100 days)
- Progress milestones (50%, 100%)
- Social engagement (cheers given)

## Design Decisions

1. **Denormalized stats** - User and membership models cache computed stats for fast reads

2. **Bidirectional friendships** - Stored as directional records for flexibility in handling pending states

3. **JWT auth** - Stateless authentication ideal for mobile clients

4. **Goal types** - Three types cover most common goal patterns while keeping UX simple

5. **Cheers over likes** - Positive, encouraging language reinforces the supportive nature of the app

## Future Enhancements

- Push notifications
- Photo check-ins with image upload
- Health app integrations (Apple Health, Google Fit, Strava)
- Teams within goal rooms
- Public goal discovery
- Premium features

## License

MIT
