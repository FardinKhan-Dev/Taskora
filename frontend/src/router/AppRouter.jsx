import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// --- Static Imports (Pages that aren't heavy or used immediately) ---
import LandingPage from '../Pages/LandingPage';
import LoginPage from '../Pages/LoginPage';
import RegisterPage from '../Pages/RegisterPage';
import NotFoundPage from '../Pages/NotFoundPage';
import ProtectedRoute from './ProtectedRoutes';

// --- Lazy Imports (Ensuring all complex pages are dynamically loaded) ---
const LazyDashboardPage = React.lazy(() => import('../Pages/DashboardPage'));
const LazyTasksPage = React.lazy(() => import('../Pages/TasksPage'));
const LazyProjectsPage = React.lazy(() => import('../Pages/ProjectsPage'));
const LazyAnalyticsPage = React.lazy(() => import('../Pages/AnalyticsPage'));
const LazyProjectAnalyticsPage = React.lazy(() => import('../Pages/ProjectAnalyticsPage'));
const LazyProjectDetailsPage = React.lazy(() => import('../Pages/ProjectDetailsPage'));
const LazyTeamPage = React.lazy(() => import('../Pages/TeamPage'));
const LazyMessagePage = React.lazy(() => import('../Pages/MessagePage'))


// We renamed the general profile page to SettingsPage for clarity
const LazyProfilePage = React.lazy(() => import('../Pages/ProfilePage'));


// Authentication/Security Pages
const LazyForgotPasswordPage = React.lazy(() => import('../Pages/ForgotPasswordPage'));
const LazyResetPasswordPage = React.lazy(() => import('../Pages/ResetPasswordPage'));
const LazyVerifyEmailPage = React.lazy(() => import('../Pages/VerifyEmailPage'));


const AppRouter = () => {
    return (
        <BrowserRouter>
            <React.Suspense fallback={<div className="flex items-center justify-center h-screen">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <p className="ml-3 text-gray-700 dark:text-gray-300">Loading...</p></div>}>
                <div className="dark">
                    <Routes>
                        {/* --- PUBLIC AUTH ROUTES --- */}
                        <Route path="/" element={<LandingPage />} />
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />

                        {/* Implemented Security Routes */}
                        <Route path="/forgotPassword" element={<LazyForgotPasswordPage />} />
                        <Route path="/verifyEmail/:token" element={<LazyVerifyEmailPage />} />
                        <Route path="/resetPassword/:token" element={<LazyResetPasswordPage />} />

                        {/* --- PROTECTED ROUTES --- */}
                        <Route element={<ProtectedRoute />}>
                            {/* Core Navigation */}
                            <Route path="/dashboard" element={<LazyDashboardPage />} />
                            <Route path="/tasks" element={<LazyTasksPage />} />
                            <Route path="/analytics" element={<LazyAnalyticsPage />} />
                            <Route path="/team" element={<LazyTeamPage />} />
                            <Route path="/messages" element={<LazyMessagePage />} />

                            {/* Project Routes */}
                            <Route path="/projects" element={<LazyProjectsPage />} />
                            <Route path="/projects/:id" element={<LazyProjectDetailsPage />} />
                            <Route path="/projects/:projectId/analytics" element={<LazyProjectAnalyticsPage />} />

                            {/* User & Settings Routes */}
                            <Route path="/profile" element={<LazyProfilePage />} />
                        </Route>

                        {/* Catch-all route */}
                        <Route path="*" element={<NotFoundPage />} />
                    </Routes>
                </div>
            </React.Suspense>
        </BrowserRouter>
    );
};

export default AppRouter;