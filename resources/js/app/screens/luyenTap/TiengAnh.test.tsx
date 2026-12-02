import 'fake-indexeddb/auto';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { giaApi } from '../../../test/fakeApi';
import { BAI_GIONG, CAU_LB3, DS_BAI_TAP, nhanKetQua } from '../../../test/luyenTapGia';
import { renderApp } from '../../../test/render';
import { en } from '../../i18n/en';
import { datNgonNgu, themBanDich } from '../../i18n';
import type { DanhSachBaiTap } from '../../lib/baiTap';
import { datLaiChoTest } from '../../lib/hangCho';

// G3 tuần 2: giải thích chỉ có tiếng Việt, nhãn loại câu theo tiếng giao diện, tên bài ở màn Bài tập.

function tiengAnh() {
    themBanDich('en', en);
    datNgonNgu('en');
}

afterEach(async () => {
    datNgonNgu('vi');
    themBanDich('en', {});
    await datLaiChoTest();
});

describe('bài ngữ pháp: thân bài chỉ có tiếng Việt', () => {
    const mo = () => {
        giaApi({ 'GET /api/v1/ngu-phap/g-A1-22': () => ({ json: { data: BAI_GIONG } }) });
        renderApp('/ngu-phap/g-A1-22');
    };

    it('giao diện tiếng Anh: có dòng báo phía trên và thân bài có lang="vi"', async () => {
        tiengAnh();
        mo();
        const dong = await screen.findByText('Available in Vietnamese only for now.');
        const bai = document.querySelector('article');
        expect(bai?.getAttribute('lang')).toBe('vi');
        expect(dong.compareDocumentPosition(bai!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('giao diện tiếng Việt: không có dòng báo, không gắn lang thêm', async () => {
        mo();
        await screen.findByRole('heading', { level: 1 });
        expect(screen.queryByText('Hiện chỉ có tiếng Việt.')).toBeNull();
        expect(document.querySelector('article')?.hasAttribute('lang')).toBe(false);
    });
});

describe('làm bài: nhãn loại câu và giải thích', () => {
    const mo = () => {
        giaApi({
            'GET /api/v1/bai-tap/phien': () => ({ json: { data: CAU_LB3 } }),
            'POST /api/v1/bai-tap/ket-qua': () => nhanKetQua(),
            'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }),
        });
        renderApp('/bai-tap/lam?bo=bt-LB3&n=20');
    };

    it('tiếng Anh: nhãn theo kind từ từ điển (bỏ nhãn tiếng Việt của dữ liệu); giải thích có lang="vi" và dòng báo', async () => {
        tiengAnh();
        mo();
        expect(await screen.findByRole('heading', { level: 1, name: 'Choose the right answer' })).toBeTruthy();
        expect(screen.queryByText('Chọn đáp án đúng')).toBeNull();
        fireEvent.keyDown(window, { key: '2' });
        const giai = await screen.findByText('Tisch là giống đực: der Tisch.');
        expect(giai.getAttribute('lang')).toBe('vi');
        expect(screen.getByText('Available in Vietnamese only for now.')).toBeTruthy();
    });

    it('tiếng Việt: giữ nhãn của dữ liệu, giải thích không có dòng báo', async () => {
        mo();
        expect(await screen.findByRole('heading', { level: 1, name: 'Chọn đáp án đúng' })).toBeTruthy();
        fireEvent.keyDown(window, { key: '2' });
        const giai = await screen.findByText('Tisch là giống đực: der Tisch.');
        expect(giai.hasAttribute('lang')).toBe(false);
        expect(screen.queryByText('Hiện chỉ có tiếng Việt.')).toBeNull();
    });
});

describe('màn Bài tập: tên bài theo title_de và title_local', () => {
    it('có tên theo tiếng thì là dòng chính, tên Đức là dòng phụ có lang="de"', async () => {
        const ds: DanhSachBaiTap = {
            ...DS_BAI_TAP,
            lessons: DS_BAI_TAP.lessons.map((b) => (b.slug === 'g-A1-22' ? { ...b, title: 'Genus', title_de: 'Genus: der, die, das', title_local: 'Gender: der, die, das' } : b)),
        };
        giaApi({ 'GET /api/v1/bai-tap': () => ({ json: { data: ds } }) });
        renderApp('/bai-tap');
        await screen.findByText('2 / 34 câu đã thuộc');
        const lk = document.querySelector('a[href="/ngu-phap/g-A1-22"]');
        expect(lk?.textContent).toBe('Gender: der, die, dasGenus: der, die, das');
        expect(lk?.querySelector('[lang="de"]')?.textContent).toBe('Genus: der, die, das');
    });
});
