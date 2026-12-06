import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        // Dev-only proxy: the browser calls /api/v1/... on the Vite origin,
        // so the httpOnly refresh cookie is same-origin and CORS is not involved.
        proxy: {
            '/api': {
                target: 'http://localhost:5000',
                changeOrigin: true,
            },
        },
    },
});
