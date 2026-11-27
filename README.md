# HabitTracking Backend API

Production-ready, high-performance Node.js & PostgreSQL backend for the HabitTracking application, completely replacing Supabase.

---

## 🛠 Tech Stack

- **Runtime**: Node.js (>= 18)
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL with native connection pooling (`pg`)
- **Authentication**: JWT (Access Token + Refresh Token rotation with database revocation) + bcrypt password hashing
- **Validation**: Zod schema validation
- **Security**: Helmet, CORS, Rate Limiting (`express-rate-limit`)
- **Logging**: Winston logger + Morgan HTTP request logger

---

## 📁 Architecture & Directory Structure

```
backend/
├── migrations/           # Numbered SQL migrations
│   ├── 001_create_users.sql
│   ├── 002_create_profiles.sql
│   ├── 003_create_habits.sql
│   ├── 004_create_habit_logs.sql
│   ├── 005_create_friendships.sql
│   ├── 006_create_challenges.sql
│   ├── 007_create_challenge_participants.sql
│   ├── 008_create_refresh_tokens.sql
│   └── 009_create_indexes.sql
├── src/
│   ├── config/           # Database pool, Environment parsing
│   ├── controllers/      # Express controllers (thin layer)
│   ├── middleware/       # Auth, rateLimiter, validate, errorHandler
│   ├── routes/           # REST endpoints
│   ├── scripts/          # Database migration & seed runners
│   ├── services/         # Core business logic & database queries
│   ├── utils/            # JWT, password hashing, logger, response formatter
│   ├── validators/       # Zod schemas for input validation
│   ├── app.ts            # Express application setup
│   └── server.ts         # Server boot & graceful shutdown
├── .env.example
├── package.json
└── tsconfig.json
```

---

## 🚀 Getting Started Locally

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your details:
```bash
cp .env.example .env
```

Ensure your PostgreSQL instance is running and update `DATABASE_URL`:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/habittracking
DATABASE_SSL=false
PORT=5000
JWT_ACCESS_SECRET=your_32_char_minimum_secret_key_here
JWT_REFRESH_SECRET=your_32_char_minimum_secret_key_here
```

### 3. Run Migrations & Seed Data
```bash
# Run all pending SQL migrations
npm run migrate

# Seed preset challenges and demo account
npm run seed
```

### 4. Start Development Server
```bash
npm run dev
```

The server will be live at `http://localhost:5000`.
Health check: `http://localhost:5000/api/health`

---

## 📚 Complete REST API Reference

All requests and responses use `application/json`. Protected endpoints require header:
`Authorization: Bearer <accessToken>`

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new user + auto-create profile | No |
| `POST` | `/api/auth/login` | Login user, returns access + refresh token | No |
| `POST` | `/api/auth/refresh` | Refresh expired access token using refresh token | No |
| `POST` | `/api/auth/logout` | Revoke refresh token | Yes |
| `GET` | `/api/auth/me` | Fetch authenticated user profile & gamification stats | Yes |
| `PATCH`| `/api/auth/me` | Update display name, bio, or avatar | Yes |
| `PATCH`| `/api/auth/me/password` | Change password (revokes existing sessions) | Yes |

### 📋 Habits (`/api/habits`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/habits` | List active habits for user | Yes |
| `POST` | `/api/habits` | Create new habit | Yes |
| `GET` | `/api/habits/:id` | Get habit by ID | Yes |
| `PATCH`| `/api/habits/:id` | Update habit details | Yes |
| `DELETE`| `/api/habits/:id` | Delete habit (cascades logs) | Yes |

### 📅 Tracking & Logs (`/api/logs`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/logs` | Query habit logs (supports `habitId`, `startDate`, `endDate`) | Yes |
| `POST` | `/api/logs/checkin` | Check in habit for date (upsert + awards streak XP) | Yes |
| `DELETE`| `/api/logs/checkin` | Un-check habit for date | Yes |
| `GET` | `/api/logs/stats/:habitId` | Get streak & weekly completion rate | Yes |

### 🏆 Profile & Gamification (`/api/profile`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/profile` | Get current user's profile and badges | Yes |
| `GET` | `/api/profile/search?email=` | Search user profiles by email | Yes |
| `GET` | `/api/profile/:userId` | Get public profile of another user | Yes |
| `PATCH`| `/api/profile/stats` | Update XP, Level, and Points | Yes |
| `POST` | `/api/profile/badges` | Unlock a badge | Yes |
| `POST` | `/api/profile/check-achievements` | Evaluate & unlock earned achievements | Yes |

### 👥 Social & Challenges (`/api/social`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/social/friends` | List accepted friends with stats | Yes |
| `POST` | `/api/social/friends` | Add friend by email | Yes |
| `DELETE`| `/api/social/friends/:friendId` | Remove a friend | Yes |
| `GET` | `/api/social/challenges` | List all challenges (preset & community) | Yes |
| `POST` | `/api/social/challenges` | Create a new challenge (auto-joins creator) | Yes |
| `POST` | `/api/social/challenges/:id/join` | Join a challenge | Yes |
| `PATCH`| `/api/social/challenges/:id/progress` | Update user progress count in challenge | Yes |
| `GET` | `/api/social/challenges/:id/leaderboard` | View challenge participant leaderboard | Yes |

---

## 🌐 Deploying to Render (Production)

Follow these steps to deploy on [Render Dashboard](https://dashboard.render.com/):

### Step 1: Create a PostgreSQL Database on Render
1. In Render Dashboard, click **New +** -> **PostgreSQL**.
2. Set:
   - **Name**: `habit-tracking-db`
   - **Database**: `habittracking`
   - **Region**: Select closest to your users
   - **Instance Type**: Free or Starter
3. Click **Create Database**.
4. Once created, copy the **Internal Database URL** (or **External Database URL** if deploying web service outside Render).

### Step 2: Deploy Web Service on Render
1. In Render Dashboard, click **New +** -> **Web Service**.
2. Connect your Git repository.
3. Configure the settings:
   - **Name**: `habit-tracking-api`
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install && npm run build && npm run migrate && npm run seed`
   - **Start Command**: `npm start`
4. Add Environment Variables under **Environment**:
   - `NODE_ENV`: `production`
   - `PORT`: `10000` (or leave default for Render)
   - `DATABASE_URL`: *(paste Render Postgres Connection String)*
   - `DATABASE_SSL`: `true`
   - `JWT_ACCESS_SECRET`: *(generate random 64-character string)*
   - `JWT_REFRESH_SECRET`: *(generate random 64-character string)*
   - `CORS_ORIGIN`: `*`
5. Set Health Check Path: `/api/health`
6. Click **Create Web Service**.

Render will automatically build TypeScript, apply migrations, seed the database, and start the service!
