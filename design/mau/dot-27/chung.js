// Khung app của bản mẫu đợt 27: thanh trên (có lửa chuỗi cạnh tài khoản), thanh dưới của điện thoại, icon, vài công tắc để xem trạng thái.
(() => {
    const b = document.body;
    const muc = b.dataset.muc;
    const chuoi = b.dataset.chuoi ?? '12';
    const chua = b.dataset.homNay === 'chua';
    const q = new URLSearchParams(location.search);
    const MUC = [
        ['hom-nay', 'Hôm nay', 'sunrise', 'hom-nay.html'],
        ['lo-trinh', 'Lộ trình', 'route', 'lo-trinh.html'],
        ['chu-de', 'Chủ đề', 'library', 'chu-de.html'],
        ['ky-nang', 'Kỹ năng', 'dumbbell', 'ngu-phap.html'],
        ['tra-tu', 'Tra từ', 'search', '#'],
    ];
    const i = (t) => `<i data-i="${t}"></i>`;
    const link = (m, duoi) => `<a href="${m[3]}"${m[0] === muc ? ' aria-current="page"' : ''}>${duoi ? `<span>${i(m[2])}</span>` : i(m[2])}${m[1]}</a>`;
    const ngay = [['T2', 1], ['T3', 1], ['T4', chua ? 2 : 1], ['T5', 0], ['T6', 0], ['T7', 0], ['CN', 0]];
    b.insertAdjacentHTML(
        'afterbegin',
        `<header class="dau"><div>
            <a class="logo" href="hom-nay.html"><b>L</b>Lernbuch</a>
            <nav class="menu" aria-label="Điều hướng">${MUC.map((m) => link(m)).join('')}</nav>
            <div class="dau-phai">
                <button class="chuoi${chua ? ' chua' : ''}" aria-expanded="false" aria-label="Chuỗi ${chuoi} ngày, bấm để xem">${i('flame')}${chuoi}</button>
                <button class="tk" aria-label="Tài khoản"><b>Đ</b><span>Đạt</span>${i('chevron-down')}</button>
                <div class="phieu-chuoi" role="dialog" aria-label="Chuỗi ngày học">
                    <h2>${i('flame')}${chuoi} ngày liên tiếp</h2>
                    <ol class="tuan">${ngay.map(([t, s]) => `<li class="${s === 1 ? 'co' : s === 2 ? 'nay' : ''}"><i>${s === 1 ? i('check') : ''}</i>${t}</li>`).join('')}</ol>
                    <dl><dt>Chuỗi dài nhất</dt><dd>30 ngày</dd><dt>Đóng băng chuỗi</dt><dd>còn 1 lần</dd></dl>
                    ${chua ? `<p class="nhac">${i('flame')}Hôm nay chưa học. Ôn một thẻ là giữ được chuỗi.</p>` : ''}
                </div>
            </div>
        </div></header>`,
    );
    b.insertAdjacentHTML('beforeend', `<nav class="duoi" aria-label="Điều hướng">${MUC.map((m) => link(m, true)).join('')}</nav>`);

    document.querySelectorAll('i[data-i]').forEach((e) => {
        const net = window.ICON[e.dataset.i];
        if (net === undefined) return console.warn('thiếu icon', e.dataset.i);
        e.outerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"${e.className ? ` class="${e.className}"` : ''}>${net}</svg>`;
    });

    const nutChuoi = document.querySelector('.chuoi');
    const phieu = document.querySelector('.phieu-chuoi');
    const datChuoi = (mo) => {
        phieu.classList.toggle('mo', mo);
        nutChuoi.setAttribute('aria-expanded', String(mo));
    };
    nutChuoi.addEventListener('click', () => datChuoi(!phieu.classList.contains('mo')));
    document.addEventListener('keydown', (e) => e.key === 'Escape' && datChuoi(false));
    if (q.get('mo') === 'chuoi') datChuoi(true);

    // [data-bat="#id"]: bật tắt lớp "mo" của phần tử đích
    document.querySelectorAll('[data-bat]').forEach((n) => {
        const dich = document.querySelector(n.dataset.bat);
        const dat = (mo) => {
            dich.classList.toggle('mo', mo);
            dich.hidden = dich.dataset.an !== undefined ? !mo : dich.hidden;
            n.setAttribute('aria-expanded', String(mo));
            n.classList.toggle('bat', mo && n.classList.contains('nut-o'));
        };
        n.addEventListener('click', () => dat(n.getAttribute('aria-expanded') !== 'true'));
        if (q.get('mo') === n.dataset.bat.slice(1)) dat(true);
    });
    // Dãy chọn một
    document.querySelectorAll('.chon-doan, .chu-de-mau').forEach((d) => {
        d.addEventListener('click', (e) => {
            const n = e.target.closest('button');
            if (!n) return;
            const thuoc = n.hasAttribute('aria-checked') ? 'aria-checked' : 'aria-pressed';
            d.querySelectorAll('button').forEach((x) => x.setAttribute(thuoc, String(x === n)));
        });
    });
    document.querySelectorAll('.cong-tac').forEach((c) => c.addEventListener('click', () => c.setAttribute('aria-checked', String(c.getAttribute('aria-checked') !== 'true'))));
    if (q.get('xem')) b.dataset.xem = q.get('xem');
})();
