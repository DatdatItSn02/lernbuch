// Bản mẫu bấm được của chế độ thi (đề thi thử đợt 26). Một trang, nhiều màn; dữ liệu là đề tự soạn goethe-a1-01 (de.js).
// Thứ tự màn: bìa → đầu phần thi → làm từng Teil → nộp phần thi → … → tự chấm Viết, Nói → kết quả → xem lại.
// Khác app thật: không gọi máy chủ; bài nghe đọc bằng giọng của máy nếu có, không thì chạy mô phỏng; ghi âm, chữ app nghe được và
// điểm AI là mô phỏng. ?ai=0: nhánh tài khoản chưa bật AI (Viết, Nói tự chấm theo bài mẫu).
(() => {
    const DE = window.DE;
    const app = document.getElementById('app');
    const q = new URLSearchParams(location.search);
    const KHOA = 'lb-mau-thi-1';
    const KN = { listen: ['headphones', 'Nghe'], read: ['book-open', 'Đọc'], write: ['pencil-line', 'Viết'], speak: ['mic', 'Nói'] };
    const NGON_NGU = ['Sai nhiều, khó hiểu', 'Có lỗi, vẫn hiểu', 'Gần như đúng'];
    const i = (t) => `<i data-i="${t}"></i>`;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
    const phutGiay = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const soTu = (s) => (s.trim().match(/\S+/g) ?? []).length;
    const chuan = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
    // Ảnh bìa có sẵn của app (public/anh/bia); dong_goi.py đổi đường dẫn này thành thư mục anh/ đi kèm
    const DUONG_ANH = '../../../public/anh/bia/';
    const ANH_KN = { listen: 'lt-nghe', read: 'lt-doc', write: 'lt-viet', speak: 'lt-noi' };
    const anh = (ten) => `<img src="${DUONG_ANH}${ten}-600.jpg" alt="" decoding="async">`;
    const CO_AI = q.get('ai') !== '0';
    // Cảnh dựng sẵn để chụp ảnh thì đứng yên (không tự chạy bước chấm)
    const DUNG_YEN = q.has('canh');

    const macDinh = () => ({ man: 'bia', mo: 0, pi: 0, tl: {}, nghe: {}, han: {}, nop: [], tc: {}, ci: 0, ghi: {}, chu: {}, song: {}, daAi: 0, loa: null, ngan: true, xem: false, roi: 0 });
    let S = macDinh();
    const luu = () => {
        try {
            localStorage.setItem(KHOA, JSON.stringify(S));
        } catch {
            /* không lưu được thì thôi: bản mẫu vẫn chạy */
        }
    };
    const moDun = () => DE.mo_dun[S.mo];
    const P = () => DE.phan[S.pi];
    const cacTuCham = () => DE.phan.map((p, k) => k).filter((k) => DE.phan[k].kn === 'speak' || DE.phan[k].kieu === 'free');
    const chu = (pi, so) => {
        const p = DE.phan[pi];
        const c = p.cau.find((x) => x.so === so);
        const k = c.o.indexOf(S.tl[pi]?.[so]);
        return k < 0 ? '' : kyHieu(c, k);
    };
    // Lựa chọn có mã sẵn ("Anzeige A" … "Anzeige J"): ô chỉ in chữ cái; lựa chọn lẻ ("Keine Anzeige passt.") in số 0
    const coMa = (c) => c.o.length > 4 && c.o.filter((o) => /^\S+ [A-Z]$/.test(o)).length >= c.o.length - 1;
    const kyHieu = (c, k) => (c.o[0] === 'Richtig' ? 'RF'[k] : coMa(c) ? (/^\S+ ([A-Z])$/.exec(c.o[k])?.[1] ?? '0') : 'abcdefghijkl'[k]);

    /* ---------- Chấm ---------- */
    const dungO = (o, v) => [o.key, ...(o.accept ?? [])].some((d) => chuan(d) === chuan(v ?? ''));
    function diemPhan(pi) {
        const p = DE.phan[pi];
        const tl = S.tl[pi] ?? {};
        if (p.cau) return { diem: p.cau.filter((c) => tl[c.so] === c.dung).length, max: p.diem };
        if (p.kieu === 'form') return { diem: p.o.filter((o) => dungO(o, tl[o.id])).length, max: p.diem };
        const tc = S.tc[pi];
        if (!tc) return { diem: CO_AI ? diemAi(pi) : 0, max: p.diem };
        const n = p.y.length;
        const k = tc.y.filter(Boolean).length;
        return { diem: Math.floor((2 * p.diem * k * (4 + 3 * tc.nn) + 10 * n) / (20 * n)), max: p.diem };
    }
    // Kết quả AI mô phỏng cho bản mẫu: tỉ lệ điểm, bốn mức, một câu cần sửa
    const AI = {
        s2: { ti: 0.8, muc: [['Đủ ý', 90], ['Từ vựng', 75], ['Ngữ pháp', 70]], sua: 'Thiếu „bei Ihnen“: ich möchte bei Ihnen Volleyball spielen.' },
        p1: { ti: 0.67, muc: [['Phát âm', 78], ['Trôi chảy', 72], ['Từ vựng', 85], ['Ngữ pháp', 80]], sua: 'Bạn chưa nói ý „Sprachen“.' },
        p2: { ti: 0.83, muc: [['Phát âm', 81], ['Trôi chảy', 76], ['Từ vựng', 88], ['Ngữ pháp', 84]], sua: 'Câu hỏi có động từ đứng đầu: Gehen Sie oft ins Restaurant?' },
        p3: { ti: 0.67, muc: [['Phát âm', 74], ['Trôi chảy', 70], ['Từ vựng', 80], ['Ngữ pháp', 72]], sua: 'Lời nhờ lịch sự: Können Sie bitte das Fenster öffnen?' },
    };
    const coBai = (pi) => (DE.phan[pi].kn === 'write' ? soTu(S.tl[pi]?.text ?? '') > 0 : !!S.chu[pi]);
    const diemAi = (pi) => (coBai(pi) ? Math.round(DE.phan[pi].diem * AI[DE.phan[pi].ma].ti) : 0);
    const daNoi = (pi) => (CO_AI ? !!S.chu[pi] : !!S.ghi[pi]);
    function tongKet() {
        const theo = DE.mo_dun.map((m) => m.phan.reduce((a, pi) => ({ diem: a.diem + diemPhan(pi).diem, max: a.max + diemPhan(pi).max }), { diem: 0, max: 0 }));
        const tho = theo.reduce((a, m) => a + m.diem, 0);
        const diem = Math.min(DE.thang.scaled_max, Math.round(tho * DE.thang.factor));
        return { theo, diem, dat: diem >= DE.thang.pass_points };
    }
    function chuaLam(mo) {
        const ra = [];
        for (const pi of DE.mo_dun[mo].phan) {
            const p = DE.phan[pi];
            const tl = S.tl[pi] ?? {};
            if (p.cau) ra.push(...p.cau.filter((c) => !tl[c.so]).map((c) => c.so));
            else if (p.kieu === 'form' ? p.o.some((o) => !(tl[o.id] ?? '').trim()) : p.kn === 'write' ? soTu(tl.text ?? '') === 0 : !S.ghi[pi]) ra.push(p.teil);
        }
        return ra;
    }
    const daLam = (mo) => {
        const tong = DE.mo_dun[mo].phan.reduce((a, pi) => a + (DE.phan[pi].cau?.length ?? 1), 0);
        const thieu = DE.mo_dun[mo].phan.reduce((a, pi) => {
            const p = DE.phan[pi];
            const tl = S.tl[pi] ?? {};
            if (p.cau) return a + p.cau.filter((c) => !tl[c.so]).length;
            return a + ((p.kieu === 'form' ? p.o.some((o) => !(tl[o.id] ?? '').trim()) : p.kn === 'write' ? soTu(tl.text ?? '') === 0 : !S.ghi[pi]) ? 1 : 0);
        }, 0);
        return `${tong - thieu}/${tong}`;
    };

    /* ---------- Giọng đọc (thật nếu máy có giọng Đức, không thì mô phỏng thời gian) ---------- */
    let giong = null;
    let moPhong = !('speechSynthesis' in window);
    const timGiong = () => {
        try {
            giong = speechSynthesis.getVoices().find((v) => /^de(-|_|$)/i.test(v.lang)) ?? null;
        } catch {
            moPhong = true;
        }
    };
    if (!moPhong) {
        timGiong();
        speechSynthesis.addEventListener?.('voiceschanged', timGiong);
    }
    let lenh = null;
    const dungDoc = () => {
        if (!lenh) return;
        lenh.huy = true;
        lenh.dung?.();
        lenh = null;
    };
    const doc = (cau, l) =>
        new Promise((xong) => {
            if (l.huy) return xong(false);
            let hen;
            const gia = () => {
                hen = setTimeout(() => xong(true), Math.max(900, cau.length * 55));
                l.dung = () => {
                    clearTimeout(hen);
                    xong(false);
                };
            };
            if (moPhong || !giong) return gia();
            try {
                const u = new SpeechSynthesisUtterance(cau);
                let bat = false;
                u.lang = 'de-DE';
                u.voice = giong;
                u.onstart = () => (bat = true);
                u.onend = u.onerror = () => {
                    clearTimeout(hen);
                    xong(true);
                };
                speechSynthesis.speak(u);
                hen = setTimeout(() => {
                    if (bat) return;
                    moPhong = true;
                    u.onend = u.onerror = null;
                    speechSynthesis.cancel();
                    gia();
                }, 1500);
                l.dung = () => {
                    u.onend = u.onerror = null;
                    speechSynthesis.cancel();
                    clearTimeout(hen);
                    xong(false);
                };
            } catch {
                moPhong = true;
                gia();
            }
        });
    const nghi = (ms, l) =>
        new Promise((xong) => {
            const hen = setTimeout(() => xong(), ms);
            l.dung = () => {
                clearTimeout(hen);
                xong();
            };
        });
    async function phatNghe(pi) {
        const p = DE.phan[pi];
        const st = (S.nghe[pi] ??= { tt: 'cho', i: 0, l: 1 });
        const l = (lenh = { huy: false });
        st.tt = 'dang';
        for (; st.i < p.doan.length; st.i++, st.l = 1) {
            for (; st.l <= p.lan; st.l++) {
                veMay();
                luu();
                if (st.l === 1) await doc(`Nummer ${p.doan[st.i].so}.`, l);
                for (const [, cau] of p.doan[st.i].loi) {
                    if (l.huy) return;
                    await doc(cau, l);
                }
                if (l.huy) return;
                veMay(true);
                await nghi(st.l < p.lan ? 1200 : 2600, l);
                if (l.huy) return;
            }
        }
        st.tt = 'xong';
        lenh = null;
        luu();
        veMay();
        veChan();
    }

    /* ---------- Mảnh dùng chung ---------- */
    const dai = (ten, phu, coDongHo) => `
        <header class="dai"><div class="dai-hang">
            <button data-v="thoat" aria-label="Rời phòng thi">${i('x')}</button>
            <p class="dai-ten" lang="de">${ten}${phu ? ` <span>· ${phu}</span>` : ''}</p>
            ${coDongHo ? `<p class="dh so${S.han[S.mo] <= 300 ? ' gap' : ''}" id="dh" role="timer" aria-label="Thời gian còn lại">${i(S.han[S.mo] <= 300 ? 'triangle-alert' : 'clock')}<span>${phutGiay(S.han[S.mo])}</span></p>` : ''}
        </div>
        <div class="ray" aria-hidden="true">${DE.mo_dun.map((m, k) => `<i style="flex:${m.phut}" class="${S.nop.includes(k) ? 'xong' : k === S.mo && S.man !== 'cham' ? 'nay' : ''}"></i>`).join('')}</div></header>`;
    const HUONG_DAN = (p) => {
        const rf = p.cau[0].o[0] === 'Richtig';
        if (p.kn === 'listen') return `${rf ? 'Richtig oder falsch? Kreuzen Sie an.' : 'Was ist richtig? Kreuzen Sie an: a, b oder c.'} Sie hören jeden Text ${p.lan === 2 ? 'zweimal' : 'einmal'}.`;
        if (rf) return 'Lesen Sie die Texte und die Aufgaben. Kreuzen Sie an: richtig oder falsch.';
        return 'Lesen Sie die Aufgaben und die Anzeigen. Welche Anzeige passt? Kreuzen Sie an.';
    };
    const cauHoi = (pi, c) => `
        <li class="cau" id="c-${c.so}">
            <p class="cau-q"><b>${c.so}</b><span lang="de">${esc(c.q)}</span></p>
            <div class="lua${c.o[0] === 'Richtig' ? ' hai' : coMa(c) ? ' ma' : c.o.length > 4 ? ' hai' : ''}" role="radiogroup" aria-label="Aufgabe ${c.so}">
                ${c.o.map((o, k) => `<button class="o${coMa(c) && kyHieu(c, k) !== '0' ? ' gon' : ''}" role="radio" aria-checked="${S.tl[pi]?.[c.so] === o}" data-v="chon" data-so="${c.so}" data-o="${k}"${coMa(c) ? ` aria-label="${esc(o)}"` : ''}><i>${kyHieu(c, k)}</i><span lang="de">${esc(o)}</span></button>`).join('')}
            </div>
        </li>`;
    const dauTeil = (p) => `<header><h2 tabindex="-1" lang="de">${p.teil}</h2><p lang="de">${esc(p.ten)}</p></header>`;

    /* ---------- 1. Bìa ---------- */
    function veBia() {
        const xong = !!S.daCham;
        const do_ = !xong && (S.nop.length > 0 || Object.keys(S.tl).length > 0 || Object.keys(S.han).length > 0);
        const k = xong ? tongKet() : null;
        const [ten, so] = DE.ten.split(' · ');
        const loa =
            S.loa === 'tot'
                ? `<p class="tot">${i('check')}Loa nghe được</p>`
                : S.loa === 'gia'
                  ? '<p>Máy này chưa có giọng đọc tiếng Đức. Bản thử sẽ chạy mô phỏng.</p>'
                  : S.loa === 'dang'
                    ? '<p>Đang đọc câu thử…</p>'
                    : '<p class="phu">Nghe một câu để chỉnh âm lượng.</p>';
        return `<main class="bia">
            <div class="bia-anh">${anh('lt-de')}<a class="nut-anh" href="#" data-v="ngoai" aria-label="Về danh sách đề thi thử">${i('chevron-left')}</a></div>
            <h1 lang="de" tabindex="-1">${esc(ten)}</h1>
            <p class="bia-so" lang="de">${esc(so)}</p>
            <div class="dai-gio" aria-hidden="true">${DE.mo_dun.map((m) => `<i style="flex:${m.phut}"></i>`).join('')}</div>
            <ol class="chang">${DE.mo_dun.map((m) => `<li>${anh(ANH_KN[m.kn])}<p><b lang="de">${m.ten}</b><span>${KN[m.kn][1]}</span></p><em class="so">${m.phut} phút</em></li>`).join('')}</ol>
            <p class="tong"><span>Cả đề ${DE.phut} phút</span><span>Đạt từ ${DE.thang.pass_points}/${DE.thang.scaled_max} điểm</span></p>
            ${do_ ? `<p class="dang-do">${i('timer')}Bạn đang làm dở: ${S.nop.length < DE.mo_dun.length ? `phần ${KN[DE.mo_dun[S.mo].kn][1]}` : 'chờ tự chấm'}.</p>` : ''}
            ${xong ? `<button class="lan-truoc" data-v="xem-kq"><span>Lần gần nhất</span><b class="so">${k.diem}/${DE.thang.scaled_max}</b><em class="${k.dat ? 'dat' : 'rot'}">${i(k.dat ? 'check' : 'x')}${k.dat ? 'Đạt' : 'Chưa đạt'}</em>${i('chevron-right')}</button>` : ''}
            <ul class="luat">
                <li>${i('headphones')}<p>Bài nghe tự phát. Không dừng, không nghe lại.</p></li>
                <li>${i('eye-off')}<p>Không tra từ. Nộp xong mới biết điểm.</p></li>
                <li>${i('clock')}<p>Hết giờ phần nào, phần đó tự nộp.</p></li>
            </ul>
            <div class="thu-loa"><button class="nut vien" data-v="thu-loa">${i('volume-2')}Thử loa</button>${loa}</div>
            <p class="ghi-chu">Đề do Lernbuch tự soạn theo định dạng Start Deutsch 1. <span lang="de">Das ist keine offizielle Prüfung.</span></p>
            <p class="ban-thu">Bản thử để duyệt giao diện: bài nghe đọc bằng giọng của máy nếu có, ghi âm, chữ app nghe được và điểm AI là mô phỏng, không gửi gì lên máy chủ.</p>
            <div class="xem-nhanh" role="group" aria-label="Xem nhanh một màn của bản thử"><button class="nut vien" data-v="nhay" data-c="noi">Tới phần Nói</button><button class="nut vien" data-v="nhay" data-c="dang-cham">AI chấm</button><button class="nut vien" data-v="nhay" data-c="kq">Kết quả</button></div>
            <div class="bia-chan">
                <button class="nut chinh rong" data-v="${do_ ? 'lam-tiep' : 'bat-dau'}">${do_ ? 'Làm tiếp' : xong ? 'Làm lại đề' : 'Bắt đầu thi'}${i('arrow-right')}</button>
                ${do_ ? '<button class="lien" data-v="lam-lai">Bỏ bài này, làm lại từ đầu</button>' : ''}
            </div>
        </main>`;
    }

    /* ---------- 2. Đầu mỗi phần thi ---------- */
    function veVao() {
        const m = moDun();
        const truoc = S.mo > 0 ? DE.mo_dun[S.mo - 1] : null;
        return `<div class="phong${S.vuaVao ? ' vua-vao' : ''}">${dai(m.ten, '', false)}
            <main class="tam"><section class="doi co-anh">
                <div class="vao-anh">${anh(ANH_KN[m.kn])}</div>
                ${truoc ? `<p class="da-nop">${i('check')}Đã nộp phần ${KN[truoc.kn][1]}</p>` : ''}
                <h1 lang="de" tabindex="-1">${m.ten}</h1>
                <p>${KN[m.kn][1]} · ${m.phut} phút</p>
                <ol class="ds-teil">${m.phan.map((pi) => {
                    const p = DE.phan[pi];
                    return `<li><b lang="de">${p.teil}</b><span lang="de">${esc(p.ten)}</span>${p.lan ? `<em>nghe ${p.lan} lần</em>` : p.giay ? `<em>nói ${p.giay} giây</em>` : p.so_tu ? `<em>khoảng ${p.so_tu} từ</em>` : ''}</li>`;
                }).join('')}</ol>
                <button class="nut chinh rong" data-v="vao-phan">Bắt đầu phần ${KN[m.kn][1]}${i('arrow-right')}</button>
            </section></main></div>`;
    }

    /* ---------- 3. Làm bài ---------- */
    function may() {
        const p = P();
        const st = S.nghe[S.pi] ?? { tt: 'cho', i: 0, l: 1 };
        const vach = `<div class="vach" aria-hidden="true">${p.doan.map((d, k) => `<i class="${st.tt === 'xong' || k < st.i ? 'xong' : st.tt === 'dang' && k === st.i ? 'nay' : ''}"></i>`).join('')}</div>`;
        if (st.tt === 'xong') return `<p class="xong-nghe">${i('check')}Đã phát xong ${p.teil}</p><span></span>${vach}`;
        if (st.tt === 'dang' && lenh)
            return `<div><b lang="de">Nummer ${p.doan[st.i].so}</b><p>${p.lan > 1 ? `Lần ${st.l} trên ${p.lan}` : 'Chỉ nghe một lần'}</p></div>
                <div class="song${st.nghi ? ' nghi' : ''}" role="img" aria-label="Đang phát"><i></i><i></i><i></i><i></i><i></i></div>${vach}
                <button class="bo-qua" data-v="bo-qua">Bỏ qua đoạn nghe (chỉ có ở bản thử)</button>`;
        const tiep = st.i > 0 || st.l > 1;
        return `<div><b>${tiep ? `Dừng ở Nummer ${p.doan[st.i].so}` : `${p.doan.length} đoạn`}</b><p>${p.lan > 1 ? 'Mỗi đoạn nghe hai lần' : 'Mỗi đoạn chỉ nghe một lần'}</p></div>
            <button class="nut chinh" data-v="nghe">${i('play')}${tiep ? 'Nghe tiếp' : 'Nghe'}</button>${vach}`;
    }
    function veMay(nghiGiua = false) {
        const e = document.getElementById('may');
        if (!e || S.man !== 'lam' || P().kn !== 'listen') return;
        const st = S.nghe[S.pi];
        if (st) st.nghi = nghiGiua;
        e.innerHTML = may();
        veIcon(e);
        document.querySelectorAll('.cau').forEach((c) => c.classList.toggle('dang-nghe', st?.tt === 'dang' && !!lenh && c.id === `c-${P().doan[st.i]?.so}`));
    }
    const noiDung = (p) => {
        const tl = S.tl[S.pi] ?? {};
        if (p.kn === 'listen') return `${dauTeil(p)}<p class="huong-dan" lang="de">${HUONG_DAN(p)}</p><ol class="ds-cau">${p.cau.map((c) => cauHoi(S.pi, c)).join('')}</ol>`;
        if (p.kn === 'read')
            return `${dauTeil(p)}<p class="huong-dan" lang="de">${HUONG_DAN(p)}</p>
                ${p.khoi.map((k) => `<section class="khoi${p.ma === 'l2' ? ' doi' : ''}"><h3 lang="de">${esc(k.dau)}</h3><div lang="de">${k.chu.map((c) => `<p>${esc(c)}</p>`).join('')}</div></section>`).join('')}`;
        const de = `<div class="de-bai" lang="de">${p.de.split('\n\n').map((d) => `<p>${esc(d)}</p>`).join('')}</div>`;
        if (p.kieu === 'form')
            return `${dauTeil(p)}${de}<section class="bieu-mau"><h3 lang="de">Formular</h3>
                ${p.o.map((o) => `<label><span lang="de">${esc(o.label)}</span><input data-o="${o.id}" value="${esc(tl[o.id] ?? '')}" autocomplete="off" autocapitalize="off" spellcheck="false" lang="de"></label>`).join('')}</section>`;
        if (p.kn === 'write')
            return `${dauTeil(p)}${de}<ul class="y-chinh" lang="de">${p.y.map((y) => `<li>${esc(y)}</li>`).join('')}</ul>
                <div class="o-viet"><textarea id="bai" aria-label="Bài viết của bạn" autocomplete="off" autocapitalize="sentences" spellcheck="false" lang="de">${esc(tl.text ?? '')}</textarea>
                <footer><span class="so" id="dem">${soTu(tl.text ?? '')} từ · cần khoảng ${p.so_tu}</span>${['ä', 'ö', 'ü', 'ß'].map((k) => `<button class="phim" data-v="phim" data-k="${k}" lang="de" aria-label="Gõ ${k}">${k}</button>`).join('')}</footer></div>`;
        return `${dauTeil(p)}${de}<ul class="the-noi" lang="de">${p.y.map((y) => `<li>${esc(y)}</li>`).join('')}</ul><div class="thu" id="thu">${thu()}</div>`;
    };
    let dangGhi = null;
    const SO_COT = 44;
    const cotSong = (muc, lop = '') => `<div class="song-dai${lop}" aria-hidden="true">${muc.map((m) => `<i style="height:${Math.max(7, Math.round(m * 100))}%"></i>`).join('')}</div>`;
    // Gom dãy mức âm về đúng số cột, lấy mức cao nhất của mỗi khoảng (như gomSong của app)
    const gomSong = (muc) =>
        muc.length === 0
            ? Array(SO_COT).fill(0)
            : Array.from({ length: SO_COT }, (_, k) => {
                  const a = Math.floor((k * muc.length) / SO_COT);
                  return Math.max(...muc.slice(a, Math.max(a + 1, Math.floor(((k + 1) * muc.length) / SO_COT))));
              });
    // Mức âm mô phỏng (mười lần mỗi giây): từng câu có lên xuống, giữa hai câu là quãng lặng. Cùng t thì cùng mức, để ảnh chụp không đổi.
    const ngau = (k) => ((Math.sin(k * 127.1) * 43758.5453) % 1 + 1) % 1;
    const mucGia = (t) => (t % 34 > 27 ? 0.03 + 0.05 * ngau(t) : Math.min(1, 0.22 + 0.62 * Math.abs(Math.sin(t * 0.83)) * (0.5 + 0.5 * ngau(t))));
    const songGia = (giay) => gomSong(Array.from({ length: giay * 10 }, (_, k) => mucGia(k + 1)));
    const cauMau = (p) => p.mau.split(/(?<=[.!?])\s+/);
    // Cứ khoảng 3,4 giây app nhận xong một câu (app thật: mỗi quãng lặng gửi một đoạn lên máy chủ nhận chữ)
    const cauNgheDuoc = (p, t) => cauMau(p).slice(0, Math.floor(t / 34));
    const ngheDuoc = (ds, o) =>
        `<div class="nghe-duoc" id="nghe-duoc"${o === 'ghi' ? ' aria-live="polite"' : ''}><h3>App nghe được</h3>${
            ds.length
                ? `<p class="nghe-chu" lang="de">${ds.map((c, k) => `<span${o === 'ghi' && k === ds.length - 1 ? ' class="moi"' : ''}>${esc(c)}</span>`).join(' ')}${o === 'ghi' ? '<i class="con-tro"></i>' : ''}</p>`
                : `<p class="cho">${o === 'ghi' ? 'Đang nghe…' : 'Chưa nghe được chữ nào. Kiểm tra micro rồi ghi lại.'}</p>`
        }</div>`;
    // Chữ dài hơn ô thì cuộn tới dòng mới nhất và làm mờ mép trên
    const cuonChu = () =>
        document.querySelectorAll('.ghi[data-o="ghi"] .nghe-chu').forEach((e) => {
            e.scrollTop = e.scrollHeight;
            e.classList.toggle('tran', e.scrollHeight > e.clientHeight + 1);
        });
    const hienKhoiGhi = (em = false) => document.getElementById('thu')?.scrollIntoView({ block: 'end', behavior: em && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
    function thu() {
        const p = P();
        const toiDa = `<span> / ${phutGiay(p.giay)}</span>`;
        if (dangGhi)
            return `<div class="ghi" data-o="ghi">
                <div class="ghi-dau"><p class="giay-dem so" id="dem-ghi" role="timer">${phutGiay(p.giay - dangGhi.con)}${toiDa}</p><p class="dang-ghi" role="status"><i></i>Đang ghi</p></div>
                ${cotSong([...Array(Math.max(0, SO_COT - dangGhi.muc.length)).fill(0), ...dangGhi.muc.slice(-SO_COT)])}
                <button class="nut sang rong" data-v="dung-ghi">${i('square')}Dừng</button>
                ${CO_AI ? ngheDuoc(dangGhi.chu, 'ghi') : ''}</div>`;
        if (S.ghi[S.pi]) {
            const chu = S.chu[S.pi] ?? '';
            return `<div class="ghi" data-o="xong">
                <div class="ghi-dau"><p class="da-ghi">${i('check')}Đã ghi ${phutGiay(S.ghi[S.pi])}</p></div>
                <div class="dong-nghe"><button class="nut-nghe" data-v="nghe-lai" aria-label="Nghe lại bản ghi của bạn">${i('play')}</button>${cotSong(S.song[S.pi] ?? gomSong([]), ' tinh')}</div>
                ${CO_AI ? ngheDuoc(chu ? [chu] : [], 'xong') : ''}
                ${daNoi(S.pi) ? `<p class="ghi-ghi-chu">${CO_AI ? 'AI chấm sau khi bạn nộp phần Nói.' : 'Bạn nghe lại và tự chấm sau khi nộp cả đề.'}</p>` : `<button class="nut chinh rong" data-v="ghi-lai">${i('mic')}Ghi lại</button>`}</div>`;
        }
        return `<div class="ghi" data-o="san">
            <div class="ghi-dau"><p class="giay-dem so">0:00${toiDa}</p></div>
            ${cotSong(gomSong([]))}
            <button class="nut chinh rong" data-v="ghi">${i('mic')}Ghi âm</button>
            <p class="ghi-ghi-chu">Chỉ ghi một lần.${CO_AI ? ' Bạn nói tới đâu, chữ app nghe được hiện tới đó.' : ''}</p></div>`;
    }
    const nutTiep = () => {
        const p = P();
        const cuoi = moDun().phan.at(-1) === S.pi;
        const chua = (p.kn === 'listen' && S.nghe[S.pi]?.tt !== 'xong') || (p.kn === 'speak' && !daNoi(S.pi));
        return `<button class="nut ${chua ? 'toi' : 'chinh'}" data-v="tiep">${cuoi ? `Nộp phần ${KN[p.kn][1]}` : 'Tiếp'}${cuoi ? '' : i('chevron-right')}</button>`;
    };
    const chan = () => `
        <button class="nut toi" data-v="truoc"${moDun().phan[0] === S.pi ? ' disabled' : ''}>${i('chevron-left')}Trước</button>
        <button class="nut toi so" data-v="phieu" aria-label="Phiếu trả lời, đã làm ${daLam(S.mo).replace('/', ' trên ')}">${i('list-checks')}<span id="da-lam">${daLam(S.mo)}</span></button>
        ${nutTiep()}`;
    function veChan() {
        const e = document.getElementById('chan');
        if (!e) return;
        e.innerHTML = chan();
        veIcon(e);
    }
    const ngan = (p) => {
        const tl = S.tl[S.pi] ?? {};
        return `<aside class="ngan${S.ngan ? ' mo' : ''}" id="ngan">
            <button class="ngan-dau" data-v="ngan" aria-expanded="${S.ngan}"><span lang="de">Aufgaben ${p.cau[0].so}–${p.cau.at(-1).so}</span>
                <span class="cham-nho" id="cham-nho" aria-hidden="true">${p.cau.map((c) => `<i class="${tl[c.so] ? 'co' : ''}"></i>`).join('')}</span>${i('chevron-up')}</button>
            <div class="ngan-than"><div><ol class="ds-cau">${p.cau.map((c) => cauHoi(S.pi, c)).join('')}</ol></div></div></aside>`;
    };
    function veLam() {
        const p = P();
        const m = moDun();
        return `<div class="phong">${dai(m.ten, `${p.teil}/${m.phan.length}`, true)}
            <div class="lam-than${p.kn === 'read' ? ' hai-cot' : ''}">
                ${p.kn === 'listen' ? `<div class="may" id="may">${may()}</div>` : ''}
                <main class="giay doi${p.kn === 'read' ? ' co-ngan' : ''}">${noiDung(p)}</main>
                ${p.kn === 'read' ? ngan(p) : ''}
            </div>
            <nav class="chan" id="chan" aria-label="Chuyển phần">${chan()}</nav></div>`;
    }

    /* ---------- 4. Tự chấm Viết, Nói ---------- */
    function veCham() {
        const ds = cacTuCham();
        const pi = ds[S.ci];
        const p = DE.phan[pi];
        const tc = (S.tc[pi] ??= { y: p.y.map(() => false), nn: 1 });
        const d = diemPhan(pi);
        const cua =
            p.kn === 'write'
                ? `<div><h3>Bài của bạn</h3><p class="khung-bai" lang="de">${esc(S.tl[pi]?.text?.trim() || '(Bạn chưa viết gì.)')}</p></div>`
                : `<div><h3>Bản ghi của bạn</h3><button class="nut vien rong" data-v="nghe-lai"${S.ghi[pi] ? '' : ' disabled'}>${i('play')}${S.ghi[pi] ? `Nghe lại · ${phutGiay(S.ghi[pi])}` : 'Chưa ghi âm'}</button></div>`;
        return `<div class="phong">${dai('Tự chấm', `${S.ci + 1}/${ds.length}`, false)}
            <main class="tam" style="align-content:start"><section class="doi">
                <h2 tabindex="-1" lang="de">${TEN_MO[p.kn]} · ${p.teil}</h2>
                <div class="cham-bai">
                    <div class="hai-bai">${cua}<div><h3>Bài mẫu</h3><p class="khung-bai mau" lang="de">${esc(p.mau)}</p></div></div>
                    <h3>Bạn đã nói được ý nào?</h3>
                    <div class="o-y">${p.y.map((y, k) => `<button aria-pressed="${tc.y[k]}" data-v="y" data-k="${k}"><i>${i('check')}</i><span lang="de">${esc(y)}</span></button>`).join('')}</div>
                    <h3 id="nn">Tiếng Đức của bạn</h3>
                    <div class="chon-doan" role="radiogroup" aria-labelledby="nn">${NGON_NGU.map((n, k) => `<button role="radio" aria-checked="${tc.nn === k}" data-v="nn" data-k="${k}">${n}</button>`).join('')}</div>
                </div>
            </section></main>
            <nav class="chan hai" aria-label="Điểm và bước tiếp"><p class="diem-xem"><span>Điểm phần này</span><b class="so" id="diem-xem">${d.diem}/${d.max}</b></p>
                <button class="nut chinh" data-v="cham-tiep">${S.ci === ds.length - 1 ? 'Xem kết quả' : 'Tiếp'}${i('arrow-right')}</button></nav></div>`.replace('Bạn đã nói được ý nào?', p.kn === 'write' ? 'Bạn đã viết được ý nào?' : 'Bạn đã nói được ý nào?');
    }
    const TEN_MO = { listen: 'Hören', read: 'Lesen', write: 'Schreiben', speak: 'Sprechen' };

    /* ---------- 4b. AI chấm Viết, Nói (tài khoản có AI) ---------- */
    const dongCham = (k) => (k < S.daAi ? 'xong' : k === S.daAi ? 'dang' : '');
    function veDangCham() {
        return `<div class="phong">${dai('Chấm bài', '', false)}
            <main class="tam"><section class="doi">
                <h1 tabindex="-1">AI đang chấm Viết và Nói</h1>
                <p>Nghe và Đọc đã chấm xong.</p>
                <ol class="ds-cham">${cacTuCham().map((pi, k) => `<li class="${dongCham(k)}"><b lang="de">${TEN_MO[DE.phan[pi].kn]} · ${DE.phan[pi].teil}</b><span>${i('check')}<span class="song" aria-hidden="true"><i></i><i></i><i></i></span></span></li>`).join('')}</ol>
                <p class="phu" role="status">Mất chừng nửa phút. Bạn cứ để màn này mở.</p>
            </section></main></div>`;
    }
    let henCham;
    function chayCham() {
        clearInterval(henCham);
        if (DUNG_YEN) return;
        henCham = setInterval(() => {
            if (S.man !== 'dang-cham') return clearInterval(henCham);
            S.daAi++;
            if (S.daAi > cacTuCham().length) {
                clearInterval(henCham);
                S.man = 'kq';
                S.daCham = true;
                return ve();
            }
            document.querySelectorAll('.ds-cham li').forEach((li, k) => (li.className = dongCham(k)));
            luu();
        }, 750);
    }

    /* ---------- 5. Kết quả, xem lại ---------- */
    function xemTeil(pi) {
        const p = DE.phan[pi];
        const tl = S.tl[pi] ?? {};
        const d = diemPhan(pi);
        let than;
        if (p.cau)
            than = `<ol class="ds-cau">${p.cau.map((c) => `<li class="cau"><p class="cau-q"><b>${c.so}</b><span lang="de">${esc(c.q)}</span></p><div class="lua${c.o[0] === 'Richtig' ? ' hai' : ''}">
                ${c.o.map((o, k) => {
                    const chon = tl[c.so] === o;
                    const dung = o === c.dung;
                    return `<p class="o xem${dung ? ' dung' : chon ? ' sai' : ''}"><i>${kyHieu(c, k)}</i><span lang="de">${esc(o)}</span>${dung ? `<small>${i('check')}${chon ? 'Bạn đúng' : 'Đáp án'}</small>` : chon ? `<small>${i('x')}Bạn chọn</small>` : ''}</p>`;
                }).join('')}</div>
                ${tl[c.so] ? '' : '<p class="chua-lam">Bạn chưa trả lời câu này.</p>'}
                ${c.ev ? `<p class="dan-chung" lang="de">${esc(c.ev)}</p>` : ''}</li>`).join('')}</ol>`;
        else if (p.kieu === 'form')
            than = `<div class="lua" style="margin:14px 0 0">${p.o.map((o) => {
                const dung = dungO(o, tl[o.id]);
                return `<p class="o xem ${dung ? 'dung' : 'sai'}" style="grid-template-columns:1fr auto"><span><span class="phu" lang="de">${esc(o.label)}</span><br><b lang="de">${esc(tl[o.id]?.trim() || '(bỏ trống)')}</b></span><small>${dung ? `${i('check')}Đúng` : `${i('x')}<span lang="de">${esc(o.key)}</span>`}</small></p>`;
            }).join('')}</div>`;
        else if (CO_AI && !S.tc[pi]) {
            const a = AI[p.ma];
            const cua = p.kn === 'write' ? tl.text?.trim() : S.chu[pi];
            than = `<div class="cham-bai"><h3>${p.kn === 'write' ? 'Bài của bạn' : 'App nghe được'}</h3><p class="khung-bai" lang="de">${esc(cua || (p.kn === 'write' ? '(Bạn chưa viết gì.)' : '(Không nghe được chữ nào.)'))}</p>
                ${cua ? `<ul class="muc-ai">${a.muc.map(([ten, so]) => `<li><span>${ten}</span><span class="thanh"><i style="width:${so}%"></i></span><em>${so}</em></li>`).join('')}</ul>
                <p class="nhan-xet">${i('triangle-alert')}<span lang="de">${esc(a.sua)}</span></p>` : ''}
                <details class="mau-an"><summary>${i('chevron-down')}Bài mẫu</summary><p class="khung-bai mau" lang="de">${esc(p.mau)}</p></details></div>`;
        } else
            than = `<div class="cham-bai">${p.kn === 'write' ? `<h3>Bài của bạn</h3><p class="khung-bai" lang="de">${esc(tl.text?.trim() || '(Bạn chưa viết gì.)')}</p>` : ''}<h3>Bài mẫu</h3><p class="khung-bai mau" lang="de">${esc(p.mau)}</p></div>`;
        const aiCham = CO_AI && !p.cau && p.kieu !== 'form' && !S.tc[pi];
        return `<section class="xem-teil"><header><b lang="de">${p.teil} · ${esc(p.ten)}</b><em>${aiCham ? '<span class="the-ai">AI chấm</span>' : ''}${d.diem}/${d.max}</em></header>${than}</section>`;
    }
    function veKq() {
        const k = tongKet();
        const pc = (k.diem * 100) / DE.thang.scaled_max;
        const nguong = (DE.thang.pass_points * 100) / DE.thang.scaled_max;
        return `<main class="kq">
            <a class="lui" href="#" data-v="ve-bia">${i('chevron-left')}${esc(DE.ten)}</a>
            <h1 tabindex="-1">Kết quả</h1>
            <section class="to-kq">
                <p class="dau-kq ${k.dat ? 'dat' : 'rot'}">${i(k.dat ? 'check' : 'x')}<span lang="de">${k.dat ? 'Bestanden' : 'Nicht bestanden'}</span></p>
                <p class="diem-lon">${k.diem}<small> /${DE.thang.scaled_max}</small></p>
                <div class="thuoc" role="img" aria-label="${k.diem} trên ${DE.thang.scaled_max} điểm, đạt từ ${DE.thang.pass_points}"><i style="width:${pc}%"></i><em style="left:${nguong}%"></em></div>
                <p class="thuoc-ghi"><span style="left:${nguong}%">Đạt từ ${DE.thang.pass_points}</span></p>
                <ul class="kq-phan">${DE.mo_dun.map((m, n) => `<li>${i(KN[m.kn][0])}<b lang="de">${m.ten}</b><span class="thanh"><i style="width:${(k.theo[n].diem * 100) / k.theo[n].max}%"></i></span><em>${k.theo[n].diem}/${k.theo[n].max}</em></li>`).join('')}</ul>
            </section>
            <div class="kq-nut">
                ${S.xem ? '' : `<button class="nut chinh" data-v="xem-lai">${i('eye')}Xem lại bài làm</button>`}
                <div><button class="nut vien" data-v="lam-lai">${i('rotate-ccw')}Làm lại</button><button class="nut vien" data-v="ngoai">Đề khác</button></div>
            </div>
            ${CO_AI ? '<p class="kq-ai phu">Viết và Nói do AI chấm, để tham khảo.</p>' : ''}
            ${S.xem ? DE.mo_dun.map((m) => `<section class="xem-phan" id="xem-${m.kn}"><h2 lang="de">${i(KN[m.kn][0])}${m.ten}</h2>${m.phan.map(xemTeil).join('')}</section>`).join('') : ''}
        </main>`;
    }

    /* ---------- Phiếu trượt ---------- */
    let phieuMo = null;
    function moPhieu(ten, tieuDe, than) {
        const p = document.getElementById('phieu');
        phieuMo = ten;
        p.innerHTML = `<div class="phieu-dau"><h2 tabindex="-1" id="phieu-ten">${tieuDe}</h2><button data-v="dong" aria-label="Đóng">${i('x')}</button></div><div class="phieu-than">${than}</div>`;
        veIcon(p);
        p.classList.add('mo');
        document.getElementById('man-phu').classList.add('mo');
        p.querySelector('h2').focus({ preventScroll: true });
    }
    function dongPhieu() {
        phieuMo = null;
        document.getElementById('phieu').classList.remove('mo');
        document.getElementById('man-phu').classList.remove('mo');
    }
    const phieuTraLoi = () =>
        `<div class="bang-tl">${moDun().phan.map((pi) => {
            const p = DE.phan[pi];
            const tl = S.tl[pi] ?? {};
            if (p.cau) return `<h3 lang="de">${p.teil} · ${esc(p.ten)}</h3><ol>${p.cau.map((c) => `<li><button class="${tl[c.so] ? '' : 'trong'}" data-v="toi" data-pi="${pi}" data-so="${c.so}" aria-label="Câu ${c.so}: ${tl[c.so] ? esc(tl[c.so]) : 'chưa trả lời'}"><small>${c.so}</small><b>${chu(pi, c.so) || '–'}</b></button></li>`).join('')}</ol>`;
            const tt = p.kieu === 'form' ? `${p.o.filter((o) => (tl[o.id] ?? '').trim()).length}/${p.o.length} ô` : p.kn === 'write' ? `${soTu(tl.text ?? '')} từ` : S.ghi[pi] ? `đã ghi ${phutGiay(S.ghi[pi])}` : 'chưa ghi';
            return `<button class="dong" data-v="toi" data-pi="${pi}" style="width:100%"><span lang="de">${p.teil} · ${esc(p.ten)}</span><em>${tt}</em></button>`;
        }).join('')}</div>`;
    function hoiNop() {
        const kn = KN[moDun().kn][1];
        const thieu = chuaLam(S.mo);
        const cau = thieu.filter((x) => typeof x === 'number');
        const dong = thieu.length === 0 ? 'Bạn đã làm đủ.' : cau.length ? `Còn ${cau.length} câu chưa trả lời: ${cau.join(', ')}.` : `Chưa làm xong: ${thieu.join(', ')}.`;
        moPhieu('nop', `Nộp phần ${kn}?`, `<p>${dong} Nộp rồi thì không quay lại phần này được.</p><div class="phieu-nut"><button class="nut vien" data-v="dong">Xem lại</button><button class="nut chinh" data-v="nop">Nộp</button></div>`);
    }

    /* ---------- Vẽ ---------- */
    function veIcon(goc = document) {
        goc.querySelectorAll('i[data-i]').forEach((e) => {
            e.outerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${window.ICON[e.dataset.i] ?? ''}</svg>`;
        });
    }
    let daBam = false; // tiêu điểm chỉ dời sau cú bấm đầu tiên (trang nhúng không cho dời tiêu điểm khi chưa có thao tác)
    function ve(giuCuon = false) {
        const y = scrollY;
        app.innerHTML = { bia: veBia, vao: veVao, lam: veLam, cham: veCham, 'dang-cham': veDangCham, kq: veKq }[S.man]();
        veIcon(app);
        S.vuaVao = false;
        document.documentElement.style.background = ['bia', 'kq'].includes(S.man) ? '' : 'var(--box)';
        scrollTo(0, giuCuon ? y : 0);
        if (!giuCuon && daBam) app.querySelector('h1[tabindex], h2[tabindex]')?.focus({ preventScroll: true });
        if (S.man === 'lam' && P().kn === 'listen') veMay(S.nghe[S.pi]?.nghi);
        if (S.man === 'dang-cham') chayCham();
        if (dangGhi) {
            hienKhoiGhi();
            cuonChu();
        }
        luu();
    }
    let henBao;
    function bao(chuBao) {
        const e = document.getElementById('bao');
        e.innerHTML = chuBao;
        veIcon(e);
        e.classList.add('mo');
        clearTimeout(henBao);
        henBao = setTimeout(() => e.classList.remove('mo'), 2600);
    }
    function nopMoDun(hetGio = false) {
        dungDoc();
        dongPhieu();
        if (dangGhi) dungGhi();
        if (!S.nop.includes(S.mo)) S.nop.push(S.mo);
        if (S.mo < DE.mo_dun.length - 1) {
            S.mo++;
            S.pi = moDun().phan[0];
            S.man = 'vao';
        } else {
            S.man = !cacTuCham().length ? 'kq' : CO_AI ? 'dang-cham' : 'cham';
            S.ci = 0;
            S.daAi = 0;
        }
        ve();
        if (hetGio) bao(`${i('clock')}Hết giờ. Phần này đã tự nộp.`);
    }
    function dungGhi() {
        clearInterval(dangGhi.hen);
        S.ghi[S.pi] = Math.max(1, P().giay - dangGhi.con);
        S.chu[S.pi] = dangGhi.chu.join(' ');
        S.song[S.pi] = gomSong(dangGhi.muc).map((x) => Math.round(x * 100) / 100);
        dangGhi = null;
        veChan();
        const e = document.getElementById('thu');
        if (e) {
            e.innerHTML = thu();
            veIcon(e);
        }
        veChan();
        luu();
    }
    const sangTeil = (pi) => {
        dungDoc();
        const st = S.nghe[S.pi];
        if (st?.tt === 'dang') st.tt = 'xong';
        S.pi = pi;
        S.ngan = true;
        ve();
    };

    /* ---------- Việc ---------- */
    const V = {
        'bat-dau'() {
            S = { ...macDinh(), loa: S.loa, man: 'vao', vuaVao: true };
            ve();
        },
        'lam-tiep'() {
            if (S.roi && S.han[S.mo] !== undefined && S.nop.length < DE.mo_dun.length) S.han[S.mo] = Math.max(1, S.han[S.mo] - Math.round((Date.now() - S.roi) / 1000));
            S.roi = 0;
            S.man = S.nop.length === DE.mo_dun.length ? (CO_AI ? 'dang-cham' : 'cham') : S.han[S.mo] === undefined ? 'vao' : 'lam';
            S.vuaVao = S.man === 'vao';
            ve();
        },
        'lam-lai'() {
            dungDoc();
            S = { ...macDinh(), loa: S.loa };
            ve();
        },
        ngoai: () => bao('Bản thử chỉ có một đề này'),
        // Chỉ có ở bản thử: nhảy thẳng tới một màn, các phần trước coi như đã làm
        nhay(e) {
            dungDoc();
            S = { ...macDinh(), loa: S.loa };
            CANH[e.dataset.c]();
            ve();
        },
        'xem-kq'() {
            S.man = 'kq';
            ve();
        },
        've-bia'() {
            S.man = 'bia';
            S.xem = false;
            ve();
        },
        async 'thu-loa'() {
            S.loa = 'dang';
            ve(true);
            const l = { huy: false };
            await doc('Dies ist ein Tontest. Hören Sie mich gut?', l);
            S.loa = moPhong || !giong ? 'gia' : 'tot';
            if (S.man === 'bia') ve(true);
        },
        'vao-phan'() {
            S.han[S.mo] ??= moDun().phut * 60;
            S.man = 'lam';
            ve();
        },
        thoat() {
            if (S.man === 'cham') return moPhieu('thoat', 'Để sau?', '<p>Bài đã nộp. Bạn có thể quay lại tự chấm sau.</p><div class="phieu-nut"><button class="nut vien" data-v="dong">Ở lại</button><button class="nut muc" data-v="roi">Rời đi</button></div>');
            moPhieu('thoat', 'Tạm rời phòng thi?', '<p>Bài làm được giữ trên máy này. Đồng hồ vẫn chạy.</p><div class="phieu-nut"><button class="nut vien" data-v="dong">Ở lại</button><button class="nut muc" data-v="roi">Rời đi</button></div>');
        },
        roi() {
            dungDoc();
            if (dangGhi) dungGhi();
            dongPhieu();
            const st = S.nghe[S.pi];
            if (st?.tt === 'dang') st.tt = 'cho';
            S.roi = Date.now();
            S.man = 'bia';
            ve();
        },
        dong: dongPhieu,
        chon(e) {
            const so = Number(e.dataset.so);
            const c = P().cau.find((x) => x.so === so);
            (S.tl[S.pi] ??= {})[so] = c.o[Number(e.dataset.o)];
            e.parentElement.querySelectorAll('.o').forEach((o) => o.setAttribute('aria-checked', String(o === e)));
            const dem = document.getElementById('da-lam');
            if (dem) dem.textContent = daLam(S.mo);
            document.getElementById('cham-nho')?.children[P().cau.indexOf(c)]?.classList.add('co');
            navigator.vibrate?.(8);
            luu();
        },
        nghe() {
            void phatNghe(S.pi);
        },
        'bo-qua'() {
            dungDoc();
            S.nghe[S.pi] = { tt: 'xong', i: P().doan.length, l: 1 };
            veMay();
            veChan();
            luu();
        },
        ngan() {
            S.ngan = !S.ngan;
            const e = document.getElementById('ngan');
            e.classList.toggle('mo', S.ngan);
            e.querySelector('.ngan-dau').setAttribute('aria-expanded', String(S.ngan));
        },
        phim(e) {
            const o = document.getElementById('bai');
            const [a, b] = [o.selectionStart, o.selectionEnd];
            o.setRangeText(e.dataset.k, a, b, 'end');
            o.dispatchEvent(new Event('input', { bubbles: true }));
            o.focus();
        },
        ghi() {
            const p = P();
            dangGhi = { con: p.giay, t: 0, muc: [], chu: [], hen: setInterval(() => {
                const g = dangGhi;
                g.t++;
                g.muc.push(mucGia(g.t));
                const song = [...Array(Math.max(0, SO_COT - g.muc.length)).fill(0), ...g.muc.slice(-SO_COT)];
                document.querySelectorAll('#thu .song-dai i').forEach((e, k) => (e.style.height = `${Math.max(7, Math.round(song[k] * 100))}%`));
                if (g.t % 10 === 0) {
                    g.con--;
                    const e = document.getElementById('dem-ghi');
                    if (e) e.firstChild.textContent = phutGiay(p.giay - g.con);
                }
                const nghe = cauNgheDuoc(p, g.t);
                if (nghe.length > g.chu.length) {
                    g.chu = nghe;
                    const e = document.getElementById('nghe-duoc');
                    if (e) e.outerHTML = ngheDuoc(g.chu, 'ghi');
                    cuonChu();
                }
                if (g.con <= 0) dungGhi();
            }, 100) };
            const e = document.getElementById('thu');
            e.innerHTML = thu();
            veIcon(e);
            e.querySelector('button')?.focus({ preventScroll: true });
            hienKhoiGhi(true);
        },
        'ghi-lai'() {
            delete S.ghi[S.pi];
            delete S.chu[S.pi];
            delete S.song[S.pi];
            V.ghi();
        },
        'dung-ghi': dungGhi,
        truoc() {
            sangTeil(S.pi - 1);
        },
        tiep() {
            const p = P();
            if (dangGhi) dungGhi();
            if (p.kn === 'listen' && S.nghe[S.pi]?.tt !== 'xong')
                return moPhieu('bo', lenh ? 'Bài nghe đang phát' : 'Chưa nghe xong phần này', `<p>Sang phần sau thì ${p.teil} không nghe lại được.</p><div class="phieu-nut"><button class="nut vien" data-v="dong">Ở lại</button><button class="nut muc" data-v="bo-teil">Vẫn sang</button></div>`);
            if (moDun().phan.at(-1) === S.pi) return hoiNop();
            sangTeil(S.pi + 1);
        },
        'bo-teil'() {
            dongPhieu();
            dungDoc();
            S.nghe[S.pi] = { tt: 'xong', i: P().doan.length, l: 1 };
            if (moDun().phan.at(-1) === S.pi) {
                ve(true);
                return hoiNop();
            }
            sangTeil(S.pi + 1);
        },
        phieu() {
            moPhieu('tl', 'Phiếu trả lời', `${phieuTraLoi()}<div class="phieu-nut" style="grid-template-columns:1fr"><button class="nut muc" data-v="hoi-nop">Nộp phần ${KN[moDun().kn][1]}</button></div>`);
        },
        'hoi-nop': hoiNop,
        toi(e) {
            const pi = Number(e.dataset.pi);
            dongPhieu();
            if (pi !== S.pi) {
                if (P().kn === 'listen' && lenh) return bao('Bài nghe đang phát');
                sangTeil(pi);
            }
            if (e.dataset.so) requestAnimationFrame(() => document.getElementById(`c-${e.dataset.so}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
        },
        nop() {
            nopMoDun();
        },
        y(e) {
            const tc = S.tc[cacTuCham()[S.ci]];
            const k = Number(e.dataset.k);
            tc.y[k] = !tc.y[k];
            e.setAttribute('aria-pressed', String(tc.y[k]));
            const d = diemPhan(cacTuCham()[S.ci]);
            document.getElementById('diem-xem').textContent = `${d.diem}/${d.max}`;
            luu();
        },
        nn(e) {
            const tc = S.tc[cacTuCham()[S.ci]];
            tc.nn = Number(e.dataset.k);
            e.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b === e)));
            const d = diemPhan(cacTuCham()[S.ci]);
            document.getElementById('diem-xem').textContent = `${d.diem}/${d.max}`;
            luu();
        },
        'nghe-lai': () => bao('Bản thử không ghi âm thật'),
        'cham-tiep'() {
            if (S.ci < cacTuCham().length - 1) S.ci++;
            else {
                S.man = 'kq';
                S.daCham = true;
            }
            ve();
        },
        'xem-lai'() {
            S.xem = true;
            ve(true);
            requestAnimationFrame(() => document.querySelector('.xem-phan')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        },
    };
    document.addEventListener('click', (e) => {
        const el = e.target.closest('[data-v]');
        daBam = true;
        if (!el) return;
        if (el.tagName === 'A') e.preventDefault();
        V[el.dataset.v]?.(el);
    });
    document.addEventListener('input', (e) => {
        const o = e.target;
        if (S.man !== 'lam') return;
        if (o.id === 'bai') {
            (S.tl[S.pi] ??= {}).text = o.value;
            document.getElementById('dem').textContent = `${soTu(o.value)} từ · cần khoảng ${P().so_tu}`;
        } else if (o.dataset.o) (S.tl[S.pi] ??= {})[o.dataset.o] = o.value;
        const dem = document.getElementById('da-lam');
        if (dem) dem.textContent = daLam(S.mo);
        luu();
    });
    document.addEventListener('keydown', (e) => e.key === 'Escape' && phieuMo && dongPhieu());
    document.getElementById('man-phu').addEventListener('click', dongPhieu);

    // Đồng hồ của phần thi đang làm: còn 5 phút thì báo một lần, hết giờ thì tự nộp
    setInterval(() => {
        if (S.man !== 'lam' || q.has('canh')) return;
        const con = (S.han[S.mo] = Math.max(0, S.han[S.mo] - 1));
        const e = document.getElementById('dh');
        if (e) e.querySelector('span').textContent = phutGiay(con);
        if (con === 300) {
            ve(true);
            bao(`${i('triangle-alert')}Còn 5 phút`);
        }
        if (con === 0) nopMoDun(true);
    }, 1000);

    /* ---------- Cảnh dựng sẵn để chụp ảnh (?canh=…) và khởi động ---------- */
    function dienMau(den) {
        const sai = new Set([2, 9, 13, 4, 7]);
        for (let pi = 0; pi <= den; pi++) {
            const p = DE.phan[pi];
            if (p.cau) S.tl[pi] = Object.fromEntries(p.cau.map((c) => [c.so, sai.has(c.so) && p.kn !== 'read' ? c.o.find((o) => o !== c.dung) : c.dung]));
            else if (p.kieu === 'form') S.tl[pi] = { 1: 'Rossi', 2: 'Gartenstraße 8', 3: 'Freiburg', 4: 'Koch', 5: 'am Abend' };
            else if (p.kn === 'write') S.tl[pi] = { text: 'Sehr geehrte Damen und Herren,\n\nich bin neu hier und möchte Volleyball spielen. Ich habe am Montag und Mittwoch Zeit. Was kostet der Verein?\n\nViele Grüße\nLinh Tran' };
            else {
                S.ghi[pi] = 13 + pi;
                S.chu[pi] = cauNgheDuoc(p, (13 + pi) * 10).join(' ');
                S.song[pi] = songGia(13 + pi);
            }
            if (p.kn === 'listen') S.nghe[pi] = { tt: 'xong', i: p.doan.length, l: 1 };
        }
    }
    const CANH = {
        bia() {},
        'bia-do'() {
            dienMau(3);
            Object.assign(S, { nop: [0], mo: 1, pi: 4, han: { 0: 0, 1: 842 } });
        },
        vao0: () => Object.assign(S, { man: 'vao' }),
        vao1() {
            dienMau(2);
            Object.assign(S, { man: 'vao', mo: 1, pi: 3, nop: [0] });
        },
        'nghe-cho': () => Object.assign(S, { man: 'lam', han: { 0: 1200 } }),
        'nghe-dang'() {
            Object.assign(S, { man: 'lam', han: { 0: 1097 }, tl: { 0: { 1: 'Im zweiten Stock.', 2: 'Äpfel.' } }, nghe: { 0: { tt: 'dang', i: 2, l: 1 } } });
            lenh = { huy: false };
        },
        'nghe-xong'() {
            dienMau(0);
            Object.assign(S, { man: 'lam', han: { 0: 742 } });
        },
        nghe2() {
            dienMau(0);
            Object.assign(S, { man: 'lam', pi: 1, han: { 0: 700 } });
        },
        doc() {
            dienMau(2);
            Object.assign(S, { man: 'lam', mo: 1, pi: 3, nop: [0], han: { 1: 1403 }, tl: { ...S.tl, 3: { 1: 'Richtig', 2: 'Falsch' } } });
        },
        'doc-thu'() {
            CANH.doc();
            S.ngan = false;
        },
        doc2() {
            dienMau(3);
            Object.assign(S, { man: 'lam', mo: 1, pi: 4, nop: [0], han: { 1: 290 } });
        },
        phieu() {
            CANH.doc();
            S.tl[4] = { 6: 'Abendschule Nord', 7: 'Café am Markt', 9: 'Reisebüro Sonne' };
            S.sauVe = () => V.phieu();
        },
        nop() {
            CANH.phieu();
            S.pi = 5;
            S.sauVe = hoiNop;
        },
        viet1() {
            dienMau(5);
            Object.assign(S, { man: 'lam', mo: 2, pi: 6, nop: [0, 1], han: { 2: 1140 }, tl: { ...S.tl, 6: { 1: 'Rossi', 2: 'Gartenstraße 8' } } });
        },
        viet2() {
            dienMau(7);
            Object.assign(S, { man: 'lam', mo: 2, pi: 7, nop: [0, 1], han: { 2: 655 } });
        },
        noi() {
            dienMau(7);
            Object.assign(S, { man: 'lam', mo: 3, pi: 8, nop: [0, 1, 2], han: { 3: 900 } });
        },
        'noi-ghi'() {
            CANH.noi();
            dangGhi = { con: 13, t: 170, hen: 0, muc: Array.from({ length: 170 }, (_, k) => mucGia(k + 1)), chu: cauNgheDuoc(DE.phan[8], 170) };
        },
        'noi-im'() {
            CANH.noi();
            Object.assign(S, { ghi: { ...S.ghi, 8: 2 }, chu: { ...S.chu, 8: '' }, song: { ...S.song, 8: gomSong(Array.from({ length: 20 }, (_, k) => 0.03 + 0.04 * ngau(k))) } });
        },
        'noi-xong'() {
            dienMau(9);
            Object.assign(S, { man: 'lam', mo: 3, pi: 9, nop: [0, 1, 2], han: { 3: 700 } });
        },
        'dang-cham'() {
            dienMau(10);
            Object.assign(S, { man: 'dang-cham', mo: 3, nop: [0, 1, 2, 3], daAi: 2 });
        },
        cham() {
            dienMau(10);
            Object.assign(S, { man: 'cham', mo: 3, nop: [0, 1, 2, 3], ci: 0, tc: { 7: { y: [true, true, false], nn: 1 } } });
        },
        cham2() {
            CANH.cham();
            Object.assign(S, { ci: 1, tc: { ...S.tc, 8: { y: [true, true, true, true, false, true], nn: 2 } } });
        },
        kq() {
            dienMau(10);
            Object.assign(S, { man: 'kq', mo: 3, nop: [0, 1, 2, 3], daCham: true, tc: CO_AI ? {} : { 7: { y: [true, true, true], nn: 1 }, 8: { y: [true, true, true, true, true, true], nn: 2 }, 9: { y: [true, true, false], nn: 1 }, 10: { y: [true, true, true], nn: 1 } } });
        },
        'kq-rot'() {
            CANH.kq();
            for (const pi of [0, 1, 2, 4, 5]) S.tl[pi] = Object.fromEntries(DE.phan[pi].cau.map((c, k) => [c.so, k % 3 === 0 ? c.dung : c.o.find((o) => o !== c.dung)]));
            delete S.tl[2][13];
            if (CO_AI) {
                S.tl[7] = {};
                S.chu[9] = '';
            } else S.tc[7] = { y: [true, false, false], nn: 0 };
        },
        nhieu() {
            CANH.doc();
            DE.phan[5] = { ...DE.them, teil: 'Teil 3' };
            Object.assign(S, { pi: 5, tl: { ...S.tl, 5: { 13: 'Anzeige B', 14: 'Keine Anzeige passt.' } } });
        },
        'bia-xong'() {
            CANH.kq();
            S.man = 'bia';
        },
        xem() {
            CANH.kq();
            delete S.tl[1][10];
            S.xem = true;
        },
    };
    const mau = () => matchMedia('(prefers-color-scheme: dark)').matches;
    const datMau = () => (document.documentElement.dataset.theme = q.has('toi') ? (q.get('toi') === '1' ? 'dark' : 'light') : mau() ? 'dark' : 'light');
    datMau();
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', datMau);

    function khoiDong(cu) {
        if (q.has('canh')) CANH[q.get('canh')]?.();
        else if (cu && typeof cu === 'object' && cu.man) {
            S = { ...macDinh(), ...cu };
            // Mở lại giữa chừng: về bìa với nút "Làm tiếp"; bài nghe đang phát dở thì chờ bấm nghe tiếp
            for (const st of Object.values(S.nghe)) if (st.tt === 'dang') st.tt = 'cho';
            if (['vao', 'lam'].includes(S.man)) {
                S.roi ||= Date.now();
                S.man = 'bia';
            }
        }
        const sau = S.sauVe;
        delete S.sauVe;
        ve();
        sau?.();
    }
    let cu = null;
    try {
        cu = JSON.parse(localStorage.getItem(KHOA) ?? 'null');
    } catch {
        /* không đọc được thì bắt đầu mới */
    }
    if (window.claude?.hot?.ready) {
        window.claude.hot.snapshot?.(() => S);
        window.claude.hot.ready((d) => khoiDong(d?.man ? d : cu));
    } else khoiDong(cu);
})();
