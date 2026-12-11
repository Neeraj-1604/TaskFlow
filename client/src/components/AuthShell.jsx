import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle.jsx';
import Aurora from './fx/Aurora.jsx';
import { RotatingText, SplitText } from './fx/Text.jsx';
import { SpotlightCard } from './fx/Interactive.jsx';
import { CheckIcon, LogoMark, MessageIcon, UsersIcon, ZapIcon } from './Icons.jsx';
import { prefersReducedMotion } from '../lib/motion.js';

const DEMO_TASKS = [
    { title: 'Ship the new pricing page', tag: 'Design', tone: 'coral' },
    { title: 'Redesign onboarding flow', tag: 'Product', tone: 'teal' },
    { title: 'Write launch announcement', tag: 'Copy', tone: 'amber' },
    { title: 'QA the mobile checkout', tag: 'Eng', tone: 'sky' },
];

/** A tiny live board: tasks tick themselves off, then the loop restarts. */
function LiveBoard() {
    const [done, setDone] = useState(prefersReducedMotion() ? 2 : 0);

    useEffect(() => {
        if (prefersReducedMotion()) return undefined;
        const id = window.setInterval(() => {
            setDone((current) => (current >= DEMO_TASKS.length + 1 ? 0 : current + 1));
        }, 1500);
        return () => window.clearInterval(id);
    }, []);

    const complete = Math.min(done, DEMO_TASKS.length);
    const percent = Math.round((complete / DEMO_TASKS.length) * 100);

    return (
        <SpotlightCard className="live-board" tilt={8} aria-hidden="true">
            <div className="live-board-head">
                <span className="live-dots">
                    <i />
                    <i />
                    <i />
                </span>
                <span className="live-board-title">Launch week</span>
                <span className="live-chip">
                    <span className="status-pulse" />
                    {complete}/{DEMO_TASKS.length} done
                </span>
            </div>
            <ul className="live-list">
                {DEMO_TASKS.map((task, index) => {
                    const isDone = index < complete;
                    return (
                        <li key={task.title} className={`live-row${isDone ? ' is-done' : ''}`}>
                            <span className="live-check">
                                <CheckIcon size={12} />
                            </span>
                            <span className="live-title">{task.title}</span>
                            <span className={`pill tone-${task.tone}`}>{task.tag}</span>
                        </li>
                    );
                })}
            </ul>
            <div className="live-progress">
                <span style={{ width: `${percent}%` }} />
            </div>
        </SpotlightCard>
    );
}

export default function AuthShell({ title, subtitle, children, footer }) {
    return (
        <div className="auth-shell">
            <main className="auth-layout">
                <section className="auth-hero">
                    <Aurora />
                    <div className="auth-hero-noise" aria-hidden="true" />

                    <div className="auth-hero-content">
                        <Link to="/" className="brand brand-lg brand-on-hero">
                            <span className="brand-mark">
                                <LogoMark size={20} />
                            </span>
                            <span>TaskFlow</span>
                        </Link>

                        <h1 className="auth-headline">
                            <SplitText text="Get every task" delay={120} />
                            <br />
                            <RotatingText
                                className="serif-accent"
                                words={['done.', 'shipped.', 'sorted.', 'moving.']}
                            />
                        </h1>
                        <p className="auth-lede">
                            Plan projects, hand out tasks and keep every comment and file right where
                            the work happens.
                        </p>

                        <ul className="auth-points">
                            <li>
                                <ZapIcon size={15} /> Projects, tasks and comments in one place
                            </li>
                            <li>
                                <UsersIcon size={15} /> Roles for owners, admins and members
                            </li>
                            <li>
                                <MessageIcon size={15} /> Due dates and attachments that stay in
                                context
                            </li>
                        </ul>

                        <LiveBoard />
                    </div>
                </section>

                <section className="auth-panel">
                    <div className="auth-card">
                        <div className="auth-card-head">
                            <Link to="/" className="brand auth-brand-mobile">
                                <span className="brand-mark">
                                    <LogoMark size={18} />
                                </span>
                                <span>TaskFlow</span>
                            </Link>
                            <ThemeToggle />
                        </div>

                        <h2 className="auth-title">
                            <SplitText text={title} by="words" variant="blur" />
                        </h2>
                        <p className="auth-subtitle">{subtitle}</p>

                        {children}

                        {footer && <p className="auth-footer">{footer}</p>}
                    </div>
                </section>
            </main>
        </div>
    );
}
