import { useState, useEffect } from 'react';
import axios from '../api/axios';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell, LineChart, Line
} from 'recharts';

const WorkspaceAnalytics = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchAnalytics();
    }, []);

    const fetchAnalytics = async () => {
        try {
            const { data } = await axios.get('/analytics/workspace');
            setStats(data);
            setLoading(false);
        } catch (error) {
            console.error(error);
            setError(error.response?.data || error.message);
            setLoading(false);
        }
    };

    if (loading) return <div className="p-8">Loading analytics...</div>;
    if (!stats) return (
        <div className="p-8 text-red-500">
            <h2 className="text-xl font-bold">Failed to load analytics</h2>
            <pre className="mt-4 bg-gray-100 p-4 rounded text-sm text-black overflow-auto">
                {JSON.stringify(error, null, 2)}
            </pre>
            <p className="mt-2">Check console for more details.</p>
        </div>
    );

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

    return (
        <div className="p-8 overflow-y-auto h-full">
            <h1 className="text-3xl font-bold mb-8 text-gray-800 dark:text-white">Workspace Analytics</h1>

            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Total Tasks</h3>
                    <p className="text-3xl font-bold text-gray-800 dark:text-white mt-2">{stats.totalTasks}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Completed Tasks</h3>
                    <p className="text-3xl font-bold text-green-500 mt-2">{stats.completedTasks}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Pending Tasks</h3>
                    <p className="text-3xl font-bold text-yellow-500 mt-2">{stats.pendingTasks}</p>
                </div>
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                    <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium">Overdue Tasks</h3>
                    <p className="text-3xl font-bold text-red-500 mt-2">{stats.overdueTasks}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {/* Task Distribution by Priority */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-96">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">Task Distribution by Priority</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={stats.tasksByPriority}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                {stats.tasksByPriority.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Board Progress */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-96">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">Progress by Board</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={stats.boardProgress}
                            layout="vertical"
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" domain={[0, 100]} />
                            <YAxis dataKey="name" type="category" width={100} />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="progress" fill="#8884d8" name="Completion %" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Worker Productivity */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-96 mb-8">
                <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">Worker Productivity (Tasks Completed)</h3>
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                        data={stats.workerProductivity}
                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                    >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="completed" fill="#82ca9d" name="Completed Tasks" />
                        <Bar dataKey="assigned" fill="#8884d8" name="Total Assigned" />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            {/* New Analytics Section */}
            <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">Time-Based Analytics</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {/* On Time vs Late */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-96">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">On Time vs Late Completion</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={stats.onTimeVsLate}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                outerRadius={80}
                                fill="#8884d8"
                                dataKey="value"
                            >
                                <Cell fill="#00C49F" /> {/* On Time - Green */}
                                <Cell fill="#FF8042" /> {/* Late - Orange */}
                            </Pie>
                            <Tooltip />
                            <Legend />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Weekly Productivity */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-96">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">Weekly Productivity (Last 4 Weeks)</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                            data={stats.weeklyProductivity}
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Line type="monotone" dataKey="completed" stroke="#8884d8" activeDot={{ r: 8 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {/* Overdue per Board */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-96">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">Overdue Tasks per Board</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={stats.overduePerBoard}
                            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="overdue" fill="#FF0000" name="Overdue Tasks" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Upcoming Deadlines */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md h-96 overflow-y-auto">
                    <h3 className="text-lg font-semibold mb-4 text-gray-800 dark:text-white">Upcoming Deadlines (Next 7 Days)</h3>
                    {stats.upcomingDeadlines && stats.upcomingDeadlines.length > 0 ? (
                        <ul className="space-y-3">
                            {stats.upcomingDeadlines.map(task => (
                                <li key={task.id} className="border-b dark:border-gray-700 pb-2">
                                    <div className="flex justify-between items-center">
                                        <span className="font-medium text-gray-800 dark:text-white">{task.title}</span>
                                        <span className="text-sm text-red-500">{new Date(task.deadline).toLocaleDateString()}</span>
                                    </div>
                                    <p className="text-xs text-gray-500">{task.boardName}</p>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-gray-500">No upcoming deadlines.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default WorkspaceAnalytics;
