import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from '../api/axios';
import { FaPlus } from 'react-icons/fa';

const Dashboard = () => {
    const [boards, setBoards] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [newBoardName, setNewBoardName] = useState('');

    useEffect(() => {
        fetchBoards();
    }, []);

    const fetchBoards = async () => {
        try {
            const { data } = await axios.get('/boards');
            setBoards(data);
        } catch (error) {
            console.error(error);
        }
    };

    const createBoard = async (e) => {
        e.preventDefault();
        try {
            await axios.post('/boards', { name: newBoardName });
            setNewBoardName('');
            setShowModal(false);
            fetchBoards();
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Your Boards</h1>
                <button
                    onClick={() => setShowModal(true)}
                    className="bg-primary text-white px-4 py-2 rounded flex items-center gap-2 hover:bg-blue-600"
                >
                    <FaPlus /> Create Board
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {boards.map(board => (
                    <Link
                        key={board._id}
                        to={`/board/${board._id}`}
                        className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow hover:shadow-lg transition h-32 flex flex-col justify-between"
                    >
                        <h3 className="text-xl font-semibold">{board.name}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            {board.members.length} Members
                        </p>
                    </Link>
                ))}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center">
                    <div className="bg-white dark:bg-gray-800 p-8 rounded-lg w-96">
                        <h2 className="text-2xl font-bold mb-4">Create Board</h2>
                        <form onSubmit={createBoard}>
                            <input
                                type="text"
                                value={newBoardName}
                                onChange={(e) => setNewBoardName(e.target.value)}
                                placeholder="Board Name"
                                className="w-full p-2 border rounded mb-4 dark:bg-gray-700 dark:border-gray-600"
                                required
                            />
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 bg-primary text-white rounded hover:bg-blue-600"
                                >
                                    Create
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
