import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getAccessToken, setAccessToken, setUnauthorizedHandler } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    // Only show the boot screen when there is a token worth validating.
    const [loading, setLoading] = useState(Boolean(getAccessToken()));

    useEffect(() => {
        setUnauthorizedHandler(() => setUser(null));

        if (!getAccessToken()) return;

        api.get('/auth/me')
            .then((json) => setUser(json.data))
            .catch(() => {
                setAccessToken(null);
                setUser(null);
            })
            .finally(() => setLoading(false));
    }, []);

    const login = useCallback(async (credentials) => {
        const json = await api.post('/auth/login', credentials);
        setAccessToken(json.data.accessToken);
        setUser(json.data.user);
        return json.data.user;
    }, []);

    const register = useCallback(async ({ name, email, password }) => {
        await api.post('/auth/register', { name, email, password });
        // Registration does not issue tokens, so sign in right away.
        return login({ email, password });
    }, [login]);

    const logout = useCallback(async () => {
        try {
            await api.post('/auth/logout');
        } catch {
            // Logging out locally still matters if the server is unreachable.
        } finally {
            setAccessToken(null);
            setUser(null);
        }
    }, []);

    const value = useMemo(
        () => ({ user, loading, login, register, logout }),
        [user, loading, login, register, logout]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
    return context;
};
