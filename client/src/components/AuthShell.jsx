import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle.jsx';
import { CheckIcon } from './Icons.jsx';

export default function AuthShell({ title, subtitle, children, footer }) {
    return (
        <div className="auth-shell">
            <div className="auth-glow auth-glow-a" aria-hidden="true" />
            <div className="auth-glow auth-glow-b" aria-hidden="true" />

            <main className="auth-layout">
                <section className="auth-aside">
                    <Link to="/" className="brand brand-lg">
                        <span className="brand-mark">TF</span>
                        <span>TaskFlow</span>
                    </Link>

                    <h1 className="auth-headline">
                        Where your team&apos;s work <span className="gradient-text">flows.</span>
                    </h1>
                    <p className="auth-lede">
                        Plan projects, assign tasks, and keep every conversation attached to the
                        work it belongs to.
                    </p>

                    <ul className="auth-points">
                        <li>
                            <CheckIcon size={16} /> Projects, tasks and comments in one place
                        </li>
                        <li>
                            <CheckIcon size={16} /> Roles for owners, admins and members
                        </li>
                        <li>
                            <CheckIcon size={16} /> Due dates and attachments that stay in context
                        </li>
                    </ul>

                    <div className="auth-preview" aria-hidden="true">
                        <div className="preview-head">
                            <span className="preview-dots">
                                <i />
                                <i />
                                <i />
                            </span>
                            <span className="preview-title">Website redesign</span>
                            <span className="preview-chip">3 / 5 done</span>
                        </div>
                        <div className="preview-row">
                            <span className="preview-check done">
                                <CheckIcon size={11} />
                            </span>
                            <span>Ship the new pricing page</span>
                            <span className="preview-tag">Done</span>
                        </div>
                        <div className="preview-row">
                            <span className="preview-check done">
                                <CheckIcon size={11} />
                            </span>
                            <span>Redesign onboarding flow</span>
                            <span className="preview-tag">Done</span>
                        </div>
                        <div className="preview-row">
                            <span className="preview-check" />
                            <span>Write launch announcement</span>
                            <span className="preview-tag preview-tag-live">In review</span>
                        </div>
                        <div className="preview-progress">
                            <span />
                        </div>
                    </div>
                </section>

                <section className="auth-card">
                    <div className="auth-card-head">
                        <div className="auth-brand">
                            <span className="brand-mark">TF</span>
                            <span>TaskFlow</span>
                        </div>
                        <ThemeToggle />
                    </div>

                    <h2 className="auth-title">{title}</h2>
                    <p className="auth-subtitle">{subtitle}</p>

                    {children}

                    {footer && <p className="auth-footer">{footer}</p>}
                </section>
            </main>
        </div>
    );
}
