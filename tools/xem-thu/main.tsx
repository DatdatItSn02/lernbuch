import '../../resources/css/app.css';
import { Fragment } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, MemoryRouter } from 'react-router';
import { AppRoutes } from '../../resources/js/app/App';
import { taiNgonNgu } from '../../resources/js/app/i18n';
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
// ?tieng=en: giao diện tiếng Anh (mặc định của web thật); ?co=1.3: cỡ chữ lớn (biến --type-scale)
if (q.get('tieng') === 'en') await taiNgonNgu('en');
if (q.get('co')) document.documentElement.style.setProperty('--type-scale', String(q.get('co')));
// ?ai=1: có tài khoản dùng được AI (hiện Viết, Nói)
const Boc = q.get('ai') ? TaiKhoanProvider : Fragment;
// ?ls=1: đường dẫn nằm sau dấu #, dùng lịch sử thật của trình duyệt (thử nút lùi, chỗ đang cuộn)
const dau = q.get('d') ?? '/bai-tap/lam?bo=x&thu-tu=1&n=20';
if (q.get('ls') && !location.hash) history.replaceState(null, '', `#${dau}`);
createRoot(document.getElementById('root')!).render(
    <StoreProvider initial={initialState()}>
        <Boc>
        {q.get('ls') ? (
            <HashRouter>
                <AppRoutes />
            </HashRouter>
        ) : (
            <MemoryRouter initialEntries={[dau]}>
                <AppRoutes />
            </MemoryRouter>
        )}
        </Boc>
    </StoreProvider>,
);
