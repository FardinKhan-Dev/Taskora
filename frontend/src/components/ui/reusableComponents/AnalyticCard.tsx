import React from 'react';

export interface AnalyticCardProps {
  title: string;
  value: React.ReactNode;
  unit?: string;
  icon: React.ElementType;
}

export const AnalyticCard: React.FC<AnalyticCardProps> = ({ title, value, unit, icon: Icon }) => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-lg font-medium text-gray-600 dark:text-gray-300">{title}</h3>
      <Icon className="w-6 h-6 text-blue-600 dark:text-blue-400" />
    </div>
    <p className="text-4xl font-bold text-gray-900 dark:text-white">{value}</p>
    {unit && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{unit}</p>}
  </div>
);
