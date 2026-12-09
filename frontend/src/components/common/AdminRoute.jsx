import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AdminRoute({ children }) {
  const { user, isAdmin, loadingAuth } = useAuth();
  if (loadingAuth) return <div className="p-12 text-center text-sm text-slate-500">Verifying admin privileges...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}
