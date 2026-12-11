import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../../lib/motion.js';

// One full-screen canvas for two effects:
//  • Click Spark — short lines burst out of every click (React Bits style)
//  • celebrate(x, y) — a confetti pop, e.g. when a task is completed

const PALETTE = ['#ff6b3d', '#ffb020', '#c6f432', '#2dd4bf', '#38a3f5', '#ff5c7a'];

let emitter = null;

/** Fire a confetti burst at viewport coordinates. Safe to call anytime. */
export const celebrate = (x, y) => emitter?.(x, y);

/** Burst from the centre of an element (or its click point). */
export const celebrateFrom = (eventOrElement) => {
    if (!eventOrElement) return;
    if ('clientX' in eventOrElement && eventOrElement.clientX) {
        celebrate(eventOrElement.clientX, eventOrElement.clientY);
        return;
    }
    const element = eventOrElement.currentTarget || eventOrElement;
    const rect = element.getBoundingClientRect?.();
    if (rect) celebrate(rect.left + rect.width / 2, rect.top + rect.height / 2);
};

export default function SparkLayer() {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (prefersReducedMotion()) return undefined;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let sparks = [];
        let confetti = [];
        let frame = 0;
        let running = false;

        const resize = () => {
            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();

        const tick = (now) => {
            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

            sparks = sparks.filter((spark) => now - spark.start < 420);
            ctx.lineCap = 'round';
            for (const spark of sparks) {
                const progress = (now - spark.start) / 420;
                const eased = 1 - (1 - progress) ** 3;
                const distance = eased * 26;
                const length = 11 * (1 - eased);
                const x1 = spark.x + distance * Math.cos(spark.angle);
                const y1 = spark.y + distance * Math.sin(spark.angle);
                const x2 = spark.x + (distance + length) * Math.cos(spark.angle);
                const y2 = spark.y + (distance + length) * Math.sin(spark.angle);
                ctx.strokeStyle = spark.color;
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }

            confetti = confetti.filter((piece) => piece.life > 0 && piece.y < window.innerHeight + 40);
            for (const piece of confetti) {
                piece.vy += 0.32;
                piece.vx *= 0.985;
                piece.x += piece.vx;
                piece.y += piece.vy;
                piece.spin += piece.vspin;
                piece.life -= 1;
                ctx.save();
                ctx.globalAlpha = Math.min(1, piece.life / 30);
                ctx.translate(piece.x, piece.y);
                ctx.rotate(piece.spin);
                ctx.fillStyle = piece.color;
                if (piece.round) {
                    ctx.beginPath();
                    ctx.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
                }
                ctx.restore();
            }

            if (sparks.length || confetti.length) {
                frame = requestAnimationFrame(tick);
            } else {
                running = false;
                ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            }
        };

        const run = () => {
            if (running) return;
            running = true;
            frame = requestAnimationFrame(tick);
        };

        const onClick = (event) => {
            if (!event.clientX && !event.clientY) return; // keyboard "clicks"
            const now = performance.now();
            const color = getComputedStyle(document.documentElement).getPropertyValue('--spark').trim() || '#ff6b3d';
            for (let index = 0; index < 8; index += 1) {
                sparks.push({
                    x: event.clientX,
                    y: event.clientY,
                    angle: (Math.PI * 2 * index) / 8,
                    start: now,
                    color,
                });
            }
            run();
        };

        emitter = (x, y) => {
            for (let index = 0; index < 46; index += 1) {
                const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
                const speed = 5 + Math.random() * 8;
                confetti.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    size: 6 + Math.random() * 6,
                    spin: Math.random() * Math.PI,
                    vspin: (Math.random() - 0.5) * 0.4,
                    color: PALETTE[index % PALETTE.length],
                    round: Math.random() > 0.6,
                    life: 90 + Math.random() * 40,
                });
            }
            run();
        };

        window.addEventListener('click', onClick, { passive: true });
        window.addEventListener('resize', resize);
        return () => {
            emitter = null;
            cancelAnimationFrame(frame);
            window.removeEventListener('click', onClick);
            window.removeEventListener('resize', resize);
        };
    }, []);

    return <canvas ref={canvasRef} className="spark-layer" aria-hidden="true" />;
}
