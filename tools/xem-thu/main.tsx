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

// ?tre=3000: mọi câu trả lời của API tới chậm chừng ấy ms (để xem khung chờ của một màn)
const tre = Number(new URLSearchParams(location.search).get('tre') ?? 0);

window.fetch = (async (u: string, init: RequestInit = {}) => {
    const url = new URL(u, 'http://x');
    if (tre > 0 && url.pathname !== '/api/v1/toi') await new Promise((xong) => setTimeout(xong, tre));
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
// ?anh=ma: ảnh của ngày là một ảnh thật của database/data/anh-ngay.json (vị trí từ và điểm giữ đúng như sẽ nạp lên web; ảnh tải thẳng
// từ nguồn nên cần mạng), để xem nhãn và chỗ cắt ở mọi cỡ màn trước khi nạp
const maAnh = q.get('anh');
if (maAnh) {
    type AnhThat = { code: string; title_vi: string; title_en: string; place: string; alt_vi: string; alt_en: string; url: string; focus: [number, number]; words: { front: string; vi: string; en: string; x: number; y: number; label?: [number, number]; main?: boolean }[] };
    const a = ((await import('../../database/data/anh-ngay.json')).default as AnhThat[]).find((x) => x.code === maAnh);
    if (a) {
        const en = q.get('tieng') === 'en';
        const anh = new Image();
        anh.src = a.url;
        await anh.decode().catch(() => undefined);
        API['/api/v1/anh-hom-nay'] = {
            data: {
                day: 20261225, title: en ? a.title_en : a.title_vi, place: a.place, alt: en ? a.alt_en : a.alt_vi, src: { '480': a.url, '960': a.url, '1920': a.url },
                width: anh.naturalWidth || 1920, height: anh.naturalHeight || 1280, focus: { x: a.focus[0], y: a.focus[1] },
                words: a.words.map((w) => ({ front: w.front, meaning: en ? w.en : w.vi, x: w.x, y: w.y, label: w.label ? { x: w.label[0], y: w.label[1] } : null, main: w.main === true, card: null })),
            },
        };
    }
}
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
