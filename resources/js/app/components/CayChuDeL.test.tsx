import 'fake-indexeddb/auto';
import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { giaApi } from '../../test/fakeApi';
import { giaCaches } from '../../test/fakeCaches';
import { renderApp } from '../../test/render';

// Giao diện L, đợt 5a (docs/viec-giao-dien-l-dot-5a.md B.2): nút tải cả mục đứng sau danh sách chủ đề.
const cay = {
    collection: { code: 'vocab', name: 'Từ vựng' },
    topic_count: 2,
    card_count: 2,
    levels: [],
    pos: [],
    groups: [
        {
            slug: 'g',
            name: 'Nhóm',
            topic_count: 2,
            card_count: 2,
            parents: [{ slug: 'p', name: 'Mục P', topics: ['a', 'b'].map((slug) => ({ slug, name: `Chủ đề ${slug}`, icon: null, card_count: 1 })) }],
        },
    ],
};
const mo = async () => {
    giaCaches();
    giaApi({ 'GET /api/v1/chu-de?bo=vocab': () => ({ json: { data: cay } }) });
    renderApp('/chu-de');
    const tai = await screen.findByRole('button', { name: 'Tải cả mục về máy' });
    const lienKet = screen.getByRole('link', { name: /Chủ đề a/ });
    return (tai.compareDocumentPosition(lienKet) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
};

afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('Cây chủ đề ở giao diện L', () => {
    it('L: danh sách chủ đề đứng trước nút tải', async () => {
        document.documentElement.dataset.skin = 'l';
        expect(await mo()).toBe(false);
    });

    it('giao diện cũ: nút tải đứng trước danh sách', async () => {
        expect(await mo()).toBe(true);
    });
});
