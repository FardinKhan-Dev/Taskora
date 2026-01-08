import React from 'react';
import { Zap, Clock, TrendingUp, Cpu } from 'lucide-react';


export const OverviewCard = ({ title, value, color, icon: IconComponent = Zap }) => {
    return (
        <div className="flex flex-col bg-white dark:bg-gray-800 p-5 rounded-xl shadow-lg transition duration-300 hover:shadow-xl border border-gray-100 dark:border-gray-700/50">
            <div className="flex items-start justify-between">
                <div className="flex-1">
                    {/* Title */}
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1 truncate">
                        {title}
                    </p>
                    
                    {/* Value - Dynamic color applied here */}
                    <p className={`text-4xl font-bold ${color} dark:text-white`}>
                        {value}
                    </p>
                </div>
                
                {/* Icon Container */}
                <div className={`p-3 rounded-full ${color.replace('text-', 'bg-').replace('600', '100')} dark:${color.replace('text-', 'bg-').replace('600', '900')}`}>
                    <IconComponent className={`w-6 h-6 ${color}`} />
                </div>
            </div>
        </div>
    );
};