import { useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { FaTimes, FaPlus, FaLink, FaFileAlt, FaLightbulb, FaCheckCircle, FaExclamationCircle, FaQuestionCircle, FaTrash } from 'react-icons/fa';
import ProgressUpdateModal from './ProgressUpdateModal';
import ProgressTimeline from './ProgressTimeline';

const TaskModal = ({ task, onClose, socket, members = [] }) => {
    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('details');
    const [localTask, setLocalTask] = useState(task);
    const [showProgressModal, setShowProgressModal] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');
    const [showRejectModal, setShowRejectModal] = useState(false);

    // New state for feedback
    const [newFeedback, setNewFeedback] = useState({ message: '', type: 'note' });
    const [feedbackResponse, setFeedbackResponse] = useState({});

    const isCreator = members.find(m => m.user._id === user._id)?.role === 'admin';
    const isAssigned = localTask.assignedTo && localTask.assignedTo.some(u => u._id === user._id);

    const fetchComments = useCallback(async () => {
        try {
            const { data } = await axios.get(`/comments/task/${task._id}`);
            setComments(data);
        } catch (error) {
            console.error(error);
        }
    }, [task._id]);

    useEffect(() => {
        fetchComments();
    }, [fetchComments]);

    useEffect(() => {
        if (socket) {
            socket.on('comment_added', (comment) => {
                if (comment.task === task._id) {
                    setComments(prev => [...prev, comment]);
                }
            });
            socket.on('task_updated', (updatedTask) => {
                if (updatedTask._id === task._id) {
                    setLocalTask(updatedTask);
                }
            });
            return () => {
                socket.off('comment_added');
                socket.off('task_updated');
            };
        }
    }, [socket, task._id]);

    const sendComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;

        try {
            await axios.post('/comments', {
                task: task._id,
                text: newComment
            });
            setNewComment('');
        } catch (error) {
            console.error(error);
        }
    };

    const handleTakeUp = async () => {
        try {
            const { data } = await axios.post(`/worker/tasks/${task._id}/take-up`);
            setLocalTask(data);
            alert('Task taken up successfully!');
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to take up task');
        }
    };

    const handleRequestCompletion = async () => {
        try {
            const { data } = await axios.post(`/worker/tasks/${task._id}/request-completion`);
            setLocalTask(data);
            alert('Completion request sent to creator!');
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to request completion');
        }
    };

    const handleApprove = async () => {
        try {
            const { data } = await axios.post(`/tasks/${task._id}/approve`);
            setLocalTask(data);
            alert('Task approved and marked as complete!');
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to approve task');
        }
    };

    const handleReject = async () => {
        if (!rejectionReason.trim()) {
            alert('Please provide a reason for rejection');
            return;
        }

        try {
            const { data } = await axios.post(`/tasks/${task._id}/reject`, {
                reason: rejectionReason
            });
            setLocalTask(data);
            setShowRejectModal(false);
            setRejectionReason('');
            alert('Task rejected. Worker has been notified.');
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to reject task');
        }
    };

    const addFeedback = async (e) => {
        e.preventDefault();
        if (!newFeedback.message.trim()) return;

        try {
            const { data } = await axios.post(`/tasks/${task._id}/feedback`, newFeedback);
            setLocalTask(data);
            setNewFeedback({ message: '', type: 'note' });
        } catch (error) {
            console.error('Error adding feedback:', error);
        }
    };

    const resolveFeedback = async (feedbackId) => {
        try {
            const response = feedbackResponse[feedbackId] || '';
            const { data } = await axios.put(`/tasks/${task._id}/feedback/${feedbackId}`, { response });
            setLocalTask(data);
            setFeedbackResponse(prev => ({ ...prev, [feedbackId]: '' }));
        } catch (error) {
            console.error('Error resolving feedback:', error);
        }
    };

    const [newMaterial, setNewMaterial] = useState({ type: 'link', title: '', url: '', description: '' });

    const handleUpdateTask = async (updates) => {
        try {
            const { data } = await axios.put(`/tasks/${task._id}`, updates);
            setLocalTask(data);
        } catch (error) {
            console.error('Error updating task:', error);
            alert('Failed to update task');
        }
    };

    const handleAddMaterial = async (e) => {
        e.preventDefault();
        try {
            const { data } = await axios.post(`/tasks/${task._id}/materials`, newMaterial);
            setLocalTask(data);
            setNewMaterial({ type: 'link', title: '', url: '', description: '' });
        } catch (error) {
            console.error('Error adding material:', error);
        }
    };

    const handleDeleteMaterial = async (materialId) => {
        if (!confirm('Are you sure you want to delete this material?')) return;
        try {
            const { data } = await axios.delete(`/tasks/${task._id}/materials/${materialId}`);
            setLocalTask(data);
        } catch (error) {
            console.error('Error deleting material:', error);
        }
    };

    const getMaterialIcon = (type) => {
        switch (type) {
            case 'link': return <FaLink />;
            case 'document': return <FaFileAlt />;
            case 'requirement': return <FaCheckCircle />;
            case 'note': return <FaLightbulb />;
            default: return <FaLink />;
        }
    };

    const getFeedbackIcon = (type) => {
        switch (type) {
            case 'question': return <FaQuestionCircle />;
            case 'blocker': return <FaExclamationCircle />;
            case 'note': return <FaLightbulb />;
            default: return <FaLightbulb />;
        }
    };

    // Worker View - Simplified
    if (!isCreator) {
        return (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4 animate-fadeIn">
                <div className="bg-white dark:bg-gray-800 w-full max-w-4xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-100 dark:border-gray-700">
                    {/* Header */}
                    <div className="p-8 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 border-b dark:border-gray-700 flex justify-between items-start">
                        <div className="flex-1">
                            <div className="flex items-center gap-3 mb-3">
                                <h2 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">{localTask.title}</h2>
                                {localTask.awaitingApproval && (
                                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-yellow-100 text-yellow-700 border border-yellow-200 animate-pulse">
                                        ⏳ Awaiting Approval
                                    </span>
                                )}
                            </div>
                            <p className="text-gray-600 dark:text-gray-400 text-lg leading-relaxed">{localTask.description}</p>

                            {/* Status Badges */}
                            <div className="flex gap-3 mt-4">
                                <span className={`px-4 py-1.5 rounded-full text-sm font-semibold shadow-sm ${localTask.status === 'todo' ? 'bg-gray-100 text-gray-600 border border-gray-200' :
                                    localTask.status === 'inprogress' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                                        'bg-green-50 text-green-600 border border-green-100'
                                    }`}>
                                    {localTask.status === 'todo' ? '📋 To Do' :
                                        localTask.status === 'inprogress' ? '🚀 In Progress' :
                                            '✅ Done'}
                                </span>
                                <span className={`px-4 py-1.5 rounded-full text-sm font-semibold shadow-sm ${localTask.priority === 'High' ? 'bg-red-50 text-red-600 border border-red-100' :
                                    localTask.priority === 'Balanced' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                                        'bg-green-50 text-green-600 border border-green-100'
                                    }`}>
                                    {localTask.priority} Priority
                                </span>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <FaTimes size={24} />
                        </button>
                    </div>

                    {/* Tabs */}
                    <div className="border-b dark:border-gray-700 px-8 bg-white dark:bg-gray-800">
                        <div className="flex gap-6">
                            {['details', 'materials', 'feedback', 'comments'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`py-4 px-2 font-medium capitalize transition-all relative ${activeTab === tab
                                        ? 'text-primary'
                                        : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                                        }`}
                                >
                                    {tab}
                                    {activeTab === tab && (
                                        <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-t-full" />
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50 dark:bg-gray-900/50">
                        {activeTab === 'details' && (
                            <div className="space-y-8 max-w-3xl mx-auto">
                                {/* Task Info Cards */}
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border dark:border-gray-700 shadow-sm">
                                        <span className="text-gray-500 text-sm font-medium uppercase tracking-wider">Deadline</span>
                                        <div className="mt-2 flex items-center gap-2">
                                            <span className="text-lg font-semibold text-gray-900 dark:text-white">
                                                {localTask.deadline ? new Date(localTask.deadline).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'No deadline'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border dark:border-gray-700 shadow-sm">
                                        <span className="text-gray-500 text-sm font-medium uppercase tracking-wider">Assigned To</span>
                                        <div className="mt-2 flex items-center gap-2">
                                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                                                {user.name[0]}
                                            </div>
                                            <span className="text-lg font-semibold text-gray-900 dark:text-white">You</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Rejection Reason */}
                                {localTask.rejectionReason && (
                                    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6 flex gap-4 items-start">
                                        <FaExclamationCircle className="text-red-500 text-xl mt-1 shrink-0" />
                                        <div>
                                            <h4 className="font-bold text-red-800 dark:text-red-200 mb-1">Action Required</h4>
                                            <p className="text-red-700 dark:text-red-300">{localTask.rejectionReason}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Action Buttons */}
                                {localTask.status === 'todo' && (
                                    <button
                                        onClick={handleTakeUp}
                                        className="w-full group relative overflow-hidden bg-primary text-white py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all duration-200"
                                    >
                                        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                                        <span className="relative flex items-center justify-center gap-2">
                                            🚀 Start Working on This Task
                                        </span>
                                    </button>
                                )}

                                {/* Progress Tracking */}
                                {localTask.status === 'inprogress' && isAssigned && !localTask.awaitingApproval && (
                                    <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 shadow-sm overflow-hidden">
                                        <div className="p-6 border-b dark:border-gray-700 flex justify-between items-center bg-gray-50/50 dark:bg-gray-900/50">
                                            <h3 className="font-bold text-lg">Current Progress</h3>
                                            {localTask.progressUpdates && localTask.progressUpdates.length > 0 && (
                                                <span className="text-2xl font-bold text-primary">
                                                    {localTask.progressUpdates[localTask.progressUpdates.length - 1].percentage}%
                                                </span>
                                            )}
                                        </div>

                                        <div className="p-6">
                                            {localTask.progressUpdates && localTask.progressUpdates.length > 0 && (
                                                <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-4 mb-6 overflow-hidden">
                                                    <div
                                                        className="bg-gradient-to-r from-blue-500 to-primary h-full rounded-full transition-all duration-500 ease-out"
                                                        style={{ width: `${localTask.progressUpdates[localTask.progressUpdates.length - 1].percentage}%` }}
                                                    />
                                                </div>
                                            )}

                                            <div className="grid grid-cols-2 gap-4">
                                                <button
                                                    onClick={() => setShowProgressModal(true)}
                                                    className="flex items-center justify-center gap-2 py-3 px-4 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg font-semibold transition-colors"
                                                >
                                                    <FaPlus /> Update Progress
                                                </button>
                                                <button
                                                    onClick={handleRequestCompletion}
                                                    className="flex items-center justify-center gap-2 py-3 px-4 bg-green-50 text-green-600 hover:bg-green-100 rounded-lg font-semibold transition-colors"
                                                >
                                                    <FaCheckCircle /> Request Completion
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Progress History */}
                                {localTask.progressUpdates && localTask.progressUpdates.length > 0 && (
                                    <div className="pt-4">
                                        <h3 className="font-bold text-lg mb-4 text-gray-900 dark:text-white">Activity Timeline</h3>
                                        <ProgressTimeline progressUpdates={localTask.progressUpdates} />
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'materials' && (
                            <div className="max-w-3xl mx-auto">
                                <h3 className="font-bold text-xl mb-6">Resources & Materials</h3>
                                {localTask.materials && localTask.materials.length > 0 ? (
                                    <div className="grid gap-4">
                                        {localTask.materials.map(material => (
                                            <div key={material._id} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-5 hover:shadow-md transition-shadow group">
                                                <div className="flex items-start gap-4">
                                                    <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-primary rounded-lg text-xl">
                                                        {getMaterialIcon(material.type)}
                                                    </div>
                                                    <div className="flex-1">
                                                        <h4 className="font-bold text-gray-900 dark:text-white text-lg mb-1">{material.title}</h4>
                                                        {material.description && (
                                                            <p className="text-gray-600 dark:text-gray-400 mb-2">{material.description}</p>
                                                        )}
                                                        {material.url && (
                                                            <a
                                                                href={material.url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline bg-blue-50 dark:bg-blue-900/20 px-3 py-1.5 rounded-full"
                                                            >
                                                                <FaLink size={12} /> Open Resource
                                                            </a>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-dashed dark:border-gray-700">
                                        <div className="w-16 h-16 bg-gray-50 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                                            <FaFileAlt size={24} />
                                        </div>
                                        <p className="text-gray-500 font-medium">No materials added yet</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'feedback' && (
                            <div className="max-w-3xl mx-auto">
                                <div className="flex justify-between items-center mb-6">
                                    <h3 className="font-bold text-xl">Feedback & Questions</h3>
                                </div>

                                {/* Add Feedback Form */}
                                <form onSubmit={addFeedback} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-6 shadow-sm mb-8">
                                    <h4 className="font-semibold mb-4 text-gray-700 dark:text-gray-300">Ask a Question or Report Issue</h4>
                                    <div className="flex gap-4 mb-4">
                                        <select
                                            value={newFeedback.type}
                                            onChange={(e) => setNewFeedback({ ...newFeedback, type: e.target.value })}
                                            className="w-1/3 p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-primary outline-none"
                                        >
                                            <option value="note">💡 Note</option>
                                            <option value="question">❓ Question</option>
                                            <option value="blocker">🚫 Blocker</option>
                                        </select>
                                        <input
                                            type="text"
                                            value={newFeedback.message}
                                            onChange={(e) => setNewFeedback({ ...newFeedback, message: e.target.value })}
                                            placeholder="Type your message here..."
                                            className="flex-1 p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-primary outline-none"
                                        />
                                    </div>
                                    <div className="flex justify-end">
                                        <button
                                            type="submit"
                                            className="bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-6 py-2.5 rounded-lg font-medium hover:opacity-90 transition-opacity"
                                        >
                                            Send Message
                                        </button>
                                    </div>
                                </form>

                                {/* Feedback List */}
                                <div className="space-y-4">
                                    {localTask.feedback && localTask.feedback.map(fb => (
                                        <div key={fb._id} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-5 shadow-sm">
                                            <div className="flex gap-4">
                                                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0 ${fb.type === 'blocker' ? 'bg-red-100 text-red-600' :
                                                    fb.type === 'question' ? 'bg-yellow-100 text-yellow-600' :
                                                        'bg-blue-100 text-blue-600'
                                                    }`}>
                                                    {getFeedbackIcon(fb.type)}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-start">
                                                        <span className="text-xs font-bold uppercase tracking-wider text-gray-500">{fb.type}</span>
                                                        <span className="text-xs text-gray-400">{new Date().toLocaleDateString()}</span>
                                                    </div>
                                                    <p className="text-gray-800 dark:text-gray-200 mt-1 font-medium">{fb.message}</p>

                                                    {fb.resolved && fb.response && (
                                                        <div className="mt-4 bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800 rounded-lg p-4">
                                                            <div className="flex items-center gap-2 mb-1 text-green-800 dark:text-green-300 font-bold text-sm">
                                                                <FaCheckCircle /> Creator Response
                                                            </div>
                                                            <p className="text-green-700 dark:text-green-200">{fb.response}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'comments' && (
                            <div className="max-w-3xl mx-auto h-full flex flex-col">
                                <div className="flex-1 space-y-6 mb-6">
                                    {comments.map(comment => (
                                        <div key={comment._id} className="flex gap-4">
                                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md shrink-0">
                                                {comment.user.name[0]}
                                            </div>
                                            <div className="flex-1">
                                                <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl rounded-tl-none border dark:border-gray-700 shadow-sm">
                                                    <div className="flex justify-between items-center mb-1">
                                                        <span className="font-bold text-gray-900 dark:text-white">{comment.user.name}</span>
                                                        <span className="text-xs text-gray-400">
                                                            {new Date(comment.createdAt).toLocaleString()}
                                                        </span>
                                                    </div>
                                                    <p className="text-gray-700 dark:text-gray-300">{comment.text}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <form onSubmit={sendComment} className="sticky bottom-0 bg-white dark:bg-gray-800 p-4 border-t dark:border-gray-700 -mx-4 -mb-4">
                                    <div className="flex gap-3">
                                        <input
                                            value={newComment}
                                            onChange={(e) => setNewComment(e.target.value)}
                                            placeholder="Write a comment..."
                                            className="flex-1 p-3 border rounded-full dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-primary outline-none px-6"
                                        />
                                        <button
                                            type="submit"
                                            className="bg-primary text-white p-3 rounded-full hover:bg-blue-600 shadow-lg transition-transform hover:scale-105"
                                        >
                                            <FaPlus />
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                </div>

                {/* Progress Update Modal */}
                {showProgressModal && (
                    <ProgressUpdateModal
                        taskId={task._id}
                        onClose={() => setShowProgressModal(false)}
                        onUpdate={() => {
                            // Refresh task data
                            axios.get(`/tasks/${task._id}`).then(({ data }) => setLocalTask(data));
                        }}
                    />
                )}
            </div>
        );
    }

    // Creator View - Full Featured
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4 animate-fadeIn">
            <div className="bg-white dark:bg-gray-800 w-full max-w-4xl h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-100 dark:border-gray-700">
                {/* Header */}
                <div className="p-8 bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 border-b dark:border-gray-700 flex justify-between items-start">
                    <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                            <h2 className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">{localTask.title}</h2>
                            <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${localTask.status === 'todo' ? 'bg-gray-100 text-gray-600' :
                                localTask.status === 'inprogress' ? 'bg-blue-50 text-blue-600' :
                                    'bg-green-50 text-green-600'
                                }`}>
                                {localTask.status}
                            </span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400 text-lg leading-relaxed">{localTask.description}</p>


                        {/* Approval Pending Badge */}
                        {localTask.awaitingApproval && (
                            <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl overflow-hidden shadow-sm">
                                <div className="p-4 flex justify-between items-center">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center text-yellow-600">
                                            <FaExclamationCircle size={20} />
                                        </div>
                                        <div>
                                            <p className="text-yellow-800 dark:text-yellow-200 font-bold">Completion Approval Pending</p>
                                            <p className="text-yellow-700 dark:text-yellow-300 text-sm">Worker has requested to mark this task as complete.</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => setActiveTab('progress')}
                                            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium transition-colors"
                                        >
                                            View Details
                                        </button>
                                        <button
                                            onClick={() => setShowRejectModal(true)}
                                            className="px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg hover:bg-red-50 font-medium transition-colors"
                                        >
                                            Reject
                                        </button>
                                        <button
                                            onClick={handleApprove}
                                            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 font-medium shadow-md transition-transform hover:scale-105"
                                        >
                                            Approve Completion
                                        </button>
                                    </div>
                                </div>


                                {/* Quick Preview of Latest Progress */}
                                {localTask.progressUpdates && localTask.progressUpdates.length > 0 && (
                                    <div className="px-4 pb-4 pt-2 border-t border-yellow-200 dark:border-yellow-700">
                                        <div className="bg-white dark:bg-gray-800 rounded-lg p-5 space-y-4">
                                            {/* Header with Progress */}
                                            <div className="flex justify-between items-center">
                                                <div>
                                                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Latest Update</span>
                                                    <p className="text-xs text-gray-500 mt-1">
                                                        {new Date(localTask.progressUpdates[localTask.progressUpdates.length - 1].timestamp).toLocaleString()}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-3xl font-bold text-blue-600">
                                                        {localTask.progressUpdates[localTask.progressUpdates.length - 1].percentage}%
                                                    </div>
                                                    {localTask.progressUpdates[localTask.progressUpdates.length - 1].status && (
                                                        <span className={`inline-block mt-1 px-2 py-1 rounded-full text-xs font-semibold ${localTask.progressUpdates[localTask.progressUpdates.length - 1].status === 'on-track'
                                                                ? 'bg-green-100 text-green-700'
                                                                : localTask.progressUpdates[localTask.progressUpdates.length - 1].status === 'blocked'
                                                                    ? 'bg-red-100 text-red-700'
                                                                    : 'bg-yellow-100 text-yellow-700'
                                                            }`}>
                                                            {localTask.progressUpdates[localTask.progressUpdates.length - 1].status === 'on-track' ? '🟢 On Track' :
                                                                localTask.progressUpdates[localTask.progressUpdates.length - 1].status === 'blocked' ? '🔴 Blocked' :
                                                                    '🟡 Delayed'}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Progress Bar */}
                                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                                                <div
                                                    className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full transition-all duration-500"
                                                    style={{ width: `${localTask.progressUpdates[localTask.progressUpdates.length - 1].percentage}%` }}
                                                />
                                            </div>

                                            {/* Work Description */}
                                            {localTask.progressUpdates[localTask.progressUpdates.length - 1].note && (
                                                <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3">
                                                    <p className="text-xs font-semibold text-gray-500 uppercase mb-1">What was accomplished:</p>
                                                    <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                                                        {localTask.progressUpdates[localTask.progressUpdates.length - 1].note}
                                                    </p>
                                                </div>
                                            )}

                                            {/* Attachments */}
                                            {localTask.progressUpdates[localTask.progressUpdates.length - 1].attachments &&
                                                localTask.progressUpdates[localTask.progressUpdates.length - 1].attachments.length > 0 && (
                                                    <div>
                                                        <p className="text-xs font-semibold text-gray-500 uppercase mb-2">
                                                            📎 Attachments ({localTask.progressUpdates[localTask.progressUpdates.length - 1].attachments.length})
                                                        </p>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            {localTask.progressUpdates[localTask.progressUpdates.length - 1].attachments.map((attachment, idx) => {
                                                                const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(attachment);
                                                                return (
                                                                    <a
                                                                        key={idx}
                                                                        href={`http://localhost:5000${attachment}`}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="group relative bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden hover:ring-2 hover:ring-blue-500 transition-all"
                                                                    >
                                                                        {isImage ? (
                                                                            <div className="aspect-video relative">
                                                                                <img
                                                                                    src={`http://localhost:5000${attachment}`}
                                                                                    alt={`Attachment ${idx + 1}`}
                                                                                    className="w-full h-full object-cover"
                                                                                />
                                                                                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all flex items-center justify-center">
                                                                                    <span className="text-white opacity-0 group-hover:opacity-100 text-xs font-semibold">View</span>
                                                                                </div>
                                                                            </div>
                                                                        ) : (
                                                                            <div className="p-3 flex items-center gap-2">
                                                                                <FaFileAlt className="text-blue-500" />
                                                                                <span className="text-xs text-gray-700 dark:text-gray-300 truncate flex-1">
                                                                                    {attachment.split('/').pop()}
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </a>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}

                                            {/* Call to Action */}
                                            <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                                                <p className="text-xs text-gray-500 text-center">
                                                    Click "View Details" above to see complete progress history
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        <FaTimes size={24} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="border-b dark:border-gray-700 px-8 bg-white dark:bg-gray-800">
                    <div className="flex gap-6">
                        {['details', 'materials', 'feedback', 'progress', 'comments'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`py-4 px-2 font-medium capitalize transition-all relative ${activeTab === tab
                                    ? 'text-primary'
                                    : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
                                    }`}
                            >
                                {tab}
                                {activeTab === tab && (
                                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-t-full" />
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-8 bg-gray-50/50 dark:bg-gray-900/50">
                    {activeTab === 'details' && (
                        <div className="space-y-8 max-w-4xl mx-auto">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {/* Priority (Editable) */}
                                <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border dark:border-gray-700 shadow-sm">
                                    <label className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2 block">Priority</label>
                                    <select
                                        value={localTask.priority}
                                        onChange={(e) => handleUpdateTask({ priority: e.target.value })}
                                        className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary outline-none font-medium"
                                    >
                                        <option value="Low">Low Priority</option>
                                        <option value="Balanced">Balanced</option>
                                        <option value="High">High Priority</option>
                                    </select>
                                </div>

                                {/* Deadline (Editable) */}
                                <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border dark:border-gray-700 shadow-sm">
                                    <label className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2 block">Deadline</label>
                                    <input
                                        type="date"
                                        value={localTask.deadline ? new Date(localTask.deadline).toISOString().split('T')[0] : ''}
                                        onChange={(e) => handleUpdateTask({ deadline: e.target.value })}
                                        className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary outline-none font-medium"
                                    />
                                </div>

                                {/* Assigned To (Editable) */}
                                <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border dark:border-gray-700 shadow-sm">
                                    <label className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-2 block">Assigned To</label>
                                    <select
                                        value={localTask.assignedTo && localTask.assignedTo.length > 0 ? localTask.assignedTo[0]._id : ''}
                                        onChange={(e) => {
                                            const userId = e.target.value;
                                            if (!userId) {
                                                handleUpdateTask({ assignedTo: [] });
                                            } else {
                                                handleUpdateTask({ assignedTo: [userId] });
                                            }
                                        }}
                                        className="w-full p-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary outline-none font-medium"
                                    >
                                        <option value="">Unassigned</option>
                                        {members.map(member => (
                                            <option key={member.user._id} value={member.user._id}>
                                                {member.user.name} ({member.role})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'materials' && (
                        <div className="max-w-4xl mx-auto">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="font-bold text-xl">Manage Materials</h3>
                            </div>

                            {/* Add Material Form */}
                            <form onSubmit={handleAddMaterial} className="mb-8 bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-6 shadow-sm">
                                <h4 className="font-semibold mb-4 text-gray-700 dark:text-gray-300">Add New Resource</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                    <select
                                        value={newMaterial.type}
                                        onChange={(e) => setNewMaterial({ ...newMaterial, type: e.target.value })}
                                        className="p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-primary outline-none"
                                    >
                                        <option value="link">🔗 Link</option>
                                        <option value="document">📄 Document</option>
                                        <option value="requirement">✅ Requirement</option>
                                        <option value="note">💡 Note</option>
                                    </select>
                                    <input
                                        type="text"
                                        value={newMaterial.title}
                                        onChange={(e) => setNewMaterial({ ...newMaterial, title: e.target.value })}
                                        placeholder="Resource Title"
                                        className="p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-primary outline-none"
                                        required
                                    />
                                </div>
                                <input
                                    type="text"
                                    value={newMaterial.url}
                                    onChange={(e) => setNewMaterial({ ...newMaterial, url: e.target.value })}
                                    placeholder="URL (optional)"
                                    className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 mb-4 focus:ring-2 focus:ring-primary outline-none"
                                />
                                <textarea
                                    value={newMaterial.description}
                                    onChange={(e) => setNewMaterial({ ...newMaterial, description: e.target.value })}
                                    placeholder="Description (optional)"
                                    className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 mb-4 focus:ring-2 focus:ring-primary outline-none"
                                    rows="2"
                                />
                                <button
                                    type="submit"
                                    className="w-full bg-gray-900 dark:bg-white text-white dark:text-gray-900 py-3 rounded-lg font-bold hover:opacity-90 transition-opacity flex justify-center items-center gap-2"
                                >
                                    <FaPlus /> Add Material
                                </button>
                            </form>

                            {/* Materials List */}
                            <div className="space-y-4">
                                {localTask.materials && localTask.materials.map(material => (
                                    <div key={material._id} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-5 hover:shadow-md transition-shadow group flex justify-between items-start">
                                        <div className="flex items-start gap-4">
                                            <div className="p-3 bg-blue-50 dark:bg-blue-900/30 text-primary rounded-lg text-xl">
                                                {getMaterialIcon(material.type)}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-gray-900 dark:text-white text-lg mb-1">{material.title}</h4>
                                                {material.description && (
                                                    <p className="text-gray-600 dark:text-gray-400 mb-2">{material.description}</p>
                                                )}
                                                {material.url && (
                                                    <a
                                                        href={material.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline bg-blue-50 dark:bg-blue-900/20 px-3 py-1.5 rounded-full"
                                                    >
                                                        <FaLink size={12} /> Open Resource
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleDeleteMaterial(material._id)}
                                            className="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                            title="Delete Material"
                                        >
                                            <FaTrash size={18} />
                                        </button>
                                    </div>
                                ))}
                                {(!localTask.materials || localTask.materials.length === 0) && (
                                    <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-dashed dark:border-gray-700">
                                        <div className="w-16 h-16 bg-gray-50 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                                            <FaFileAlt size={24} />
                                        </div>
                                        <p className="text-gray-500 font-medium">No materials added yet</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'feedback' && (
                        <div className="max-w-4xl mx-auto">
                            <h3 className="font-bold text-xl mb-6">Worker Feedback & Questions</h3>

                            {/* Feedback List */}
                            <div className="space-y-4">
                                {localTask.feedback && localTask.feedback.length > 0 ? (
                                    localTask.feedback.map(fb => (
                                        <div key={fb._id} className="bg-white dark:bg-gray-800 border dark:border-gray-700 rounded-xl p-6 shadow-sm">
                                            <div className="flex gap-4">
                                                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl shrink-0 ${fb.type === 'blocker' ? 'bg-red-100 text-red-600' :
                                                    fb.type === 'question' ? 'bg-yellow-100 text-yellow-600' :
                                                        'bg-blue-100 text-blue-600'
                                                    }`}>
                                                    {getFeedbackIcon(fb.type)}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <span className="text-xs font-bold uppercase tracking-wider text-gray-500">{fb.type}</span>
                                                        <span className="text-xs text-gray-400">{new Date().toLocaleDateString()}</span>
                                                    </div>
                                                    <p className="text-gray-800 dark:text-gray-200 font-medium mb-4">{fb.message}</p>

                                                    {!fb.resolved && (
                                                        <div className="space-y-3">
                                                            <textarea
                                                                value={feedbackResponse[fb._id] || ''}
                                                                onChange={(e) => setFeedbackResponse(prev => ({ ...prev, [fb._id]: e.target.value }))}
                                                                placeholder="Type your response..."
                                                                className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-primary outline-none text-sm"
                                                                rows="2"
                                                            />
                                                            <button
                                                                onClick={() => resolveFeedback(fb._id)}
                                                                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 font-medium text-sm flex items-center gap-2"
                                                            >
                                                                <FaCheckCircle /> Mark as Resolved
                                                            </button>
                                                        </div>
                                                    )}

                                                    {fb.resolved && fb.response && (
                                                        <div className="bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800 rounded-lg p-4">
                                                            <div className="flex items-center gap-2 mb-1 text-green-800 dark:text-green-300 font-bold text-sm">
                                                                <FaCheckCircle /> Your Response
                                                            </div>
                                                            <p className="text-green-700 dark:text-green-200">{fb.response}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border border-dashed dark:border-gray-700">
                                        <div className="w-16 h-16 bg-gray-50 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                                            <FaLightbulb size={24} />
                                        </div>
                                        <p className="text-gray-500 font-medium">No feedback from workers yet</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {activeTab === 'progress' && (
                        <div className="max-w-4xl mx-auto">
                            <h3 className="font-bold text-xl mb-6">Worker Progress Updates</h3>
                            <div className="bg-white dark:bg-gray-800 p-6 rounded-xl border dark:border-gray-700 shadow-sm">
                                <ProgressTimeline progressUpdates={localTask.progressUpdates || []} />
                            </div>
                        </div>
                    )}

                    {activeTab === 'comments' && (
                        <div className="max-w-4xl mx-auto h-full flex flex-col">
                            <div className="flex-1 space-y-6 mb-6">
                                {comments.map(comment => (
                                    <div key={comment._id} className="flex gap-4">
                                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-white font-bold shadow-md shrink-0">
                                            {comment.user.name[0]}
                                        </div>
                                        <div className="flex-1">
                                            <div className="bg-white dark:bg-gray-800 p-4 rounded-2xl rounded-tl-none border dark:border-gray-700 shadow-sm">
                                                <div className="flex justify-between items-center mb-1">
                                                    <span className="font-bold text-gray-900 dark:text-white">{comment.user.name}</span>
                                                    <span className="text-xs text-gray-400">
                                                        {new Date(comment.createdAt).toLocaleString()}
                                                    </span>
                                                </div>
                                                <p className="text-gray-700 dark:text-gray-300">{comment.text}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <form onSubmit={sendComment} className="sticky bottom-0 bg-white dark:bg-gray-800 p-4 border-t dark:border-gray-700 -mx-4 -mb-4">
                                <div className="flex gap-3">
                                    <input
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        placeholder="Write a comment..."
                                        className="flex-1 p-3 border rounded-full dark:bg-gray-700 dark:border-gray-600 focus:ring-2 focus:ring-primary outline-none px-6"
                                    />
                                    <button
                                        type="submit"
                                        className="bg-primary text-white p-3 rounded-full hover:bg-blue-600 shadow-lg transition-transform hover:scale-105"
                                    >
                                        <FaPlus />
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </div>

            {/* Reject Modal */}
            {showRejectModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-[60] animate-fadeIn">
                    <div className="bg-white dark:bg-gray-800 p-8 rounded-2xl max-w-md w-full shadow-2xl border border-gray-100 dark:border-gray-700 transform transition-all scale-100">
                        <h3 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Reject Task Completion</h3>
                        <p className="text-gray-500 dark:text-gray-400 mb-6">Please provide a reason so the worker knows what needs to be improved.</p>

                        <textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="e.g., The documentation is missing..."
                            className="w-full p-4 border rounded-xl dark:bg-gray-700 dark:border-gray-600 mb-6 focus:ring-2 focus:ring-red-500 outline-none resize-none"
                            rows="4"
                        />
                        <div className="flex gap-4">
                            <button
                                onClick={() => setShowRejectModal(false)}
                                className="flex-1 px-4 py-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 font-semibold transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleReject}
                                className="flex-1 px-4 py-3 bg-red-500 text-white rounded-xl hover:bg-red-600 font-semibold shadow-lg shadow-red-200 dark:shadow-none transition-transform hover:scale-105"
                            >
                                Reject Task
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

TaskModal.propTypes = {
    task: PropTypes.object.isRequired,
    onClose: PropTypes.func.isRequired,
    socket: PropTypes.object,
    members: PropTypes.array
};

export default TaskModal;
