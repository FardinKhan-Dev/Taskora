import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, Search, ArrowLeft, Sparkles, Moon, Sun, Monitor } from 'lucide-react';

export default function NotFoundPage() {
    const navigate = useNavigate();
    const [theme, setTheme] = useState('system');
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        const applyTheme = () => {
            if (theme === 'system') {
                const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                setIsDark(systemPrefersDark);
            } else {
                setIsDark(theme === 'dark');
            }
        };

        applyTheme();

        if (theme === 'system') {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            const handler = () => applyTheme();
            mediaQuery.addEventListener('change', handler);
            return () => mediaQuery.removeEventListener('change', handler);
        }
    }, [theme]);

    return (
        <div className={`h-full flex items-center justify-center transition-colors duration-500 ${isDark
                ? 'bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 text-gray-100'
                : 'bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 text-gray-900'
            }`}>
            {/* Animated Background Elements */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className={`absolute top-20 -right-40 w-96 h-96 rounded-full blur-3xl opacity-20 animate-pulse ${isDark ? 'bg-blue-600' : 'bg-blue-400'
                    }`}></div>
                <div className={`absolute bottom-20 -left-40 w-96 h-96 rounded-full blur-3xl opacity-20 animate-pulse ${isDark ? 'bg-purple-600' : 'bg-purple-400'
                    }`} style={{ animationDelay: '1s' }}></div>
            </div>

            {/* Content */}
            <div className="relative z-10 max-w-3xl mx-auto my-20 px-6 text-center">
                {/* Animated 404 */}
                <div className="relative mb-8">
                    <h1 className="text-9xl md:text-[12rem] font-black bg-gradient-to-br from-blue-600 via-blue-700 to-purple-600 bg-clip-text text-transparent animate-pulse" style={{ lineHeight: '1' }}>
                        404
                    </h1>
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                        <Sparkles className={`w-12 h-12 animate-spin ${isDark ? 'text-blue-400' : 'text-blue-600'}`} style={{ animationDuration: '3s' }} />
                    </div>
                </div>

                {/* Message */}
                <div className="space-y-6 mb-12">
                    <h2 className="text-3xl md:text-4xl font-bold">
                        Oops! Page Not Found
                    </h2>
                    <p className={`text-lg md:text-xl leading-relaxed max-w-lg mx-auto ${isDark ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                        The page you're looking for seems to have wandered off.
                        Don't worry, let's get you back on track!
                    </p>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                    <button
                        onClick={() => navigate(-1)}
                        className={`group px-8 py-4 rounded-xl font-semibold border-2 hover:scale-105 transition-all duration-300 flex items-center space-x-2 shadow-lg ${isDark
                                ? 'bg-gray-800 text-blue-400 border-gray-700 hover:border-blue-500'
                                : 'bg-white text-blue-600 border-blue-200 hover:border-blue-400'
                            }`}
                    >
                        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
                        <span>Go Back</span>
                    </button>

                    <button
                        onClick={() => navigate('/')}
                        className="group px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-semibold shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 flex items-center space-x-2"
                    >
                        <Home className="w-5 h-5" />
                        <span>Go Home</span>
                    </button>
                </div>

                {/* Popular Pages */}
                <div className={`mt-16 p-8 rounded-2xl border backdrop-blur-sm ${isDark
                        ? 'bg-gray-900/50 border-gray-800'
                        : 'bg-white/50 border-gray-200'
                    }`}>
                    <div className="flex items-center justify-center space-x-2 mb-6">
                        <Search className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                        <h3 className="text-lg font-semibold">
                            Looking for something specific?
                        </h3>
                    </div>
                    <div className="flex flex-wrap gap-3 justify-center">
                        {[
                            { label: 'Dashboard', path: '/dashboard' },
                            { label: 'Tasks', path: '/tasks' },
                            { label: 'Projects', path: '/projects' },
                            { label: 'Analytics', path: '/analytics' },
                            { label: 'Team', path: '/team' }
                        ].map((link) => (
                            <button
                                key={link.path}
                                onClick={() => navigate(link.path)}
                                className={`px-4 py-2 rounded-lg font-medium transition-all hover:scale-105 ${isDark
                                        ? 'bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-blue-400'
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:text-blue-600'
                                    }`}
                            >
                                {link.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Fun Error Code */}
                <p className={`mt-8 text-sm font-mono ${isDark ? 'text-gray-600' : 'text-gray-400'}`}>
                    Error Code: PAGE_NOT_FOUND_404
                </p>
            </div>

            {/* Theme Toggle */}
            <div className="fixed bottom-8 right-8 z-50 flex items-center space-x-2">
                <div className={`flex items-center space-x-1 p-1 rounded-full shadow-xl backdrop-blur-md border ${isDark ? 'bg-gray-900/90 border-gray-700' : 'bg-white/90 border-gray-200'
                    }`}>
                    <button
                        onClick={() => setTheme('light')}
                        className={`p-2.5 rounded-full transition-all ${theme === 'light'
                                ? 'bg-blue-600 text-white shadow-lg'
                                : isDark ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'
                            }`}
                        title="Light Mode"
                    >
                        <Sun className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => setTheme('dark')}
                        className={`p-2.5 rounded-full transition-all ${theme === 'dark'
                                ? 'bg-blue-600 text-white shadow-lg'
                                : isDark ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'
                            }`}
                        title="Dark Mode"
                    >
                        <Moon className="w-5 h-5" />
                    </button>
                    <button
                        onClick={() => setTheme('system')}
                        className={`p-2.5 rounded-full transition-all ${theme === 'system'
                                ? 'bg-blue-600 text-white shadow-lg'
                                : isDark ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-600 hover:bg-gray-100'
                            }`}
                        title="System Default"
                    >
                        <Monitor className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    );
}
