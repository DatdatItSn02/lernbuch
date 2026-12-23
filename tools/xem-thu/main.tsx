import '../../resources/css/app.css';
import { Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { AppRoutes } from '../../resources/js/app/App';
import { StoreProvider, initialState } from '../../resources/js/app/state/store';
import { TaiKhoanProvider } from '../../resources/js/app/state/taiKhoan';
import { API, BIEN_THE } from './du-lieu';

// ?bt=ten: thay vài đường dẫn bằng dữ liệu của biến thể (du-lieu.ts, BIEN_THE)
Object.assign(API, BIEN_THE[new URLSearchParams(location.search).get('bt') ?? '']?.() ?? {});

window.fetch = (async (u: string, init: RequestInit = {}) => {
    const url = new URL(u, 'http://x');
    const muc = API[url.pathname];
    const j = typeof muc === 'function' ? muc(url, init.body ? JSON.parse(String(init.body)) : undefined) : muc;
    return new Response(JSON.stringify(j ?? { code: 'khong_thay', message: '' }), { status: j === undefined ? 404 : 200, headers: { 'Content-Type': 'application/json' } });
}) as typeof fetch;

const q = new URLSearchParams(location.search);
if (q.get('toi')) document.documentElement.dataset.theme = 'dark';
for (const k of ['v1', 'cho']) localStorage.setItem(`lernbuch.caidat.${k}`, JSON.stringify({ theme: q.get('toi') ? 'dark' : 'light' }));
// ?ai=1: có tài khoản dùng được AI (hiện Viết, Nói)
const Boc = q.get('ai') ? TaiKhoanProvider : Fragment;
createRoot(document.getElementById('root')!).render(
    <StoreProvider initial={initialState()}>
        <Boc>
        <MemoryRouter initialEntries={[q.get('d') ?? '/bai-tap/lam?bo=x&thu-tu=1&n=20']}>
            <AppRoutes />
        </MemoryRouter>
        </Boc>
    </StoreProvider>,
);
