import { useState, useEffect } from 'react';
import axios from '../api/axios';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const BoardAnalytics = ({ boardId, onClose }) => {
    const [data, setData] = useState(null);

    useEffect(() => {
        fetchAnalytics();
    }, [boardId]);

    const fetchAnalytics = async () => {
        try {
            const { data } = await axios.get(`/analytics/${boardId}`);
            setData(data);
        } catch (error) {
            console.error(error);
        }
    };

    if (!data) return <div className="p-8 bg-white rounded-lg">Loading Analytics...</div>;

    const taskStatusData = [
        { name: 'Completed', value: data.completedTasks },
        { name: 'Pending', value: data.pendingTasks }
    ];

    const COLORS = ['#0088FE', '#FFBB28'];

    const userPerformanceData = Object.keys(data.userPerformance).map(userId => ({
        name: userId, // Ideally map to user name if we had it, but ID is what we have in this structure
        completed: data.userPerformance[userId].completed,
        total: data.userPerformance[userId].total
    }));

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white dark:bg-gray-800 w-full max-w-4xl h-[80vh] rounded-lg shadow-xl overflow-y-auto p-8">
                <div className="flex justify-between items-center mb-8">
                    <h2 className="text-2xl font-bold">Project Analytics</h2>
                    <button onClick={onClose} className="text-red-500 font-bold">Close</button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                        <h3 className="text-lg font-semibold mb-4 text-center">Task Completion</h3>
                        <div className="h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={taskStatusData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        fill="#8884d8"
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {taskStatusData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="text-center mt-4">
                            <p className="text-2xl font-bold">{data.completedTasks} / {data.totalTasks}</p>
                            <p className="text-sm text-gray-500">Tasks Completed</p>
                        </div>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                        <h3 className="text-lg font-semibold mb-4 text-center">Weekly Progress</h3>
                        <div className="flex items-center justify-center h-64">
                            <div className="text-center">
                                <p className="text-6xl font-bold text-green-500">{data.weeklyProgress}</p>
                                <p className="text-gray-500 mt-2">Tasks completed this week</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BoardAnalytics;
