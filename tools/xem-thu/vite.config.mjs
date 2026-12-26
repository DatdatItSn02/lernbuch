import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import tw from '@tailwindcss/vite';

export default {
    // Gốc kho theo chỗ của file này: dùng được ở mọi bản sao của kho
    root: fileURLToPath(new URL('../../', import.meta.url)),
    configFile: false,
    publicDir: 'public',
    plugins: [react(), tw()],
    resolve: { alias: { vitest: '/tools/xem-thu/vitest-rong.ts' } },
    server: { port: 5199, host: '127.0.0.1' },
};
