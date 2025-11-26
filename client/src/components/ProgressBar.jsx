import PropTypes from 'prop-types';

const ProgressBar = ({ subtasks = [] }) => {
    const totalSubtasks = subtasks.length;
    const completedSubtasks = subtasks.filter(st => st.completed).length;
    const progress = totalSubtasks > 0 ? (completedSubtasks / totalSubtasks) * 100 : 0;

    return (
        <div className="w-full">
            <div className="flex justify-between text-sm mb-1">
                <span className="font-medium">Progress</span>
                <span className="text-gray-600 dark:text-gray-400">
                    {completedSubtasks}/{totalSubtasks} subtasks
                </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
                <div
                    className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                ></div>
            </div>
            <div className="text-right text-xs text-gray-500 mt-1">{Math.round(progress)}%</div>
        </div>
    );
};

ProgressBar.propTypes = {
    subtasks: PropTypes.arrayOf(PropTypes.shape({
        title: PropTypes.string,
        completed: PropTypes.bool
    }))
};

export default ProgressBar;
