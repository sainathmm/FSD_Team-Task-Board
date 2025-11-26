import { useState, useEffect } from 'react';
import { Clock, Play, Pause, StopCircle, Plus } from 'lucide-react';
import axios from '../api/axios';

const TimeTracker = ({ taskId, onUpdate }) => {
    const [timeEntries, setTimeEntries] = useState([]);
    const [totalTime, setTotalTime] = useState(0);
    const [isRunning, setIsRunning] = useState(false);
    const [currentEntry, setCurrentEntry] = useState(null);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [showManualEntry, setShowManualEntry] = useState(false);
    const [manualDuration, setManualDuration] = useState('');
    const [manualDescription, setManualDescription] = useState('');

    useEffect(() => {
        if (taskId) {
            fetchTimeEntries();
        }
    }, [taskId]);

    useEffect(() => {
        let interval;
        if (isRunning && currentEntry) {
            interval = setInterval(() => {
                const start = new Date(currentEntry.startTime);
                const now = new Date();
                setElapsedTime(Math.floor((now - start) / 1000));
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isRunning, currentEntry]);

    const fetchTimeEntries = async () => {
        try {
            const { data } = await axios.get(`/time/task/${taskId}`);
            setTimeEntries(data.timeEntries);
            setTotalTime(data.totalTime);

            // Check if there's a running timer
            const running = data.timeEntries.find(entry => !entry.endTime);
            if (running) {
                setCurrentEntry(running);
                setIsRunning(true);
            }
        } catch (error) {
            console.error('Error fetching time entries:', error);
        }
    };

    const startTimer = async () => {
        try {
            await axios.post('/time/start', { taskId });
            alert('Timer started!');
            fetchTimeEntries();
        } catch (error) {
            alert(error.response?.data?.message || 'Error starting timer');
            console.error('Error starting timer:', error);
        }
    };

    const stopTimer = async () => {
        try {
            await axios.post('/time/stop', { taskId });
            alert('Timer stopped!');
            setIsRunning(false);
            setCurrentEntry(null);
            setElapsedTime(0);
            fetchTimeEntries();
            if (onUpdate) onUpdate();
        } catch (error) {
            alert(error.response?.data?.message || 'Error stopping timer');
            console.error('Error stopping timer:', error);
        }
    };

    const addManualEntry = async (e) => {
        e.preventDefault();
        if (!manualDuration || isNaN(manualDuration)) {
            alert('Please enter a valid duration in minutes');
            return;
        }

        try {
            await axios.post('/time/manual', {
                taskId,
                duration: parseInt(manualDuration),
                description: manualDescription
            });
            alert('Time entry added!');
            setManualDuration('');
            setManualDescription('');
            setShowManualEntry(false);
            fetchTimeEntries();
            if (onUpdate) onUpdate();
        } catch (error) {
            alert(error.response?.data?.message || 'Error adding time entry');
            console.error('Error adding manual entry:', error);
        }
    };

    const deleteEntry = async (entryId) => {
        if (!confirm('Delete this time entry?')) return;

        try {
            await axios.delete(`/time/${taskId}/${entryId}`);
            alert('Time entry deleted');
            fetchTimeEntries();
            if (onUpdate) onUpdate();
        } catch (error) {
            alert(error.response?.data?.message || 'Error deleting entry');
            console.error('Error deleting entry:', error);
        }
    };

    const formatDuration = (seconds) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const formatMinutes = (minutes) => {
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        if (hours > 0) {
            return `${hours}h ${mins}m`;
        }
        return `${mins}m`;
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Time Tracking
                </h3>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                    Total: <span className="font-semibold">{formatMinutes(totalTime)}</span>
                </div>
            </div>

            {/* Timer Controls */}
            <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                {isRunning ? (
                    <div className="space-y-3">
                        <div className="text-center">
                            <div className="text-3xl font-mono font-bold text-indigo-600 dark:text-indigo-400">
                                {formatDuration(elapsedTime)}
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                Timer running...
                            </div>
                        </div>
                        <button
                            onClick={stopTimer}
                            className="w-full bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition flex items-center justify-center gap-2"
                        >
                            <StopCircle className="w-5 h-5" />
                            Stop Timer
                        </button>
                    </div>
                ) : (
                    <div className="flex gap-2">
                        <button
                            onClick={startTimer}
                            className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition flex items-center justify-center gap-2"
                        >
                            <Play className="w-5 h-5" />
                            Start Timer
                        </button>
                        <button
                            onClick={() => setShowManualEntry(!showManualEntry)}
                            className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition flex items-center justify-center gap-2"
                        >
                            <Plus className="w-5 h-5" />
                            Manual Entry
                        </button>
                    </div>
                )}
            </div>

            {/* Manual Entry Form */}
            {showManualEntry && (
                <form onSubmit={addManualEntry} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg space-y-3">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Duration (minutes)
                        </label>
                        <input
                            type="number"
                            value={manualDuration}
                            onChange={(e) => setManualDuration(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            placeholder="e.g., 30"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                            Description (optional)
                        </label>
                        <input
                            type="text"
                            value={manualDescription}
                            onChange={(e) => setManualDescription(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                            placeholder="What did you work on?"
                        />
                    </div>
                    <div className="flex gap-2">
                        <button
                            type="submit"
                            className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition"
                        >
                            Add Entry
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowManualEntry(false)}
                            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {/* Time Entries List */}
            {timeEntries.length > 0 && (
                <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Time Entries</h4>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                        {timeEntries.map((entry) => (
                            <div
                                key={entry._id}
                                className="bg-gray-50 dark:bg-gray-700 p-3 rounded-lg flex items-center justify-between"
                            >
                                <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-gray-900 dark:text-white">
                                            {formatMinutes(entry.duration || 0)}
                                        </span>
                                        {entry.description && (
                                            <span className="text-sm text-gray-600 dark:text-gray-400">
                                                - {entry.description}
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                        {entry.user?.name} • {new Date(entry.createdAt).toLocaleDateString()}
                                    </div>
                                </div>
                                {!entry.endTime ? (
                                    <span className="text-xs bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-2 py-1 rounded">
                                        Running
                                    </span>
                                ) : (
                                    <button
                                        onClick={() => deleteEntry(entry._id)}
                                        className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-sm"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default TimeTracker;
