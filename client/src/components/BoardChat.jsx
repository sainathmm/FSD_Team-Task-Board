import { useState, useEffect, useRef } from 'react';
import axios from '../api/axios';
import { useAuth } from '../context/AuthContext';

const BoardChat = ({ boardId, socket, onClose }) => {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const { user } = useAuth();
    const messagesEndRef = useRef(null);

    useEffect(() => {
        fetchMessages();
    }, [boardId]);

    useEffect(() => {
        if (socket) {
            socket.on('comment_added', (comment) => {
                if (comment.board === boardId && !comment.task) {
                    setMessages(prev => [...prev, comment]);
                }
            });
        }
    }, [socket, boardId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const fetchMessages = async () => {
        try {
            const { data } = await axios.get(`/comments/board/${boardId}`);
            setMessages(data);
        } catch (error) {
            console.error(error);
        }
    };

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        try {
            await axios.post('/comments', {
                text: newMessage,
                boardId,
                isIssue: false // General chat
            });
            setNewMessage('');
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="p-4 border-b dark:border-gray-700 flex justify-between items-center">
                <h3 className="font-bold">Board Chat</h3>
                <button
                    onClick={onClose}
                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                    ✕
                </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map(msg => (
                    <div key={msg._id} className={`flex ${msg.user._id === user._id ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-lg p-3 ${msg.user._id === user._id ? 'bg-primary text-white' : 'bg-gray-100 dark:bg-gray-700'}`}>
                            <p className="text-xs opacity-75 mb-1">{msg.user.name}</p>
                            <p>{msg.text}</p>
                        </div>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>
            <form onSubmit={sendMessage} className="p-4 border-t dark:border-gray-700">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 p-2 border rounded dark:bg-gray-600 dark:border-gray-500"
                    />
                    <button type="submit" className="bg-primary text-white px-4 py-2 rounded hover:bg-blue-600">Send</button>
                </div>
            </form>
        </div>
    );
};

export default BoardChat;
