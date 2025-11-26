import PropTypes from 'prop-types';
import { FaClock, FaUser, FaEdit, FaCheck, FaTags, FaLink, FaComments } from 'react-icons/fa';

const ActivityTimeline = ({ activityLog = [] }) => {
    const getIcon = (action) => {
        switch (action) {
            case 'created':
                return <FaCheck className="text-green-500" />;
            case 'updated':
            case 'updated_subtask':
                return <FaEdit className="text-blue-500" />;
            case 'status_changed':
                return <FaCheck className="text-indigo-500" />;
            case 'assigned':
                return <FaUser className="text-purple-500" />;
            case 'added_label':
            case 'removed_label':
                return <FaTags className="text-orange-500" />;
            case 'added_material':
            case 'removed_material':
                return <FaLink className="text-cyan-500" />;
            case 'added_feedback':
            case 'resolved_feedback':
                return <FaComments className="text-pink-500" />;
            default:
                return <FaClock className="text-gray-500" />;
        }
    };

    const formatAction = (log) => {
        const actionMap = {
            created: 'created this task',
            updated: `updated ${log.field}`,
            status_changed: `changed status to ${log.newValue}`,
            assigned: `assigned ${log.newValue}`,
            added_label: `added label "${log.newValue}"`,
            removed_label: 'removed a label',
            added_material: `added material "${log.newValue}"`,
            removed_material: 'removed a material',
            added_subtask: `added subtask "${log.newValue}"`,
            updated_subtask: `marked subtask as ${log.newValue}`,
            added_feedback: `added ${log.newValue} feedback`,
            resolved_feedback: 'resolved feedback'
        };
        return actionMap[log.action] || log.action;
    };

    if (!activityLog || activityLog.length === 0) {
        return (
            <div className="text-center py-4 text-gray-500 text-sm">
                No activity yet
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {activityLog.slice().reverse().map((log, index) => (
                <div key={index} className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                        {getIcon(log.action)}
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">
                                {log.user?.name || 'System'}
                            </span>
                            <span className="text-xs text-gray-500">
                                {new Date(log.timestamp).toLocaleString()}
                            </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
                            {formatAction(log)}
                        </p>
                        {log.oldValue && log.newValue && (
                            <div className="text-xs text-gray-500 mt-1">
                                <span className="line-through">{log.oldValue}</span>
                                {' → '}
                                <span className="font-medium">{log.newValue}</span>
                            </div>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
};

ActivityTimeline.propTypes = {
    activityLog: PropTypes.arrayOf(PropTypes.shape({
        user: PropTypes.shape({
            name: PropTypes.string
        }),
        action: PropTypes.string,
        field: PropTypes.string,
        oldValue: PropTypes.string,
        newValue: PropTypes.string,
        timestamp: PropTypes.string
    }))
};

export default ActivityTimeline;
