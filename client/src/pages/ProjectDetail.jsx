import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import TaskPanel from '../components/TaskPanel.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/AuthContext.jsx';
import { useToast } from '../lib/ToastContext.jsx';
import {
    ROLE_TONES,
    TASK_PRIORITIES,
    TASK_STATUSES,
    accentFromString,
    formatDate,
    initials,
    priorityLabel,
    priorityTone,
    statusLabel,
} from '../lib/ui.js';
import Aurora from '../components/fx/Aurora.jsx';
import { celebrateFrom } from '../components/fx/SparkLayer.jsx';
import { SegmentedTabs, SpotlightCard } from '../components/fx/Interactive.jsx';
import { CountUp, SplitText } from '../components/fx/Text.jsx';
import {
    ArrowLeftIcon,
    ArrowRightIcon,
    CalendarIcon,
    CheckIcon,
    InboxIcon,
    PlusIcon,
    SearchIcon,
    TrashIcon,
    UsersIcon,
    XIcon,
} from '../components/Icons.jsx';

// Aurora palettes keyed by the project's accent, so each project glows differently.
const HERO_PALETTES = {
    coral: { light: { base: '#fff1e6', c1: '#ffb08a', c2: '#ffd9a0', c3: '#ffe6d6', glow: 0.6 }, dark: { base: '#1a0f0b', c1: '#7a2c14', c2: '#ff7a4d', c3: '#ffb020', glow: 0.8 } },
    amber: { light: { base: '#fff6e0', c1: '#ffd27a', c2: '#ffe9b0', c3: '#ffc59a', glow: 0.6 }, dark: { base: '#171206', c1: '#6b4a07', c2: '#ffb020', c3: '#ff7a4d', glow: 0.8 } },
    lime: { light: { base: '#f6fbe4', c1: '#d6f27a', c2: '#effabb', c3: '#b9ecd9', glow: 0.6 }, dark: { base: '#0d1607', c1: '#3e5c0a', c2: '#c6f432', c3: '#2dd4bf', glow: 0.8 } },
    teal: { light: { base: '#e8faf6', c1: '#8fe6d6', c2: '#c9f4ea', c3: '#ffe1c2', glow: 0.6 }, dark: { base: '#04201c', c1: '#0f5f55', c2: '#2dd4bf', c3: '#c6f432', glow: 0.8 } },
    sky: { light: { base: '#eaf5ff', c1: '#9fd3ff', c2: '#d3ecff', c3: '#c3f1e4', glow: 0.6 }, dark: { base: '#06152a', c1: '#0e4a7a', c2: '#38a3f5', c3: '#2dd4bf', glow: 0.8 } },
    rose: { light: { base: '#fff0f1', c1: '#ffb0bb', c2: '#ffd8cc', c3: '#ffe9b8', glow: 0.6 }, dark: { base: '#1a0a0e', c1: '#7a1f33', c2: '#ff5c7a', c3: '#ffb020', glow: 0.8 } },
};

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

    const setStatusFilter = (status) => {
        setPage(1);
        setFilters((current) => ({ ...current, status: current.status === status ? '' : status }));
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

    const quickStatusChange = async (task, status, event) => {
        setError('');
        if (status === 'done' && event) celebrateFrom(event);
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
            toast(
                status === 'done' ? `“${task.title}” done — nice work!` : `Moved to ${statusLabel(status)}`,
                status === 'done' ? 'success' : 'info'
            );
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
                    <InboxIcon size={28} />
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
    const accent = accentFromString(project.id || project.name);
    const ringRadius = 34;
    const ringLength = 2 * Math.PI * ringRadius;

    const statusTabs = [
        { value: '', label: 'All', count: stats ? stats.total : undefined },
        ...TASK_STATUSES.map((status) => ({
            value: status.value,
            label: status.label,
            tone: status.tone,
            count: stats ? (stats[status.value] ?? 0) : undefined,
        })),
    ];

    return (
        <>
            <Link to="/" className="back-link">
                <ArrowLeftIcon size={16} />
                All projects
            </Link>

            <section className={`project-hero tone-${accent}`}>
                <Aurora palette={HERO_PALETTES[accent]} />
                <div className="project-hero-inner">
                    <div className="project-hero-main">
                        <span className="project-icon project-icon-lg">{initials(project.name)}</span>
                        <div className="project-hero-text">
                            <div className="title-row">
                                <h1 key={project.name}>
                                    <SplitText text={project.name} />
                                </h1>
                                <span className={`badge tone-${ROLE_TONES[role] || 'sky'}`}>{role}</span>
                            </div>
                            <p className="hero-desc">{project.description || 'No description'}</p>
                        </div>
                        {canManage && (
                            <div className="head-actions">
                                <button
                                    type="button"
                                    className="btn btn-glass"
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
                            <button
                                type="button"
                                key={status.value}
                                className={`stat tone-${status.tone}${filters.status === status.value ? ' is-active' : ''}`}
                                onClick={() => setStatusFilter(status.value)}
                                aria-pressed={filters.status === status.value}
                                title={`Show ${status.label.toLowerCase()} tasks`}
                            >
                                <span className="stat-label">
                                    <span className="stat-dot" aria-hidden="true" />
                                    {status.label}
                                </span>
                                <strong>{stats ? <CountUp value={stats[status.value] ?? 0} /> : '—'}</strong>
                            </button>
                        ))}
                        <div className="progress-ring-block">
                            <svg className="progress-ring" viewBox="0 0 80 80" aria-hidden="true">
                                <defs>
                                    <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
                                        <stop offset="0%" stopColor="var(--coral)" />
                                        <stop offset="55%" stopColor="var(--amber)" />
                                        <stop offset="100%" stopColor="var(--lime)" />
                                    </linearGradient>
                                </defs>
                                <circle className="ring-track" cx="40" cy="40" r={ringRadius} />
                                <circle
                                    className="ring-value"
                                    cx="40"
                                    cy="40"
                                    r={ringRadius}
                                    strokeDasharray={ringLength}
                                    strokeDashoffset={ringLength * (1 - completion / 100)}
                                />
                            </svg>
                            <div
                                className="progress-ring-text"
                                role="progressbar"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={completion}
                                aria-label="Project completion"
                            >
                                <strong>{stats ? <CountUp value={completion} suffix="%" /> : '—'}</strong>
                                <span className="meta">
                                    {stats ? `${stats.done}/${stats.total} done` : 'Counting…'}
                                </span>
                            </div>
                        </div>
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
                    <div className="form-actions">
                        <button type="submit" className="btn btn-primary" disabled={savingProject}>
                            {savingProject ? 'Saving…' : 'Save changes'}
                        </button>
                    </div>
                </form>
            )}

            <div className="project-layout">
                <section className="tasks-section">
                    <div className="section-head">
                        <div>
                            <h2 className="section-display">Tasks</h2>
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
                            className="btn btn-primary"
                            onClick={() => setShowTaskForm((open) => !open)}
                            aria-expanded={showTaskForm}
                        >
                            {showTaskForm ? <XIcon size={16} /> : <PlusIcon size={16} />}
                            {showTaskForm ? 'Close' : 'New task'}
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
                                <div className="field">
                                    <span>Priority</span>
                                    <div className="priority-picker" role="radiogroup" aria-label="Priority">
                                        {TASK_PRIORITIES.map((option) => (
                                            <button
                                                type="button"
                                                key={option.value}
                                                role="radio"
                                                aria-checked={taskForm.priority === option.value}
                                                className={`priority-option tone-${option.tone}`}
                                                onClick={() =>
                                                    setTaskForm({ ...taskForm, priority: option.value })
                                                }
                                            >
                                                {option.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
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
                            <div className="form-actions">
                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={creatingTask}
                                >
                                    {creatingTask ? 'Creating…' : 'Create task'}
                                </button>
                            </div>
                        </form>
                    )}

                    <SegmentedTabs
                        label="Filter by status"
                        options={statusTabs}
                        value={filters.status}
                        onChange={setStatusFilter}
                    />

                    <form className="toolbar" onSubmit={applySearch}>
                        <div className="search-wrap">
                            <SearchIcon size={16} className="search-icon" />
                            <input
                                ref={searchRef}
                                type="search"
                                placeholder="Search title or description…"
                                value={searchDraft}
                                onChange={(event) => setSearchDraft(event.target.value)}
                                aria-label="Search tasks"
                            />
                            <kbd className="search-kbd">⌘K</kbd>
                        </div>
                        <select
                            value={filters.priority}
                            onChange={changeFilter('priority')}
                            aria-label="Filter by priority"
                        >
                            <option value="">All priorities</option>
                            {TASK_PRIORITIES.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <button type="submit" className="btn btn-ghost">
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
                            {tasks.map((task, index) => {
                                const isDone = task.status === 'done';
                                return (
                                    <li
                                        key={task.id}
                                        className={`task-row tone-${priorityTone(task.priority)}${isDone ? ' is-done' : ''}`}
                                        data-status={task.status}
                                        style={{ '--i': index }}
                                    >
                                        <button
                                            type="button"
                                            className="task-check"
                                            onClick={(event) =>
                                                quickStatusChange(task, isDone ? 'todo' : 'done', event)
                                            }
                                            aria-label={
                                                isDone
                                                    ? `Reopen “${task.title}”`
                                                    : `Mark “${task.title}” as done`
                                            }
                                            title={isDone ? 'Reopen task' : 'Mark as done'}
                                        >
                                            <CheckIcon size={14} />
                                        </button>
                                        <button
                                            type="button"
                                            className="task-main"
                                            onClick={() => setActiveTaskId(task.id)}
                                        >
                                            <span className="task-text">
                                                <strong>{task.title}</strong>
                                                <span className="meta task-desc">
                                                    {task.description || 'No description'}
                                                </span>
                                            </span>
                                            <span className="task-side">
                                                <span className="pill pill-priority">
                                                    {priorityLabel(task.priority)}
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
                                                ) : null}
                                                <span
                                                    className="assignee"
                                                    title={task.assigneeName || 'Unassigned'}
                                                >
                                                    {task.assigneeName ? (
                                                        <span
                                                            className={`avatar avatar-xs tone-${accentFromString(task.assigneeName)}`}
                                                        >
                                                            {initials(task.assigneeName)}
                                                        </span>
                                                    ) : (
                                                        <span className="avatar avatar-xs avatar-empty">?</span>
                                                    )}
                                                    <span className="meta assignee-name">
                                                        {task.assigneeName || 'Unassigned'}
                                                    </span>
                                                </span>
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
                                );
                            })}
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
                                <ArrowLeftIcon size={14} /> Previous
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

                <SpotlightCard as="aside" tilt={0} className="card members-section">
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

                    <div className="avatar-stack" aria-hidden="true">
                        {members.slice(0, 6).map((member) => (
                            <span
                                key={member.id}
                                className={`avatar avatar-sm tone-${accentFromString(member.name)}`}
                            >
                                {initials(member.name)}
                            </span>
                        ))}
                        {members.length > 6 && (
                            <span className="avatar avatar-sm avatar-more">+{members.length - 6}</span>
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
                                    <span
                                        className={`avatar avatar-sm tone-${accentFromString(member.name)}`}
                                    >
                                        {initials(member.name)}
                                    </span>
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
                                        <span className={`badge tone-${ROLE_TONES[member.role] || 'sky'}`}>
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
                </SpotlightCard>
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
