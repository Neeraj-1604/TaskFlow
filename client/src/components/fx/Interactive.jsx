import { forwardRef, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { isCoarsePointer, prefersReducedMotion } from '../../lib/motion.js';

const setVars = (element, vars) => {
    for (const [key, value] of Object.entries(vars)) element.style.setProperty(key, value);
};

/**
 * SpotlightCard + TiltedCard — a radial light follows the cursor across the
 * card while it tilts slightly toward it. Works with any element or <Link>.
 */
export const SpotlightCard = forwardRef(function SpotlightCard(
    { as: Tag = 'div', tilt = 6, className = '', children, onPointerMove, onPointerLeave, ...rest },
    forwardedRef
) {
    const localRef = useRef(null);
    const setRef = (node) => {
        localRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
    };

    const handleMove = (event) => {
        onPointerMove?.(event);
        const element = localRef.current;
        if (!element || event.pointerType === 'touch') return;
        const rect = element.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const vars = { '--mx': `${x}px`, '--my': `${y}px` };
        if (tilt && !prefersReducedMotion()) {
            vars['--rx'] = `${((y / rect.height) - 0.5) * -tilt}deg`;
            vars['--ry'] = `${((x / rect.width) - 0.5) * tilt}deg`;
        }
        setVars(element, vars);
    };

    const handleLeave = (event) => {
        onPointerLeave?.(event);
        if (localRef.current) setVars(localRef.current, { '--rx': '0deg', '--ry': '0deg' });
    };

    return (
        <Tag
            ref={setRef}
            className={`spotlight ${className}`.trim()}
            onPointerMove={handleMove}
            onPointerLeave={handleLeave}
            {...rest}
        >
            {children}
        </Tag>
    );
});

/** Magnet — the child drifts toward the cursor while it is nearby. */
export function Magnet({ children, strength = 4, className = '' }) {
    const ref = useRef(null);

    const handleMove = (event) => {
        if (prefersReducedMotion() || event.pointerType === 'touch') return;
        const element = ref.current;
        const rect = element.getBoundingClientRect();
        const x = (event.clientX - (rect.left + rect.width / 2)) / strength;
        const y = (event.clientY - (rect.top + rect.height / 2)) / strength;
        setVars(element, { '--tx': `${x}px`, '--ty': `${y}px` });
    };

    const reset = () => setVars(ref.current, { '--tx': '0px', '--ty': '0px' });

    return (
        <span className={`magnet ${className}`.trim()} onPointerMove={handleMove} onPointerLeave={reset}>
            <span className="magnet-inner" ref={ref}>
                {children}
            </span>
        </span>
    );
}

/** StarBorder — two glowing stars travel along the button's edges. */
export function StarBorder({ as: Tag = 'button', className = '', children, ...rest }) {
    return (
        <Tag className={`star-border ${className}`.trim()} {...rest}>
            <span className="star star-bottom" aria-hidden="true" />
            <span className="star star-top" aria-hidden="true" />
            <span className="star-inner">{children}</span>
        </Tag>
    );
}

/** MagicBento — a grid where each tile's border lights up near the cursor. */
export function BentoGrid({ className = '', children }) {
    const ref = useRef(null);
    const handleMove = (event) => {
        if (event.pointerType === 'touch') return;
        for (const tile of ref.current.querySelectorAll('.bento-tile')) {
            const rect = tile.getBoundingClientRect();
            setVars(tile, {
                '--mx': `${event.clientX - rect.left}px`,
                '--my': `${event.clientY - rect.top}px`,
            });
        }
    };
    return (
        <div ref={ref} className={`bento ${className}`.trim()} onPointerMove={handleMove}>
            {children}
        </div>
    );
}

/** Pill tabs with an indicator that glides to the active option. */
export function SegmentedTabs({ options, value, onChange, label }) {
    const listRef = useRef(null);
    const [indicator, setIndicator] = useState(null);

    const measure = useCallback(() => {
        const list = listRef.current;
        const active = list?.querySelector('[aria-selected="true"]');
        if (!active) return;
        const next = { left: active.offsetLeft, width: active.offsetWidth };
        setIndicator((current) =>
            current && current.left === next.left && current.width === next.width ? current : next
        );
    }, []);

    useLayoutEffect(() => {
        measure();
    }, [value, options, measure]);

    useLayoutEffect(() => {
        const observer = new ResizeObserver(measure);
        if (listRef.current) observer.observe(listRef.current);
        return () => observer.disconnect();
    }, [measure]);

    return (
        <div className="segmented" role="tablist" aria-label={label} ref={listRef}>
            {indicator && (
                <span
                    className="segmented-indicator"
                    style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }}
                    aria-hidden="true"
                />
            )}
            {options.map((option) => (
                <button
                    key={option.value || 'all'}
                    type="button"
                    role="tab"
                    aria-selected={option.value === value}
                    className={`segmented-btn tone-${option.tone || 'coral'}`}
                    onClick={() => onChange(option.value)}
                >
                    {option.tone && <span className="segmented-dot" aria-hidden="true" />}
                    {option.label}
                    {option.count !== undefined && option.count !== null && (
                        <span className="segmented-count">{option.count}</span>
                    )}
                </button>
            ))}
        </div>
    );
}

/** Dock — macOS-style magnification of the item under the pointer. */
export function Dock({ children, label = 'Quick actions' }) {
    const ref = useRef(null);
    const disabled = useRef(prefersReducedMotion() || isCoarsePointer());

    const handleMove = (event) => {
        if (disabled.current) return;
        for (const item of ref.current.querySelectorAll('.dock-item')) {
            const rect = item.getBoundingClientRect();
            const distance = Math.abs(event.clientX - (rect.left + rect.width / 2));
            const scale = 1 + 0.55 * Math.max(0, 1 - distance / 130);
            item.style.setProperty('--s', scale.toFixed(3));
        }
    };

    const reset = () => {
        for (const item of ref.current.querySelectorAll('.dock-item')) {
            item.style.setProperty('--s', '1');
        }
    };

    return (
        <nav className="dock" aria-label={label} ref={ref} onPointerMove={handleMove} onPointerLeave={reset}>
            {children}
        </nav>
    );
}
