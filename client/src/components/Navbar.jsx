import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FaUserCircle, FaMoon, FaSun } from 'react-icons/fa';
import { useState, useEffect } from 'react';
import NotificationBell from './NotificationBell';

const Navbar = () => {
    const { user, logout } = useAuth();
    const [darkMode, setDarkMode] = useState(false);

    useEffect(() => {
        if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            setDarkMode(true);
            document.documentElement.classList.add('dark');
        } else {
            setDarkMode(false);
            document.documentElement.classList.remove('dark');
        }
    }, []);

    const toggleDarkMode = () => {
        if (darkMode) {
            document.documentElement.classList.remove('dark');
            localStorage.theme = 'light';
            setDarkMode(false);
        } else {
            document.documentElement.classList.add('dark');
            localStorage.theme = 'dark';
            setDarkMode(true);
        }
    };

    return (
        <nav className="bg-white dark:bg-gray-800 shadow-md px-4 py-3 flex justify-between items-center relative z-50">
            <div className="flex items-center space-x-4">
                <Link to="/" className="text-2xl font-bold text-primary">Team-Task-Board</Link>
                {user && (
                    <>
                        <Link to="/dashboard" className="text-gray-600 dark:text-gray-300 hover:text-primary">Boards</Link>
                        <Link to="/templates" className="text-gray-600 dark:text-gray-300 hover:text-primary">Templates</Link>
                    </>
                )}
            </div>
            <div className="flex items-center space-x-4">
                <button onClick={toggleDarkMode} className="text-gray-600 dark:text-gray-300 hover:text-primary">
                    {darkMode ? <FaSun size={20} /> : <FaMoon size={20} />}
                </button>
                {user ? (
                    <>
                        <NotificationBell />

                        <div className="relative group">
                            <button className="flex items-center space-x-2 text-gray-600 dark:text-gray-300 hover:text-primary">
                                {user.avatar ? (
                                    <img src={user.avatar} alt="User" className="w-8 h-8 rounded-full" />
                                ) : (
                                    <FaUserCircle size={28} />
                                )}
                                <span>{user.name}</span>
                            </button>
                            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-700 rounded-md shadow-lg py-1 hidden group-hover:block z-50">
                                <Link to="/settings" className="block px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">Settings</Link>
                                <button onClick={logout} className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600">Logout</button>
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <Link to="/login" className="text-gray-600 dark:text-gray-300 hover:text-primary">Login</Link>
                        <Link to="/register" className="bg-primary text-white px-4 py-2 rounded-md hover:bg-blue-600">Register</Link>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
