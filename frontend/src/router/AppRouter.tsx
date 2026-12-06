import React from 'react';
import { Routes, Route } from 'react-router-dom';

// --- Static Imports ---
import LandingPage from '@/Pages/LandingPage';
import LoginPage from '@/Pages/LoginPage';
import RegisterPage from '@/Pages/RegisterPage';
import NotFoundPage from '@/Pages/NotFoundPage';
import ProtectedRoute from '@/router/ProtectedRoutes';
import AppLayout from '@/layout/AppLayout';

// --- Lazy Imports ---
const LazyDashboardPage = React.lazy(() => import('@/Pages/DashboardPage'));
const LazyTasksPage = React.lazy(() => import('@/Pages/TasksPage'));
const LazyKanbanPage = React.lazy(() => import('@/Pages/KanbanPage'));
const LazyProjectsPage = React.lazy(() => import('@/Pages/ProjectsPage'));
const LazyAnalyticsPage = React.lazy(() => import('@/Pages/AnalyticsPage'));
const LazyProjectAnalyticsPage = React.lazy(() => import('@/Pages/ProjectAnalyticsPage'));
const LazyProjectDetailsPage = React.lazy(() => import('@/Pages/ProjectDetailsPage'));
const LazyTeamPage = React.lazy(() => import('@/Pages/TeamPage'));
const LazyMessagePage = React.lazy(() => import('@/Pages/MessagePage'));
const LazyProfilePage = React.lazy(() => import('@/Pages/ProfilePage'));
const LazySettingsPage = React.lazy(() => import('@/Pages/SettingsPage'));
const LazySearchResultsPage = React.lazy(() => import('@/Pages/SearchResultsPage'));

// --- Auth / Security Pages ---
const LazyForgotPasswordPage = React.lazy(() => import('@/Pages/ForgotPasswordPage'));
const LazyResetPasswordPage = React.lazy(() => import('@/Pages/ResetPasswordPage'));
const LazyVerifyEmailPage = React.lazy(() => import('@/Pages/VerifyEmailPage'));

const AppRouter: React.FC = () => {
  return (
    <Routes>
      {/* --- PUBLIC ROUTES --- */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgotPassword" element={<LazyForgotPasswordPage />} />
      <Route path="/verifyEmail/:token" element={<LazyVerifyEmailPage />} />
      <Route path="/resetPassword/:token" element={<LazyResetPasswordPage />} />

      {/* --- PROTECTED ROUTES --- */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<LazyDashboardPage />} />
          <Route path="/tasks" element={<LazyTasksPage />} />
          <Route path="/tasks/kanban" element={<LazyKanbanPage />} />
          <Route path="/analytics" element={<LazyAnalyticsPage />} />
          <Route path="/team" element={<LazyTeamPage />} />
          <Route path="/messages" element={<LazyMessagePage />} />
          <Route path="/projects" element={<LazyProjectsPage />} />
          <Route path="/projects/:id" element={<LazyProjectDetailsPage />} />
          <Route path="/projects/:projectId/analytics" element={<LazyProjectAnalyticsPage />} />
          <Route path="/profile" element={<LazyProfilePage />} />
          <Route path="/settings" element={<LazySettingsPage />} />
          <Route path="/search" element={<LazySearchResultsPage />} />
        </Route>
      </Route>

      {/* --- CATCH-ALL --- */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default AppRouter;
