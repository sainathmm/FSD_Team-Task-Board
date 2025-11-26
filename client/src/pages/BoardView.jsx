import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from '../api/axios';
import { io } from 'socket.io-client';
import { FaPlus, FaChartPie, FaComments, FaSearch, FaFilter, FaTrash } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';
import TaskModal from '../components/TaskModal';
import BoardChat from '../components/BoardChat';
import BoardAnalytics from '../components/BoardAnalytics';
import TimelineView from '../components/TimelineView';

const BoardView = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const [board, setBoard] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [socket, setSocket] = useState(null);
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [selectedColumn, setSelectedColumn] = useState('todo');

    // UI States
    const [selectedTask, setSelectedTask] = useState(null);
    const [showChat, setShowChat] = useState(false);
    const [showAnalytics, setShowAnalytics] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterPriority, setFilterPriority] = useState('All');
    const [showInviteModal, setShowInviteModal] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const [viewMode, setViewMode] = useState('kanban'); // 'kanban' or 'gantt'

    const handleInvite = async () => {
        try {
            await axios.post(`/boards/${id}/invite`, { email: inviteEmail });
            setShowInviteModal(false);
            setInviteEmail('');
            fetchBoardData();
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message || 'Failed to invite user');
        }
    };

    const handleDeleteBoard = async () => {
        if (window.confirm('Are you sure you want to delete this board? This action cannot be undone.')) {
            try {
                await axios.delete(`/boards/${id}`);
                // Redirect to dashboard
                window.location.href = '/dashboard';
            } catch (error) {
                console.error(error);
                alert(error.response?.data?.message || 'Failed to delete board');
            }
        }
    };

    useEffect(() => {
        const newSocket = io('http://localhost:5001');
        setSocket(newSocket);

        newSocket.emit('join_board', id);

        newSocket.on('task_created', (task) => {
            setTasks(prev => [...prev, task]);
        });

        newSocket.on('task_updated', (updatedTask) => {
            setTasks(prev => prev.map(t => t._id === updatedTask._id ? updatedTask : t));
        });

        newSocket.on('task_deleted', (taskId) => {
            setTasks(prev => prev.filter(t => t._id !== taskId));
        });

        return () => newSocket.close();
    }, [id]);

    useEffect(() => {
        fetchBoardData();
        fetchTasks();
    }, [id]);

    const fetchBoardData = async () => {
        try {
            const { data } = await axios.get(`/boards/${id}`);
            setBoard(data);
        } catch (error) {
            console.error(error);
        }
    };

    const fetchTasks = async () => {
        try {
            const { data } = await axios.get(`/tasks/board/${id}`);
            setTasks(data);
        } catch (error) {
            console.error(error);
        }
    };

    const createTask = async (e) => {
        e.preventDefault();
        try {
            await axios.post('/tasks', {
                title: newTaskTitle,
                status: selectedColumn,
                boardId: id
            });
            setNewTaskTitle('');
        } catch (error) {
            console.error(error);
        }
    };

    if (!board) return <div className="p-8">Loading...</div>;

    const columns = board.columns || [
        { id: 'todo', title: 'To Do' },
        { id: 'inprogress', title: 'In Progress' },
        { id: 'done', title: 'Done' }
    ];

    const filteredTasks = tasks.filter(task => {
        const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesPriority = filterPriority === 'All' || task.priority === filterPriority;
        return matchesSearch && matchesPriority;
    });


    const isCreator = board.creator._id === user._id;

    return (
        <div className="flex h-[calc(100vh-64px)]">
            <div className="flex-1 p-8 overflow-x-auto flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <div>
                        <h1 className="text-3xl font-bold flex items-center gap-4">
                            {board.name}
                            {isCreator && (
                                <>
                                    <button
                                        onClick={() => setShowAnalytics(true)}
                                        className="text-gray-500 hover:text-primary"
                                        title="Analytics"
                                    >
                                        <FaChartPie size={20} />
                                    </button>
                                    <button
                                        onClick={handleDeleteBoard}
                                        className="text-red-500 hover:text-red-700 text-sm border border-red-500 px-3 py-1 rounded flex items-center gap-2"
                                        title="Delete Board"
                                    >
                                        <FaTrash size={14} />
                                        Delete
                                    </button>
                                </>
                            )}
                        </h1>
                        <p className="text-gray-500 flex items-center gap-2">
                            {board.members.length} Members
                            {isCreator && (
                                <button
                                    onClick={() => setShowInviteModal(true)}
                                    className="text-sm bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                                >
                                    + Invite
                                </button>
                            )}
                        </p>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <FaSearch className="absolute left-3 top-3 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search tasks..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10 pr-4 py-2 border rounded-full dark:bg-gray-700 dark:border-gray-600"
                            />
                        </div>
                        <div className="relative">
                            <FaFilter className="absolute left-3 top-3 text-gray-400" />
                            <select
                                value={filterPriority}
                                onChange={(e) => setFilterPriority(e.target.value)}
                                className="pl-10 pr-4 py-2 border rounded-full appearance-none dark:bg-gray-700 dark:border-gray-600"
                            >
                                <option value="All">All Priorities</option>
                                <option value="High">High</option>
                                <option value="Balanced">Balanced</option>
                                <option value="Low">Low</option>
                            </select>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => setViewMode('kanban')}
                                className={`px-4 py-2 rounded-lg transition ${viewMode === 'kanban'
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                    }`}
                            >
                                Board
                            </button>
                            <button
                                onClick={() => setViewMode('gantt')}
                                className={`px-4 py-2 rounded-lg transition ${viewMode === 'gantt'
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                    }`}
                            >
                                Timeline
                            </button>
                        </div>
                        <button
                            onClick={() => setShowChat(!showChat)}
                            className={`p-2 rounded-full ${showChat ? 'bg-primary text-white' : 'bg-gray-200 text-gray-600'}`}
                        >
                            <FaComments size={20} />
                        </button>
                    </div>
                </div>


                {viewMode === 'kanban' ? (
                    <div className="flex gap-6 h-full overflow-x-auto pb-4">
                        {columns.map(column => (
                            <div key={column.id} className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg w-80 flex-shrink-0 flex flex-col max-h-full">
                                <h3 className="font-semibold mb-4 flex justify-between">
                                    {column.title}
                                    <span className="bg-gray-200 dark:bg-gray-700 px-2 rounded text-sm">
                                        {filteredTasks.filter(t => t.status === column.id).length}
                                    </span>
                                </h3>

                                <div className="flex-1 overflow-y-auto space-y-3 min-h-0">
                                    {filteredTasks.filter(t => t.status === column.id).map(task => (
                                        <div
                                            key={task._id}
                                            onClick={() => setSelectedTask(task)}
                                            className="bg-white dark:bg-gray-700 p-3 rounded shadow cursor-pointer hover:shadow-md transition border-l-4 border-transparent hover:border-primary"
                                        >
                                            <h4 className="font-medium">{task.title}</h4>
                                            <div className="flex justify-between items-center mt-2">
                                                {task.priority && (
                                                    <span className={`text-xs px-2 py-0.5 rounded
                                                        ${task.priority === 'High' ? 'bg-red-100 text-red-800' :
                                                            task.priority === 'Balanced' ? 'bg-blue-100 text-blue-800' :
                                                                'bg-green-100 text-green-800'}`}>
                                                        {task.priority}
                                                    </span>
                                                )}
                                                {task.assignedTo.length > 0 && (
                                                    <div className="flex -space-x-2">
                                                        {task.assignedTo.map(u => (
                                                            <div key={u._id} className="w-6 h-6 rounded-full bg-gray-300 border-2 border-white flex items-center justify-center text-[10px]" title={u.name}>
                                                                {u.name[0]}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {isCreator && (
                                    <form onSubmit={(e) => {
                                        if (selectedColumn !== column.id) setSelectedColumn(column.id);
                                        createTask(e);
                                    }} className="mt-4">
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={selectedColumn === column.id ? newTaskTitle : ''}
                                                onChange={(e) => {
                                                    setSelectedColumn(column.id);
                                                    setNewTaskTitle(e.target.value);
                                                }}
                                                placeholder="Add a task..."
                                                className="w-full p-2 text-sm border rounded dark:bg-gray-600 dark:border-gray-500"
                                            />
                                            <button type="submit" className="bg-primary text-white p-2 rounded hover:bg-blue-600">
                                                <FaPlus />
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="h-full overflow-hidden p-1">
                        <TimelineView tasks={filteredTasks} />
                    </div>
                )}
            </div>

            {showChat && (
                <div className="w-80 border-l dark:border-gray-700">
                    <BoardChat boardId={id} socket={socket} onClose={() => setShowChat(false)} />
                </div>
            )}

            {selectedTask && (
                <TaskModal
                    task={selectedTask}
                    onClose={() => setSelectedTask(null)}
                    socket={socket}
                    members={board.members}
                />
            )}

            {showAnalytics && (
                <BoardAnalytics
                    boardId={id}
                    onClose={() => setShowAnalytics(false)}
                />
            )}

            {showInviteModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-xl w-96">
                        <h3 className="text-xl font-bold mb-4">Invite Member</h3>
                        <input
                            type="email"
                            value={inviteEmail}
                            onChange={(e) => setInviteEmail(e.target.value)}
                            placeholder="Enter email address"
                            className="w-full p-2 border rounded mb-4 dark:bg-gray-700 dark:border-gray-600"
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setShowInviteModal(false)}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleInvite}
                                className="px-4 py-2 bg-primary text-white rounded hover:bg-blue-600"
                            >
                                Invite
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default BoardView;
