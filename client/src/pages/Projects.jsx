import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { formatDate } from '../lib/ui.js';

export default function Projects() {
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
        } catch (err) {
            setError(err.message);
        } finally {
            setCreating(false);
        }
    };

    return (
        <>
            <div className="page-head">
                <div>
                    <h1>Projects</h1>
                    <p className="muted">Everything you are a member of.</p>
                </div>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setShowForm((open) => !open)}
                >
                    {showForm ? 'Cancel' : 'New project'}
                </button>
            </div>

            {error && <div className="banner banner-error">{error}</div>}

            {showForm && (
                <form className="card form-card" onSubmit={handleCreate}>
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
                                onChange={(event) => setForm({ ...form, description: event.target.value })}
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
                <div className="empty-state">
                    <span className="spinner" />
                    <p>Loading projects…</p>
                </div>
            ) : projects.length === 0 ? (
                <div className="empty-state">
                    <h2>No projects yet</h2>
                    <p>Create your first project to start adding tasks and teammates.</p>
                    {!showForm && (
                        <button type="button" className="btn btn-primary" onClick={() => setShowForm(true)}>
                            New project
                        </button>
                    )}
                </div>
            ) : (
                <div className="project-grid">
                    {projects.map((project) => (
                        <Link key={project.id} to={`/projects/${project.id}`} className="card project-card">
                            <div className="project-card-head">
                                <h2>{project.name}</h2>
                                <span className={`badge badge-${project.role}`}>{project.role}</span>
                            </div>
                            <p className="muted">
                                {project.description || 'No description'}
                            </p>
                            <span className="meta">Created {formatDate(project.created_at)}</span>
                        </Link>
                    ))}
                </div>
            )}
        </>
    );
}
