
# TaskFlow — Team Project Management System

A full-stack MERN project-management MVP with authentication, team projects, task assignment, task comments, and a Kanban board.

## Stack
- React + Vite
- Node.js + Express
- MongoDB + Mongoose
- JWT authentication + bcrypt password hashing

## Requirements
- Node.js 18+
- MongoDB local instance or MongoDB Atlas connection string

## Run locally

### 1) Backend
```bash
cd backend
cp .env.example .env
# Set MONGO_URI and JWT_SECRET in .env
npm install
npm run dev
```
Backend runs at `http://localhost:5000`.

### 2) Frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

## Main features
- Register and log in
- Create projects and invite teammates by their registered email
- Create, edit, delete and assign tasks
- Move tasks between To Do, In Progress and Done
- Add comments to tasks
- Project members can view and collaborate on project tasks

## Notes
This is a learning/demo MVP. For production, add email verification, password reset, rate limiting, audit logs, stronger authorization tests, file uploads, and WebSocket notifications. Configure a strong unique JWT secret and never commit `.env`.
