# Task Manager Web App

A full-stack task management application built with Node.js, Express, MongoDB, and a polished HTML/CSS/JS frontend.

## Features

- User registration and login (JWT auth)
- Task CRUD (create, read, update, delete)
- Priority and status assignment
- Dashboard summaries and completion metrics
- RESTful API structure
- Role-based access (`admin` and `user`)
- Task deadlines and reminders (next 24 hours)
- Scheduled reminder marker job every 30 minutes

## Stack

- Backend: Express.js + Mongoose
- Database: MongoDB
- Frontend: Vanilla HTML/CSS/JS (served by Express)

## Local Setup

1. Ensure MongoDB is running locally on default port `27017`.
2. Use the provided local URI in `.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/task_manager_web_app
```

3. Install dependencies:

```bash
npm install
```

4. Start server:

```bash
npm start
```

5. Open the app:

- http://localhost:5000

## API Overview

### Auth

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me` (protected)
- `PUT /api/auth/users/:id/role` (admin only)

### Tasks

- `GET /api/tasks` (protected)
- `POST /api/tasks` (protected)
- `PUT /api/tasks/:id` (protected)
- `DELETE /api/tasks/:id` (protected)

Optional query params for `GET /api/tasks`:

- `status=todo|in-progress|done`
- `priority=low|medium|high`
- `search=<title fragment>`
- `all=true` (admin only, view all users' tasks)

### Dashboard

- `GET /api/dashboard/summary` (protected)
- `GET /api/dashboard/reminders` (protected)

## Notes on Roles

- New users are created with `user` role by default.
- To grant admin permissions, log in as an admin and call:

```http
PUT /api/auth/users/:id/role
Content-Type: application/json
Authorization: Bearer <admin_token>

{
  "role": "admin"
}
```

## Project Structure

- `src/server.js`: app bootstrap + reminder cron
- `src/app.js`: middleware, routes, static hosting
- `src/models`: Mongoose models
- `src/controllers`: API handlers
- `src/routes`: REST endpoints
- `public`: frontend files
