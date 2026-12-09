import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, loadingAuth } = useAuth();
  if (loadingAuth) return <div className="p-12 text-center text-sm text-slate-500">Checking session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
