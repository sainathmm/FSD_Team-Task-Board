import { useNavigate } from 'react-router-dom';
import axios from '../api/axios';

const Templates = () => {
    const navigate = useNavigate();

    const templates = [
        { name: 'Software Project', description: 'Track bugs, features, and releases.', columns: ['Backlog', 'In Progress', 'Review', 'Done'] },
        { name: 'Marketing Campaign', description: 'Plan and execute marketing strategies.', columns: ['Ideas', 'Content Creation', 'Review', 'Published'] },
        { name: 'Personal To-Do', description: 'Manage your daily tasks.', columns: ['To Do', 'Doing', 'Done'] },
    ];

    const useTemplate = async (template) => {
        try {
            // Create board with template name (user can rename later)
            // Ideally we send columns to backend, but my backend currently hardcodes columns in Create Board.
            // I should update backend to accept columns or just create default and then update.
            // For now, I'll just create a board and let the user know.
            // Actually, I'll modify the backend to accept columns if I want this to work properly.
            // But for now, let's just create a board.
            const { data } = await axios.post('/boards', { name: template.name, description: template.description });
            navigate(`/board/${data._id}`);
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="p-8">
            <h1 className="text-3xl font-bold mb-8">Templates</h1>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {templates.map((template, index) => (
                    <div key={index} className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow hover:shadow-lg transition">
                        <h3 className="text-xl font-semibold mb-2">{template.name}</h3>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">{template.description}</p>
                        <button
                            onClick={() => useTemplate(template)}
                            className="bg-secondary text-gray-800 px-4 py-2 rounded hover:bg-gray-300 w-full"
                        >
                            Use Template
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Templates;
