// Chế độ thi (đề thi thử đợt 26): trình thi, đường /de-luyen/:id/thi, nằm ngoài khung app như trình học từng bước. Vào đề là làm
// như thi thật: từng phần thi có đồng hồ riêng và tự nộp khi hết giờ; nộp phần nào thì không quay lại phần đó; bài nghe tự phát
// đúng số lần; không tra từ, không chấm từng câu; Viết tự do và Nói do AI chấm khi tài khoản dùng được AI, không thì tự chấm.
// Bài làm nằm ở máy (lib/thi/trangThai) tới lúc nộp từng phần thi.
import { ChevronLeft, ChevronRight, Clock, ListChecks, TriangleAlert } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import type { VuaGhi } from '../../components/noi/KhoiGhiAm';
import { Phieu } from '../../components/Phieu';
import { LoiApi } from '../../lib/api';
import { apiDe, type LuotDe, type PhanNop } from '../../lib/deLuyen';
import { coMicro, sangWav16k } from '../../lib/ghiAm';
import { apiNoi } from '../../lib/noi';
import { aiCham, phutVe, type DeThi, type PhanNoi, type PhanVietTuDo } from '../../lib/thi/deThi';
import { deThiDaTai } from '../../lib/thi/taiDe';
import {
    batDauPhanThi,
    boBai,
    canBao5,
    canTuCham,
    chuaLam,
    coBai,
    diemVietLai,
    conLai,
    daLam,
    dangChoAi,
    duocVao,
    giuBanGhi,
    hetPhanThi,
    layBai,
    layBanGhi,
    luuKetQua,
    ngheBai,
    nhanKetQua,
    suaBai,
    thanNopCuoi,
    thanNopPhanThi,
    thoiVao,
    toiPhanThiKe,
    type AiTT,
    type BaiThi,
    type NgheTT,
} from '../../lib/thi/trangThai';
import { useTitle } from '../../lib/useTitle';
import { apiViet } from '../../lib/viet';
import { sangBase64 } from '../../lib/wav';
import { so, t } from '../../i18n';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';
import { BaoThi, ChanThi, NUT_GIAY_CHINH, NUT_GIAY_MUC, NUT_GIAY_VIEN, NUT_THI_CHINH, NUT_THI_TOI, PhongThi, TamGiay, type DoanRay } from './KhungThi';
import { BangTraLoi, ChanTuCham, DangCham, DauPhanThi, TuCham, tuChamMoi } from './ManPhu';
import { TeilNghe } from './TeilNghe';
import { TeilNoi } from './TeilNoi';
import { TeilBieuMau, TeilDoc, TeilVietTuDo } from './ToDe';
import { TeilVietLai, TuKiemVietLai } from './VietLai';

/** Chờ AI chấm tối đa ngần này (ms); quá thì phần còn chờ sang tự chấm. */
export const CHO_AI_MS = 60_000;
/** Hết giờ khi đang ghi âm: chờ bản ghi khép lại ngần này rồi nộp. */
const CHO_GHI_MS = 2500;

/** Lỗi có thể thử lại (mất mạng, máy chủ bận, quá nhiều lượt gọi); còn lại là máy chủ từ chối hẳn. */
const thuLaiDuoc = (e: unknown) => !(e instanceof LoiApi) || e.ma === 'mat_mang' || e.trangThai >= 500 || e.trangThai === 429;
const chuLoiGui = (e: unknown) => (!thuLaiDuoc(e) && e instanceof LoiApi && e.message ? e.message : t('thi.gui.chuaDuoc'));

// Các lượt gọi AI đang bay ("mã đề:mã phần"): để lúc quay lại phòng thi biết phần nào còn chờ thật
const dangGoi = new Set<string>();

export function TrinhThi() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    const ma = Number(id);
    const de = deThiDaTai(ma);
    // Tải lại trang giữa chừng, hay vào thẳng đường này: về trang bìa (ở đó có "Làm tiếp")
    if (!de || !duocVao(ma) || !layBai(ma)) return <Navigate to={`/de-luyen/${ma}`} replace />;
    return <PhongLam key={ma} de={de} />;
}

type PhieuMo = { o: 'tl' } | { o: 'nop' } | { o: 'thoat' } | { o: 'bo-nghe'; sau: 'tiep' | 'truoc' };
/** Đang gửi một lượt nộp, hay lượt nộp vừa hỏng (thuLai: thử lại được). phan-thi: nộp một phần thi; cuoi: lượt nộp cuối. */
type Gui = { viec: 'phan-thi' | 'cuoi'; loi: { chu: string; thuLai: boolean } | null };

function PhongLam({ de }: { de: DeThi }) {
    const navigate = useNavigate();
    const { toi } = useTaiKhoan();
    const aiSan = toi?.ai?.state === 'ready';
    const [bai, setBai] = useState<BaiThi>(() => layBai(de.id) as BaiThi);
    const [con, setCon] = useState<number | null>(() => conLai(bai, de, Date.now()));
    const [phieu, setPhieu] = useState<PhieuMo | null>(null);
    const [bao, setBao] = useState<{ chu: string; icon: ReactNode } | null>(null);
    const [dangGhi, setDangGhi] = useState(false);
    const [gui, setGui] = useState<Gui | null>(null);
    const [buocDungGhi, setBuocDungGhi] = useState(false);
    const [vuaVao, setVuaVao] = useState(() => bai.man === 'vao' && Object.keys(bai.het).length === 0 && bai.hetDe === null);
    const tieuDe = useRef<HTMLHeadingElement>(null);
    const henBao = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const henHetGio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const dangNop = useRef(false);
    const dangGhiRef = useRef(false);
    const daThuLaiNoi = useRef(new Set<number>());
    const batDauCho = useRef<number | null>(null);
    const conSong = useRef(true);
    const luot = bai.luot;
    useTitle(de.ten);

    // Theo dõi bài ngay trong lúc màn vừa hiện (useLayoutEffect, không phải useEffect): cú bấm đầu tiên, dù rất sớm, cũng đã có
    // người nghe, nên màn không bao giờ đứng yên sau một lần bấm
    useLayoutEffect(() => ngheBai((b) => b.de === de.id && setBai(b)), [de.id]);
    useEffect(() => {
        conSong.current = true;
        return () => {
            conSong.current = false;
            clearTimeout(henBao.current);
            clearTimeout(henHetGio.current);
        };
    }, []);
    useEffect(() => {
        dangGhiRef.current = dangGhi;
    }, [dangGhi]);

    const doi = useCallback((sua: (b: BaiThi) => BaiThi) => suaBai(de.id, luot, sua), [de.id, luot]);
    const hienBao = useCallback((chu: string, icon: ReactNode) => {
        setBao({ chu, icon });
        clearTimeout(henBao.current);
        henBao.current = setTimeout(() => setBao(null), 2600);
    }, []);

    const m = de.moDun[bai.mo];
    const p = de.phan[bai.pi];

    // Đổi màn hay đổi Teil: về đầu trang, tiêu điểm tới tên màn mới
    const khoaMan = `${bai.man}/${bai.mo}/${bai.pi}/${bai.ci}/${gui?.viec ?? ''}`;
    const lanDau = useRef(true);
    useLayoutEffect(() => {
        window.scrollTo?.(0, 0);
        if (lanDau.current) {
            lanDau.current = false;
            return;
        }
        tieuDe.current?.focus({ preventScroll: true });
    }, [khoaMan]);

    /* ---------- Kết thúc: sang trang kết quả ---------- */
    const xongDe = useCallback(
        (b: BaiThi, kq: LuotDe) => {
            luuKetQua(de.id, b, kq);
            boBai(de.id);
            thoiVao(de.id);
            navigate(`/de-luyen/${de.id}/ket-qua/${kq.id}`, { replace: true });
        },
        [de.id, navigate],
    );

    /* ---------- Gửi AI chấm (Viết tự do, Nói) ---------- */
    const datAi = useCallback(
        (phan: number, o: AiTT | 'im') => {
            dangGoi.delete(`${de.id}:${phan}`);
            suaBai(de.id, luot, (b) => {
                if (o !== 'im') return { ...b, ai: { ...b.ai, [phan]: o } };
                // Máy chủ không nghe được chữ nào: bỏ trạng thái chờ, cho ghi lại
                const ai = { ...b.ai };
                delete ai[phan];
                return { ...b, ai, im: b.im.includes(phan) ? b.im : [...b.im, phan] };
            });
        },
        [de.id, luot],
    );

    const guiNoi = useCallback(
        (ph: PhanNoi, chu: string, giay: number, du: boolean) => {
            const ban = layBanGhi(de.id, ph.id);
            const than = { exam_attempt: luot, exam_part: ph.id };
            dangGoi.add(`${de.id}:${ph.id}`);
            doi((b) => ({ ...b, ai: { ...b.ai, [ph.id]: 'cho' } }));
            const viec =
                ph.kieu === 'long'
                    ? // Bài nói dài chấm trên lời chép: chỉ gửi khi chữ app nghe được có đủ mọi đoạn
                      du && chu.trim() !== ''
                        ? apiNoi.nopDai(ph.contentId, chu, Math.max(1, giay), than)
                        : Promise.reject(new Error('thieu chu'))
                    : ban
                      ? sangWav16k(ban.blob).then((wav) => apiNoi.nop(ph.contentId, sangBase64(wav), than))
                      : Promise.reject(new Error('mat ban ghi'));
            viec.then(
                () => datAi(ph.id, 'xong'),
                (e: unknown) => datAi(ph.id, e instanceof LoiApi && e.ma === 'noi_khong_nghe' ? 'im' : 'loi'),
            );
        },
        [datAi, de.id, doi, luot],
    );

    const guiViet = useCallback(
        (ph: PhanVietTuDo, chu: string) => {
            dangGoi.add(`${de.id}:${ph.id}`);
            doi((b) => ({ ...b, ai: { ...b.ai, [ph.id]: 'cho' } }));
            apiViet.nop(ph.contentId, chu, { exam_attempt: luot, exam_part: ph.id }).then(
                () => datAi(ph.id, 'xong'),
                () => datAi(ph.id, 'loi'),
            );
        },
        [datAi, de.id, doi, luot],
    );

    /* ---------- Sau phần thi cuối: chờ AI, tự chấm, nộp lần cuối ---------- */
    const nopCuoi = useCallback(async () => {
        const b = layBai(de.id);
        if (!b || dangNop.current) return;
        dangNop.current = true;
        setGui({ viec: 'cuoi', loi: null });
        try {
            const r = await apiDe.nopBai(de.id, b.luot, thanNopCuoi(b, de), true);
            xongDe(nhanKetQua(b, r.data.parts), r.data.attempt);
        } catch (e) {
            if (conSong.current) setGui({ viec: 'cuoi', loi: { chu: chuLoiGui(e), thuLai: thuLaiDuoc(e) } });
        } finally {
            dangNop.current = false;
        }
    }, [de, xongDe]);

    /** Hết phần thi: còn phần chờ AI thì sang màn chờ; có phần phải tự chấm thì tự chấm; không thì nộp lần cuối. */
    const sangBuocCuoi = useCallback(() => {
        const b = layBai(de.id);
        if (!b) return;
        if (dangChoAi(b).length > 0) return void doi((x) => ({ ...x, man: 'ai' }));
        const ds = canTuCham(b, de);
        if (ds.length === 0) return void nopCuoi();
        doi((x) => ({ ...x, man: 'cham', ci: Math.min(x.ci, ds.length - 1), tc: { ...Object.fromEntries(ds.map((k) => [de.phan[k].id, tuChamMoi(de.phan[k])])), ...x.tc } }));
    }, [de, doi, nopCuoi]);

    // Màn chờ AI: phần nào không còn lượt gọi đang bay (đã tải lại trang) thì hỏi máy chủ đã ghi điểm chưa; chờ tối đa CHO_AI_MS
    const choAi = bai.man === 'ai';
    const soCho = dangChoAi(bai).length;
    useEffect(() => {
        if (!choAi) {
            batDauCho.current = null;
            return;
        }
        if (soCho === 0) return void sangBuocCuoi();
        batDauCho.current ??= Date.now();
        const moCoi = dangChoAi(layBai(de.id) ?? ({ ai: {} } as BaiThi)).filter((id) => !dangGoi.has(`${de.id}:${id}`));
        if (moCoi.length > 0) {
            const dat = (xong: (id: number) => boolean) => doi((b) => ({ ...b, ai: { ...b.ai, ...Object.fromEntries(moCoi.map((id) => [id, xong(id) ? 'xong' : 'loi'] as const)) } }));
            apiDe.luot(luot).then(
                (r) => dat((id) => r.data.parts.find((x) => x.id === id)?.done === true),
                () => dat(() => false),
            );
        }
        const hen = setTimeout(
            () => doi((b) => ({ ...b, ai: Object.fromEntries(Object.entries(b.ai).map(([k, v]) => [k, v === 'cho' ? ('loi' as const) : v])) })),
            Math.max(0, batDauCho.current + CHO_AI_MS - Date.now()),
        );
        return () => clearTimeout(hen);
    }, [choAi, soCho, de.id, luot, doi, sangBuocCuoi]);

    // Đang ở bước tự chấm mà không còn phần nào phải tự chấm (AI vừa chấm xong): nộp lần cuối
    const hetTuCham = bai.man === 'cham' && canTuCham(bai, de).length === 0;
    useEffect(() => {
        if (hetTuCham) void nopCuoi();
    }, [hetTuCham, nopCuoi]);

    /* ---------- Nộp một phần thi ---------- */
    const nopPhanThi = useCallback(
        async (hetGio: boolean, guiSau = false) => {
            const b0 = layBai(de.id);
            if (!b0 || dangNop.current) return;
            dangNop.current = true;
            setPhieu(null);
            // Cả đề một đồng hồ mà hết giờ: mọi phần thi còn lại nộp cùng lúc
            const caDe = hetGio && de.moDun[b0.mo].phut === null;
            const cacMo = caDe ? de.moDun.map((_, k) => k).filter((k) => !b0.nop.includes(k) || k === b0.mo) : [b0.mo];
            const parts: PhanNop[] = [];
            for (const k of cacMo) for (const x of thanNopPhanThi(b0, de, k)) if (!parts.some((y) => y.part === x.part)) parts.push(x);
            const maPhan = new Set(cacMo.flatMap((k) => de.moDun[k].phan.map((pi) => de.phan[pi].id)));
            // Phần thi khoá lại ở máy này; bài nghe đang phát dở coi như đã nghe
            const b = doi((x) => ({
                ...x,
                nop: [...new Set([...x.nop, ...cacMo])],
                choGui: [...new Set([...x.choGui, ...parts.map((y) => y.part)])],
                nghe: Object.fromEntries(Object.entries(x.nghe).map(([id, v]) => [id, maPhan.has(Number(id)) ? { ...v, tt: 'xong' as const } : v])),
            }));
            // Viết tự do: gửi AI chấm lúc nộp phần Viết. Nói: bản gửi hỏng thì thử lại một lần lúc nộp phần Nói.
            for (const pi of cacMo.flatMap((k) => de.moDun[k].phan)) {
                const ph = de.phan[pi];
                if (!b || b.ai[ph.id] === 'xong' || b.ai[ph.id] === 'cho' || !aiCham(ph, aiSan, coMicro())) continue;
                if (ph.skill === 'write' && ph.kieu === 'free' && coBai(b, ph)) guiViet(ph, b.tl[ph.id]?.text ?? '');
                if (ph.skill === 'speak' && ph.kieu === 'short' && b.ai[ph.id] === 'loi' && !daThuLaiNoi.current.has(ph.id) && layBanGhi(de.id, ph.id)) {
                    daThuLaiNoi.current.add(ph.id);
                    guiNoi(ph, b.chu[ph.id] ?? '', b.ghi[ph.id] ?? 0, false);
                }
            }
            const sang = () => {
                const moi = layBai(de.id);
                if (!moi) return;
                if (conSong.current) setGui(null);
                if (hetGio) hienBao(t('thi.hetGio'), <Clock size={20} aria-hidden="true" />);
                if (hetPhanThi(moi, de)) sangBuocCuoi();
                else doi((x) => toiPhanThiKe(x, de));
            };
            try {
                if (parts.length > 0 && !guiSau) {
                    setGui({ viec: 'phan-thi', loi: null });
                    const r = await apiDe.nopBai(de.id, b0.luot, parts, false);
                    const moi = doi((x) => nhanKetQua(x, r.data.parts));
                    // Máy chủ đã chốt lượt (quá hạn): hiện kết quả của lượt đó
                    if (r.data.attempt.status === 'done' && moi) {
                        dangNop.current = false;
                        return xongDe(moi, r.data.attempt);
                    }
                }
                // Mở khoá trước khi sang bước sau: bước sau có thể là lượt nộp cuối, tự nó giữ khoá
                dangNop.current = false;
                sang();
            } catch (e) {
                dangNop.current = false;
                // Hết giờ mà chưa gửi được: vẫn sang phần sau, các phần này gửi gộp ở lần nộp kế
                if (hetGio && thuLaiDuoc(e)) sang();
                else if (conSong.current) setGui({ viec: 'phan-thi', loi: { chu: chuLoiGui(e), thuLai: thuLaiDuoc(e) } });
            }
        },
        [aiSan, de, doi, guiNoi, guiViet, hienBao, sangBuocCuoi, xongDe],
    );

    // Mở lại bài mà phần thi đang đứng đã nộp rồi (tải lại trang đúng lúc đang nộp): đi tiếp, các phần chưa gửi sẽ gửi ở lần nộp kế
    const daKiemMo = useRef(false);
    useEffect(() => {
        if (daKiemMo.current) return;
        daKiemMo.current = true;
        const b = layBai(de.id);
        if (!b || (b.man !== 'lam' && b.man !== 'vao') || !b.nop.includes(b.mo)) return;
        if (hetPhanThi(b, de)) sangBuocCuoi();
        else doi((x) => toiPhanThiKe(x, de));
    }, [de, doi, sangBuocCuoi]);

    /* ---------- Đồng hồ của phần thi đang làm ---------- */
    const dangLam = bai.man === 'lam' && !bai.nop.includes(bai.mo);
    useEffect(() => {
        if (!dangLam) return;
        const nhip = () => {
            const b = layBai(de.id);
            if (!b || b.man !== 'lam') return;
            const c = conLai(b, de, Date.now());
            setCon(c);
            if (canBao5(b, c)) {
                doi((x) => ({ ...x, bao5: [...x.bao5, x.mo] }));
                hienBao(t('thi.con5Phut'), <TriangleAlert size={20} aria-hidden="true" />);
            }
            if (c === 0 && henHetGio.current === undefined && !dangNop.current) {
                // Đang ghi âm: khép bản ghi lại rồi mới nộp
                setBuocDungGhi(true);
                henHetGio.current = setTimeout(
                    () => {
                        henHetGio.current = undefined;
                        setBuocDungGhi(false);
                        void nopPhanThi(true);
                    },
                    dangGhiRef.current ? CHO_GHI_MS : 0,
                );
            }
        };
        nhip();
        const h = setInterval(nhip, 500);
        return () => clearInterval(h);
    }, [dangLam, de, doi, hienBao, nopPhanThi]);

    /* ---------- Trong một phần thi ---------- */
    const tlPhan = bai.tl[p.id] ?? {};
    const ngheTt: NgheTT = bai.nghe[p.id] ?? { tt: 'cho', i: 0, l: 1 };
    const viTri = m.phan.indexOf(bai.pi);
    const cuoiPhanThi = viTri === m.phan.length - 1;
    const coAiNoi = aiCham(p, aiSan, coMicro());

    const ghiTl = (khoa: string | number, chu: string) => doi((b) => ({ ...b, tl: { ...b.tl, [p.id]: { ...(b.tl[p.id] ?? {}), [khoa]: chu } } }));
    const sangTeil = (pi: number) => doi((b) => ({ ...b, pi }));

    const tiep = () => {
        if (p.skill === 'listen' && ngheTt.tt !== 'xong') return setPhieu({ o: 'bo-nghe', sau: 'tiep' });
        if (cuoiPhanThi) return setPhieu({ o: 'nop' });
        sangTeil(m.phan[viTri + 1]);
    };
    const truoc = () => {
        if (p.skill === 'listen' && ngheTt.tt === 'dang') return setPhieu({ o: 'bo-nghe', sau: 'truoc' });
        sangTeil(m.phan[viTri - 1]);
    };
    /** Rời một Teil Nghe chưa nghe xong: Teil đó không nghe lại được. */
    const boNghe = (sau: 'tiep' | 'truoc') => {
        doi((b) => ({ ...b, nghe: { ...b.nghe, [p.id]: { tt: 'xong', i: 0, l: 1 } } }));
        if (sau === 'truoc') return sangTeil(m.phan[viTri - 1]);
        if (cuoiPhanThi) return setPhieu({ o: 'nop' });
        sangTeil(m.phan[viTri + 1]);
    };
    const toiCau = (pi: number, cau?: number) => {
        if (pi !== bai.pi) {
            if (p.skill === 'listen' && ngheTt.tt === 'dang') return hienBao(t('thi.nghe.dangPhatBao'), null);
            sangTeil(pi);
        }
        if (cau !== undefined) window.setTimeout(() => document.getElementById(`thi-c-${cau}`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }), 60);
    };
    const roiPhong = () => {
        // Bài nghe đang phát dở: lần sau nghe tiếp từ đầu đoạn đó
        doi((b) => ({ ...b, nghe: Object.fromEntries(Object.entries(b.nghe).map(([k, v]) => [k, v.tt === 'dang' ? { ...v, tt: 'cho' as const } : v])) }));
        thoiVao(de.id);
        navigate(`/de-luyen/${de.id}`, { replace: true });
    };

    const ghiXong = (kq: VuaGhi) => {
        if (p.skill !== 'speak') return;
        giuBanGhi(de.id, p.id, kq.blob);
        const im = kq.im;
        doi((b) => ({
            ...b,
            ghi: { ...b.ghi, [p.id]: kq.giay },
            chu: { ...b.chu, [p.id]: kq.chu },
            song: { ...b.song, [p.id]: kq.song },
            im: im ? [...new Set([...b.im, p.id])] : b.im.filter((x) => x !== p.id),
        }));
        // Ghi dưới 3 giây coi như ghi thử (được ghi lại), chưa gửi chấm
        if (coAiNoi && !im && kq.giay >= 3) guiNoi(p, kq.chu, kq.giay, kq.du);
    };

    const sauPhanThi = bai.man === 'ai' || bai.man === 'cham';
    const ray: DoanRay[] = de.moDun.map((x, k) => ({ phut: phutVe(de, x), o: bai.nop.includes(k) ? 'xong' : k === bai.mo && !sauPhanThi ? 'nay' : 'chua' }));
    const dem = daLam(bai, de, bai.mo);
    const tenPhanThi = t(`deLuyen.kyNang.${m.skill}`);
    const moThoat = () => setPhieu({ o: 'thoat' });

    const cacPhieu = (
        <>
            {phieu?.o === 'tl' && (
                <Phieu tieuDe={t('thi.phieu.tieuDe')} onDong={() => setPhieu(null)}>
                    <BangTraLoi
                        de={de}
                        bai={bai}
                        mo={bai.mo}
                        onToi={(pi, cau) => {
                            setPhieu(null);
                            toiCau(pi, cau);
                        }}
                        onNop={() => setPhieu({ o: 'nop' })}
                    />
                </Phieu>
            )}
            {phieu?.o === 'nop' && (
                <HoiPhieu
                    tieuDe={t('thi.nop.hoi', { ten: tenPhanThi })}
                    chu={`${chuThieu(chuaLam(bai, de, bai.mo))} ${t('thi.nop.khongQuayLai')}`}
                    trai={t('thi.nop.xemLai')}
                    phai={t('thi.nop.nop')}
                    phaiChinh
                    onDong={() => setPhieu(null)}
                    onPhai={() => void nopPhanThi(false)}
                />
            )}
            {phieu?.o === 'thoat' && (
                <HoiPhieu
                    tieuDe={t(sauPhanThi ? 'thi.thoat.deSau' : 'thi.thoat.hoi')}
                    chu={t(sauPhanThi ? 'thi.thoat.daNop' : 'thi.thoat.giu')}
                    trai={t('thi.thoat.oLai')}
                    phai={t('thi.thoat.roi')}
                    onDong={() => setPhieu(null)}
                    onPhai={roiPhong}
                />
            )}
            {phieu?.o === 'bo-nghe' && (
                <HoiPhieu
                    tieuDe={t(ngheTt.tt === 'dang' ? 'thi.nghe.dangPhatHoi' : 'thi.nghe.chuaXongHoi')}
                    chu={t('thi.nghe.khongNgheLai', { teil: p.teil ?? p.ten })}
                    trai={t('thi.thoat.oLai')}
                    phai={t('thi.nghe.vanSang')}
                    onDong={() => setPhieu(null)}
                    onPhai={() => {
                        const sau = phieu.sau;
                        setPhieu(null);
                        boNghe(sau);
                    }}
                />
            )}
        </>
    );

    // Đang gửi một lượt nộp, hay lượt nộp vừa hỏng: một tấm giấy nói rõ đang ở đâu và làm gì tiếp
    if (gui) {
        const laCuoi = gui.viec === 'cuoi';
        return (
            <PhongThi kyNang={laCuoi ? undefined : m.skill} ten={laCuoi ? t('thi.cham.tieuDe') : undefined} con={null} ray={ray} onThoat={moThoat}>
                <TamGiay>
                    <h1 ref={tieuDe} tabIndex={-1} className="font-display text-[1.75rem] leading-[1.12] font-extrabold tracking-[-0.02em] outline-none">
                        {gui.loi ? t('thi.gui.tieuDe') : laCuoi ? t('thi.gui.dangNop') : t('thi.gui.dangNopPhan', { ten: tenPhanThi })}
                    </h1>
                    {gui.loi ? (
                        <>
                            <p role="alert" className="mt-2">
                                {gui.loi.chu}
                            </p>
                            <div className="mt-[18px] grid gap-2">
                                {gui.loi.thuLai ? (
                                    <button type="button" onClick={() => (laCuoi ? void nopCuoi() : void nopPhanThi(false))} className={NUT_GIAY_CHINH}>
                                        {t('thi.gui.thuLai')}
                                    </button>
                                ) : (
                                    <button type="button" onClick={roiPhong} className={NUT_GIAY_CHINH}>
                                        {t('thi.gui.veDe')}
                                    </button>
                                )}
                                {gui.loi.thuLai && !laCuoi && (
                                    <button type="button" onClick={() => void nopPhanThi(false, true)} className={NUT_GIAY_VIEN}>
                                        {t('thi.gui.guiSau')}
                                    </button>
                                )}
                            </div>
                        </>
                    ) : (
                        <p role="status" className="mt-2 text-ink-2">
                            {t('thi.gui.cho')}
                        </p>
                    )}
                </TamGiay>
                {cacPhieu}
            </PhongThi>
        );
    }

    if (bai.man === 'vao') {
        return (
            <PhongThi kyNang={m.skill} con={null} ray={ray} onThoat={moThoat} vuaVao={vuaVao}>
                <DauPhanThi
                    de={de}
                    m={m}
                    truoc={bai.mo > 0 ? de.moDun[bai.mo - 1].skill : null}
                    tieuDe={tieuDe}
                    onBatDau={() => {
                        setVuaVao(false);
                        doi((b) => batDauPhanThi(b, de, Date.now()));
                    }}
                />
                <BaoThi chu={bao?.chu ?? null} icon={bao?.icon} />
                {cacPhieu}
            </PhongThi>
        );
    }

    if (bai.man === 'ai') {
        return (
            <PhongThi ten={t('thi.cham.tieuDe')} con={null} ray={ray} onThoat={moThoat}>
                <DangCham ds={de.phan.filter((x) => bai.ai[x.id] !== undefined)} ai={bai.ai} coMay={de.phan.some((x) => x.skill === 'read' || x.skill === 'listen')} tieuDe={tieuDe} />
                {cacPhieu}
            </PhongThi>
        );
    }

    if (bai.man === 'cham') {
        const ds = canTuCham(bai, de);
        const k = ds[Math.min(bai.ci, ds.length - 1)];
        const ph = k === undefined ? null : de.phan[k];
        if (!ph || (ph.skill !== 'write' && ph.skill !== 'speak') || (ph.skill === 'write' && ph.kieu === 'form')) {
            return (
                <PhongThi ten={t('thi.cham.tieuDe')} con={null} ray={ray} onThoat={moThoat}>
                    <TamGiay>
                        <p role="status">{t('thi.gui.dangNop')}</p>
                    </TamGiay>
                    {cacPhieu}
                </PhongThi>
            );
        }
        const tc = bai.tc[ph.id] ?? tuChamMoi(ph);
        const cuoi = bai.ci >= ds.length - 1;
        const vietLai = ph.skill === 'write' && ph.kieu === 'rewrite';
        return (
            <PhongThi ten={t('tuChamDe.tieuDe')} phu={`${Math.min(bai.ci, ds.length - 1) + 1}/${ds.length}`} con={null} ray={ray} onThoat={moThoat}>
                {vietLai ? (
                    <TuKiemVietLai key={ph.id} p={ph} bai={bai} tieuDe={tieuDe} onDoi={(cau, o) => doi((b) => ({ ...b, vl: { ...b.vl, [ph.id]: { ...(b.vl?.[ph.id] ?? {}), [cau]: o } } }))} />
                ) : (
                    <TuCham key={ph.id} p={ph} bai={bai} tc={tc} url={layBanGhi(de.id, ph.id)?.url ?? null} tieuDe={tieuDe} onDoi={(moi) => doi((b) => ({ ...b, tc: { ...b.tc, [ph.id]: moi } }))} />
                )}
                <ChanThi hai nhan={t('thi.cham.thanhDuoi')}>
                    <ChanTuCham p={ph} tc={tc} diem={vietLai ? diemVietLai(bai, ph) : undefined} cuoi={cuoi} dangGui={false} onTiep={() => (cuoi ? void nopCuoi() : void doi((b) => ({ ...b, ci: b.ci + 1 })))} />
                </ChanThi>
                {cacPhieu}
            </PhongThi>
        );
    }

    // Đang làm một Teil. Nút Tiếp chỉ thành màu mơ khi việc chính của Teil đã xong (nghe xong, ghi xong)
    const noiXong = p.skill === 'speak' && (((bai.ghi[p.id] ?? 0) >= 3 && !bai.im.includes(p.id)) || bai.noiXong.includes(p.id));
    const chuaXong = (p.skill === 'listen' && ngheTt.tt !== 'xong') || (p.skill === 'speak' && !noiXong);
    return (
        <PhongThi kyNang={m.skill} phu={p.teil ? `${p.teil}/${m.phan.length}` : `${viTri + 1}/${m.phan.length}`} con={con} ray={ray} onThoat={moThoat}>
            {p.skill === 'listen' && (
                <TeilNghe key={p.id} p={p} tl={tlPhan} tt={ngheTt} tieuDe={tieuDe} onChon={ghiTl} onTienDo={(tt) => doi((b) => (b.nghe[p.id]?.tt === 'xong' ? b : { ...b, nghe: { ...b.nghe, [p.id]: tt } }))} />
            )}
            {p.skill === 'read' && <TeilDoc key={p.id} p={p} tl={tlPhan} tieuDe={tieuDe} onChon={ghiTl} />}
            {p.skill === 'write' && (
                <div className="flex flex-1 flex-col min-[60rem]:mx-auto min-[60rem]:w-full min-[60rem]:max-w-[47.5rem] min-[60rem]:flex-none min-[60rem]:px-4 min-[60rem]:pb-[5.5rem]">
                    {p.kieu === 'form' && <TeilBieuMau key={p.id} p={p} tl={tlPhan} tieuDe={tieuDe} onGo={ghiTl} />}
                    {p.kieu === 'rewrite' && <TeilVietLai key={p.id} p={p} tl={tlPhan} tieuDe={tieuDe} onGo={ghiTl} />}
                    {p.kieu === 'free' && <TeilVietTuDo key={p.id} p={p} chu={tlPhan.text ?? ''} tieuDe={tieuDe} onGo={(chu) => ghiTl('text', chu)} />}
                </div>
            )}
            {p.skill === 'speak' && (
                <TeilNoi
                    key={p.id}
                    p={p}
                    da={(bai.ghi[p.id] ?? 0) > 0 ? { giay: bai.ghi[p.id], chu: bai.chu[p.id] ?? '', song: bai.song[p.id] ?? [], im: bai.im.includes(p.id) } : null}
                    url={layBanGhi(de.id, p.id)?.url ?? null}
                    coAi={coAiNoi}
                    daNoiXong={bai.noiXong.includes(p.id)}
                    buocDung={buocDungGhi}
                    tieuDe={tieuDe}
                    onXong={ghiXong}
                    onDangGhi={setDangGhi}
                    onKhongMicro={() => doi((b) => ({ ...b, noiXong: [...new Set([...b.noiXong, p.id])] }))}
                />
            )}
            <ChanThi nhan={t('thi.chuyenPhan')}>
                {/* Máy hẹp hơn 360px: nút Trước chỉ còn mũi tên, để nút "Nộp phần …" không bị cắt */}
                <button type="button" onClick={truoc} disabled={viTri === 0 || dangGhi} className={NUT_THI_TOI}>
                    <ChevronLeft size={18} aria-hidden="true" />
                    <span className="max-[359px]:sr-only">{t('thi.truoc')}</span>
                </button>
                <button type="button" onClick={() => setPhieu({ o: 'tl' })} disabled={dangGhi} aria-label={t('thi.phieu.nut', { x: so(dem.xong), n: so(dem.tong) })} className={`${NUT_THI_TOI} tabular-nums`}>
                    <ListChecks size={18} aria-hidden="true" />
                    <span data-da-lam>{`${so(dem.xong)}/${so(dem.tong)}`}</span>
                </button>
                <button type="button" onClick={tiep} disabled={dangGhi} data-chinh={chuaXong ? undefined : ''} className={chuaXong ? NUT_THI_TOI : NUT_THI_CHINH}>
                    {cuoiPhanThi ? t('thi.nopPhan', { ten: tenPhanThi }) : t('thi.tiep')}
                    {!cuoiPhanThi && <ChevronRight size={18} aria-hidden="true" />}
                </button>
            </ChanThi>
            <BaoThi chu={bao?.chu ?? null} icon={bao?.icon} />
            {cacPhieu}
        </PhongThi>
    );
}

/** Câu nói rõ còn thiếu gì trước khi nộp một phần thi. */
function chuThieu({ cau, teil }: { cau: number[]; teil: string[] }): string {
    if (cau.length === 0 && teil.length === 0) return t('thi.nop.du');
    if (cau.length > 0) return t('thi.nop.thieuCau', { n: cau.length, ds: cau.join(', ') });
    return t('thi.nop.thieuTeil', { ds: teil.join(', ') });
}

/** Phiếu hỏi hai nút: nút trái là ở lại, nút phải là việc xác nhận (nền mực; phaiChinh: màu mơ, khi nộp là việc chính của màn). */
function HoiPhieu({ tieuDe, chu, trai, phai, phaiChinh = false, onDong, onPhai }: { tieuDe: string; chu: string; trai: string; phai: string; phaiChinh?: boolean; onDong: () => void; onPhai: () => void }) {
    return (
        <Phieu tieuDe={tieuDe} onDong={onDong}>
            <p>{chu}</p>
            <div className="mt-[18px] grid grid-cols-2 gap-2">
                <button type="button" onClick={onDong} className={NUT_GIAY_VIEN}>
                    {trai}
                </button>
                <button type="button" onClick={onPhai} className={phaiChinh ? NUT_GIAY_CHINH : NUT_GIAY_MUC}>
                    {phai}
                </button>
            </div>
        </Phieu>
    );
}
