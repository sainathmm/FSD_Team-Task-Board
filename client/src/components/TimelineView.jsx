import { useState, useMemo } from 'react';
import { Gantt, ViewMode } from 'gantt-task-react';
import 'gantt-task-react/dist/index.css';
import { FaUser, FaLayerGroup, FaCalendarAlt } from 'react-icons/fa';

const TimelineView = ({ tasks }) => {
    const [viewMode, setViewMode] = useState(ViewMode.Week);
    const [groupBy, setGroupBy] = useState('none'); // 'none' or 'user'
    const [isChecked, setIsChecked] = useState(true);

    const ganttTasks = useMemo(() => {
        if (!tasks || tasks.length === 0) return [];

        let processedTasks = tasks
            .filter(task => task.deadline || task.startDate)
            .map(task => {
                const start = task.startDate ? new Date(task.startDate) : new Date();
                // Default duration 3 days if no deadline
                const end = task.deadline ? new Date(task.deadline) : new Date(start.getTime() + 3 * 24 * 60 * 60 * 1000);

                // Ensure end is after start
                if (end <= start) {
                    end.setDate(start.getDate() + 1);
                }

                return {
                    id: task._id,
                    name: task.title,
                    start,
                    end,
                    progress: task.status === 'done' ? 100 : (task.progressUpdates?.length > 0 ? 50 : 0),
                    type: 'task',
                    dependencies: task.dependencies || [],
                    project: groupBy === 'user' ? (task.assignedTo?.[0]?._id || 'unassigned') : undefined,
                    styles: {
                        backgroundColor: task.priority === 'High' ? '#EF4444' : task.priority === 'Low' ? '#10B981' : '#3B82F6',
                        backgroundSelectedColor: task.priority === 'High' ? '#DC2626' : task.priority === 'Low' ? '#059669' : '#2563EB',
                        progressColor: '#ffffff',
                        progressSelectedColor: '#e5e7eb',
                    },
                    // Custom data for tooltip
                    assignees: task.assignedTo || [],
                    status: task.status
                };
            });

        if (groupBy === 'user') {
            // Create groups for each user
            const userGroups = {};
            const unassignedTasks = [];

            processedTasks.forEach(task => {
                if (task.assignees && task.assignees.length > 0) {
                    task.assignees.forEach(user => {
                        if (!userGroups[user._id]) {
                            userGroups[user._id] = {
                                id: user._id,
                                name: user.name,
                                type: 'project',
                                start: new Date(8640000000000000), // Max date
                                end: new Date(-8640000000000000), // Min date
                                progress: 0,
                                styles: { backgroundColor: '#6366F1', backgroundSelectedColor: '#4F46E5' },
                                hideChildren: false
                            };
                        }
                        // Update group range
                        if (task.start < userGroups[user._id].start) userGroups[user._id].start = task.start;
                        if (task.end > userGroups[user._id].end) userGroups[user._id].end = task.end;
                    });
                } else {
                    unassignedTasks.push(task);
                }
            });

            // Flatten structure: Group -> Tasks
            let groupedTasks = [];
            Object.values(userGroups).forEach(group => {
                groupedTasks.push(group);
                const userTasks = processedTasks.filter(t => t.assignees.some(u => u._id === group.id));
                groupedTasks.push(...userTasks.map(t => ({ ...t, project: group.id })));
            });

            if (unassignedTasks.length > 0) {
                const unassignedGroup = {
                    id: 'unassigned',
                    name: 'Unassigned',
                    type: 'project',
                    start: new Date(),
                    end: new Date(),
                    progress: 0,
                    styles: { backgroundColor: '#9CA3AF', backgroundSelectedColor: '#6B7280' },
                    hideChildren: false
                };
                groupedTasks.push(unassignedGroup);
                groupedTasks.push(...unassignedTasks.map(t => ({ ...t, project: 'unassigned' })));
            }

            return groupedTasks;
        }

        return processedTasks;
    }, [tasks, groupBy]);

    const handleExpanderClick = (task) => {
        setTasks(ganttTasks.map(t => (t.id === task.id ? task : t)));
        setIsChecked(!isChecked);
    };

    if (ganttTasks.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-96 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700">
                <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-4 text-blue-500">
                    <FaCalendarAlt size={24} />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">No Scheduled Tasks</h3>
                <p className="text-gray-500 dark:text-gray-400 text-center max-w-md">
                    Tasks with deadlines or start dates will appear here. Add dates to your tasks to visualize them on the timeline.
                </p>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border dark:border-gray-700 flex flex-col h-full overflow-hidden">
            {/* Toolbar */}
            <div className="p-4 border-b dark:border-gray-700 flex flex-wrap gap-4 justify-between items-center bg-gray-50/50 dark:bg-gray-900/50">
                <div className="flex gap-2 bg-white dark:bg-gray-800 p-1 rounded-lg border dark:border-gray-700 shadow-sm">
                    <button
                        onClick={() => setViewMode(ViewMode.Day)}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === ViewMode.Day ? 'bg-primary text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                    >
                        Day
                    </button>
                    <button
                        onClick={() => setViewMode(ViewMode.Week)}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === ViewMode.Week ? 'bg-primary text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                    >
                        Week
                    </button>
                    <button
                        onClick={() => setViewMode(ViewMode.Month)}
                        className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${viewMode === ViewMode.Month ? 'bg-primary text-white shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                    >
                        Month
                    </button>
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Group by:</span>
                    <div className="flex gap-2">
                        <button
                            onClick={() => setGroupBy('none')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${groupBy === 'none'
                                ? 'bg-white dark:bg-gray-700 border-primary text-primary ring-1 ring-primary'
                                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'}`}
                        >
                            <FaLayerGroup size={12} /> None
                        </button>
                        <button
                            onClick={() => setGroupBy('user')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${groupBy === 'user'
                                ? 'bg-white dark:bg-gray-700 border-primary text-primary ring-1 ring-primary'
                                : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'}`}
                        >
                            <FaUser size={12} /> User
                        </button>
                    </div>
                </div>
            </div>

            {/* Chart */}
            <div className="flex-1 overflow-auto bg-white dark:bg-gray-800">
                <Gantt
                    tasks={ganttTasks}
                    viewMode={viewMode}
                    locale="en"
                    listCellWidth={groupBy === 'user' ? "150px" : ""}
                    columnWidth={viewMode === ViewMode.Month ? 300 : 65}
                    barBackgroundColor="#3B82F6"
                    barBackgroundSelectedColor="#2563EB"
                    barProgressColor="#ffffff"
                    barProgressSelectedColor="#e5e7eb"
                    arrowColor="#9CA3AF"
                    fontFamily="Inter, sans-serif"
                    fontSize="12px"
                    rowHeight={50}
                    headerHeight={60}
                    onExpanderClick={handleExpanderClick}
                    TooltipContent={({ task, fontSize, fontFamily }) => {
                        const originalTask = tasks.find(t => t._id === task.id);
                        if (!originalTask) return null;

                        return (
                            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-xl border dark:border-gray-700 min-w-[250px]" style={{ fontSize, fontFamily }}>
                                <div className="flex justify-between items-start mb-2">
                                    <h4 className="font-bold text-gray-900 dark:text-white text-sm">{task.name}</h4>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${originalTask.priority === 'High' ? 'bg-red-100 text-red-600' :
                                            originalTask.priority === 'Balanced' ? 'bg-blue-100 text-blue-600' :
                                                'bg-green-100 text-green-600'
                                        }`}>
                                        {originalTask.priority}
                                    </span>
                                </div>
                                <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                                    <p>📅 {task.start.toLocaleDateString()} - {task.end.toLocaleDateString()}</p>
                                    <p>📊 Progress: {task.progress}%</p>
                                    {originalTask.assignedTo && originalTask.assignedTo.length > 0 && (
                                        <div className="flex items-center gap-2 mt-2 pt-2 border-t dark:border-gray-700">
                                            <span className="text-gray-500">Assigned to:</span>
                                            <div className="flex -space-x-2">
                                                {originalTask.assignedTo.map(u => (
                                                    <div key={u._id} className="w-5 h-5 rounded-full bg-gray-200 flex items-center justify-center text-[10px] border border-white" title={u.name}>
                                                        {u.name[0]}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    }}
                />
            </div>
        </div>
    );
};

export default TimelineView;
