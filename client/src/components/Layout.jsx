import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext.jsx';
import { initials } from '../lib/ui.js';
import ThemeToggle from './ThemeToggle.jsx';
import { FolderIcon, LogOutIcon } from './Icons.jsx';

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
                <div className="topbar-inner">
                    <Link to="/" className="brand">
                        <span className="brand-mark">TF</span>
                        <span>TaskFlow</span>
                    </Link>

                    <nav className="topnav" aria-label="Main">
                        <NavLink to="/" end className="topnav-link">
                            <FolderIcon size={16} />
                            Projects
                        </NavLink>
                    </nav>

                    <span className="topbar-motto">Build momentum, one task at a time.</span>

                    <div className="workspace-status" aria-label="Workspace status">
                        <span className="status-pulse" aria-hidden="true" />
                        <span>Workspace live</span>
                    </div>

                    <div className="topbar-right">
                        <ThemeToggle />
                        <span className="topbar-divider" aria-hidden="true" />
                        <div className="user-chip" title={user?.email}>
                            <span className="avatar">{initials(user?.name)}</span>
                            <span className="user-name">{user?.name}</span>
                        </div>
                        <button
                            type="button"
                            className="icon-btn"
                            onClick={handleLogout}
                            title="Log out"
                            aria-label="Log out"
                        >
                            <LogOutIcon size={17} />
                        </button>
                    </div>
                </div>
            </header>

            <main className="container">
                <Outlet />
            </main>
        </div>
    );
}
