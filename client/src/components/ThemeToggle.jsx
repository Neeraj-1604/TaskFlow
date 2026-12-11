import { useId } from 'react';
import { useTheme } from '../lib/ThemeContext.jsx';

/**
 * Sun ⇄ moon morph. The moon is the sun's disc with a "bite" mask sliding
 * over it while the rays retract. The page switches with a circular reveal.
 */
export function ThemeGlyph({ size = 20 }) {
    const maskId = `theme-mask-${useId().replace(/:/g, '')}`;
    return (
        <svg className="theme-glyph" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <mask id={maskId}>
                <rect x="0" y="0" width="24" height="24" fill="white" />
                <circle className="theme-glyph-bite" cx="24" cy="2" r="7" fill="black" />
            </mask>
            <circle className="theme-glyph-core" cx="12" cy="12" r="5" mask={`url(#${maskId})`} fill="currentColor" />
            <g className="theme-glyph-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 1.5v2.2M12 20.3v2.2M1.5 12h2.2M20.3 12h2.2M4.6 4.6l1.5 1.5M17.9 17.9l1.5 1.5M4.6 19.4l1.5-1.5M17.9 6.1l1.5-1.5" />
            </g>
        </svg>
    );
}

export default function ThemeToggle({ className = '' }) {
    const { theme, toggleTheme } = useTheme();
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';

    return (
        <button
            type="button"
            className={`icon-btn theme-toggle ${className}`.trim()}
            onClick={toggleTheme}
            title={label}
            aria-label={label}
        >
            <ThemeGlyph />
        </button>
    );
}
