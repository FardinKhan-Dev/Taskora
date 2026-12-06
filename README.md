# 🚀 Taskora (v2.0.0) - Plan Smart with AI.

> A modern, full-stack TypeScript task management platform with AI-driven analytics, Kanban & Schedule views, and real-time collaboration.

![Taskora Banner](./docs/screenshots/TaskFlow-banner.png)

[![Version](https://img.shields.io/badge/version-2.0.0-465FFF?style=for-the-badge)](./frontend/package.json)
[![Live Demo](https://img.shields.io/badge/demo-live-success?style=for-the-badge)](https://taskflow-zeta-taupe.vercel.app/)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-connect-0077B5?style=for-the-badge&logo=linkedin)](https://linkedin.com/in/fardin-khan-dev)
[![GitHub](https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge&logo=github)](https://github.com/FardinKhan-Dev)

---

## 📸 Screenshots

### Dashboard Overview
![Dashboard](./docs/screenshots/dashboard-preview.png)

### AI-Powered Analytics
![Analytics](./docs/screenshots/analytics-preview.png)

### Project Collaboration
![Projects](./docs/screenshots/project-preview.png)

---

## ✨ Key Features

### 📋 Smart Task Management
- **Personal & Project Tasks** - Organize work across personal and shared project workspaces
- **Kanban & List Views** - Switch seamlessly between interactive Kanban boards and structured task lists
- **Schedule & Due Today** - Dedicated schedule tracking with `Due Today` focus and smart reminders
- **Priority & Subtasks** - Color-coded priorities, tags, and AI-generated subtasks
- **Email Notifications** - Branded Handlebars templates for welcome, verification, password reset, and project invitations

### 🤖 AI Integration
- **Task Summaries & Triage** - AI-generated task insights and priority suggestions using Google Gemini
- **Subtask Generation** - Break complex tasks into actionable subtasks automatically
- **Personal & Project Analytics** - Automated workload summaries and bottleneck detection

### 👥 Team Collaboration
- **Project Management** - Create and manage multiple projects with member invitations
- **Role-Based Access Control (RBAC)** - Owner, Admin, Member, and Viewer permissions
- **Real-Time Messaging & Sync** - Live project updates and team chat powered by Socket.IO

### 🎨 Modern UI/UX
- **Obsidian Dark Mode & Light Mode** - Sleek `#09090b` obsidian dark theme alongside crisp light mode
- **Multi-Language Support** - Internationalization powered by `i18next`
- **Responsive Design** - Seamless experience across desktop, tablet, and mobile

---

## 🛠️ Tech Stack

### Frontend
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-7-CA4245?style=flat-square&logo=react-router&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.9-764ABC?style=flat-square&logo=redux&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?style=flat-square&logo=playwright&logoColor=white)

- **React 19 + TypeScript** - Type-safe UI with lazy-loaded routes and concurrent rendering
- **Redux Toolkit (RTK Query)** - Centralized state, caching, and `/api/v2` integration
- **Tailwind CSS v4 + HeroUI** - Utility-first design system with custom obsidian dark tokens
- **React Hook Form + Zod 4** - Strict client-side schema validation
- **React Router v7** - Client-side routing with protected route guards
- **Socket.IO Client** - Real-time task, project, and notification updates
- **Vite 7** - Fast HMR development and optimized production bundles

### Backend
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=node.js&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-5-000000?style=flat-square&logo=fastify)
![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white)

- **Node.js 22 + TypeScript (`tsx`)** - Strict TypeScript backend with zero `any` warnings
- **Fastify 5 (`/api/v2`)** - High-performance REST API with `fastify-type-provider-zod`
- **MongoDB + Mongoose 8** - Schema-driven data modeling and aggregations
- **Redis (`ioredis`) + BullMQ** - Caching, pub/sub, and background worker queues (AI, Email, Reminders)
- **Socket.IO** - Real-time bidirectional communication

### AI, Testing & DevOps
![Google AI](https://img.shields.io/badge/Google_Gemini-AI-4285F4?style=flat-square&logo=google&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Images-3448C5?style=flat-square&logo=cloudinary&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI-2088FF?style=flat-square&logo=github-actions&logoColor=white)

- **Testing**: Backend unit & `fastify.inject()` integration tests (`tsx --test`), Frontend Playwright E2E tests
- **Code Quality**: ESLint 9/10 flat configs + TypeScript `tsc --noEmit` across both packages
- **CI/CD**: Automated GitHub Actions workflow (`.github/workflows/ci.yml`) on every push and PR

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                   Frontend (React 19 + TS)                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Dashboard   │  │ Tasks/Kanban │  │  Analytics   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└────────────────────────┬────────────────────────────────────┘
                         │ REST API (/api/v2) + WebSocket
┌────────────────────────┴────────────────────────────────────┐
│                Backend (Fastify 5 + TypeScript)             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   API Server │  │BullMQ Worker │  │   Socket.IO  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────┬────────────────┬──────────────────┬──────────────┘
          │                │                  │
   ┌──────┴──────┐  ┌──────┴──────┐   ┌──────┴──────┐
   │   MongoDB   │  │    Redis    │   │ Cloudinary  │
   └─────────────┘  └─────────────┘   └─────────────┘
```

---

## 💻 Local Development Setup

### Prerequisites
- Node.js 20+ (Node 22 recommended) and npm
- MongoDB 7+
- Redis 7+
- Google Gemini API Key

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/FardinKhan-Dev/Taskora.git
cd Taskora
```

2. **Install dependencies**
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install --legacy-peer-deps
```

3. **Environment Configuration**

Copy `.env.example` to `.env` in both `backend/` and `frontend/`:

```env
# Backend .env
NODE_ENV=development
PORT=3000
WORKER_PORT=8080

# Frontend URL & CORS (Browser runs on host, so keep localhost even in Docker)
CORS_ORIGIN=http://localhost:5173
FRONTEND_URL=http://localhost:5173

# Database (MongoDB)
# Docker local MongoDB:
DEV_MONGODB_URI=mongodb://mongodb:27017/taskmanager
# Non-Docker local or MongoDB Atlas (Production):
MONGODB_URI=mongodb://localhost:27017/taskmanager

# Redis (Cache & BullMQ Queues)
# Docker local Redis:
DEV_REDIS_URL=redis://redis:6379
REDIS_HOST=redis
REDIS_PORT=6379
# Non-Docker / Cloud Redis (Redis Labs or Upstash):
REDIS_URL=redis://default:YOUR_PASSWORD@YOUR_ENDPOINT:6379

# JWT Authentication
JWT_ACCESS_SECRET=your-super-secret-access-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key
ACCESS_TOKEN_EXPIRES_IN=30m
REFRESH_TOKEN_EXPIRES_IN=7d

# Google OAuth2
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3000/api/v2/auth/google/callback

# Google Gemini AI
GEMINI_API_KEY=your-gemini-api-key-here

# Cloudinary (Optional - for avatar/image uploads)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Email (Nodemailer SMTP)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=Taskora <your-email@gmail.com>

# Frontend .env
VITE_API_URL=http://localhost:3000
```

4. **Start Development Servers**

```bash
# Terminal 1 - Start MongoDB & Redis
docker compose up mongodb redis

# Terminal 2 - Start Backend (API + Worker)
cd backend
npm run dev

# Terminal 3 - Start Frontend
cd frontend
npm run dev
```

5. **Access Application**
- Frontend: http://localhost:5173
- Backend API (`/api/v2`): http://localhost:3000
- API Health: http://localhost:3000/health

---

## 🧪 Testing & Quality Checks

### Backend
```bash
cd backend
npm run lint       # ESLint check (0 errors, 0 warnings)
npm run typecheck  # TypeScript check (tsc --noEmit)
npm test           # 16 unit + fastify.inject() integration tests
```

### Frontend
```bash
cd frontend
npm run lint       # ESLint check
npm run typecheck  # TypeScript check (tsc -b --noEmit)
npm run test:e2e   # 9 Playwright E2E browser tests
npm run build      # Production build verification
```

---

## 🐳 Docker Deployment

### Development
```bash
cd backend
npm run docker:up:dev
```

### Production
```bash
cd backend
npm run docker:up:prod
```

**Access:**
- Application: http://localhost:5173
- API: http://localhost:3000

**Stop containers:**
```bash
cd backend
npm run docker:down:prod
```

---

## 📁 Project Structure

```
Task Management App/
├── .github/workflows/ci.yml  # GitHub Actions CI pipeline
├── backend/
│   ├── src/
│   │   ├── config/           # DB & Redis configuration
│   │   ├── controllers/      # Request handlers
│   │   ├── middleware/       # JWT auth & RBAC authorization
│   │   ├── models/           # Mongoose schemas
│   │   ├── plugins/          # Fastify CORS, OAuth, Redis, Socket.IO, Zod
│   │   ├── queues/           # BullMQ queues & workers (AI, Email, Reminders)
│   │   ├── routes/           # /api/v2 route definitions
│   │   ├── services/         # AI, Analytics, Cache, Cloudinary, JWT
│   │   ├── templates/        # Taskora Handlebars email templates
│   │   ├── utils/            # Sanitization, CORS, schemas, logger
│   │   ├── server.ts         # Fastify API entry point
│   │   └── worker.ts         # BullMQ worker entry point
│   ├── tests/                # Unit & fastify.inject() integration tests
│   └── package.json          # v2.0.0
├── frontend/
│   ├── e2e/                  # Playwright E2E tests
│   ├── public/               # Static assets & Taskora logo
│   ├── src/
│   │   ├── components/       # Reusable UI, charts, forms, modals
│   │   ├── context/          # Theme & Language providers
│   │   ├── features/         # RTK Query APIs & Redux slices
│   │   ├── hooks/            # Custom React hooks
│   │   ├── layout/           # AppLayout, AppSidebar, AppHeader
│   │   ├── Pages/            # Landing, Dashboard, Tasks, Kanban, Projects, Analytics
│   │   ├── router/           # AppRouter & ProtectedRoutes
│   │   └── App.tsx           # Root component
│   ├── playwright.config.ts
│   └── package.json          # v2.0.0
├── CASE_STUDY.md
└── README.md
```

---

## 🛣️ Roadmap

### ✅ Completed in v2.0.0
- [x] Full TypeScript migration (Frontend & Backend)
- [x] Interactive Kanban board interface (`/tasks/kanban`)
- [x] Schedule & `Due Today` task filtering
- [x] Global search (`/search`) & multi-language support (`i18next`)
- [x] Obsidian dark mode & light mode
- [x] AI-powered task triage, subtasks & analytics (Google Gemini)
- [x] Real-time collaboration & team chat (Socket.IO)
- [x] Automated Backend tests (`tsx --test` + `fastify.inject`), Playwright E2E, ESLint & GitHub Actions CI

### Planned Features
- [ ] File attachments on tasks
- [ ] Reusable task templates
- [ ] Mobile app (React Native)
- [ ] Offline mode with background sync

---

## 👨‍💻 About the Developer

**Fardin Khan** - Full-Stack Developer

### 🔗 Connect With Me
- 💼 **LinkedIn:** [linkedin.com/in/fardin-khan-dev](https://linkedin.com/in/fardin-khan-dev)
- 🐙 **GitHub:** [github.com/FardinKhan-Dev](https://github.com/FardinKhan-Dev)
- 📧 **Email:** fardinkhan8637@gmail.com

---

## 📸 More Screenshots

### Landing Page
![Landing Page](./docs/screenshots/landingpage.png)

### Dashboard Dark Mode
![Dark Mode](./docs/screenshots/dashboard-previewDark.png)

### Mobile View

| Dashboard | Tasks | Analytics |
| :---: | :---: | :---: |
| <img src="./docs/screenshots/dashboardMobileview.png" alt="Mobile View Dashboard" width="240" /> | <img src="./docs/screenshots/tasksMobileview.png" alt="Mobile View Dark" width="240" /> | <img src="./docs/screenshots/analyticsMobileview.png" alt="Mobile View Tasks" width="240" /> |

---

<div align="center">

### ⭐ If you found this project interesting, please consider giving it a star!

**Built with ❤️ by Fardin Khan**

[![GitHub](https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge&logo=github)](https://github.com/FardinKhan-Dev)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0077B5?style=for-the-badge&logo=linkedin)](https://linkedin.com/in/fardin-khan-dev)

</div>
