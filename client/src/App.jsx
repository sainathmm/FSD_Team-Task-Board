import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BoardView from './pages/BoardView';
import Templates from './pages/Templates';
import Settings from './pages/Settings';
import WorkspaceAnalytics from './pages/WorkspaceAnalytics';
import Notifications from './pages/Notifications';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function App() {
  const location = useLocation();
  const isAuthPage = ['/login', '/register', '/'].includes(location.pathname);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 flex">
      {!isAuthPage && <Sidebar />}
      <div className={`flex-1 flex flex-col h-screen overflow-hidden ${isAuthPage ? 'w-full' : ''}`}>
        {isAuthPage && <Navbar />} {/* Show Navbar only on landing/auth pages if needed, or remove if Sidebar replaces it completely. Let's keep Navbar for Landing. */}

        <main className="flex-1 overflow-auto bg-gray-50 dark:bg-gray-900">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/board/:id" element={<BoardView />} />
              <Route path="/templates" element={<Templates />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/workspace" element={<WorkspaceAnalytics />} />
              <Route path="/notifications" element={<Notifications />} />
            </Route>
          </Routes>
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}

export default App;
