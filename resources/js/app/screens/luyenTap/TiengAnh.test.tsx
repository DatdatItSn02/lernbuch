import 'fake-indexeddb/auto';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { giaApi } from '../../../test/fakeApi';
import { BAI_GIONG, CAU_LB3, DS_BAI_TAP, nhanKetQua } from '../../../test/luyenTapGia';
import { giaNoiDung, tuyenThe } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import { en } from '../../i18n/en';
import { datNgonNgu, themBanDich } from '../../i18n';
import type { DanhSachBaiTap } from '../../lib/baiTap';
import { datLaiChoTest } from '../../lib/hangCho';

// G3 tuần 2 và 3: bản dịch máy và phần còn tiếng Việt (cờ mt, vi, translation của API), nhãn loại câu, tên bài ở màn Bài tập.

function tiengAnh() {
    themBanDich('en', en);
    datNgonNgu('en');
}

afterEach(async () => {
    datNgonNgu('vi');
    themBanDich('en', {});
    await datLaiChoTest();
});

describe('bài ngữ pháp: bản dịch máy và phần còn tiếng Việt (G3 tuần 3)', () => {
    // Khối 0 (công thức) đã có tiếng Anh; khối 2 ("Ví dụ") dịch máy chưa duyệt; khối 5 ("Bảng mạo từ") chưa có bản dịch
    const banDich = (): typeof BAI_GIONG => ({
        ...BAI_GIONG,
        blocks: BAI_GIONG.blocks.map((k, i) => (i === 2 ? { t: 'h2', x: 'Examples', mt: true } : i === 6 ? { ...k, vi: true } : k)),
        translation: { machine: 1, missing: 1 },
    });
    const mo = (bai: typeof BAI_GIONG) => {
        const goi = giaApi({
            'GET /api/v1/ngu-phap/g-A1-22': (_b, u) => ({ json: { data: u.searchParams.get('goc') === '1' ? { ...BAI_GIONG, translation: null } : bai } }),
        });
        renderApp('/ngu-phap/g-A1-22');
        return goi;
    };

    it('tiếng Anh: dòng bản dịch máy kèm nút xem bản gốc; dòng "chỉ có tiếng Việt"; khối chưa dịch có lang="vi", thân bài không gắn lang', async () => {
        tiengAnh();
        mo(banDich());
        expect(await screen.findByText('Machine translation, not yet reviewed.')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Show original (Vietnamese)' })).toBeTruthy();
        expect(screen.getByText('Only available in Vietnamese for now.')).toBeTruthy();
        expect(screen.getByRole('heading', { level: 2, name: 'Examples' }).hasAttribute('lang')).toBe(false);
        expect(document.querySelector('article')?.hasAttribute('lang')).toBe(false);
        expect(document.querySelectorAll('article [lang="vi"]').length).toBeGreaterThan(0);
    });

    it('đợt 27e: mục của mục lục có tiêu đề chưa dịch thì gắn lang="vi", mục đã dịch thì không', async () => {
        tiengAnh();
        mo({ ...banDich(), blocks: banDich().blocks.map((k) => (k.t === 'h2' && k.x !== 'Examples' ? { ...k, vi: true } : k)) });
        const muc = within(await screen.findByRole('navigation', { name: 'Contents' })).getAllByRole('link');
        expect(muc.length).toBeGreaterThan(1);
        for (const a of muc) expect(a.getAttribute('lang')).toBe(/Examples/.test(a.textContent ?? '') ? null : 'vi');
    });

    it('bấm xem bản gốc: tải ?goc=1, thân bài lang="vi", dòng đổi thành "đang xem bản gốc"; bấm xem bản dịch thì về', async () => {
        tiengAnh();
        const goi = mo(banDich());
        fireEvent.click(await screen.findByRole('button', { name: 'Show original (Vietnamese)' }));
        expect(await screen.findByText('Showing the original in Vietnamese.')).toBeTruthy();
        expect(goi.some((g) => g.url === '/api/v1/ngu-phap/g-A1-22?goc=1')).toBe(true);
        expect(document.querySelector('article')?.getAttribute('lang')).toBe('vi');
        expect(screen.queryByText('Only available in Vietnamese for now.')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Show translation' }));
        expect(await screen.findByText('Machine translation, not yet reviewed.')).toBeTruthy();
        expect(document.querySelector('article')?.hasAttribute('lang')).toBe(false);
    });

    it('bản dịch đã duyệt hết (machine 0, missing 0): không có dòng nào, không có nút', async () => {
        tiengAnh();
        mo({ ...BAI_GIONG, translation: { machine: 0, missing: 0 } });
        await screen.findByRole('heading', { level: 1 });
        expect(screen.queryByText('Machine translation, not yet reviewed.')).toBeNull();
        expect(screen.queryByRole('button', { name: 'Show original (Vietnamese)' })).toBeNull();
        expect(screen.queryByText('Only available in Vietnamese for now.')).toBeNull();
    });

    it('giao diện tiếng Việt (translation null): không có dòng báo, không gắn lang', async () => {
        mo({ ...BAI_GIONG, translation: null });
        await screen.findByRole('heading', { level: 1 });
        expect(screen.queryByText('Bản dịch máy, chưa được kiểm duyệt.')).toBeNull();
        expect(screen.queryByText('Hiện chỉ có tiếng Việt.')).toBeNull();
        expect(document.querySelector('article')?.hasAttribute('lang')).toBe(false);
        // chỉ dòng nghĩa theo thứ tiếng (CacTieng) có lang; khối không bị gắn lang="vi"
        expect(screen.getByRole('heading', { level: 2, name: 'Bảng mạo từ' }).hasAttribute('lang')).toBe(false);
    });
});

describe('làm bài: nhãn loại câu, giải thích và bản dịch máy', () => {
    const mo = (doi: Partial<(typeof CAU_LB3)[number]>) => {
        giaApi({
            'GET /api/v1/bai-tap/phien': () => ({ json: { data: [{ ...CAU_LB3[0], ...doi }, ...CAU_LB3.slice(1)] } }),
            'POST /api/v1/bai-tap/ket-qua': () => nhanKetQua(),
            'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }),
        });
        renderApp('/bai-tap/lam?bo=bt-LB3&n=20');
    };

    it('tiếng Anh, giải thích đã dịch máy, nhãn chưa dịch: nhãn theo kind, giải thích không gắn lang, có dòng dịch máy', async () => {
        tiengAnh();
        mo({ explanation: 'Tisch is masculine: der Tisch.', mt: true, vi: ['label'] });
        expect(await screen.findByRole('heading', { level: 1, name: 'Choose the right answer' })).toBeTruthy();
        expect(screen.getByText('Machine translation, not yet reviewed.')).toBeTruthy();
        fireEvent.keyDown(window, { key: '2' });
        const giai = await screen.findByText('Tisch is masculine: der Tisch.');
        expect(giai.hasAttribute('lang')).toBe(false);
        expect(screen.queryByText('Only available in Vietnamese for now.')).toBeNull();
    });

    it('tiếng Anh, giải thích chưa có bản dịch, nhãn đã dịch: nhãn của dữ liệu, giải thích có lang="vi" và dòng "chỉ có tiếng Việt"', async () => {
        tiengAnh();
        mo({ label: 'Choose the correct article', mt: false, vi: ['explanation'] });
        expect(await screen.findByRole('heading', { level: 1, name: 'Choose the correct article' })).toBeTruthy();
        expect(screen.queryByText('Machine translation, not yet reviewed.')).toBeNull();
        fireEvent.keyDown(window, { key: '2' });
        const giai = await screen.findByText('Tisch là giống đực: der Tisch.');
        expect(giai.getAttribute('lang')).toBe('vi');
        expect(screen.getByText('Only available in Vietnamese for now.')).toBeTruthy();
    });

    it('tiếng Việt (không có mt, vi): giữ nhãn của dữ liệu, giải thích không có dòng báo', async () => {
        mo({});
        expect(await screen.findByRole('heading', { level: 1, name: 'Chọn đáp án đúng' })).toBeTruthy();
        fireEvent.keyDown(window, { key: '2' });
        const giai = await screen.findByText('Tisch là giống đực: der Tisch.');
        expect(giai.hasAttribute('lang')).toBe(false);
        expect(screen.queryByText('Hiện chỉ có tiếng Việt.')).toBeNull();
        expect(screen.queryByText('Bản dịch máy, chưa được kiểm duyệt.')).toBeNull();
    });
});

describe('thẻ từ: ghi chú, mẹo đã dịch hay còn tiếng Việt', () => {
    it('tiếng Anh: ghi chú còn tiếng Việt có lang="vi"; mẹo dịch máy có dòng dịch máy', async () => {
        tiengAnh();
        giaNoiDung(tuyenThe(1, { note: 'Ghi chú chưa dịch.', tip: 'Same in the plural: ein Brötchen, zwei Brötchen.', mt: true, vi: ['note'] }));
        renderApp('/tu/1');
        const ghiChu = await screen.findByText('Ghi chú chưa dịch.');
        expect(ghiChu.getAttribute('lang')).toBe('vi');
        expect(screen.getByText('Same in the plural: ein Brötchen, zwei Brötchen.').hasAttribute('lang')).toBe(false);
        expect(screen.getByText('Machine translation, not yet reviewed.')).toBeTruthy();
    });

    it('tiếng Việt: không gắn lang, không có dòng dịch máy', async () => {
        giaNoiDung(tuyenThe(1, { note: 'Ghi chú.' }));
        renderApp('/tu/1');
        expect((await screen.findByText('Ghi chú.')).hasAttribute('lang')).toBe(false);
        expect(screen.queryByText('Bản dịch máy, chưa được kiểm duyệt.')).toBeNull();
    });
});

describe('màn Bài tập: tên bài theo title_de và title_local', () => {
    it('có tên theo tiếng thì là dòng chính, tên Đức là dòng phụ có lang="de"', async () => {
        const ds: DanhSachBaiTap = {
            ...DS_BAI_TAP,
            lessons: DS_BAI_TAP.lessons.map((b) => (b.slug === 'g-A1-22' ? { ...b, title: 'Genus', title_de: 'Genus: der, die, das', title_local: 'Gender: der, die, das' } : b)),
        };
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: ds } }) });
        renderApp('/bai-tap/bo');
        await screen.findByText('2 / 34 câu đã thuộc');
        const lk = document.querySelector('a[href="/ngu-phap/g-A1-22"]');
        expect(lk?.textContent).toBe('Gender: der, die, dasGenus: der, die, das');
        expect(lk?.querySelector('[lang="de"]')?.textContent).toBe('Genus: der, die, das');
    });
});
