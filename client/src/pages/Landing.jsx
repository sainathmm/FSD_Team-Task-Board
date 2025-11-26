import { Link } from 'react-router-dom';

const Landing = () => {
    return (
        <div className="flex flex-col items-center justify-center h-[calc(100vh-64px)] bg-gradient-to-r from-blue-500 to-purple-600 text-white text-center px-4">
            <h1 className="text-5xl font-bold mb-6">Manage Projects with Team-Task-Board</h1>
            <p className="text-xl mb-8 max-w-2xl">
                Collaborate, manage projects, and reach new productivity peaks. From high rises to the home office, the way your team works is unique—accomplish it all with Team-Task-Board.
            </p>
            <div className="space-x-4">
                <Link to="/register" className="bg-white text-blue-600 px-8 py-3 rounded-full font-bold text-lg hover:bg-gray-100 transition">Get Started</Link>
                <Link to="/login" className="bg-transparent border-2 border-white text-white px-8 py-3 rounded-full font-bold text-lg hover:bg-white/10 transition">Login</Link>
            </div>
        </div>
    );
};

export default Landing;
