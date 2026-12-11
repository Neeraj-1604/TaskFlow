import { useEffect, useRef } from 'react';
import { useTheme } from '../../lib/ThemeContext.jsx';
import { cssVar, isCoarsePointer, prefersReducedMotion } from '../../lib/motion.js';

// Springy dot field that parts around the cursor and ripples on click
// (inspired by React Bits' Dot Grid). Canvas 2D, idle when nothing moves.

const GAP = 30;
const RADIUS = 1.3;
const REACH = 150;
const PUSH = 26;

export default function DotGrid() {
    const canvasRef = useRef(null);
    const { theme } = useTheme();
    const redrawRef = useRef(() => {});

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const reduced = prefersReducedMotion();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        let dots = [];
        let width = 0;
        let height = 0;
        let frame = 0;
        let running = false;
        const pointer = { x: -9999, y: -9999, active: false };
        const waves = [];
        let colors = { dot: '#000', hot: '#f60', warm: '#fc0' };

        const readColors = () => {
            colors = {
                dot: cssVar('--dot') || 'rgba(0,0,0,0.12)',
                hot: cssVar('--coral') || '#ff6b3d',
                warm: cssVar('--lime') || '#b8e62e',
            };
        };

        const build = () => {
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = width * dpr;
            canvas.height = height * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            dots = [];
            const offsetX = (width % GAP) / 2;
            const offsetY = (height % GAP) / 2;
            for (let y = offsetY; y <= height; y += GAP) {
                for (let x = offsetX; x <= width; x += GAP) {
                    dots.push({ x, y, ox: 0, oy: 0, vx: 0, vy: 0, heat: 0 });
                }
            }
        };

        const draw = () => {
            ctx.clearRect(0, 0, width, height);
            ctx.fillStyle = colors.dot;
            ctx.beginPath();
            for (const dot of dots) {
                if (dot.heat > 0.02) continue;
                ctx.moveTo(dot.x + dot.ox + RADIUS, dot.y + dot.oy);
                ctx.arc(dot.x + dot.ox, dot.y + dot.oy, RADIUS, 0, Math.PI * 2);
            }
            ctx.fill();

            for (const dot of dots) {
                if (dot.heat <= 0.02) continue;
                ctx.globalAlpha = Math.min(1, 0.25 + dot.heat);
                ctx.fillStyle = dot.heat > 0.55 ? colors.hot : colors.warm;
                ctx.beginPath();
                ctx.arc(dot.x + dot.ox, dot.y + dot.oy, RADIUS + dot.heat * 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        };

        const step = () => {
            let moving = false;
            const now = performance.now();
            for (let index = waves.length - 1; index >= 0; index -= 1) {
                if (now - waves[index].start > 1100) waves.splice(index, 1);
            }

            for (const dot of dots) {
                let tx = 0;
                let ty = 0;
                let heat = 0;
                if (pointer.active) {
                    const dx = dot.x - pointer.x;
                    const dy = dot.y - pointer.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < REACH && dist > 0.01) {
                        const force = 1 - dist / REACH;
                        tx = (dx / dist) * force * PUSH;
                        ty = (dy / dist) * force * PUSH;
                        heat = force;
                    }
                }
                for (const wave of waves) {
                    const age = (now - wave.start) / 1100;
                    const ring = age * 520;
                    const dx = dot.x - wave.x;
                    const dy = dot.y - wave.y;
                    const dist = Math.hypot(dx, dy);
                    const delta = Math.abs(dist - ring);
                    if (delta < 50 && dist > 0.01) {
                        const force = (1 - delta / 50) * (1 - age);
                        dot.vx += (dx / dist) * force * 2.2;
                        dot.vy += (dy / dist) * force * 2.2;
                        heat = Math.max(heat, force);
                    }
                }

                dot.vx += (tx - dot.ox) * 0.09;
                dot.vy += (ty - dot.oy) * 0.09;
                dot.vx *= 0.78;
                dot.vy *= 0.78;
                dot.ox += dot.vx;
                dot.oy += dot.vy;
                dot.heat += (heat - dot.heat) * 0.18;

                if (
                    Math.abs(dot.vx) > 0.01 ||
                    Math.abs(dot.vy) > 0.01 ||
                    Math.abs(dot.ox) > 0.05 ||
                    Math.abs(dot.oy) > 0.05 ||
                    dot.heat > 0.01
                ) {
                    moving = true;
                }
            }
            draw();
            if (moving || pointer.active || waves.length) {
                frame = requestAnimationFrame(step);
            } else {
                running = false;
            }
        };

        const kick = () => {
            if (reduced || running || document.hidden) return;
            running = true;
            frame = requestAnimationFrame(step);
        };

        const onMove = (event) => {
            pointer.x = event.clientX;
            pointer.y = event.clientY;
            pointer.active = true;
            kick();
        };
        const onLeave = () => {
            pointer.active = false;
            kick();
        };
        const onDown = (event) => {
            waves.push({ x: event.clientX, y: event.clientY, start: performance.now() });
            kick();
        };
        const onResize = () => {
            build();
            draw();
        };

        readColors();
        build();
        draw();
        redrawRef.current = () => {
            readColors();
            draw();
        };

        if (!reduced && !isCoarsePointer()) {
            window.addEventListener('pointermove', onMove, { passive: true });
            document.documentElement.addEventListener('pointerleave', onLeave);
            window.addEventListener('pointerdown', onDown, { passive: true });
        }
        window.addEventListener('resize', onResize);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('pointermove', onMove);
            document.documentElement.removeEventListener('pointerleave', onLeave);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('resize', onResize);
        };
    }, []);

    useEffect(() => {
        // Wait a frame so the new theme's CSS variables are applied.
        const id = requestAnimationFrame(() => redrawRef.current());
        return () => cancelAnimationFrame(id);
    }, [theme]);

    return <canvas ref={canvasRef} className="dot-grid" aria-hidden="true" />;
}
