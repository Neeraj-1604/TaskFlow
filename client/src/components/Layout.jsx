import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext.jsx';
import { useTheme } from '../lib/ThemeContext.jsx';
import { accentFromString, initials } from '../lib/ui.js';
import { ThemeGlyph } from './ThemeToggle.jsx';
import DotGrid from './fx/DotGrid.jsx';
import { Dock } from './fx/Interactive.jsx';
import { DecryptedText } from './fx/Text.jsx';
import { LayersIcon, LogOutIcon, LogoMark, PlusIcon } from './Icons.jsx';

function LiveClock() {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const id = window.setInterval(() => setNow(new Date()), 1000);
        return () => window.clearInterval(id);
    }, []);

    const time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    const day = now.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

    return (
        <div className="live-clock" aria-label={`${day}, ${time}`}>
            <span className="status-pulse" aria-hidden="true" />
            <span className="live-clock-day">{day}</span>
            <span className="live-clock-time">
                {time}
                <span className="live-clock-sec">:{String(now.getSeconds()).padStart(2, '0')}</span>
            </span>
        </div>
    );
}

function DockItem({ label, children, as: Tag = 'button', ...rest }) {
    return (
        <Tag className="dock-item" aria-label={label} {...rest}>
            <span className="dock-icon">{children}</span>
            <span className="dock-label" aria-hidden="true">
                {label}
            </span>
        </Tag>
    );
}

export default function Layout() {
    const { user, logout } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const navigate = useNavigate();
    const location = useLocation();

    // New page → scroll to top, like a normal site.
    useEffect(() => {
        window.scrollTo({ top: 0 });
    }, [location.pathname]);

    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };

    return (
        <div className="app">
            <DotGrid />

            <header className="topbar">
                <div className="topbar-inner">
                    <Link to="/" className="brand">
                        <span className="brand-mark">
                            <LogoMark size={18} />
                        </span>
                        <DecryptedText text="TaskFlow" />
                    </Link>

                    <LiveClock />

                    <div className="user-chip" title={user?.email}>
                        <span className={`avatar tone-${accentFromString(user?.name || '')}`}>
                            {initials(user?.name)}
                        </span>
                        <span className="user-meta">
                            <span className="user-name">{user?.name}</span>
                            <span className="user-email">{user?.email}</span>
                        </span>
                    </div>
                </div>
            </header>

            <main className="container">
                <Outlet />
            </main>

            <Dock>
                <DockItem as={NavLink} to="/" end label="Projects">
                    <LayersIcon size={20} />
                </DockItem>
                <DockItem label="New project" type="button" onClick={() => navigate('/?new=1')}>
                    <PlusIcon size={20} />
                </DockItem>
                <span className="dock-divider" aria-hidden="true" />
                <DockItem
                    label={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                    type="button"
                    onClick={toggleTheme}
                >
                    <ThemeGlyph size={20} />
                </DockItem>
                <DockItem label="Log out" type="button" onClick={handleLogout}>
                    <LogOutIcon size={19} />
                </DockItem>
            </Dock>
        </div>
    );
}
