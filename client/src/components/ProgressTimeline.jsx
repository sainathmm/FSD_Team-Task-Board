import PropTypes from 'prop-types';
import { FaCheckCircle, FaExclamationCircle, FaClock, FaUser } from 'react-icons/fa';

const ProgressTimeline = ({ progressUpdates = [] }) => {
    const getStatusIcon = (status) => {
        switch (status) {
            case 'on-track':
                return <FaCheckCircle className="text-green-500" />;
            case 'blocked':
                return <FaExclamationCircle className="text-red-500" />;
            case 'delayed':
                return <FaClock className="text-yellow-500" />;
            default:
                return <FaCheckCircle className="text-gray-500" />;
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            'on-track': 'bg-green-100 text-green-800',
            'blocked': 'bg-red-100 text-red-800',
            'delayed': 'bg-yellow-100 text-yellow-800'
        };
        return badges[status] || 'bg-gray-100 text-gray-800';
    };

    if (!progressUpdates || progressUpdates.length === 0) {
        return (
            <div className="text-center py-8 text-gray-500">
                <p>No progress updates yet</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {progressUpdates.map((update, index) => (
                <div key={index} className="flex gap-4">
                    {/* Timeline indicator */}
                    <div className="flex flex-col items-center">
                        <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                            {getStatusIcon(update.status)}
                        </div>
                        {index < progressUpdates.length - 1 && (
                            <div className="w-0.5 flex-1 bg-gray-200 dark:bg-gray-700 my-2"></div>
                        )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 pb-4">
                        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
                            {/* Header */}
                            <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <FaUser className="text-gray-400" size={12} />
                                    <span className="font-medium text-sm">
                                        {update.user?.name || 'Unknown User'}
                                    </span>
                                    <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusBadge(update.status)}`}>
                                        {update.status.replace('-', ' ')}
                                    </span>
                                </div>
                                <span className="text-xs text-gray-500">
                                    {new Date(update.timestamp).toLocaleString()}
                                </span>
                            </div>

                            {/* Progress Bar */}
                            <div className="mb-3">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-xs text-gray-600 dark:text-gray-400">Progress</span>
                                    <span className="text-sm font-semibold text-primary">{update.percentage}%</span>
                                </div>
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                                    <div
                                        className="bg-primary h-2 rounded-full transition-all"
                                        style={{ width: `${update.percentage}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Note */}
                            {update.note && (
                                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                                    {update.note}
                                </p>
                            )}

                            {/* Attachments */}
                            {update.attachments && update.attachments.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {update.attachments.map((file, idx) => (
                                        <a
                                            key={idx}
                                            href={`http://localhost:5001/${file}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded hover:bg-blue-200"
                                        >
                                            📎 Attachment {idx + 1}
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
};

ProgressTimeline.propTypes = {
    progressUpdates: PropTypes.arrayOf(PropTypes.shape({
        user: PropTypes.shape({
            name: PropTypes.string
        }),
        percentage: PropTypes.number,
        note: PropTypes.string,
        status: PropTypes.string,
        attachments: PropTypes.array,
        timestamp: PropTypes.string
    }))
};

export default ProgressTimeline;
