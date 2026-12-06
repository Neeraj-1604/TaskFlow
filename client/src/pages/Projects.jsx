import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useToast } from '../lib/ToastContext.jsx';
import { formatDate, hueFromString, initials } from '../lib/ui.js';
import { useAuth } from '../lib/AuthContext.jsx';
import { ArrowRightIcon, FolderIcon, PlusIcon, SparklesIcon } from '../components/Icons.jsx';

export default function Projects() {
    const { user } = useAuth();
    const toast = useToast();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: '', description: '' });
    const [creating, setCreating] = useState(false);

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

    return (
        <>
            <section className="dashboard-welcome">
                <div className="dashboard-welcome-copy">
                    <span className="eyebrow eyebrow-accent">Workspace / Today</span>
                    <h1>
                        Make room for <span className="gradient-text">big ideas.</span>
                    </h1>
                    <p className="dashboard-lede">
                        Hi {user?.name?.split(' ')[0] || 'there'} — your team&apos;s work, gathered in one
                        calm place and ready to move forward.
                    </p>
                    <div className="dashboard-actions">
                        <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => setShowForm((open) => !open)}
                        >
                            <PlusIcon size={17} />
                            {showForm ? 'Cancel' : 'Start a project'}
                        </button>
                        <span className="dashboard-note">
                            <span className="status-pulse" aria-hidden="true" />
                            {loading ? 'Syncing workspace' : `${projects.length} project${projects.length === 1 ? '' : 's'} in your orbit`}
                        </span>
                    </div>
                </div>
                <div className="dashboard-orbit" aria-hidden="true">
                    <span className="orbit-ring orbit-ring-one" />
                    <span className="orbit-ring orbit-ring-two" />
                    <span className="orbit-core">TF</span>
                    <span className="orbit-spark orbit-spark-one">✦</span>
                    <span className="orbit-spark orbit-spark-two">✦</span>
                </div>
            </section>

            <div className="page-head projects-page-head">
                <div>
                    <span className="eyebrow">Your space</span>
                    <h2 className="projects-title">
                        Projects
                        {!loading && projects.length > 0 && (
                            <span className="count-pill">{projects.length}</span>
                        )}
                    </h2>
                </div>
            </div>

            {error && <div className="banner banner-error">{error}</div>}

            {showForm && (
                <form className="card form-card form-card-accent" onSubmit={handleCreate}>
                    <div className="form-card-head">
                        <span className="form-icon">
                            <SparklesIcon size={17} />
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
                    <button type="submit" className="btn btn-primary" disabled={creating}>
                        {creating ? 'Creating…' : 'Create project'}
                    </button>
                </form>
            )}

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
                        <FolderIcon size={26} />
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
            ) : (
                <div className="project-grid">
                    {projects.map((project) => (
                        <Link
                            key={project.id}
                            to={`/projects/${project.id}`}
                            className="card project-card"
                            style={{ '--hue': hueFromString(project.id || project.name) }}
                        >
                            <div className="project-card-top">
                                <span className="project-icon">{initials(project.name)}</span>
                                <span className={`badge badge-${project.role}`}>{project.role}</span>
                            </div>
                            <h2>{project.name}</h2>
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
                        </Link>
                    ))}
                </div>
            )}
        </>
    );
}
