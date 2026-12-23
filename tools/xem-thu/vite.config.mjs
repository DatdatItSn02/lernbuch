import react from '@vitejs/plugin-react';
import tw from '@tailwindcss/vite';

export default {
    root: '/home/claude/lernbuch',
    configFile: false,
    publicDir: 'public',
    plugins: [react(), tw()],
    resolve: { alias: { vitest: '/tools/xem-thu/vitest-rong.ts' } },
    server: { port: 5199, host: '127.0.0.1' },
};
