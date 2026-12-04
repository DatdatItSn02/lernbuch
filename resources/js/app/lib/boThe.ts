// Bộ thẻ của tôi và thẻ tự viết (G5 tuần 1). Bộ đi đường của chủ đề bằng slug giả bo-<id> (phiên học, gói tải, kho trên máy);
// mọi chỗ đổi giữa slug và mã bộ dùng các hàm ở đây, cùng mẫu với máy chủ (BoThe::MAU_SLUG).
import { api } from './api';
import type { PhanTrang, TheChiTiet, TheTomTat } from './noiDung';
import type { TienDoChuDe } from './hoc';
import { quenDaTai } from './useApi';

const MAU_SLUG = /^bo-([1-9][0-9]{0,17})$/;

export const slugBo = (id: number) => `bo-${id}`;

/** Mã bộ trong slug; không phải slug của bộ thì null. */
export function idBo(slug: string | null | undefined): number | null {
    const m = slug ? MAU_SLUG.exec(slug) : null;
    const id = m ? Number(m[1]) : NaN;
    return Number.isSafeInteger(id) ? id : null;
}

/** Trang để quay về sau phiên học: trang bộ, trang chủ đề, hay Hôm nay. */
export function duongVe(chuDe: string | null): string {
    if (chuDe === null) return '/hom-nay';
    const bo = idBo(chuDe);
    return bo !== null ? `/bo-the/${bo}` : `/chu-de/${chuDe}`;
}

export type Bo = {
    id: number;
    slug: string;
    name: string;
    description: string | null;
    count: number;
    updated_at: number;
    due?: number;
    new?: number;
    has?: boolean;
};

export type DanhSachBo = { data: Bo[]; meta: { limit: number; can_create: boolean; own_cards: number } };

export type BoChiTiet = { data: { deck: Bo; progress: TienDoChuDe; cards: TheTomTat[] }; meta: PhanTrang };

/** Ô của thẻ tự viết (như máy chủ nhận). */
export type OTheRieng = {
    front: string;
    article: 'der' | 'die' | 'das' | null;
    forms: string;
    meaning: string;
    example: string;
    example_meaning: string;
    note: string;
};

export const GIOI_HAN = { ten: 80, moTa: 300, front: 200, forms: 120, nghia: 300, viDu: 300, ghiChu: 500 } as const;

async function sauKhiGhi<T>(p: Promise<T>): Promise<T> {
    const kq = await p;
    quenDaTai();
    return kq;
}

/** Bỏ ô rỗng: máy chủ nhận null cho ô tuỳ chọn. */
function gonO(o: Partial<OTheRieng>): Record<string, string | null> {
    const ra: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(o)) ra[k] = typeof v === 'string' && v.trim() === '' ? null : (v ?? null);
    return ra;
}

export const apiBo = {
    tao: (name: string, description: string) => sauKhiGhi(api.gui<{ data: Bo }>('/bo-cua-toi', { name, description: description.trim() || null })),
    sua: (id: number, doi: { name?: string; description?: string | null }) => sauKhiGhi(api.sua<{ data: Bo }>(`/bo-cua-toi/${id}`, doi)),
    xoa: (id: number) => sauKhiGhi(api.xoa(`/bo-cua-toi/${id}`)),
    themThe: (id: number, cardIds: number[]) =>
        sauKhiGhi(api.gui<{ data: { added: number; skipped: number; count: number } }>(`/bo-cua-toi/${id}/the`, { card_ids: cardIds })),
    boThe: (id: number, theId: number) => sauKhiGhi(api.xoa<{ data: { deleted_card: boolean; count: number } }>(`/bo-cua-toi/${id}/the/${theId}`)),
    vietThe: (id: number, o: OTheRieng) => sauKhiGhi(api.gui<{ data: TheTomTat }>(`/bo-cua-toi/${id}/the-rieng`, gonO(o))),
    suaThe: (theId: number, o: Partial<OTheRieng>) => sauKhiGhi(api.sua<{ data: TheTomTat }>(`/the-rieng/${theId}`, gonO(o))),
};

/** Ô của form sửa từ một thẻ tự viết đầy đủ (GET /the/{id}): mặt trước bỏ mạo từ đứng đầu, nghĩa theo tiếng đang dùng. */
export function oTuThe(the: TheChiTiet, tieng: string): OTheRieng {
    const nghia = the.meanings as Record<string, string | undefined>;
    const viDu = the.examples[0];
    const nghiaViDu = viDu ? (viDu.translations as Record<string, string | undefined>) : {};
    return {
        front: the.article ? the.word : the.front,
        article: the.article,
        forms: the.forms ?? '',
        meaning: nghia[tieng] ?? Object.values(nghia).find(Boolean) ?? '',
        example: viDu?.sentence ?? '',
        example_meaning: nghiaViDu[tieng] ?? Object.values(nghiaViDu).find(Boolean) ?? '',
        note: the.note ?? '',
    };
}

/** Chỉ các ô đã đổi so với lúc mở form (để sửa nghĩa không ghi đè câu ví dụ, và ngược lại). */
export function oDaDoi(moi: OTheRieng, cu: OTheRieng): Partial<OTheRieng> {
    const ra: Partial<OTheRieng> = {};
    for (const k of Object.keys(moi) as (keyof OTheRieng)[]) {
        if (moi[k] !== cu[k]) (ra as Record<string, unknown>)[k] = moi[k];
    }
    // Câu ví dụ và nghĩa của nó đi cùng nhau: đổi một thì gửi cả hai
    if ('example' in ra || 'example_meaning' in ra) Object.assign(ra, { example: moi.example, example_meaning: moi.example_meaning });
    return ra;
}
