import { useState } from 'react';
import PropTypes from 'prop-types';
import axios from '../api/axios';
import { FaTimes, FaUpload } from 'react-icons/fa';

const ProgressUpdateModal = ({ taskId, onClose, onUpdate }) => {
    const [percentage, setPercentage] = useState(0);
    const [note, setNote] = useState('');
    const [status, setStatus] = useState('on-track');
    const [files, setFiles] = useState([]);
    const [uploading, setUploading] = useState(false);

    const handleFileChange = (e) => {
        setFiles(Array.from(e.target.files));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setUploading(true);

        try {
            // Upload files first if any
            let attachments = [];
            if (files.length > 0) {
                const formData = new FormData();
                files.forEach(file => formData.append('files', file));

                const uploadRes = await axios.post('/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                attachments = uploadRes.data.files.map(f => f.path);
            }

            // Add progress update
            await axios.post(`/worker/tasks/${taskId}/progress`, {
                percentage,
                note,
                status,
                attachments
            });

            if (onUpdate) onUpdate();
            onClose();
        } catch (error) {
            console.error('Error adding progress update:', error);
            alert(error.response?.data?.message || 'Failed to add progress update');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 w-full max-w-md rounded-lg shadow-xl">
                {/* Header */}
                <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                    <h3 className="text-lg font-semibold">Update Progress</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <FaTimes size={20} />
                    </button>
                </div>

                {/* Content */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Progress Slider */}
                    <div>
                        <label className="block text-sm font-medium mb-2">
                            Progress: {percentage}%
                        </label>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            value={percentage}
                            onChange={(e) => setPercentage(parseInt(e.target.value))}
                            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                            style={{
                                background: `linear-gradient(to right, #3B82F6 0%, #3B82F6 ${percentage}%, #E5E7EB ${percentage}%, #E5E7EB 100%)`
                            }}
                        />
                        <div className="flex justify-between text-xs text-gray-500 mt-1">
                            <span>0%</span>
                            <span>50%</span>
                            <span>100%</span>
                        </div>
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="block text-sm font-medium mb-2">
                            What did you accomplish?
                        </label>
                        <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder="Describe your progress..."
                            className="w-full p-3 border rounded-lg dark:bg-gray-700 dark:border-gray-600 text-sm"
                            rows="4"
                            required
                        />
                    </div>

                    {/* File Upload */}
                    <div>
                        <label className="block text-sm font-medium mb-2">
                            Upload Proof (optional)
                        </label>
                        <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 text-center">
                            <input
                                type="file"
                                multiple
                                onChange={handleFileChange}
                                className="hidden"
                                id="file-upload"
                            />
                            <label htmlFor="file-upload" className="cursor-pointer">
                                <FaUpload className="mx-auto text-gray-400 mb-2" size={24} />
                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                    Click to upload files
                                </span>
                            </label>
                            {files.length > 0 && (
                                <div className="mt-2 text-xs text-gray-600">
                                    {files.length} file(s) selected
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Status */}
                    <div>
                        <label className="block text-sm font-medium mb-2">
                            Status
                        </label>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => setStatus('on-track')}
                                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition ${status === 'on-track'
                                        ? 'bg-green-500 text-white'
                                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                    }`}
                            >
                                🟢 On Track
                            </button>
                            <button
                                type="button"
                                onClick={() => setStatus('blocked')}
                                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition ${status === 'blocked'
                                        ? 'bg-red-500 text-white'
                                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                    }`}
                            >
                                🔴 Blocked
                            </button>
                            <button
                                type="button"
                                onClick={() => setStatus('delayed')}
                                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition ${status === 'delayed'
                                        ? 'bg-yellow-500 text-white'
                                        : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                    }`}
                            >
                                🟡 Delayed
                            </button>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                            disabled={uploading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
                            disabled={uploading}
                        >
                            {uploading ? 'Saving...' : 'Save Update'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

ProgressUpdateModal.propTypes = {
    taskId: PropTypes.string.isRequired,
    onClose: PropTypes.func.isRequired,
    onUpdate: PropTypes.func
};

export default ProgressUpdateModal;
