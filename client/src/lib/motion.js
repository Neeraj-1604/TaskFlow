// Shared helpers for the animated "live" components.

export const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export const isCoarsePointer = () =>
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

/** Read a CSS custom property from the root element (theme-aware). */
export const cssVar = (name) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** '#rrggbb' or '#rgb' → [r, g, b] in 0..1 */
export const hexToRgb = (hex) => {
    let value = hex.replace('#', '').trim();
    if (value.length === 3) value = value.split('').map((char) => char + char).join('');
    const number = parseInt(value, 16);
    if (Number.isNaN(number)) return [0, 0, 0];
    return [((number >> 16) & 255) / 255, ((number >> 8) & 255) / 255, (number & 255) / 255];
};
