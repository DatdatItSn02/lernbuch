// Phần chung của đo tải và Lighthouse (cổng beta 1.3, 1.5): phiên khách xem thử bằng cookie, gọi API như app học,
// tìm slug chủ đề, mã thẻ, slug bài ngữ pháp có thật trên web đang đo. Chỉ dùng thư viện có sẵn của Node.

/** Hộp cookie tối giản: giữ tên=giá trị từ Set-Cookie, gửi lại ở yêu cầu sau. */
export class HopCookie {
    constructor() {
        this.bang = new Map();
    }

    /** @param {Headers} dau */
    nhan(dau) {
        const ds = typeof dau.getSetCookie === 'function' ? dau.getSetCookie() : [];
        for (const dong of ds) {
            const [cap] = dong.split(';');
            const i = cap.indexOf('=');
            if (i > 0) this.bang.set(cap.slice(0, i).trim(), cap.slice(i + 1).trim());
        }
    }

    chuoi() {
        return [...this.bang].map(([k, v]) => `${k}=${v}`).join('; ');
    }

    xsrf() {
        const v = this.bang.get('XSRF-TOKEN');
        return v === undefined ? '' : decodeURIComponent(v);
    }
}

/**
 * Phiên như app học: mở /app (khách xem thử được đăng nhập tự động) để có cookie phiên và XSRF-TOKEN.
 * @param {string} goc
 * @param {typeof fetch} layFn
 */
export async function moPhien(goc, layFn = fetch) {
    const hop = new HopCookie();
    const r = await layFn(`${goc}/app`, { redirect: 'manual' });
    hop.nhan(r.headers);
    await r.arrayBuffer().catch(() => undefined);
    if (r.status !== 200) throw new Error(`/app trả ${r.status}: web không ở chế độ xem thử, không đo được bằng khách`);
    if (hop.xsrf() === '') throw new Error('/app không đặt cookie XSRF-TOKEN');
    return hop;
}

/** Đầu yêu cầu API như app học (Sanctum nhận cookie khi có Referer cùng tên miền). */
export function dauApi(goc, hop, ghi = false) {
    const dau = { Accept: 'application/json', Cookie: hop.chuoi(), Referer: `${goc}/app`, 'X-Requested-With': 'XMLHttpRequest' };
    if (ghi) Object.assign(dau, { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': hop.xsrf(), Origin: goc });
    return dau;
}

/** Đối tượng đầu tiên (duyệt sâu) có khoá `khoa` mà bên trong không còn đối tượng nào có khoá đó: mục lá của cây. */
export function timLa(gt, khoa = 'slug') {
    if (Array.isArray(gt)) {
        for (const x of gt) {
            const r = timLa(x, khoa);
            if (r !== null) return r;
        }
        return null;
    }
    if (gt === null || typeof gt !== 'object') return null;
    for (const v of Object.values(gt)) {
        if (v !== null && typeof v === 'object') {
            const r = timLa(v, khoa);
            if (r !== null) return r;
        }
    }
    return khoa in gt ? gt : null;
}

/**
 * Slug chủ đề nhỏ đầu tiên, mã thẻ đầu tiên của nó, slug bài ngữ pháp đầu tiên.
 * @returns {Promise<{chuDe: string, the: number, nguPhap: string}>}
 */
export async function khamPha(goc, hop, layFn = fetch) {
    const json = async (duong) => {
        const r = await layFn(`${goc}/api/v1/${duong}`, { headers: dauApi(goc, hop) });
        hop.nhan(r.headers);
        if (!r.ok) throw new Error(`/api/v1/${duong} trả ${r.status}`);
        return r.json();
    };
    const chuDe = timLa(await json('chu-de?bo=vocab'))?.slug;
    if (typeof chuDe !== 'string') throw new Error('không tìm thấy chủ đề nào');
    const the = timLa((await json(`chu-de/${chuDe}`))?.data?.cards ?? [], 'id')?.id;
    if (typeof the !== 'number') throw new Error(`chủ đề ${chuDe} không có thẻ`);
    const nguPhap = timLa(await json('ngu-phap'))?.slug;
    if (typeof nguPhap !== 'string') throw new Error('không tìm thấy bài ngữ pháp nào');
    return { chuDe, the, nguPhap };
}

/** Số mục lá (có khoá `khoa`, bên trong không còn mục nào có khoá đó) trong cây: số chủ đề nhỏ của /api/v1/chu-de. */
export function demLa(gt, khoa = 'slug') {
    if (Array.isArray(gt)) return gt.reduce((s, x) => s + demLa(x, khoa), 0);
    if (gt === null || typeof gt !== 'object') return 0;
    const con = Object.values(gt).reduce((s, v) => s + (v !== null && typeof v === 'object' ? demLa(v, khoa) : 0), 0);
    return con > 0 ? con : khoa in gt ? 1 : 0;
}

/**
 * Số chủ đề nhỏ của bộ từ vựng mà khách xem thử thấy (job khoi-phuc so web thật với bản khôi phục). Gọi thẳng API:
 * lớp khách xem thử đăng nhập khách ở mỗi yêu cầu; bản khôi phục không build Vite nên không mở /app được.
 */
export async function demChuDe(goc, layFn = fetch) {
    const hop = new HopCookie();
    const r = await layFn(`${goc}/api/v1/chu-de?bo=vocab`, { headers: dauApi(goc, hop) });
    if (!r.ok) throw new Error(`/api/v1/chu-de trả ${r.status}`);
    return demLa(await r.json());
}

/**
 * Cổng G5: mã bài nghe và bài đọc đầu tiên mà khách thấy (null khi web thật chưa có nội dung đó). Lỗi API cũng là null:
 * trang chi tiết đó được bỏ qua, không làm hỏng cả lần đo.
 * @returns {Promise<{nghe: number|null, doc: number|null}>}
 */
export async function khamPhaG5(goc, hop, layFn = fetch) {
    const id = async (duong) => {
        try {
            const r = await layFn(`${goc}/api/v1/${duong}`, { headers: dauApi(goc, hop) });
            hop.nhan(r.headers);
            if (!r.ok) return null;
            const ma = timLa((await r.json())?.data ?? null, 'id')?.id;
            return typeof ma === 'number' ? ma : null;
        } catch {
            return null;
        }
    };
    return { nghe: await id('nghe'), doc: await id('doc') };
}
