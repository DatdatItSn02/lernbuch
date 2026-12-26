import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { giaGiongDoc } from './phien';
import { ghiLoi } from './thi';

// Giọng Lernbuch (docs/viec-giong-lernbuch.md) trong trình duyệt thật, ở vai khách trên điện thoại như web thật: web đã bật bộ giọng thì
// bấm nghe là phát đúng file có tên tính từ chữ, không dùng giọng của máy; chữ không có file thì đọc bằng giọng của máy và không hỏi lại;
// hội thoại mỗi người một giọng. Máy chủ của test không bật bộ giọng (các test khác thử đường cũ), nên ở đây chèn thẻ meta vào trang và
// trả file lặng 0,3 giây.

const diaChi = (chu: string, giong = 'st3-f4') => {
    const ma = createHash('sha1').update(`${giong}|normal|${chu}`).digest('hex');
    return `/audio/${giong}/${ma.slice(0, 2)}/${ma}.mp3`;
};

/** 12 khung MPEG 24 kHz, 48 kbps, một kênh, không có tiếng: trình duyệt phát được và báo hết sau 0,3 giây. */
const FILE_LANG = Buffer.concat(Array.from({ length: 12 }, () => Buffer.concat([Buffer.from([0xff, 0xf3, 0x64, 0xc0]), Buffer.alloc(140)])));

/** Bật bộ giọng cho trang này. Trả danh sách file trang đã hỏi máy chủ. */
async function batBoGiong(page: Page, coFile: (duongDan: string) => boolean = () => true): Promise<string[]> {
    const hoi: string[] = [];
    await page.addInitScript(() => {
        const daPhat: { url: string; tocDo: number }[] = [];
        const phat = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function () {
            daPhat.push({ url: new URL(this.src).pathname, tocDo: this.playbackRate });
            return phat.call(this);
        };
        Object.defineProperty(window, '__daPhat', { value: daPhat });
    });
    await page.route(
        (u) => u.pathname.startsWith('/app/'),
        async (r) => {
            if (r.request().resourceType() !== 'document') return r.fallback();
            const tra = await r.fetch();
            const trang = await tra.text();
            expect(trang).not.toContain('name="giong-doc"');
            await r.fulfill({ response: tra, body: trang.replace('<link rel="manifest"', '<meta name="giong-doc" content="/audio"><link rel="manifest"') });
        },
    );
    await page.route('**/audio/st3-*/**', (r) => {
        const duongDan = new URL(r.request().url()).pathname;
        hoi.push(duongDan);
        return coFile(duongDan) ? r.fulfill({ status: 200, contentType: 'audio/mpeg', body: FILE_LANG }) : r.fulfill({ status: 404 });
    });
    return hoi;
}

const daPhat = (page: Page) => page.evaluate(() => (window as unknown as { __daPhat: { url: string; tocDo: number }[] }).__daPhat);
const daDoc = (page: Page) => page.evaluate(() => (window as unknown as { __daDoc: { text: string }[] }).__daDoc.map((x) => x.text));

async function moThe(page: Page) {
    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await page.getByRole('link', { name: 'das Brötchen', exact: true }).click();
    await expect(page.locator('h1')).toHaveText('das Brötchen');
    return page.locator('[data-dau-the]').getByRole('button', { name: 'Nghe', exact: true });
}

test('thẻ từ: bấm nghe phát file tính từ chữ, nghe chậm 0,75, câu ví dụ có file riêng; không dùng giọng của máy', async ({ page }) => {
    const loi = ghiLoi(page);
    await giaGiongDoc(page);
    await batBoGiong(page);
    const nut = await moThe(page);

    await nut.click();
    await expect.poll(() => daPhat(page)).toEqual([{ url: diaChi('das Brötchen'), tocDo: 1 }]);
    // Phát hết thì nút trở lại bình thường, không báo lỗi
    await expect(nut).toHaveAttribute('aria-busy', 'false');
    await page.locator('[data-dau-the]').getByRole('button', { name: 'Nghe chậm', exact: true }).click();
    await expect.poll(async () => (await daPhat(page)).at(-1)).toEqual({ url: diaChi('das Brötchen'), tocDo: 0.75 });
    await page.getByRole('button', { name: 'Nghe câu ví dụ' }).first().click();
    await expect.poll(async () => (await daPhat(page)).at(-1)).toEqual({ url: diaChi('Ich möchte zwei Brötchen, bitte.'), tocDo: 1 });

    expect(await daDoc(page)).toEqual([]);
    expect(loi).toEqual([]);
});

test('chữ không có file: đọc bằng giọng của máy, bấm lần nữa không hỏi lại máy chủ', async ({ page }) => {
    await giaGiongDoc(page);
    const hoi = await batBoGiong(page, () => false);
    const nut = await moThe(page);

    await nut.click();
    await expect.poll(() => daDoc(page)).toEqual(['das Brötchen']);
    await nut.click();
    await expect.poll(() => daDoc(page)).toEqual(['das Brötchen', 'das Brötchen']);
    expect(hoi).toEqual([diaChi('das Brötchen')]);
});

test('hội thoại: người nữ giọng F4, người nam giọng M4, câu nào cũng phát file', async ({ page }) => {
    const loi = ghiLoi(page);
    await giaGiongDoc(page);
    const hoi = await batBoGiong(page);
    // Khoá học mẫu chỉ có một câu thoại của Ana: thêm hai câu để có người thứ hai
    await page.route('**/api/v1/khoa-hoc/K01/S01', async (r) => {
        const tra = await r.fetch();
        const json = (await tra.json()) as { data: { blocks: { clip?: { lines?: { speaker: string; text: string }[] } | null }[] } };
        const khoi = json.data.blocks.find((k) => (k.clip?.lines?.length ?? 0) > 0);
        expect(khoi?.clip?.lines?.map((c) => c.text)).toEqual(['Hallo!']);
        khoi?.clip?.lines?.push({ speaker: 'Tom', text: 'Hallo, Ana!' }, { speaker: 'Ana', text: 'Wie geht es dir?' });
        await r.fulfill({ response: tra, json });
    });
    await page.goto('/app/khoa-hoc/K01/S01');
    await page.getByRole('button', { name: 'Nghe lời thoại' }).click();

    const mong = [diaChi('Hallo!'), diaChi('Hallo, Ana!', 'st3-m4'), diaChi('Wie geht es dir?')];
    await expect.poll(async () => (await daPhat(page)).map((x) => x.url)).toEqual(mong);
    // Đọc xong cả bài thì nút trở lại, và không câu nào phải đọc bằng giọng của máy
    await expect(page.getByRole('button', { name: 'Nghe lời thoại' })).toHaveAttribute('aria-pressed', 'false');
    // Câu kế được tải trước nên thứ tự hỏi không theo thứ tự đọc; không hỏi file nào khác
    expect(new Set(hoi)).toEqual(new Set(mong));
    expect(await daDoc(page)).toEqual([]);
    expect(loi).toEqual([]);
});
