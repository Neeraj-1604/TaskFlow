export const TASK_STATUSES = [
    { value: 'todo', label: 'To do', tone: 'sky' },
    { value: 'in_progress', label: 'In progress', tone: 'amber' },
    { value: 'review', label: 'In review', tone: 'teal' },
    { value: 'done', label: 'Done', tone: 'lime' },
];

export const TASK_PRIORITIES = [
    { value: 'low', label: 'Low', tone: 'teal' },
    { value: 'medium', label: 'Medium', tone: 'sky' },
    { value: 'high', label: 'High', tone: 'amber' },
    { value: 'urgent', label: 'Urgent', tone: 'rose' },
];

export const ROLE_TONES = { owner: 'coral', admin: 'teal', member: 'sky' };

export const statusLabel = (value) =>
    TASK_STATUSES.find((item) => item.value === value)?.label || value;

export const priorityLabel = (value) =>
    TASK_PRIORITIES.find((item) => item.value === value)?.label || value;

export const statusTone = (value) =>
    TASK_STATUSES.find((item) => item.value === value)?.tone || 'sky';

export const priorityTone = (value) =>
    TASK_PRIORITIES.find((item) => item.value === value)?.tone || 'sky';

export const formatDate = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

export const formatDateTime = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const hashString = (value = '') => {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
    }
    return hash;
};

// A curated palette instead of a free hue, so nothing lands on purple.
export const ACCENTS = ['coral', 'amber', 'lime', 'teal', 'sky', 'rose'];

export const accentFromString = (value = '') => ACCENTS[hashString(value) % ACCENTS.length];

export const initials = (name = '') =>
    name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join('') || '?';

export const greeting = (date = new Date()) => {
    const hour = date.getHours();
    if (hour < 5) return 'Burning the midnight oil';
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    if (hour < 22) return 'Good evening';
    return 'Late-night focus';
};
