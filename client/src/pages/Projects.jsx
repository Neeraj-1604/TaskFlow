import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useToast } from '../lib/ToastContext.jsx';
import { useAuth } from '../lib/AuthContext.jsx';
import { ROLE_TONES, accentFromString, formatDate, greeting, initials } from '../lib/ui.js';
import Aurora from '../components/fx/Aurora.jsx';
import { BentoGrid, Magnet, SpotlightCard, StarBorder } from '../components/fx/Interactive.jsx';
import { CountUp, RotatingText, ShinyText, SplitText } from '../components/fx/Text.jsx';
import {
    ArrowRightIcon,
    ClockIcon,
    FolderIcon,
    PlusIcon,
    SearchIcon,
    SparklesIcon,
    XIcon,
    ZapIcon,
} from '../components/Icons.jsx';

const TIPS = [
    'Press ⌘K inside a project to jump straight to search.',
    'Tap the ring on any task to tick it off — enjoy the confetti.',
    'Click a status tile on a project to filter its tasks.',
    'Invite teammates as members, promote them to admin later.',
    'Hover the dock at the bottom — it magnifies like a Mac.',
];

function DayProgress() {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        const id = window.setInterval(() => setNow(new Date()), 30000);
        return () => window.clearInterval(id);
    }, []);
    const minutes = now.getHours() * 60 + now.getMinutes();
    const percent = Math.round((minutes / 1440) * 100);
    return (
        <>
            <span className="bento-label">
                <ClockIcon size={14} /> Today
            </span>
            <strong className="bento-big">
                <CountUp value={percent} suffix="%" />
            </strong>
            <span className="meta">of the day is behind you — make the rest count.</span>
            <span className="day-bar" aria-hidden="true">
                <span style={{ width: `${percent}%` }} />
            </span>
        </>
    );
}

function TipTicker() {
    const [index, setIndex] = useState(0);
    useEffect(() => {
        const id = window.setInterval(() => setIndex((current) => (current + 1) % TIPS.length), 5200);
        return () => window.clearInterval(id);
    }, []);
    return (
        <>
            <span className="bento-label">
                <SparklesIcon size={14} /> Pro tip
            </span>
            <p className="tip-text" key={index}>
                {TIPS[index]}
            </p>
            <span className="tip-dots" aria-hidden="true">
                {TIPS.map((tip, dot) => (
                    <i key={tip} className={dot === index ? 'on' : ''} />
                ))}
            </span>
        </>
    );
}

export default function Projects() {
    const { user } = useAuth();
    const toast = useToast();
    const [searchParams, setSearchParams] = useSearchParams();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: '', description: '' });
    const [creating, setCreating] = useState(false);
    const [query, setQuery] = useState('');

    useEffect(() => {
        let cancelled = false;
        api.get('/projects')
            .then((json) => {
                if (!cancelled) setProjects(json.data);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // The dock's "New project" button links here with ?new=1.
    useEffect(() => {
        if (searchParams.get('new')) {
            setShowForm(true);
            setSearchParams({}, { replace: true });
            window.requestAnimationFrame(() =>
                document.getElementById('new-project')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            );
        }
    }, [searchParams, setSearchParams]);

    const roleCounts = useMemo(() => {
        const counts = { owner: 0, admin: 0, member: 0 };
        projects.forEach((project) => {
            if (counts[project.role] !== undefined) counts[project.role] += 1;
        });
        return counts;
    }, [projects]);

    const visibleProjects = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return projects;
        return projects.filter((project) =>
            `${project.name} ${project.description || ''}`.toLowerCase().includes(needle)
        );
    }, [projects, query]);

    const handleCreate = async (event) => {
        event.preventDefault();
        setError('');
        setCreating(true);
        try {
            const json = await api.post('/projects', {
                name: form.name,
                ...(form.description ? { description: form.description } : {}),
            });
            setProjects((current) => [{ ...json.data, role: 'owner' }, ...current]);
            setForm({ name: '', description: '' });
            setShowForm(false);
            toast(`“${json.data.name}” created`);
        } catch (err) {
            setError(err.message);
        } finally {
            setCreating(false);
        }
    };

    const firstName = user?.name?.split(' ')[0] || 'there';
    const maxRole = Math.max(1, ...Object.values(roleCounts));

    return (
        <>
            <BentoGrid className="dashboard-bento">
                <section className="bento-tile bento-hero">
                    <Aurora />
                    <div className="bento-hero-content">
                        <span className="eyebrow-pill">
                            <ShinyText>
                                {greeting()}, {firstName}
                            </ShinyText>
                        </span>
                        <h1 className="hero-title">
                            <SplitText text="Make room for" />{' '}
                            <RotatingText
                                className="serif-accent"
                                words={['big ideas.', 'bold plans.', 'deep work.', 'quick wins.']}
                            />
                        </h1>
                        <p className="hero-lede">
                            Your team&apos;s work, gathered in one bright place and ready to move.
                        </p>
                        <div className="hero-actions">
                            <Magnet strength={8}>
                                <StarBorder
                                    type="button"
                                    className="btn-star"
                                    onClick={() => setShowForm((open) => !open)}
                                    aria-expanded={showForm}
                                >
                                    {showForm ? <XIcon size={17} /> : <PlusIcon size={17} />}
                                    {showForm ? 'Close' : 'Start a project'}
                                </StarBorder>
                            </Magnet>
                            <span className="hero-note">
                                <span className="status-pulse" aria-hidden="true" />
                                {loading ? 'Syncing workspace…' : 'Workspace live'}
                            </span>
                        </div>
                    </div>
                </section>

                <section className="bento-tile bento-count tone-coral">
                    <span className="bento-label">
                        <FolderIcon size={14} /> Projects
                    </span>
                    <strong className="bento-big">
                        {loading ? '—' : <CountUp value={projects.length} />}
                    </strong>
                    <span className="meta">in your orbit right now</span>
                </section>

                <section className="bento-tile bento-roles">
                    <span className="bento-label">
                        <ZapIcon size={14} /> Your roles
                    </span>
                    <ul className="role-bars">
                        {Object.entries(roleCounts).map(([role, count]) => (
                            <li key={role} className={`tone-${ROLE_TONES[role]}`}>
                                <span className="role-name">{role}</span>
                                <span className="role-track">
                                    <span style={{ width: `${(count / maxRole) * 100}%` }} />
                                </span>
                                <strong>{count}</strong>
                            </li>
                        ))}
                    </ul>
                </section>

                <section className="bento-tile bento-day tone-lime">
                    <DayProgress />
                </section>

                <section className="bento-tile bento-tip tone-teal">
                    <TipTicker />
                </section>
            </BentoGrid>

            {showForm && (
                <form id="new-project" className="card form-card form-card-accent" onSubmit={handleCreate}>
                    <div className="form-card-head">
                        <span className="form-icon">
                            <SparklesIcon size={18} />
                        </span>
                        <div>
                            <h2>New project</h2>
                            <p className="meta">Give it a name — you can refine the rest later.</p>
                        </div>
                    </div>
                    <div className="grid-2">
                        <label className="field">
                            <span>Name</span>
                            <input
                                type="text"
                                required
                                minLength={2}
                                maxLength={100}
                                value={form.name}
                                onChange={(event) => setForm({ ...form, name: event.target.value })}
                                placeholder="Website redesign"
                                autoFocus
                            />
                        </label>
                        <label className="field">
                            <span>Description (optional)</span>
                            <input
                                type="text"
                                maxLength={1000}
                                value={form.description}
                                onChange={(event) =>
                                    setForm({ ...form, description: event.target.value })
                                }
                                placeholder="What is this project about?"
                            />
                        </label>
                    </div>
                    <div className="form-actions">
                        <button type="submit" className="btn btn-primary" disabled={creating}>
                            {creating ? 'Creating…' : 'Create project'}
                        </button>
                        <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            <div className="page-head">
                <div>
                    <span className="eyebrow">Your space</span>
                    <h2 className="section-display">
                        Projects
                        {!loading && projects.length > 0 && (
                            <span className="count-pill">{projects.length}</span>
                        )}
                    </h2>
                </div>
                {!loading && projects.length > 2 && (
                    <label className="search-wrap search-compact">
                        <SearchIcon size={16} className="search-icon" />
                        <input
                            type="search"
                            placeholder="Filter projects…"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            aria-label="Filter projects"
                        />
                    </label>
                )}
            </div>

            {error && <div className="banner banner-error">{error}</div>}

            {loading ? (
                <div className="project-grid" aria-hidden="true">
                    {[0, 1, 2].map((item) => (
                        <div key={item} className="card project-card skeleton-card">
                            <span className="skeleton skeleton-icon" />
                            <span className="skeleton skeleton-line w-60" />
                            <span className="skeleton skeleton-line w-90" />
                            <span className="skeleton skeleton-line w-40" />
                        </div>
                    ))}
                    <p className="sr-only">Loading projects…</p>
                </div>
            ) : projects.length === 0 ? (
                <div className="empty-state">
                    <span className="empty-icon">
                        <FolderIcon size={28} />
                    </span>
                    <h2>No projects yet</h2>
                    <p>Create your first project to start adding tasks and teammates.</p>
                    {!showForm && (
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => setShowForm(true)}
                        >
                            <PlusIcon size={17} />
                            New project
                        </button>
                    )}
                </div>
            ) : visibleProjects.length === 0 ? (
                <div className="empty-state compact">
                    <span className="empty-icon">
                        <SearchIcon size={22} />
                    </span>
                    <p>No project matches “{query}”.</p>
                </div>
            ) : (
                <div className="project-grid">
                    {visibleProjects.map((project, index) => (
                        <SpotlightCard
                            as={Link}
                            key={project.id}
                            to={`/projects/${project.id}`}
                            className={`card project-card tone-${accentFromString(project.id || project.name)}`}
                            style={{ '--i': index }}
                        >
                            <span className="project-card-glow" aria-hidden="true" />
                            <div className="project-card-top">
                                <span className="project-icon">{initials(project.name)}</span>
                                <span className={`badge tone-${ROLE_TONES[project.role] || 'sky'}`}>
                                    {project.role}
                                </span>
                            </div>
                            <h3>{project.name}</h3>
                            <p className="muted project-card-desc">
                                {project.description || 'No description yet'}
                            </p>
                            <div className="project-card-foot">
                                <span className="meta">Created {formatDate(project.created_at)}</span>
                                <span className="card-arrow">
                                    Open
                                    <ArrowRightIcon size={15} />
                                </span>
                            </div>
                        </SpotlightCard>
                    ))}
                </div>
            )}
        </>
    );
}
