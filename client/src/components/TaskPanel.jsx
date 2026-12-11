import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../lib/api.js';
import { useToast } from '../lib/ToastContext.jsx';
import {
    TASK_PRIORITIES,
    TASK_STATUSES,
    accentFromString,
    formatDateTime,
    initials,
    priorityLabel,
    priorityTone,
    statusLabel,
    statusTone,
} from '../lib/ui.js';
import { celebrateFrom } from './fx/SparkLayer.jsx';
import {
    CalendarIcon,
    CheckIcon,
    MessageIcon,
    PaperclipIcon,
    TrashIcon,
    XIcon,
} from './Icons.jsx';

const toDateInput = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');
const toIsoDate = (value) => (value ? new Date(`${value}T12:00:00`).toISOString() : null);

export default function TaskPanel({
    projectId,
    taskId,
    members,
    currentUser,
    role,
    onClose,
    onTaskChanged,
    onTaskDeleted,
}) {
    const toast = useToast();
    const [task, setTask] = useState(null);
    const [comments, setComments] = useState([]);
    const [attachments, setAttachments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [commentText, setCommentText] = useState('');
    const [busy, setBusy] = useState(false);

    const base = `/projects/${projectId}/tasks/${taskId}`;
    const canModerate = role === 'owner' || role === 'admin';

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError('');
        Promise.all([
            api.get(base),
            api.get(`${base}/comments`),
            api.get(`${base}/attachments`),
        ])
            .then(([taskJson, commentsJson, attachmentsJson]) => {
                if (cancelled) return;
                setTask(taskJson.data);
                setComments(commentsJson.data);
                setAttachments(attachmentsJson.data);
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
    }, [base]);

    // Esc closes the drawer; the page behind it does not scroll.
    useEffect(() => {
        const onKeyDown = (event) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [onClose]);

    const patchTask = async (payload, event) => {
        setError('');
        if (payload.status === 'done' && event) celebrateFrom(event);
        try {
            const json = await api.patch(base, payload);
            setTask((current) => ({ ...current, ...json.data }));
            onTaskChanged(json.data);
        } catch (err) {
            setError(err.message);
        }
    };

    const handleDeleteTask = async () => {
        if (!window.confirm('Delete this task? This cannot be undone.')) return;
        setError('');
        try {
            await api.delete(base);
            onTaskDeleted(taskId);
        } catch (err) {
            setError(err.message);
        }
    };

    const addComment = async (event) => {
        event.preventDefault();
        if (!commentText.trim()) return;
        setError('');
        setBusy(true);
        try {
            const json = await api.post(`${base}/comments`, { content: commentText.trim() });
            setComments((current) => [...current, json.data]);
            setCommentText('');
            toast('Comment added');
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    const deleteComment = async (commentId) => {
        setError('');
        try {
            await api.delete(`${base}/comments/${commentId}`);
            setComments((current) => current.filter((comment) => comment.id !== commentId));
            toast('Comment deleted', 'info');
        } catch (err) {
            setError(err.message);
        }
    };

    const uploadAttachment = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);
        setError('');
        setBusy(true);
        try {
            const json = await api.upload(`${base}/attachments`, formData);
            setAttachments((current) => [json.data, ...current]);
            toast('File uploaded');
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
            event.target.value = '';
        }
    };

    const deleteAttachment = async (attachmentId) => {
        setError('');
        try {
            await api.delete(`${base}/attachments/${attachmentId}`);
            setAttachments((current) => current.filter((item) => item.id !== attachmentId));
            toast('Attachment removed', 'info');
        } catch (err) {
            setError(err.message);
        }
    };

    const canDeleteTask = canModerate || (task && task.creatorId === currentUser.id);

    // Portal to <body>: animated ancestors (transforms) would otherwise trap
    // this fixed overlay inside the page column.
    return createPortal(
        <div className="drawer-overlay" onClick={onClose}>
            <aside
                className="drawer"
                onClick={(event) => event.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label="Task details"
            >
                <div className="drawer-head">
                    <div className="drawer-head-text">
                        <span className="eyebrow">Task</span>
                        <h2>{task?.title || 'Loading…'}</h2>
                        {task && (
                            <div className="drawer-tags">
                                <span className={`pill tone-${priorityTone(task.priority)}`}>
                                    {priorityLabel(task.priority)} priority
                                </span>
                                <span className={`pill pill-dot tone-${statusTone(task.status)}`}>
                                    {statusLabel(task.status)}
                                </span>
                            </div>
                        )}
                    </div>
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={onClose}
                        aria-label="Close task details"
                        title="Close (Esc)"
                    >
                        <XIcon size={18} />
                    </button>
                </div>

                {error && <div className="banner banner-error">{error}</div>}

                {loading ? (
                    <div className="drawer-body" aria-hidden="true">
                        <div className="skeleton skeleton-line w-90" />
                        <div className="skeleton skeleton-line w-70" />
                        <div className="drawer-grid">
                            <div className="skeleton skeleton-field" />
                            <div className="skeleton skeleton-field" />
                            <div className="skeleton skeleton-field" />
                            <div className="skeleton skeleton-field" />
                        </div>
                        <p className="sr-only">Loading task…</p>
                    </div>
                ) : task ? (
                    <div className="drawer-body">
                        <button
                            type="button"
                            className={`complete-btn${task.status === 'done' ? ' is-done' : ''}`}
                            onClick={(event) =>
                                patchTask({ status: task.status === 'done' ? 'todo' : 'done' }, event)
                            }
                        >
                            <span className="complete-check" aria-hidden="true">
                                <CheckIcon size={14} />
                            </span>
                            {task.status === 'done' ? 'Completed — click to reopen' : 'Mark complete'}
                        </button>

                        {task.description && (
                            <p className="task-description">{task.description}</p>
                        )}

                        <div className="drawer-grid">
                            <label className="field">
                                <span>Status</span>
                                <select
                                    value={task.status}
                                    data-status={task.status}
                                    onChange={(event) => patchTask({ status: event.target.value })}
                                >
                                    {TASK_STATUSES.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="field">
                                <span>Priority</span>
                                <select
                                    value={task.priority}
                                    onChange={(event) => patchTask({ priority: event.target.value })}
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
                                    value={task.assigneeId || ''}
                                    onChange={(event) =>
                                        patchTask({ assigneeId: event.target.value || null })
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
                                    value={toDateInput(task.dueDate)}
                                    onChange={(event) =>
                                        patchTask({ dueDate: toIsoDate(event.target.value) })
                                    }
                                />
                            </label>
                        </div>

                        <p className="meta">
                            Created by {task.creatorName || 'unknown'} ·{' '}
                            {formatDateTime(task.createdAt)}
                        </p>

                        <section className="drawer-section">
                            <h3 className="section-title">
                                <MessageIcon size={16} />
                                Comments
                                <span className="count-pill">{comments.length}</span>
                            </h3>
                            <form className="comment-form" onSubmit={addComment}>
                                <textarea
                                    rows={2}
                                    maxLength={2000}
                                    placeholder="Write a comment…"
                                    value={commentText}
                                    onChange={(event) => setCommentText(event.target.value)}
                                />
                                <button
                                    type="submit"
                                    className="btn btn-primary btn-sm"
                                    disabled={busy || !commentText.trim()}
                                >
                                    Comment
                                </button>
                            </form>

                            {comments.length === 0 ? (
                                <p className="muted">No comments yet.</p>
                            ) : (
                                <ul className="comment-list">
                                    {comments.map((comment) => {
                                        const canDelete =
                                            canModerate || comment.authorId === currentUser.id;
                                        return (
                                            <li key={comment.id} className="comment">
                                                <span
                                                    className={`avatar avatar-sm tone-${accentFromString(comment.authorName || '')}`}
                                                >
                                                    {initials(comment.authorName)}
                                                </span>
                                                <div className="comment-body">
                                                    <div className="comment-head">
                                                        <strong>{comment.authorName}</strong>
                                                        <span className="meta">
                                                            {formatDateTime(comment.createdAt)}
                                                        </span>
                                                    </div>
                                                    <p>{comment.content}</p>
                                                    {canDelete && (
                                                        <button
                                                            type="button"
                                                            className="link-btn"
                                                            onClick={() => deleteComment(comment.id)}
                                                        >
                                                            Delete
                                                        </button>
                                                    )}
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>

                        <section className="drawer-section">
                            <h3 className="section-title">
                                <PaperclipIcon size={16} />
                                Attachments
                                <span className="count-pill">{attachments.length}</span>
                            </h3>
                            <label className="file-drop">
                                <PaperclipIcon size={18} />
                                <span>{busy ? 'Uploading…' : 'Upload a file'}</span>
                                <span className="hint">Images, PDF or text · max 5 MB</span>
                                <input
                                    type="file"
                                    hidden
                                    disabled={busy}
                                    onChange={uploadAttachment}
                                    accept="image/*,application/pdf,text/plain"
                                />
                            </label>

                            {attachments.length === 0 ? (
                                <p className="muted">Nothing attached yet.</p>
                            ) : (
                                <ul className="attachment-list">
                                    {attachments.map((attachment) => {
                                        const canDelete =
                                            canModerate ||
                                            attachment.uploaderId === currentUser.id;
                                        return (
                                            <li key={attachment.id} className="attachment">
                                                <span className="attachment-icon">
                                                    <PaperclipIcon size={14} />
                                                </span>
                                                <a
                                                    href={attachment.fileUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    {attachment.fileName}
                                                </a>
                                                <span className="meta">
                                                    {Math.round(attachment.fileSize / 1024)} KB
                                                </span>
                                                {canDelete && (
                                                    <button
                                                        type="button"
                                                        className="icon-btn icon-btn-sm"
                                                        onClick={() =>
                                                            deleteAttachment(attachment.id)
                                                        }
                                                        title="Delete attachment"
                                                        aria-label={`Delete ${attachment.fileName}`}
                                                    >
                                                        <TrashIcon size={14} />
                                                    </button>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>

                        <div className="drawer-meta">
                            {task.dueDate && (
                                <span className="due-chip">
                                    <CalendarIcon size={13} />
                                    Due {formatDateTime(task.dueDate)}
                                </span>
                            )}
                            {task.status === 'done' && (
                                <span className="pill tone-lime">
                                    <CheckIcon size={12} />
                                    Completed
                                </span>
                            )}
                        </div>

                        {canDeleteTask && (
                            <div className="drawer-danger">
                                <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={handleDeleteTask}
                                >
                                    <TrashIcon size={15} />
                                    Delete task
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="muted">Task not found.</p>
                )}
            </aside>
        </div>,
        document.body
    );
}
