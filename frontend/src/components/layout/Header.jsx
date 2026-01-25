import React, { useState, useRef, useEffect } from 'react';
import { Menu, Search, Bell, ChevronDown, User, Settings, LogOut, Moon, Sun } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { useLogoutMutation } from '../../features/auth/authApi';

const Header = ({ toggleSidebar }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [isDarkMode, setIsDarkMode] = useState(() => {
        return localStorage.getItem('darkMode') === 'true' ||
            (!localStorage.getItem('darkMode') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    });
    const menuRef = useRef(null);
    const { user } = useAuth();

    // Search State
    const [searchQuery, setSearchQuery] = useState('');
    const navigate = useNavigate();

    const [logout] = useLogoutMutation();

    const handleSearch = (e) => {
        if (e.key === 'Enter' && searchQuery.trim()) {
            navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
            setIsMenuOpen(false);
        }
    };

    // Sync dark mode with system & persist
    useEffect(() => {
        const root = document.documentElement;
        if (isDarkMode) {
            root.classList.add('dark');
            localStorage.setItem('darkMode', 'true');
        } else {
            root.classList.remove('dark');
            localStorage.setItem('darkMode', 'false');
        }
    }, [isDarkMode]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [menuRef]);

    const handleLogout = async () => {
        try {
            await logout().unwrap();
        } catch (error) {
            console.error("Logout failed", error);
        }
    };

    const renderAvatar = () => {
        const initial = user?.name ? user.name[0].toUpperCase() : 'U';
        if (user?.avatar) {
            return (
                <img
                    src={user.avatar}
                    alt={`${user.name}'s avatar`}
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-white dark:ring-gray-700 shadow-md"
                />
            );
        }
        return (
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm ring-2 ring-white dark:ring-gray-700 shadow-md">
                {initial}
            </div>
        );
    };

    return (
        <header className="sticky top-0 z-40 h-16 w-full bg-[#F9FAFB] dark:bg-[#1b1c1d] backdrop-blur-xl shadow-lg border-b border-gray-200/50 dark:border-gray-700/50 flex items-center justify-between px-4 lg:px-8">

            {/* LEFT: Logo + Search */}
            <div className="flex items-center space-x-4">
                <button
                    onClick={toggleSidebar}
                    aria-label="Toggle sidebar"
                    className="p-2.5 rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700/60 transition-all duration-200 md:hidden"
                >
                    <Menu className="w-5 h-5" />
                </button>

                <div className="hidden lg:flex relative group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    <input
                        type="search"
                        placeholder="Search tasks, projects..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={handleSearch}
                        className="w-96 pl-11 pr-5 py-2.5 text-sm border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/30 bg-gray-50/80 dark:bg-[#282a2c] dark:text-white placeholder-gray-400 backdrop-blur-sm transition-all duration-100"
                    />
                </div>
            </div>

            {/* RIGHT: Actions */}
            <div className="flex items-center space-x-3">

                {/* Dark Mode Toggle */}
                <button
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    className="relative p-2.5 rounded-xl bg-gray-100 dark:bg-[#282a2c] hover:bg-gray-200 dark:hover:bg-gray-600 transition-all duration-300 group"
                    aria-label="Toggle dark mode"
                >
                    <motion.div
                        initial={false}
                        animate={{ rotate: isDarkMode ? 180 : 0 }}
                        transition={{ duration: 0.4, ease: "easeInOut" }}
                        className="relative w-5 h-5"
                    >
                        <Sun className={`absolute inset-0 w-5 h-5 text-yellow-500 transition-opacity duration-300 ${isDarkMode ? 'opacity-0' : 'opacity-100'}`} />
                        <Moon className={`absolute inset-0 w-5 h-5 rotate-90 text-blue-400 transition-opacity duration-300 ${isDarkMode ? 'opacity-100' : 'opacity-0'}`} />
                    </motion.div>
                    <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {isDarkMode ? 'Light Mode' : 'Dark Mode'}
                    </span>
                </button>

                {/* Notifications */}
                {/* <button
                    aria-label="Notifications"
                    className="relative p-2.5 rounded-xl text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700/60 transition-all duration-200 group"
                >
                    <Bell className="w-5 h-5" />
                    <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
                    </span>
                    <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                        3 new notifications
                    </span>
                </button> */}

                {/* User Menu */}
                <div className="relative" ref={menuRef}>
                    <button
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="flex items-center space-x-3 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700/60 transition-all duration-200 group"
                        aria-expanded={isMenuOpen}
                    >
                        {renderAvatar()}
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 hidden sm:block">
                            {user?.name || 'User'}
                        </span>
                        <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {/* Dropdown */}
                    {isMenuOpen && (
                        <motion.div
                            initial={{ opacity: 0, y: -10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -10, scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            className="absolute right-0 mt-3 w-64 origin-top-right rounded-2xl shadow-2xl bg-white dark:bg-gray-800 ring-1 ring-black ring-opacity-5 focus:outline-none z-50 overflow-hidden backdrop-blur-xl border border-gray-200/50 dark:border-gray-700/50"
                        >
                            <div className="p-3 border-b border-gray-200 dark:border-gray-700">
                                <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Signed in as</p>
                                <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user?.email}</p>
                            </div>
                            <div className="py-2">
                                <Link
                                    to="/profile"
                                    className="flex items-center px-4 py-3 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-200"
                                    onClick={() => setIsMenuOpen(false)}
                                >
                                    <User className="w-4 h-4 mr-3 text-gray-500" /> Profile
                                </Link>
                            </div>
                            <div className="border-t border-gray-200 dark:border-gray-700 py-2">
                                <button
                                    onClick={handleLogout}
                                    className="flex items-center w-full px-4 py-3 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 transition-all duration-200"
                                >
                                    <LogOut className="w-4 h-4 mr-3" /> Sign Out
                                </button>
                            </div>
                        </motion.div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;