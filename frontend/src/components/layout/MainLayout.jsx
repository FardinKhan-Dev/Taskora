import { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

const MainLayout = ({ children }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);

    return (
        <div className="flex h-full min-h-0 overflow-hidden relative">
            {/* SIDEBAR — HIGHEST Z-INDEX */}
            <div className="fixed inset-y-0 left-0 z-[60]">
                <Sidebar
                    isOpen={isSidebarOpen}
                    toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
                    onCollapse={setIsCollapsed}
                />
            </div>

            {/* Mobile Sidebar Backdrop */}
            {
                isSidebarOpen && (
                    <div
                        className="fixed inset-0 bg-black/50 z-[55] lg:hidden backdrop-blur-sm transition-opacity"
                        onClick={() => setIsSidebarOpen(false)}
                    />
                )
            }

            {/* MAIN CONTENT — LOWER Z-INDEX */}
            <div className={`
                flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden
                transition-all duration-300 ease-in-out z-40
                ${isCollapsed ? 'xl:ml-20' : 'xl:ml-72'}
            `}>
                {/* HEADER — BELOW SIDEBAR */}
                <Header
                    toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="z-40"
                />

                <main className="flex flex-col flex-1 min-h-[calc(100vh-64px)] overflow-hidden p-6 lg:p-8 bg-[#F9FAFB] dark:bg-[#1b1c1d]">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default MainLayout;