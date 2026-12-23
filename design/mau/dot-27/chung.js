// Khung app của bản mẫu đợt 27: thanh trên (lửa chuỗi cạnh tài khoản), thanh dưới của điện thoại, icon,
// và lớp "cảm giác": rung nhẹ, phiếu trượt từ dưới lên kéo xuống để đóng, viên nền trượt ở thanh dưới.
// Hai cách chạy: mỗi màn một file (để chụp ảnh), hoặc một trang nhiều màn <section data-man> (bản thử trên điện thoại, body có data-mot-trang).
(() => {
    const b = document.body;
    const q = new URLSearchParams(location.search);
    const motTrang = b.dataset.motTrang !== undefined;
    const chuoi = b.dataset.chuoi ?? '12';
    const chua = b.dataset.homNay === 'chua';
    const MUC = [
        ['hom-nay', 'Hôm nay', 'sunrise'],
        ['lo-trinh', 'Lộ trình', 'route'],
        ['chu-de', 'Chủ đề', 'library'],
        ['ky-nang', 'Kỹ năng', 'dumbbell'],
        ['tra-tu', 'Tra từ', 'search'],
    ];
    const FILE = { 'ky-nang': 'ngu-phap.html', 'tra-tu': '#' };
    const i = (t) => `<i data-i="${t}"></i>`;
    const duong = (m) => (motTrang ? `#${m}` : (FILE[m] ?? `${m}.html`));
    const link = (m, duoi) => `<a href="${duong(m[0])}" data-muc="${m[0]}">${duoi ? `<span>${i(m[2])}</span>` : i(m[2])}${m[1]}</a>`;
    const ngay = [['T2', 1], ['T3', 1], ['T4', chua ? 2 : 1], ['T5', 0], ['T6', 0], ['T7', 0], ['CN', 0]];

    b.insertAdjacentHTML(
        'afterbegin',
        `<header class="dau"><div>
            <a class="logo" href="${duong('hom-nay')}"><b>L</b>Lernbuch</a>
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
    b.insertAdjacentHTML('beforeend', `<nav class="duoi" aria-label="Điều hướng">${MUC.map((m) => link(m, true)).join('')}</nav><div class="man-phu"></div><p class="bao" role="status"></p>`);

    window.veIcon = (goc = document) =>
        goc.querySelectorAll('i[data-i]').forEach((e) => {
            const net = window.ICON[e.dataset.i];
            if (net === undefined) return console.warn('thiếu icon', e.dataset.i);
            e.outerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"${e.className ? ` class="${e.className}"` : ''}>${net}</svg>`;
        });
    window.veIcon();

    // Rung nhẹ: chỉ Android có (navigator.vibrate); iPhone không cho web rung nên chỉ còn phản hồi bằng hình
    const RUNG = { cham: 8, chon: 12, mo: [6, 30, 10], dung: [10, 40, 12], sai: 30 };
    window.rung = (k = 'cham') => {
        try {
            if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(RUNG[k] ?? k);
        } catch {
            /* không rung được thì thôi */
        }
    };
    const baoEl = document.querySelector('.bao');
    let henBao;
    window.bao = (chu) => {
        baoEl.textContent = chu;
        baoEl.classList.add('mo');
        clearTimeout(henBao);
        henBao = setTimeout(() => baoEl.classList.remove('mo'), 2200);
    };

    // Đánh dấu mục đang mở ở thanh trên và thanh dưới; viên nền của thanh dưới trượt theo
    const duoi = document.querySelector('.duoi');
    const datMuc = (ten) => {
        document.querySelectorAll('[data-muc]').forEach((a) => (a.dataset.muc === ten ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
        const k = MUC.findIndex((m) => m[0] === ten);
        duoi.style.setProperty('--i', String(Math.max(0, k)));
        duoi.classList.toggle('khong-muc', k < 0);
        return k;
    };

    if (motTrang) {
        const cac = [...document.querySelectorAll('[data-man]')];
        let nay = -1;
        const hien = () => {
            const ten = location.hash.slice(1) || b.dataset.macDinh;
            const man = cac.find((c) => c.dataset.man === ten);
            if (!man) return;
            window.dongPhieu?.();
            const k = datMuc(ten);
            cac.forEach((c) => (c.hidden = c !== man));
            man.classList.remove('vao-phai', 'vao-trai');
            if (nay >= 0 && k !== nay) {
                void man.offsetWidth;
                man.classList.add(k > nay ? 'vao-phai' : 'vao-trai');
                window.rung('cham');
            }
            nay = k;
            scrollTo(0, 0);
            man.dispatchEvent(new CustomEvent('hien-man'));
        };
        addEventListener('hashchange', hien);
        hien();
        document.addEventListener('click', (e) => {
            const a = e.target.closest('a[href]');
            if (!a) return;
            const h = a.getAttribute('href');
            if (h.startsWith('#') && cac.some((c) => c.dataset.man === h.slice(1))) return;
            e.preventDefault();
            window.bao('Bản thử chỉ có ba màn: Hôm nay, Lộ trình, Chủ đề');
        });
    } else {
        datMuc(b.dataset.muc);
    }

    // Phiếu chuỗi
    const nutChuoi = document.querySelector('.chuoi');
    const phieuChuoi = document.querySelector('.phieu-chuoi');
    const datChuoi = (mo) => {
        phieuChuoi.classList.toggle('mo', mo);
        nutChuoi.setAttribute('aria-expanded', String(mo));
    };
    nutChuoi.addEventListener('click', () => {
        datChuoi(!phieuChuoi.classList.contains('mo'));
        window.rung('chon');
    });
    document.addEventListener('pointerdown', (e) => !e.target.closest('.dau-phai') && datChuoi(false));
    if (q.get('mo') === 'chuoi') datChuoi(true);

    // Phiếu trượt từ dưới lên: [data-phieu="#id"] mở, [data-dong] hoặc nền mờ hoặc Esc đóng, kéo đầu phiếu xuống để đóng
    const manPhu = document.querySelector('.man-phu');
    let dangMo = null;
    let nutMo = null;
    window.moPhieu = (p, nut) => {
        if (!p || dangMo === p) return;
        window.dongPhieu();
        dangMo = p;
        nutMo = nut ?? null;
        p.classList.add('mo');
        manPhu.classList.add('mo');
        nut?.setAttribute('aria-expanded', 'true');
        window.rung('mo');
        p.tabIndex = -1;
        p.focus({ preventScroll: true });
    };
    window.dongPhieu = () => {
        if (!dangMo) return;
        dangMo.classList.remove('mo', 'keo');
        dangMo.style.translate = '';
        manPhu.classList.remove('mo');
        manPhu.style.opacity = '';
        nutMo?.setAttribute('aria-expanded', 'false');
        nutMo?.focus({ preventScroll: true });
        dangMo = nutMo = null;
    };
    document.addEventListener('click', (e) => {
        const n = e.target.closest('[data-phieu]');
        if (n) window.moPhieu(document.querySelector(n.dataset.phieu), n);
        else if (e.target.closest('[data-dong]') || e.target === manPhu) window.dongPhieu();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        datChuoi(false);
        window.dongPhieu();
    });
    let keo = null;
    document.addEventListener('pointerdown', (e) => {
        const d = e.target.closest('.phieu-dau');
        if (!d || !dangMo || e.target.closest('button') || innerWidth >= 900) return;
        keo = { y: e.clientY, t: e.timeStamp, dy: 0 };
        dangMo.classList.add('keo');
        d.setPointerCapture(e.pointerId);
    });
    document.addEventListener('pointermove', (e) => {
        if (!keo || !dangMo) return;
        keo.dy = Math.max(0, e.clientY - keo.y);
        dangMo.style.translate = `0 ${keo.dy}px`;
        manPhu.style.opacity = String(1 - Math.min(1, keo.dy / 420));
    });
    const tha = (e) => {
        if (!keo || !dangMo) return (keo = null);
        const nhanh = keo.dy / Math.max(1, e.timeStamp - keo.t) > 0.6;
        const xa = keo.dy > 110;
        dangMo.classList.remove('keo');
        dangMo.style.translate = '';
        manPhu.style.opacity = '';
        keo = null;
        if (xa || (nhanh && e.type === 'pointerup')) window.dongPhieu();
    };
    document.addEventListener('pointerup', tha);
    document.addEventListener('pointercancel', tha);
    if (q.get('mo') && q.get('mo') !== 'chuoi') window.moPhieu(document.getElementById(q.get('mo')), document.querySelector(`[data-phieu="#${q.get('mo')}"]`));

    // [data-bat="#id"]: bật tắt một khối tại chỗ (khung ghi âm, menu ba chấm)
    document.querySelectorAll('[data-bat]').forEach((n) => {
        const dich = document.querySelector(n.dataset.bat);
        const dat = (mo) => {
            dich.classList.toggle('mo', mo);
            if (dich.dataset.an !== undefined) dich.hidden = !mo;
            n.setAttribute('aria-expanded', String(mo));
            n.classList.toggle('bat', mo && n.classList.contains('nut-o'));
        };
        n.addEventListener('click', () => dat(n.getAttribute('aria-expanded') !== 'true'));
        if (q.get('mo') === n.dataset.bat.slice(1)) dat(true);
    });

    // Dãy chọn một (ô chọn, mốc tốc độ, trình độ…): đổi là rung nhẹ; trong phiếu thì ghi tên vừa chọn lên nút đã mở phiếu rồi đóng
    document.addEventListener('click', (e) => {
        const n = e.target.closest('.chon-doan button, .chu-de-mau button, .luoi-cap button, .hang-chon[role="radio"]');
        if (!n || n.disabled) return;
        const nhom = n.closest('.phieu-than') ?? n.parentElement;
        const thuoc = n.hasAttribute('aria-pressed') ? 'aria-pressed' : 'aria-checked';
        nhom.querySelectorAll(`[${thuoc}]`).forEach((x) => x.setAttribute(thuoc, String(x === n)));
        window.rung('chon');
        const ten = n.dataset.ten;
        if (ten && nutMo) {
            const chu = nutMo.querySelector('[data-chu]');
            if (chu) chu.textContent = ten;
            setTimeout(window.dongPhieu, 160);
        }
    });
    document.addEventListener('click', (e) => {
        const c = e.target.closest('.cong-tac');
        if (c) {
            c.setAttribute('aria-checked', String(c.getAttribute('aria-checked') !== 'true'));
            window.rung('chon');
        }
        const s = e.target.closest('[data-sao]');
        if (s) {
            const bat = s.getAttribute('aria-pressed') !== 'true';
            s.setAttribute('aria-pressed', String(bat));
            const hinh = s.querySelector('svg');
            hinh.classList.remove('nay-len');
            void hinh.getBoundingClientRect();
            if (bat) hinh.classList.add('nay-len');
            window.rung(bat ? 'dung' : 'cham');
        }
    });
    if (q.get('xem')) b.dataset.xem = q.get('xem');
})();
