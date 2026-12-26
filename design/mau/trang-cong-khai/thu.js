// Bản bấm thử (xuat.mjs): làm thay phần máy chủ. Chuyển trang, tìm, mở bài; nút nào mở app hay trang khác thì nói ra thay vì hỏng.
const [loai, tieng] = location.pathname.split('/').pop().replace('.html', '').split('-');
const khongDau = (s) => s.toLowerCase().replaceAll('đ', 'd').replaceAll('ß', 'ss').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();
const chinh = document.querySelector('main');
const goc = chinh?.innerHTML;
const kho = {};
const lay = async (ten) => (kho[ten] ??= await (await fetch(ten)).json());

let hen = 0;
function bao(chu) {
    let o = document.getElementById('thu-bao');
    if (!o) {
        o = document.createElement('p');
        o.id = 'thu-bao';
        o.setAttribute('role', 'status');
        o.style.cssText = 'position:fixed;z-index:99;left:50%;bottom:16px;translate:-50% 0;margin:0;width:max-content;max-width:calc(100vw - 32px);padding:12px 18px;border-radius:12px;background:#161a25;color:#faf6f1;font:600 15px/1.4 "Wix Madefor Text",sans-serif;box-shadow:0 0 0 1px #faf6f155,0 10px 30px #0005;transition:opacity .25s';
        document.body.append(o);
    }
    o.textContent = chu;
    o.style.opacity = 1;
    clearTimeout(hen);
    hen = setTimeout(() => (o.style.opacity = 0), 3200);
}

/** Đặt phần giữa trang theo dấu # của địa chỉ: kết quả tìm, chủ đề hay một bài. */
async function dat() {
    const ma = decodeURIComponent(location.hash.slice(1));
    let html = goc;
    if (loai === 'np' && ma) html = (await lay(`tim-${tieng}.json`))[ma] ?? goc;
    if (loai === 'bai') html = (await lay(`bai-${tieng}.json`))[ma || Object.keys(await lay(`bai-${tieng}.json`))[0]] ?? '';
    if (loai === 'np' || loai === 'bai') {
        chinh.innerHTML = html;
        scrollTo(0, 0);
    }
}
addEventListener('hashchange', dat);
if (loai === 'bai' || location.hash) dat();

document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    e.preventDefault();
    if (href.startsWith('#')) return document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    const u = new URL(href, 'https://lernbuch.invalid/');
    const [, t, phan, bai] = u.pathname.match(/^\/(en|vi)(?:\/(grammatik|preise)(?:\/([\w-]+))?)?$/) ?? [];
    if (!t) return bao(/^\/(app|dang-)/.test(u.pathname) ? 'Trên web thật, chỗ này mở app Lernbuch.' : 'Trang này không có trong bản thử.');
    if (bai) location.href = `bai-${t}.html#${bai}`;
    else if (phan === 'preise') location.href = `gia-${t}.html`;
    else if (phan) location.href = `np-${t}.html${u.search ? `#${u.search.slice(1)}` : ''}`;
    else location.href = `gt-${t}.html`;
});

document.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = khongDau(new FormData(e.target).get('q') ?? '');
    if (!q) return;
    if ((await lay(`tim-${tieng}.json`))[`q=${q}`]) location.hash = `q=${q}`;
    else bao('Bản thử chỉ có sẵn các chữ tìm hay gặp, ví dụ Dativ, weil, Perfekt, passive, bị động. Web thật tìm được mọi chữ.');
});
