// Thin fetch wrapper around the TaskFlow API.
//
// Access tokens are kept in memory + localStorage (short-lived, 15m). The
// refresh token lives in an httpOnly cookie the JS cannot read, so refresh
// calls must be sent with `credentials: 'include'`.

const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';
const TOKEN_KEY = 'taskflow.accessToken';

let accessToken = localStorage.getItem(TOKEN_KEY) || null;
let onUnauthorized = () => {};
let refreshInFlight = null;

export class ApiError extends Error {
    constructor(message, statusCode, errors = []) {
        super(message);
        this.name = 'ApiError';
        this.statusCode = statusCode;
        this.errors = errors;
    }
}

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
    accessToken = token;
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
};

export const setUnauthorizedHandler = (handler) => {
    onUnauthorized = handler;
};

/** Turn the API error envelope into one readable sentence. */
const toApiError = (payload, statusCode) => {
    const issues = (payload?.errors || [])
        .map((issue) => (typeof issue === 'string' ? issue : issue?.message))
        .filter(Boolean);
    const message = issues.length
        ? `${payload?.message || 'Request failed'}: ${issues.join(', ')}`
        : payload?.message || `Request failed (${statusCode})`;
    return new ApiError(message, statusCode, payload?.errors || []);
};

const refreshAccessToken = () => {
    if (!refreshInFlight) {
        refreshInFlight = fetch(`${BASE_URL}/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
        })
            .then(async (response) => {
                if (!response.ok) return false;
                const json = await response.json();
                const token = json?.data?.accessToken;
                if (!token) return false;
                setAccessToken(token);
                return true;
            })
            .catch(() => false)
            .finally(() => {
                refreshInFlight = null;
            });
    }
    return refreshInFlight;
};

async function request(path, { method = 'GET', body, formData, retry = true } = {}) {
    const headers = {};
    if (!formData) headers['Content-Type'] = 'application/json';
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    let response;
    try {
        response = await fetch(`${BASE_URL}${path}`, {
            method,
            headers,
            credentials: 'include',
            body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
        });
    } catch {
        throw new ApiError('Cannot reach the API. Is the server running?', 0);
    }

    // Expired access token: refresh once, then replay the original request.
    // Auth endpoints themselves must not trigger a refresh loop.
    const isAuthMutation = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'].some(
        (authPath) => path.startsWith(authPath)
    );
    if (response.status === 401 && retry && !isAuthMutation) {
        const refreshed = await refreshAccessToken();
        if (refreshed) {
            return request(path, { method, body, formData, retry: false });
        }
        setAccessToken(null);
        onUnauthorized();
    }

    if (response.status === 204) return null;

    const json = await response.json().catch(() => null);
    if (!response.ok) throw toApiError(json, response.status);
    return json;
}

export const api = {
    get: (path) => request(path),
    post: (path, body) => request(path, { method: 'POST', body }),
    patch: (path, body) => request(path, { method: 'PATCH', body }),
    delete: (path) => request(path, { method: 'DELETE' }),
    upload: (path, formData) => request(path, { method: 'POST', formData }),
};
