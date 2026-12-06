import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext.jsx';
import { initials } from '../lib/ui.js';

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="app">
            <header className="topbar">
                <Link to="/" className="brand">
                    <span className="brand-mark">TF</span>
                    TaskFlow
                </Link>

                <div className="topbar-right">
                    <div className="user-chip" title={user?.email}>
                        <span className="avatar">{initials(user?.name)}</span>
                        <span className="user-name">{user?.name}</span>
                    </div>
                    <button type="button" className="btn btn-ghost" onClick={handleLogout}>
                        Log out
                    </button>
                </div>
            </header>

            <main className="container">
                <Outlet />
            </main>
        </div>
    );
}
