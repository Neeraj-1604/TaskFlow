import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useState,
} from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from './motion.js';

const STORAGE_KEY = 'taskflow-theme';
const ThemeContext = createContext(null);

// index.html sets data-theme before paint; this reads what the browser shows.
const currentTheme = () =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

const THEME_COLORS = { light: '#fbf6ee', dark: '#061614' };

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(currentTheme);

    // Layout effect so the attribute flips inside flushSync (view transitions).
    useLayoutEffect(() => {
        document.documentElement.dataset.theme = theme;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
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

    const flip = useCallback(() => {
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

    /**
     * Toggle the theme. With a pointer event, the new theme spreads out as a
     * circle from the click point (View Transitions API, where supported).
     */
    const toggleTheme = useCallback(
        (event) => {
            if (!document.startViewTransition || prefersReducedMotion()) {
                flip();
                return;
            }
            const rect = event?.currentTarget?.getBoundingClientRect?.();
            const x = event?.clientX || (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
            const y = event?.clientY || (rect ? rect.top + rect.height / 2 : 0);
            const radius = Math.hypot(
                Math.max(x, window.innerWidth - x),
                Math.max(y, window.innerHeight - y)
            );

            const transition = document.startViewTransition(() => {
                flushSync(flip);
            });
            transition.ready
                .then(() => {
                    document.documentElement.animate(
                        {
                            clipPath: [
                                `circle(0px at ${x}px ${y}px)`,
                                `circle(${radius}px at ${x}px ${y}px)`,
                            ],
                        },
                        {
                            duration: 650,
                            easing: 'cubic-bezier(0.7, 0, 0.25, 1)',
                            pseudoElement: '::view-transition-new(root)',
                        }
                    );
                })
                .catch(() => {});
        },
        [flip]
    );

    const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => {
    const context = useContext(ThemeContext);
    if (!context) throw new Error('useTheme must be used inside <ThemeProvider>');
    return context;
};
