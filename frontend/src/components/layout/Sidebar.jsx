import React, { useState } from 'react';
import {
    LayoutDashboard, CheckSquare, FolderOpen, Users, Settings,
    LogOut, ChevronLeft, ChevronRight, BarChart3, MessageSquare
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useLogoutMutation } from '../../features/auth/authApi';

const Sidebar = ({ onCollapse }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);
    const { user } = useAuth();
    const [logout] = useLogoutMutation();
    const location = useLocation();

    const handleLogout = async () => {
        try {
            await logout().unwrap();
        } catch (error) {
            console.error("Logout failed", error);
        }
    };

    const handleCollapse = () => {
        const newState = !isCollapsed;
        setIsCollapsed(newState);
        if (onCollapse) onCollapse(newState);
    };

    const menuItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
        { icon: CheckSquare, label: 'Tasks', path: '/tasks' },
        { icon: FolderOpen, label: 'Projects', path: '/projects' },
        { icon: Users, label: 'Team', path: '/team' },
        { icon: BarChart3, label: 'Analytics', path: '/analytics' },
        { icon: MessageSquare, label: 'Messages', path: '/messages' },
    ];

    const renderAvatar = () => {
        const initial = user?.name ? user.name[0].toUpperCase() : 'U';
        if (user?.avatar) {
            return (
                <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-8 h-8 rounded-full object-cover ring-2 ring-white dark:ring-gray-700"
                />
            );
        }
        return (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm ring-2 ring-white dark:ring-gray-700">
                {initial}
            </div>
        );
    };

    return (
        <aside
            className={`h-full bg-[#F9FAFB] dark:bg-[#1b1c1d] backdrop-blur-xl border-r border-gray-200/50 dark:border-gray-700/50 shadow-xl flex flex-col transition-all duration-300 ease-in-out ${
                isCollapsed ? 'w-20' : 'w-72'
            }`}
        >
            {/* Header with Logo */}
            <div className="relative">
                <div className="flex items-center justify-between p-3 border-b border-gray-200/50 dark:border-gray-700/50">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                            <span className="text-white font-bold text-lg">T</span>
                        </div>
                        {!isCollapsed && (
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white transition-opacity duration-300">
                                TaskFlow
                            </h1>
                        )}
                    </div>
                </div>

                {/* Collapse Button */}
                <button
                    onClick={handleCollapse}
                    className="absolute top-1/2 -right-4 transform -translate-y-1/2 w-8 h-8 bg-[#F9FAFB] dark:bg-[#1b1c1d] rounded-full shadow-lg flex items-center justify-center border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all z-50 hover:scale-105"
                >
                    {isCollapsed ? (
                        <ChevronRight className="w-5 h-5 dark:text-gray-600" />
                    ) : (
                        <ChevronLeft className="w-5 h-5 dark:text-gray-600" />
                    )}
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 px-3 py-4 space-y-1">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;
                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative group ${
                                isActive
                                    ? 'bg-blue-500 text-white shadow-md'
                                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                            }`}
                        >
                            <Icon
                                className={`w-5 h-5 ${
                                    isActive
                                        ? 'text-white'
                                        : 'text-gray-500 group-hover:text-blue-500'
                                }`}
                            />
                            {!isCollapsed && (
                                <span className="text-sm font-medium transition-opacity duration-200">
                                    {item.label}
                                </span>
                            )}
                        </Link>
                    );
                })}
            </nav>

            {/* Bottom Section */}
            <div className="border-t border-gray-200/50 dark:border-gray-700/50 p-3 space-y-2">
                <div
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl ${
                        isCollapsed ? 'justify-center' : ''
                    }`}
                >
                    {renderAvatar()}
                    {!isCollapsed && (
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                                {user?.name || 'User'}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                {user?.email}
                            </p>
                        </div>
                    )}
                </div>

                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-all"
                >
                    <LogOut className="w-5 h-5" />
                    {!isCollapsed && (
                        <span className="text-sm font-medium">Sign Out</span>
                    )}
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
