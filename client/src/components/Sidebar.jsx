import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FaColumns, FaLayerGroup, FaCog, FaChartBar, FaSignOutAlt, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
    const [collapsed, setCollapsed] = useState(false);
    const { logout, user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { path: '/dashboard', icon: <FaColumns size={20} />, label: 'Dashboard' },
        { path: '/templates', icon: <FaLayerGroup size={20} />, label: 'Templates' },
        { path: '/workspace', icon: <FaChartBar size={20} />, label: 'Analytics' },
        { path: '/settings', icon: <FaCog size={20} />, label: 'Settings' },
    ];

    return (
        <div className={`bg-white dark:bg-gray-800 h-screen shadow-lg flex flex-col transition-all duration-300 ${collapsed ? 'w-20' : 'w-64'}`}>
            {/* Header */}
            <div className="p-4 flex items-center justify-between border-b dark:border-gray-700 h-16">
                {!collapsed && (
                    <h1 className="text-xl font-bold text-primary truncate">Team-Task-Board</h1>
                )}
                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500"
                >
                    {collapsed ? <FaChevronRight /> : <FaChevronLeft />}
                </button>
            </div>

            {/* User Info (Optional, maybe only show avatar when collapsed) */}
            <div className="p-4 border-b dark:border-gray-700 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary text-white flex items-center justify-center font-bold text-lg flex-shrink-0">
                    {user?.name?.[0] || 'U'}
                </div>
                {!collapsed && (
                    <div className="overflow-hidden">
                        <p className="font-medium text-gray-800 dark:text-white truncate">{user?.name}</p>
                        <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                {navItems.map((item) => (
                    <Link
                        key={item.path}
                        to={item.path}
                        className={`flex items-center gap-4 p-3 rounded-lg transition-colors ${location.pathname === item.path
                            ? 'bg-primary text-white'
                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                            }`}
                        title={collapsed ? item.label : ''}
                    >
                        <div className="flex-shrink-0">{item.icon}</div>
                        {!collapsed && <span className="font-medium">{item.label}</span>}
                    </Link>
                ))}
            </nav>

            {/* Footer / Logout */}
            <div className="p-4 border-t dark:border-gray-700 space-y-2">
                <button
                    onClick={() => {
                        const isDark = document.documentElement.classList.toggle('dark');
                        localStorage.setItem('theme', isDark ? 'dark' : 'light');
                    }}
                    className="flex items-center gap-4 p-3 w-full rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    title={collapsed ? 'Toggle Theme' : ''}
                >
                    <div className="flex-shrink-0"><FaCog size={20} /></div>
                    {!collapsed && <span className="font-medium">Toggle Theme</span>}
                </button>
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-4 p-3 w-full rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-gray-700 transition-colors"
                    title={collapsed ? 'Logout' : ''}
                >
                    <div className="flex-shrink-0"><FaSignOutAlt size={20} /></div>
                    {!collapsed && <span className="font-medium">Logout</span>}
                </button>
            </div>
        </div>
    );
};

export default Sidebar;
