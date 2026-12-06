import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { TASK_PRIORITIES, TASK_STATUSES, formatDateTime, initials } from '../lib/ui.js';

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

    const patchTask = async (payload) => {
        setError('');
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
        } catch (err) {
            setError(err.message);
        }
    };

    const canDeleteTask =
        canModerate || (task && task.creatorId === currentUser.id);

    return (
        <div className="drawer-overlay" onClick={onClose}>
            <aside className="drawer" onClick={(event) => event.stopPropagation()}>
                <div className="drawer-head">
                    <div>
                        <span className="eyebrow">Task</span>
                        <h2>{task?.title || 'Loading…'}</h2>
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
                        Close
                    </button>
                </div>

                {error && <div className="banner banner-error">{error}</div>}

                {loading ? (
                    <div className="empty-state">
                        <span className="spinner" />
                        <p>Loading task…</p>
                    </div>
                ) : task ? (
                    <div className="drawer-body">
                        {task.description && <p className="task-description">{task.description}</p>}

                        <div className="drawer-grid">
                            <label className="field">
                                <span>Status</span>
                                <select
                                    value={task.status}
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
                            Created by {task.creatorName || 'unknown'} · {formatDateTime(task.createdAt)}
                        </p>

                        <section>
                            <h3>Comments ({comments.length})</h3>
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
                                                <span className="avatar avatar-sm">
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

                        <section>
                            <h3>Attachments ({attachments.length})</h3>
                            <label className="btn btn-ghost btn-sm file-btn">
                                {busy ? 'Uploading…' : 'Upload file'}
                                <input
                                    type="file"
                                    hidden
                                    disabled={busy}
                                    onChange={uploadAttachment}
                                    accept="image/*,application/pdf,text/plain"
                                />
                            </label>
                            <p className="hint">Images, PDF or text, up to 5 MB.</p>

                            {attachments.length === 0 ? (
                                <p className="muted">Nothing attached yet.</p>
                            ) : (
                                <ul className="attachment-list">
                                    {attachments.map((attachment) => {
                                        const canDelete =
                                            canModerate || attachment.uploaderId === currentUser.id;
                                        return (
                                            <li key={attachment.id} className="attachment">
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
                                                        className="link-btn"
                                                        onClick={() => deleteAttachment(attachment.id)}
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </section>

                        {canDeleteTask && (
                            <div className="drawer-danger">
                                <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={handleDeleteTask}
                                >
                                    Delete task
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="muted">Task not found.</p>
                )}
            </aside>
        </div>
    );
}
