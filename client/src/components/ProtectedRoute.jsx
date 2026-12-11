import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext.jsx';
import { LogoMark } from './Icons.jsx';

export default function ProtectedRoute() {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return (
            <div className="boot-screen" role="status">
                <span className="boot-mark">
                    <LogoMark size={30} />
                </span>
                <span className="boot-loader" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                </span>
                <p>Restoring your session…</p>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    return <Outlet />;
}
