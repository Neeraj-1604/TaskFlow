import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../lib/motion.js';

/**
 * SplitText / BlurText — letters (or words) rise or un-blur in sequence.
 * The full string stays readable to screen readers via aria-label.
 */
export function SplitText({ text = '', by = 'chars', variant = 'rise', delay = 0, stagger, className = '' }) {
    const step = stagger ?? (by === 'chars' ? 22 : 70);
    let counter = 0;
    const words = String(text).split(' ');

    return (
        <span className={`split split-${variant} ${className}`.trim()} aria-label={text} role="text">
            {words.map((word, wordIndex) => (
                <span className="split-word" aria-hidden="true" key={`${word}-${wordIndex}`}>
                    {by === 'words' ? (
                        <span className="split-unit" style={{ '--d': `${delay + counter++ * step}ms` }}>
                            {word}
                        </span>
                    ) : (
                        Array.from(word).map((char, charIndex) => (
                            <span
                                className="split-unit"
                                key={charIndex}
                                style={{ '--d': `${delay + counter++ * step}ms` }}
                            >
                                {char}
                            </span>
                        ))
                    )}
                    {wordIndex < words.length - 1 ? ' ' : null}
                </span>
            ))}
        </span>
    );
}

/** RotatingText — cycles through words; each letter flips in on a stagger. */
export function RotatingText({ words, interval = 2400, className = '' }) {
    const [index, setIndex] = useState(0);
    const [previous, setPrevious] = useState(null);
    const [width, setWidth] = useState(null);
    const measureRef = useRef(null);

    useEffect(() => {
        if (prefersReducedMotion() || words.length < 2) return undefined;
        const id = window.setInterval(() => {
            setIndex((current) => {
                setPrevious(current);
                return (current + 1) % words.length;
            });
        }, interval);
        return () => window.clearInterval(id);
    }, [words.length, interval]);

    useEffect(() => {
        if (previous === null) return undefined;
        const id = window.setTimeout(() => setPrevious(null), 650);
        return () => window.clearTimeout(id);
    }, [previous, index]);

    useLayoutEffect(() => {
        if (measureRef.current) setWidth(measureRef.current.offsetWidth);
    }, [index]);

    const renderWord = (word, state) =>
        Array.from(word).map((char, charIndex) => (
            <span
                key={charIndex}
                className={`rotate-char rotate-${state}`}
                style={{ '--d': `${charIndex * 28}ms` }}
            >
                {char === ' ' ? ' ' : char}
            </span>
        ));

    return (
        <span className={`rotating ${className}`.trim()} style={width ? { width } : undefined}>
            <span className="sr-only">{words[index]}</span>
            <span className="rotate-measure" ref={measureRef} aria-hidden="true">
                {words[index]}
            </span>
            {previous !== null && (
                <span className="rotate-word rotate-word-out" aria-hidden="true" key={`out-${previous}`}>
                    {renderWord(words[previous], 'out')}
                </span>
            )}
            <span className="rotate-word" aria-hidden="true" key={`in-${index}`}>
                {renderWord(words[index], previous === null && index === 0 ? 'still' : 'in')}
            </span>
        </span>
    );
}

/** CountUp — eases from the last value to the new one when it becomes visible. */
export function CountUp({ value = 0, duration = 1200, suffix = '', className = '' }) {
    const [display, setDisplay] = useState(0);
    const fromRef = useRef(0);
    const ref = useRef(null);

    useEffect(() => {
        const target = Number(value) || 0;
        if (prefersReducedMotion()) {
            setDisplay(target);
            fromRef.current = target;
            return undefined;
        }
        let frame = 0;
        let observer;
        const animate = () => {
            const from = fromRef.current;
            const start = performance.now();
            const tick = (now) => {
                const progress = Math.min(1, (now - start) / duration);
                const eased = progress === 1 ? 1 : 1 - 2 ** (-10 * progress);
                setDisplay(Math.round(from + (target - from) * eased));
                if (progress < 1) frame = requestAnimationFrame(tick);
                else fromRef.current = target;
            };
            frame = requestAnimationFrame(tick);
        };
        if (ref.current && 'IntersectionObserver' in window) {
            observer = new IntersectionObserver(([entry]) => {
                if (entry.isIntersecting) {
                    observer.disconnect();
                    animate();
                }
            });
            observer.observe(ref.current);
        } else {
            animate();
        }
        return () => {
            cancelAnimationFrame(frame);
            observer?.disconnect();
        };
    }, [value, duration]);

    return (
        <span ref={ref} className={`count-up ${className}`.trim()}>
            {display}
            {suffix}
        </span>
    );
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=?<>/0123456789';

/** DecryptedText — scrambles on hover and resolves left to right. */
export function DecryptedText({ text, className = '', speed = 38 }) {
    const [output, setOutput] = useState(text);
    const timer = useRef(0);

    useEffect(() => {
        setOutput(text);
    }, [text]);

    useEffect(() => () => window.clearInterval(timer.current), []);

    const run = () => {
        if (prefersReducedMotion()) return;
        window.clearInterval(timer.current);
        let revealed = 0;
        let ticks = 0;
        timer.current = window.setInterval(() => {
            ticks += 1;
            if (ticks % 2 === 0) revealed += 1;
            setOutput(
                Array.from(text)
                    .map((char, index) =>
                        index < revealed || char === ' '
                            ? char
                            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
                    )
                    .join('')
            );
            if (revealed >= text.length) {
                window.clearInterval(timer.current);
                setOutput(text);
            }
        }, speed);
    };

    return (
        <span className={`decrypted ${className}`.trim()} onPointerEnter={run} aria-label={text}>
            <span aria-hidden="true">{output}</span>
        </span>
    );
}

/** ShinyText — a light sweep travels across the text. */
export function ShinyText({ children, className = '' }) {
    return <span className={`shiny-text ${className}`.trim()}>{children}</span>;
}
