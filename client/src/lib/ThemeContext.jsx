import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'taskflow-theme';
const ThemeContext = createContext(null);

// index.html sets data-theme before paint; this reads what the browser shows.
const currentTheme = () =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(currentTheme);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
    }, [theme]);

    // Follow the OS while the user has never picked a theme explicitly.
    useEffect(() => {
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = (event) => {
            if (!localStorage.getItem(STORAGE_KEY)) {
                setTheme(event.matches ? 'dark' : 'light');
            }
        };
        media.addEventListener('change', onChange);
        return () => media.removeEventListener('change', onChange);
    }, []);

    const toggleTheme = useCallback(() => {
        setTheme((current) => {
            const next = current === 'dark' ? 'light' : 'dark';
            try {
                localStorage.setItem(STORAGE_KEY, next);
            } catch {
                // Private mode can block storage; the theme still applies.
            }
            return next;
        });
    }, []);

    const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
    return context;
};
