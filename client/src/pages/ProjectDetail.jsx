import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import TaskPanel from '../components/TaskPanel.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/AuthContext.jsx';
import { useToast } from '../lib/ToastContext.jsx';
import {
    TASK_PRIORITIES,
    TASK_STATUSES,
    formatDate,
    hueFromString,
    initials,
    statusLabel,
} from '../lib/ui.js';
import {
    ArrowRightIcon,
    CalendarIcon,
    InboxIcon,
    PlusIcon,
    SearchIcon,
    TrashIcon,
    UsersIcon,
} from '../components/Icons.jsx';

const EMPTY_TASK = { title: '', description: '', priority: 'medium', assigneeId: '', dueDate: '' };
const EMPTY_MEMBER = { email: '', role: 'member' };

const isOverdue = (task) =>
    Boolean(task.dueDate) &&
    task.status !== 'done' &&
    new Date(task.dueDate).getTime() < Date.now();

export default function ProjectDetail() {
    const { projectId } = useParams();
    const { user } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const searchRef = useRef(null);

    const [project, setProject] = useState(null);
    const [members, setMembers] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [stats, setStats] = useState(null);

    const [filters, setFilters] = useState({ status: '', priority: '', search: '' });
    const [searchDraft, setSearchDraft] = useState('');
    const [page, setPage] = useState(1);
    const [reloadKey, setReloadKey] = useState(0);

    const [loading, setLoading] = useState(true);
    const [loadingTasks, setLoadingTasks] = useState(true);
    const [error, setError] = useState('');

    const [showTaskForm, setShowTaskForm] = useState(false);
    const [taskForm, setTaskForm] = useState(EMPTY_TASK);
    const [creatingTask, setCreatingTask] = useState(false);

    const [showProjectEdit, setShowProjectEdit] = useState(false);
    const [projectForm, setProjectForm] = useState({ name: '', description: '' });
    const [savingProject, setSavingProject] = useState(false);

    const [showMemberForm, setShowMemberForm] = useState(false);
    const [memberForm, setMemberForm] = useState(EMPTY_MEMBER);
    const [savingMember, setSavingMember] = useState(false);

    const [activeTaskId, setActiveTaskId] = useState(null);

    const role = project?.currentUserRole;
    const canManage = role === 'owner' || role === 'admin';

    const loadMembers = useCallback(async () => {
        const json = await api.get(`/projects/${projectId}/members`);
        setMembers(json.data);
    }, [projectId]);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        Promise.all([
            api.get(`/projects/${projectId}`),
            api.get(`/projects/${projectId}/members`),
        ])
            .then(([projectJson, membersJson]) => {
                if (cancelled) return;
                setProject(projectJson.data);
                setProjectForm({
                    name: projectJson.data.name,
                    description: projectJson.data.description || '',
                });
                setMembers(membersJson.data);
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
    }, [projectId]);

    useEffect(() => {
        let cancelled = false;
        setLoadingTasks(true);
        const params = new URLSearchParams({ page: String(page), limit: '10' });
        if (filters.status) params.set('status', filters.status);
        if (filters.priority) params.set('priority', filters.priority);
        if (filters.search) params.set('search', filters.search);

        api.get(`/projects/${projectId}/tasks?${params.toString()}`)
            .then((json) => {
                if (cancelled) return;
                setTasks(json.data.tasks);
                setPagination(json.data.pagination);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setLoadingTasks(false);
            });
        return () => {
            cancelled = true;
        };
    }, [projectId, filters, page, reloadKey]);

    // Per-status counts for the progress strip (the list itself is paginated).
    useEffect(() => {
        let cancelled = false;
        Promise.all(
            TASK_STATUSES.map((status) =>
                api
                    .get(`/projects/${projectId}/tasks?status=${status.value}&limit=1`)
                    .then((json) => json.data.pagination.totalItems)
            )
        )
            .then((counts) => {
                if (cancelled) return;
                const next = {};
                TASK_STATUSES.forEach((status, index) => {
                    next[status.value] = counts[index];
                });
                next.total = counts.reduce((sum, count) => sum + count, 0);
                setStats(next);
            })
            .catch(() => {
                // The strip is decorative; the task list already reports errors.
            });
        return () => {
            cancelled = true;
        };
    }, [projectId, reloadKey]);

    // ⌘K / Ctrl+K focuses search, like most modern task tools.
    useEffect(() => {
        const onKeyDown = (event) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                searchRef.current?.focus();
                searchRef.current?.select();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    const applySearch = (event) => {
        event.preventDefault();
        setPage(1);
        setFilters((current) => ({ ...current, search: searchDraft.trim() }));
    };

    const changeFilter = (field) => (event) => {
        setPage(1);
        setFilters((current) => ({ ...current, [field]: event.target.value }));
    };

    const createTask = async (event) => {
        event.preventDefault();
        setError('');
        setCreatingTask(true);
        try {
            const json = await api.post(`/projects/${projectId}/tasks`, {
                title: taskForm.title,
                priority: taskForm.priority,
                ...(taskForm.description ? { description: taskForm.description } : {}),
                ...(taskForm.assigneeId ? { assigneeId: taskForm.assigneeId } : {}),
                ...(taskForm.dueDate
                    ? { dueDate: new Date(taskForm.dueDate).toISOString() }
                    : {}),
            });
            setTaskForm(EMPTY_TASK);
            setShowTaskForm(false);
            setPage(1);
            setReloadKey((key) => key + 1);
            toast(`“${json.data.title}” added to the board`);
        } catch (err) {
            setError(err.message);
        } finally {
            setCreatingTask(false);
        }
    };

    const quickStatusChange = async (task, status) => {
        setError('');
        try {
            const json = await api.patch(`/projects/${projectId}/tasks/${task.id}`, { status });
            setTasks((current) =>
                current.map((item) => (item.id === task.id ? { ...item, ...json.data } : item))
            );
            setStats((current) => {
                if (!current) return current;
                return {
                    ...current,
                    [task.status]: Math.max(0, (current[task.status] || 0) - 1),
                    [status]: (current[status] || 0) + 1,
                };
            });
            toast(`Moved to ${statusLabel(status)}`, 'info');
        } catch (err) {
            setError(err.message);
        }
    };

    const saveProject = async (event) => {
        event.preventDefault();
        setError('');
        setSavingProject(true);
        try {
            const json = await api.patch(`/projects/${projectId}`, {
                name: projectForm.name,
                description: projectForm.description,
            });
            setProject((current) => ({ ...current, ...json.data }));
            setShowProjectEdit(false);
            toast('Project updated');
        } catch (err) {
            setError(err.message);
        } finally {
            setSavingProject(false);
        }
    };

    const deleteProject = async () => {
        if (!window.confirm(`Delete "${project.name}" and all of its tasks?`)) return;
        setError('');
        try {
            await api.delete(`/projects/${projectId}`);
            toast(`“${project.name}” deleted`, 'error');
            navigate('/', { replace: true });
        } catch (err) {
            setError(err.message);
        }
    };

    const addMember = async (event) => {
        event.preventDefault();
        setError('');
        setSavingMember(true);
        try {
            await api.post(`/projects/${projectId}/members`, memberForm);
            const invited = memberForm.email;
            setMemberForm(EMPTY_MEMBER);
            setShowMemberForm(false);
            await loadMembers();
            toast(`${invited} added to the project`);
        } catch (err) {
            setError(err.message);
        } finally {
            setSavingMember(false);
        }
    };

    const changeMemberRole = async (memberId, newRole) => {
        setError('');
        try {
            await api.patch(`/projects/${projectId}/members/${memberId}`, { role: newRole });
            await loadMembers();
            toast(`Role changed to ${newRole}`);
        } catch (err) {
            setError(err.message);
        }
    };

    const removeMember = async (memberId) => {
        setError('');
        try {
            await api.delete(`/projects/${projectId}/members/${memberId}`);
            if (memberId === user.id) {
                navigate('/', { replace: true });
                return;
            }
            await loadMembers();
            toast('Member removed');
        } catch (err) {
            setError(err.message);
        }
    };

    const handleTaskChanged = (updated) => {
        setTasks((current) =>
            current.map((task) => (task.id === updated.id ? { ...task, ...updated } : task))
        );
    };

    const handleTaskDeleted = (taskId) => {
        setActiveTaskId(null);
        setTasks((current) => current.filter((task) => task.id !== taskId));
        setReloadKey((key) => key + 1);
        toast('Task deleted', 'error');
    };

    if (loading) {
        return (
            <div className="detail-skeleton" aria-hidden="true">
                <div className="skeleton skeleton-line w-30" />
                <div className="card project-hero">
                    <div className="skeleton skeleton-icon" />
                    <div className="skeleton skeleton-line w-50" />
                    <div className="skeleton skeleton-line w-70" />
                </div>
                <div className="skeleton skeleton-row" />
                <div className="skeleton skeleton-row" />
                <div className="skeleton skeleton-row" />
                <p className="sr-only">Loading project…</p>
            </div>
        );
    }

    if (!project) {
        return (
            <div className="empty-state">
                <span className="empty-icon">
                    <InboxIcon size={26} />
                </span>
                <h2>Project unavailable</h2>
                <p>{error || 'You may not have access to this project.'}</p>
                <Link to="/" className="btn btn-primary">
                    Back to projects
                </Link>
            </div>
        );
    }

    const total = stats?.total || 0;
    const completion = total ? Math.round(((stats?.done || 0) / total) * 100) : 0;

    return (
        <>
            <Link to="/" className="back-link">
                ← All projects
            </Link>

            <section
                className="card project-hero project-hero-featured"
                style={{ '--hue': hueFromString(project.id || project.name) }}
            >
                <div className="project-hero-main">
                    <span className="project-icon project-icon-lg">{initials(project.name)}</span>
                    <div className="project-hero-text">
                        <div className="title-row">
                            <h1>{project.name}</h1>
                            <span className={`badge badge-${role}`}>{role}</span>
                        </div>
                        <p className="muted">{project.description || 'No description'}</p>
                    </div>
                    {canManage && (
                        <div className="head-actions">
                            <button
                                type="button"
                                className="btn btn-ghost"
                                onClick={() => setShowProjectEdit((open) => !open)}
                            >
                                {showProjectEdit ? 'Cancel' : 'Edit'}
                            </button>
                            {role === 'owner' && (
                                <button
                                    type="button"
                                    className="btn btn-danger"
                                    onClick={deleteProject}
                                >
                                    <TrashIcon size={16} />
                                    Delete
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <div className="stat-strip">
                    {TASK_STATUSES.map((status) => (
                        <div key={status.value} className="stat">
                            <span className="stat-label">{status.label}</span>
                            <strong>{stats ? (stats[status.value] ?? 0) : '—'}</strong>
                        </div>
                    ))}
                    <div className="progress-block">
                        <div className="progress-head">
                            <span>Progress</span>
                            <strong>{stats ? `${completion}%` : '—'}</strong>
                        </div>
                        <div
                            className="progress"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={completion}
                        >
                            <span style={{ width: `${completion}%` }} />
                        </div>
                        <span className="meta">
                            {stats ? `${stats.done} of ${stats.total} tasks done` : 'Counting tasks…'}
                        </span>
                    </div>
                </div>
            </section>

            {error && <div className="banner banner-error">{error}</div>}

            {showProjectEdit && (
                <form className="card form-card" onSubmit={saveProject}>
                    <div className="grid-2">
                        <label className="field">
                            <span>Name</span>
                            <input
                                type="text"
                                required
                                minLength={2}
                                maxLength={100}
                                value={projectForm.name}
                                onChange={(event) =>
                                    setProjectForm({ ...projectForm, name: event.target.value })
                                }
                            />
                        </label>
                        <label className="field">
                            <span>Description</span>
                            <input
                                type="text"
                                maxLength={1000}
                                value={projectForm.description}
                                onChange={(event) =>
                                    setProjectForm({
                                        ...projectForm,
                                        description: event.target.value,
                                    })
                                }
                            />
                        </label>
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={savingProject}>
                        {savingProject ? 'Saving…' : 'Save changes'}
                    </button>
                </form>
            )}

            <div className="project-layout">
                <section className="tasks-section">
                    <div className="section-head">
                        <div>
                            <h2>Tasks</h2>
                            <p className="meta">
                                {pagination
                                    ? `${pagination.totalItems} task${
                                          pagination.totalItems === 1 ? '' : 's'
                                      } matching`
                                    : 'Loading…'}
                            </p>
                        </div>
                        <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setShowTaskForm((open) => !open)}
                        >
                            <PlusIcon size={16} />
                            {showTaskForm ? 'Cancel' : 'New task'}
                        </button>
                    </div>

                    {showTaskForm && (
                        <form className="card form-card form-card-accent" onSubmit={createTask}>
                            <label className="field">
                                <span>Title</span>
                                <input
                                    type="text"
                                    required
                                    maxLength={255}
                                    value={taskForm.title}
                                    onChange={(event) =>
                                        setTaskForm({ ...taskForm, title: event.target.value })
                                    }
                                    placeholder="What needs to be done?"
                                    autoFocus
                                />
                            </label>
                            <label className="field">
                                <span>Description (optional)</span>
                                <textarea
                                    rows={2}
                                    maxLength={5000}
                                    value={taskForm.description}
                                    onChange={(event) =>
                                        setTaskForm({ ...taskForm, description: event.target.value })
                                    }
                                />
                            </label>
                            <div className="grid-3">
                                <label className="field">
                                    <span>Priority</span>
                                    <select
                                        value={taskForm.priority}
                                        onChange={(event) =>
                                            setTaskForm({
                                                ...taskForm,
                                                priority: event.target.value,
                                            })
                                        }
                                    >
                                        {TASK_PRIORITIES.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="field">
                                    <span>Assignee</span>
                                    <select
                                        value={taskForm.assigneeId}
                                        onChange={(event) =>
                                            setTaskForm({
                                                ...taskForm,
                                                assigneeId: event.target.value,
                                            })
                                        }
                                    >
                                        <option value="">Unassigned</option>
                                        {members.map((member) => (
                                            <option key={member.id} value={member.id}>
                                                {member.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label className="field">
                                    <span>Due date</span>
                                    <input
                                        type="date"
                                        value={taskForm.dueDate}
                                        onChange={(event) =>
                                            setTaskForm({
                                                ...taskForm,
                                                dueDate: event.target.value,
                                            })
                                        }
                                    />
                                </label>
                            </div>
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={creatingTask}
                            >
                                {creatingTask ? 'Creating…' : 'Create task'}
                            </button>
                        </form>
                    )}

                    <form className="toolbar" onSubmit={applySearch}>
                        <div className="search-wrap">
                            <SearchIcon size={16} className="search-icon" />
                            <input
                                ref={searchRef}
                                type="search"
                                placeholder="Search title or description…"
                                value={searchDraft}
                                onChange={(event) => setSearchDraft(event.target.value)}
                            />
                            <kbd className="search-kbd">⌘K</kbd>
                        </div>
                        <select value={filters.status} onChange={changeFilter('status')}>
                            <option value="">All statuses</option>
                            {TASK_STATUSES.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <select value={filters.priority} onChange={changeFilter('priority')}>
                            <option value="">All priorities</option>
                            {TASK_PRIORITIES.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <button type="submit" className="btn btn-ghost btn-sm">
                            Search
                        </button>
                    </form>

                    {loadingTasks ? (
                        <div className="task-list" aria-hidden="true">
                            {[0, 1, 2, 3].map((item) => (
                                <div key={item} className="skeleton skeleton-task" />
                            ))}
                            <p className="sr-only">Loading tasks…</p>
                        </div>
                    ) : tasks.length === 0 ? (
                        <div className="empty-state compact">
                            <span className="empty-icon">
                                <InboxIcon size={22} />
                            </span>
                            <p>No tasks match these filters yet.</p>
                        </div>
                    ) : (
                        <ul className="task-list">
                            {tasks.map((task) => (
                                <li
                                    key={task.id}
                                    className="task-row"
                                    data-status={task.status}
                                >
                                    <button
                                        type="button"
                                        className="task-main"
                                        onClick={() => setActiveTaskId(task.id)}
                                    >
                                        <span className={`priority-dot priority-${task.priority}`} />
                                        <span className="task-text">
                                            <strong>{task.title}</strong>
                                            <span className="meta task-desc">
                                                {task.description || 'No description'}
                                            </span>
                                        </span>
                                        <span className="task-side">
                                            <span className="assignee">
                                                {task.assigneeName ? (
                                                    <span className="avatar avatar-xs">
                                                        {initials(task.assigneeName)}
                                                    </span>
                                                ) : null}
                                                <span className="meta">
                                                    {task.assigneeName || 'Unassigned'}
                                                </span>
                                            </span>
                                            {task.dueDate ? (
                                                <span
                                                    className={`due-chip${
                                                        isOverdue(task) ? ' overdue' : ''
                                                    }`}
                                                >
                                                    <CalendarIcon size={12} />
                                                    {formatDate(task.dueDate)}
                                                </span>
                                            ) : (
                                                <span className="meta">No due date</span>
                                            )}
                                        </span>
                                    </button>
                                    <select
                                        className="status-select"
                                        data-status={task.status}
                                        value={task.status}
                                        title={statusLabel(task.status)}
                                        aria-label={`Status for ${task.title}`}
                                        onChange={(event) =>
                                            quickStatusChange(task, event.target.value)
                                        }
                                    >
                                        {TASK_STATUSES.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </li>
                            ))}
                        </ul>
                    )}

                    {pagination && pagination.totalItems > 0 && (
                        <div className="pagination">
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={!pagination.hasPrevPage}
                                onClick={() => setPage((current) => Math.max(1, current - 1))}
                            >
                                ← Previous
                            </button>
                            <span className="meta">
                                Page {pagination.page} of {pagination.totalPages}
                            </span>
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                disabled={!pagination.hasNextPage}
                                onClick={() => setPage((current) => current + 1)}
                            >
                                Next <ArrowRightIcon size={14} />
                            </button>
                        </div>
                    )}
                </section>

                <aside className="card members-section">
                    <div className="section-head">
                        <div className="section-head-title">
                            <span className="section-icon">
                                <UsersIcon size={16} />
                            </span>
                            <h2>Members</h2>
                            <span className="count-pill">{members.length}</span>
                        </div>
                        {canManage && (
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setShowMemberForm((open) => !open)}
                            >
                                {showMemberForm ? 'Cancel' : 'Invite'}
                            </button>
                        )}
                    </div>

                    {showMemberForm && (
                        <form className="stack member-form" onSubmit={addMember}>
                            <label className="field">
                                <span>Email</span>
                                <input
                                    type="email"
                                    required
                                    value={memberForm.email}
                                    onChange={(event) =>
                                        setMemberForm({ ...memberForm, email: event.target.value })
                                    }
                                    placeholder="teammate@example.com"
                                />
                            </label>
                            <label className="field">
                                <span>Role</span>
                                <select
                                    value={memberForm.role}
                                    onChange={(event) =>
                                        setMemberForm({ ...memberForm, role: event.target.value })
                                    }
                                >
                                    <option value="member">Member</option>
                                    {role === 'owner' && <option value="admin">Admin</option>}
                                </select>
                            </label>
                            <button
                                type="submit"
                                className="btn btn-primary btn-sm"
                                disabled={savingMember}
                            >
                                {savingMember ? 'Adding…' : 'Add member'}
                            </button>
                        </form>
                    )}

                    <ul className="member-list">
                        {members.map((member) => {
                            const isSelf = member.id === user.id;
                            const canRemove =
                                member.role !== 'owner' &&
                                (isSelf ||
                                    role === 'owner' ||
                                    (role === 'admin' && member.role === 'member'));
                            return (
                                <li key={member.id} className="member">
                                    <span className="avatar avatar-sm">{initials(member.name)}</span>
                                    <div className="member-body">
                                        <strong>
                                            {member.name}
                                            {isSelf ? ' (you)' : ''}
                                        </strong>
                                        <span className="meta">{member.email}</span>
                                    </div>
                                    {role === 'owner' && member.role !== 'owner' ? (
                                        <select
                                            className="role-select"
                                            value={member.role}
                                            onChange={(event) =>
                                                changeMemberRole(member.id, event.target.value)
                                            }
                                            aria-label={`Role for ${member.name}`}
                                        >
                                            <option value="member">member</option>
                                            <option value="admin">admin</option>
                                        </select>
                                    ) : (
                                        <span className={`badge badge-${member.role}`}>
                                            {member.role}
                                        </span>
                                    )}
                                    {canRemove && (
                                        <button
                                            type="button"
                                            className="link-btn"
                                            onClick={() => removeMember(member.id)}
                                            title={isSelf ? 'Leave project' : 'Remove member'}
                                        >
                                            {isSelf ? 'Leave' : 'Remove'}
                                        </button>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </aside>
            </div>

            {activeTaskId && (
                <TaskPanel
                    projectId={projectId}
                    taskId={activeTaskId}
                    members={members}
                    currentUser={user}
                    role={role}
                    onClose={() => setActiveTaskId(null)}
                    onTaskChanged={handleTaskChanged}
                    onTaskDeleted={handleTaskDeleted}
                />
            )}
        </>
    );
}
