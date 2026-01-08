# 🚀 AI-Powered Task Management System

> A modern, full-stack task management platform with AI-driven analytics and real-time collaboration

![TaskFlow Banner](./frontend/public/TaskFlow-banner.png)

[![Live Demo](https://img.shields.io/badge/demo-live-success?style=for-the-badge)](https://your-deployed-app.com)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-connect-0077B5?style=for-the-badge&logo=linkedin)](https://linkedin.com/in/fardin-khan-dev)
[![GitHub](https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge&logo=github)](https://github.com/FardinKhan-Dev)

---

## 📸 Screenshots

### Dashboard Overview
![Dashboard](./frontend/public/dashboard-preview.png)

### AI-Powered Analytics
![Analytics](./frontend/public/analytics-preview.png)

### Project Collaboration
![Projects](./frontend/public/project-preview.png)

---

## ✨ Key Features

### 📋 Smart Task Management
- **Personal & Project Tasks** - Organize work across multiple contexts
- **Priority System** - Intelligent task prioritization with color-coded indicators
- **Progress Tracking** - Visual progress bars and completion analytics
- **Due Date Management** - Never miss a deadline with smart reminders
- **Calendar View** - Visual task scheduling with drag-and-drop support
- **Email Notifications** - Automated alerts for task updates and deadlines

### 🤖 AI Integration
- **Task Summaries** - AI-generated task insights using Google Gemini
- **Priority Analysis** - Automated priority breakdown and recommendations
- **Trend Analysis** - 6-month productivity trend visualization
- **Smart Suggestions** - AI-powered task optimization tips

### 👥 Team Collaboration
- **Project Management** - Create and manage multiple projects
- **Role-Based Access** - Owner, Admin, Member, and Viewer roles
- **Real-Time Messaging** - Built-in project communication with Socket.io
- **Member Management** - Add, remove, and assign tasks to team members

### 📊 Analytics & Insights
- **Comprehensive Dashboard** - Overview of all tasks and projects
- **Monthly Reports** - Track completion rates and productivity
- **Daily/Weekly/Monthly Trends** - Visualize productivity patterns
- **Recent Activity Feed** - Stay updated with team progress

### 🎨 Modern UI/UX
- **Dark Mode** - Beautiful dark theme with smooth transitions
- **Responsive Design** - Seamless experience across all devices
- **Smooth Animations** - Polished micro-interactions
- **Glassmorphism Effects** - Modern, premium design aesthetic

---

## 🛠️ Tech Stack

### Frontend
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-6-CA4245?style=flat-square&logo=react-router&logoColor=white)
![Socket.io Client](https://img.shields.io/badge/Socket.io-4-010101?style=flat-square&logo=socket.io)

- **React 18** - Modern UI with hooks and concurrent features
- **TailwindCSS** - Utility-first styling with custom design system
- **React Router v6** - Client-side routing with lazy loading
- **Socket.io Client** - Real-time updates
- **Vite** - Lightning-fast development and optimized builds

### Backend
![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=node.js&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-4-000000?style=flat-square&logo=fastify)
![MongoDB](https://img.shields.io/badge/MongoDB-7-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?style=flat-square&logo=redis&logoColor=white)

- **Node.js 20** - Server-side JavaScript runtime
- **Fastify** - High-performance web framework (3x faster than Express)
- **MongoDB** - NoSQL database for flexible data modeling
- **Mongoose** - Elegant MongoDB object modeling
- **Redis** - In-memory caching and queue management
- **BullMQ** - Robust job queue for background tasks

### AI & External Services
![Google AI](https://img.shields.io/badge/Google_Gemini-AI-4285F4?style=flat-square&logo=google&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-Images-3448C5?style=flat-square&logo=cloudinary&logoColor=white)

- **Google Gemini API** - Advanced AI for task analysis and insights
- **Socket.io** - Real-time bidirectional communication
- **Cloudinary** - Cloud-based image storage and optimization

### DevOps & Tools
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker&logoColor=white)
![Git](https://img.shields.io/badge/Git-Version_Control-F05032?style=flat-square&logo=git&logoColor=white)

- **Docker** - Containerized development and deployment
- **Docker Compose** - Multi-container orchestration
- **Nodemon** - Hot-reload during development

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend (React)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Dashboard   │  │   Projects   │  │  Analytics   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└────────────────────────┬────────────────────────────────────┘
                         │ REST API + WebSocket
┌────────────────────────┴────────────────────────────────────┐
│                    Backend (Fastify)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   API Server │  │    Worker    │  │   Socket.io  │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────┬────────────────┬──────────────────┬──────────────┘
          │                │                  │
   ┌──────┴──────┐  ┌──────┴──────┐   ┌──────┴──────┐
   │   MongoDB   │  │    Redis    │   │  Cloudinary │
   └─────────────┘  └─────────────┘   └─────────────┘
```

---

## 🚀 Live Demo

**🔗 [View Live Application](https://your-deployed-app.com)**

> 🚧 **Coming Soon** - Currently deploying to production. Live URL will be updated shortly!

### Demo Credentials
Try the app with these test accounts:

```
📧 Email: demo@taskflow.com
🔑 Password: Demo123!
```

> 
> **Tip:** Feel free to register your own account to explore all features!

---

## 💻 Local Development Setup

### Prerequisites
- Node.js 18+ and npm
- MongoDB 6+
- Redis 7+
- Google Gemini API Key

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/FardinKhan-Dev/Task-Management-App-with-AI.git
cd Task-Management-App-with-AI
```

2. **Install dependencies**
```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

3. **Environment Configuration**

Create `.env` files in the backend directory:

```env
# Backend .env
NODE_ENV=development
PORT=3000

# Frontend URL for CORS
CORS_ORIGIN=http://localhost:5173
FRONTEND_URL=http://localhost:5173

# Database
MONGODB_URI=mongodb://localhost:27017/taskmanager
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_URL=your-redis-url-from-upstash

# JWT
JWT_ACCESS_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-jwt-key
ACCESS_TOKEN_EXPIRES_IN=30m
REFRESH_TOKEN_EXPIRES_IN=7d

# Google OAuth Settings
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3000/api/v1/auth/google/callback


# Google Gemini AI
GEMINI_API_KEY=your-gemini-api-key

# Cloudinary (Optional)
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Email Settings
EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your-email@example.com
EMAIL_PASS=your-email-password
EMAIL_FROM=TaskFlow <your-email@example.com>

# frontend .env
VITE_API_URL=http://localhost:3000
```

4. **Start Development Servers**

```bash
# Terminal 1 - Start MongoDB & Redis
docker-compose up mongodb redis

# Terminal 2 - Start Backend
cd backend
npm run dev

# Terminal 3 - Start Frontend
cd frontend
npm run dev
```

5. **Access Application**
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000
- API Health: http://localhost:3000/health

---

## 🐳 Docker Deployment

### Development
```bash
npm run docker:up:dev
```

### Production
```bash
npm run docker:up:prod
```

**Access:**
- Application: http://localhost:5173
- API: http://localhost:3000

**Stop containers:**
```bash
npm run docker:down:prod
```

---

## 📁 Project Structure

```
task-management-app/
├── backend/
│   ├── src/
│   │   ├── controllers/      # Request handlers
│   │   ├── models/           # Database schemas
│   │   ├── routes/           # API endpoints
│   │   ├── middleware/       # Custom middleware (auth, validation)
│   │   ├── utils/            # Helper functions
│   │   ├── services/         # Business logic
│   │   ├── worker.js         # Background job processor
│   │   └── server.js         # Application entry point
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Page components
│   │   ├── hooks/            # Custom React hooks
│   │   ├── context/          # Context providers
│   │   ├── router/           # Routing configuration
│   │   └── App.jsx           # Root component
│   ├── public/
│   │   └── assets/           # Static assets & screenshots
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## 🎯 Key Features Implementation

### Authentication & Authorization
- ✅ JWT-based authentication with HTTP-only cookies
- ✅ Role-based access control (RBAC)
- ✅ Protected routes and API endpoints
- ✅ Centralized authorization middleware

### Real-Time Features
- ✅ Live task updates across connected clients
- ✅ Real-time project messaging
- ✅ Instant notification delivery
- ✅ Collaborative task management

### Performance Optimizations
- ✅ Redis caching for frequently accessed data
- ✅ Lazy loading and code splitting
- ✅ Optimized database queries with indexing
- ✅ Image optimization via Cloudinary

### Security
- ✅ Input validation and sanitization
- ✅ Rate limiting on sensitive endpoints
- ✅ Helmet.js for security headers
- ✅ CORS configuration
- ✅ XSS and CSRF protection

---

## 📊 Performance Metrics

- ⚡ **Initial Load Time:** < 2 seconds
- 🚀 **API Response Time:** < 100ms (cached)
- 📦 **Bundle Size:** < 500KB (gzipped)
- ♿ **Accessibility Score:** 95+
- 📱 **Mobile Responsive:** 100%

---

## 🛣️ Roadmap

### ✅ Completed Features
- [x] Calendar view for task scheduling
- [x] Email notifications (verification, password reset, welcome emails)
- [x] AI-powered analytics
- [x] Real-time collaboration
- [x] Dark mode
- [x] Role-based access control

### Planned Features
- [ ] Kanban board interface
- [ ] File attachments
- [ ] Task templates
- [ ] Advanced filtering and search
- [ ] Mobile app (React Native)
- [ ] Offline mode with sync

---

## 🤝 Contributing

This is a portfolio project, but I welcome feedback and suggestions!

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📝 License

This project is created for portfolio demonstration purposes.

---

## 👨‍💻 About the Developer

**Fardin Khan** - Full-Stack Developer

I'm a passionate full-stack developer specializing in MERN stack applications with a focus on modern, scalable architecture and beautiful UIs.

### 🔗 Connect With Me
- 💼 **LinkedIn:** [linkedin.com/in/fardin-khan-dev](https://linkedin.com/in/fardin-khan-dev)
- 🐙 **GitHub:** [github.com/FardinKhan-Dev](https://github.com/FardinKhan-Dev)
- 📧 **Email:** fardinkhan8637@gmail.com

### 💼 Skills Demonstrated
- ✅ Full-Stack MERN Development
- ✅ RESTful API Design
- ✅ Real-Time Applications (WebSockets)
- ✅ AI Integration (Google Gemini)
- ✅ Database Design & Optimization
- ✅ Docker & Containerization
- ✅ Modern UI/UX Design
- ✅ State Management
- ✅ Authentication & Authorization
- ✅ Cloud Services Integration

---

## 🙏 Acknowledgments

- **Google Gemini** - AI-powered analytics
- **Cloudinary** - Image hosting and optimization
- **MongoDB** - Database platform
- **Fastify** - High-performance web framework
- **React** - UI framework

---

## 📸 More Screenshots

### Landing Page
![Landing Page](./frontend/public/LandingPage.png)

### Dark Mode
![Dark Mode](./frontend/public/dashboard-previewDark.png)

### Mobile View
![Mobile View](./frontend/public/MobileView.png)

---

<div align="center">

### ⭐ If you found this project interesting, please consider giving it a star!

**Built with ❤️ by Fardin Khan**

[![GitHub](https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge&logo=github)](https://github.com/FardinKhan-Dev)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0077B5?style=for-the-badge&logo=linkedin)](https://linkedin.com/in/fardin-khan-dev)

</div>
