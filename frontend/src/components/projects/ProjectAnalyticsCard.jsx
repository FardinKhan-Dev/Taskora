import { TrendingUp, Loader2, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom'
import { Button } from '../ui/reusableComponents/index';
import { useGetProjectAnalyticsQuery, useTriggerProjectAnalyticsRefreshMutation } from '../../features/analytics/analyticsApi';

                                                                                                                     
const ProjectAnalyticsCard = ({ projectId }) => {
    const { data: analytics, isLoading: isAnalyticsLoading } = useGetProjectAnalyticsQuery(projectId);
    const [triggerRefresh, { isLoading: isRefreshing }] = useTriggerProjectAnalyticsRefreshMutation();

    const handleRefresh = async () => {
        try {
            await triggerRefresh(projectId).unwrap();
            toast.success("Project analysis job started!");
        } catch (err) {
            toast.error("Failed to start project analysis job.");
        }
    };
    
    
    const completionRate = analytics?.completionRate ? `${(analytics.completionRate * 100).toFixed(1)}%` : 'N/A';

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700">
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-purple-500" /> Analytics Summary
            </h3>
            
            {isAnalyticsLoading ? (
                <div className="flex items-center text-gray-500"><Loader2 className="w-4 h-4 animate-spin mr-2" /> Loading stats...</div>
            ) : (
                <div className="mb-4">
                    <p className="text-sm text-gray-600 dark:text-gray-300">Overall Task Completion</p>
                    <p className="text-3xl font-bold text-gray-900 dark:text-white">{completionRate}</p>
                </div>
            )}
            
            <Button 
                onClick={handleRefresh}
                loading={isRefreshing}
                className="w-full py-2.5 text-sm bg-purple-600 hover:bg-purple-700 text-white dark:bg-purple-500 dark:hover:bg-purple-600"
                disabled={isRefreshing}
            >
                <RefreshCw className="w-4 h-4" /> 
                {isRefreshing ? 'AI Thinking...' : 'Analyze Project Health'}
            </Button>
            
            <Link to={`/projects/${projectId}/analytics`} className="block mt-3 text-sm text-center text-blue-600 dark:text-blue-400 cursor-pointer hover:underline">
                View Full Analytics Report »
            </Link>
        </div>
    );
};

export default ProjectAnalyticsCard;