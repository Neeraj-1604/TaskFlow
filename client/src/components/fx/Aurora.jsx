import { useEffect, useRef } from 'react';
import { useTheme } from '../../lib/ThemeContext.jsx';
import { hexToRgb, prefersReducedMotion } from '../../lib/motion.js';

// A flowing, grainy gradient mesh with an aurora ribbon (inspired by React
// Bits' Aurora / Grainient backgrounds). Raw WebGL — no 3D library needed.

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uBase;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform float uGlow;

vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }

float snoise(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.0);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
}

void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 p = uv;
    p.x *= uRes.x / uRes.y;

    float t = uTime * 0.07;
    vec2 m = (uMouse - 0.5) * 0.45;

    float n1 = snoise(p * 1.1 + vec2(t, -t * 0.8) + m);
    float n2 = snoise(p * 1.5 + vec2(-t * 1.2, t * 0.6) + n1 * 0.65);
    float n3 = snoise(p * 0.8 + vec2(t * 0.5, t * 1.1) - m * 0.6 + n2 * 0.5);

    vec3 col = uBase;
    col = mix(col, uC1, smoothstep(-0.25, 0.95, n1) * 0.9);
    col = mix(col, uC2, smoothstep(-0.1, 1.0, n2) * 0.8);
    col = mix(col, uC3, smoothstep(0.15, 1.0, n3) * 0.75);

    // Aurora ribbon drifting across the canvas.
    float wave = snoise(vec2(uv.x * 1.8 + t * 2.2, t * 2.6)) * 0.5;
    float centre = 0.62 + wave * 0.35 + (uMouse.y - 0.5) * 0.12;
    float band = exp(-pow((uv.y - centre) * 5.5, 2.0));
    col += band * mix(uC2, uC3, uv.x) * 0.35 * uGlow;

    // Film grain keeps the gradient from banding.
    float grain = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
    col += (grain - 0.5) * 0.045;

    gl_FragColor = vec4(col, 1.0);
}
`;

const PALETTES = {
    light: { base: '#fff3e2', c1: '#ffb38a', c2: '#ffd166', c3: '#9be7d8', glow: 0.8 },
    dark: { base: '#05201c', c1: '#0f5f55', c2: '#ff7a4d', c3: '#c6f432', glow: 1.0 },
};

const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
    }
    return shader;
};

export default function Aurora({ palette, speed = 1, className = '', interactive = true }) {
    const canvasRef = useRef(null);
    const { theme } = useTheme();
    const colorsRef = useRef(null);

    const colors = palette?.[theme] || PALETTES[theme];
    colorsRef.current = colors;

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;
        const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
        if (!gl) {
            canvas.classList.add('is-fallback');
            return undefined;
        }

        const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
        const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
        if (!vertex || !fragment) return undefined;
        const program = gl.createProgram();
        gl.attachShader(program, vertex);
        gl.attachShader(program, fragment);
        gl.linkProgram(program);
        gl.useProgram(program);

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const position = gl.getAttribLocation(program, 'position');
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

        const uniform = (name) => gl.getUniformLocation(program, name);
        const u = {
            res: uniform('uRes'),
            time: uniform('uTime'),
            mouse: uniform('uMouse'),
            base: uniform('uBase'),
            c1: uniform('uC1'),
            c2: uniform('uC2'),
            c3: uniform('uC3'),
            glow: uniform('uGlow'),
        };

        // The gradient is soft, so render below device resolution for speed.
        const scale = 0.6;
        const resize = () => {
            const width = Math.max(1, Math.floor(canvas.clientWidth * scale));
            const height = Math.max(1, Math.floor(canvas.clientHeight * scale));
            if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
                gl.viewport(0, 0, width, height);
            }
        };
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);
        resize();

        const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
        const onPointerMove = (event) => {
            const rect = canvas.getBoundingClientRect();
            mouse.tx = (event.clientX - rect.left) / rect.width;
            mouse.ty = 1 - (event.clientY - rect.top) / rect.height;
        };
        if (interactive) window.addEventListener('pointermove', onPointerMove, { passive: true });

        const reduced = prefersReducedMotion();
        let visible = true;
        let frame = 0;
        const start = performance.now() - Math.random() * 20000;

        const draw = (now) => {
            const palette = colorsRef.current;
            mouse.x += (mouse.tx - mouse.x) * 0.04;
            mouse.y += (mouse.ty - mouse.y) * 0.04;
            gl.uniform2f(u.res, canvas.width, canvas.height);
            gl.uniform1f(u.time, ((now - start) / 1000) * speed);
            gl.uniform2f(u.mouse, mouse.x, mouse.y);
            gl.uniform3fv(u.base, hexToRgb(palette.base));
            gl.uniform3fv(u.c1, hexToRgb(palette.c1));
            gl.uniform3fv(u.c2, hexToRgb(palette.c2));
            gl.uniform3fv(u.c3, hexToRgb(palette.c3));
            gl.uniform1f(u.glow, palette.glow ?? 1);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        const loop = (now) => {
            if (visible && !document.hidden) draw(now);
            frame = requestAnimationFrame(loop);
        };

        if (reduced) {
            draw(performance.now());
        } else {
            frame = requestAnimationFrame(loop);
        }

        const intersection = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
        });
        intersection.observe(canvas);

        // Redraw once on theme change when animation is off.
        canvas.__redraw = () => draw(performance.now());

        return () => {
            cancelAnimationFrame(frame);
            resizeObserver.disconnect();
            intersection.disconnect();
            window.removeEventListener('pointermove', onPointerMove);
            // Free GPU objects but keep the context: React StrictMode remounts
            // this effect on the same canvas, and a lost context can't be reused.
            gl.deleteBuffer(buffer);
            gl.deleteProgram(program);
            gl.deleteShader(vertex);
            gl.deleteShader(fragment);
        };
    }, [speed, interactive]);

    useEffect(() => {
        canvasRef.current?.__redraw?.();
    }, [theme]);

    return <canvas ref={canvasRef} className={`aurora-canvas ${className}`.trim()} aria-hidden="true" />;
}
