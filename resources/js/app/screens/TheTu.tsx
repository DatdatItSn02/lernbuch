import { ChevronLeft, ChevronRight, Ellipsis, Mic, PauseCircle, Snail, Volume2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Article, coDang, DongDang, tenSacThai, TuDuc } from '../components/Article';
import { NutPhatAm, useCoMayCham } from '../components/ai/ChamPhatAm';
import { CauBamDuoc } from '../components/CauBamDuoc';
import { GiaiThich } from '../components/GiaiThich';
import { HinhSao } from '../components/HinhSao';
import { KhungXuong, Xuong } from '../components/KhungXuong';
import { docMoRong, KhoiMoRong, NguonPhienAm } from '../components/MoRongThe';
import { HopGhiChu } from '../components/nguPhap/HopGhiChu';
import { NutVe } from '../components/NutVe';
import { Phieu } from '../components/Phieu';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { GhiGon } from '../components/theTu/GhiGon';
import { PhieuCuaThe } from '../components/theTu/PhieuCuaThe';
import { useTamNgung } from '../components/theTu/tamNgung';
import { coTabAi } from '../lib/ai';
import { api } from '../lib/api';
import { useCoGiongDuc, useCoMau } from '../lib/coMau';
import { useTuDau } from '../lib/duongVe';
import { coMicro } from '../lib/ghiAm';
import { suaHoacCho } from '../lib/ghiSau';
import { nghiaChinh } from '../lib/luyen';
import { tachTen, tenLoaiTu, type MaoTu, type SoTay, type TheChiTiet } from '../lib/noiDung';
import { rung } from '../lib/rung';
import { quenDaTai, taiTruoc, useApi } from '../lib/useApi';
import { useNghe } from '../lib/useNghe';
import { useTitle } from '../lib/useTitle';
import { useVuotNgang } from '../lib/vuot';
import { useStore } from '../state/store';
import { useTaiKhoan } from '../state/taiKhoan';
import { KhongThay } from './KhongThay';
import { t, type Khoa } from '../i18n';
import { tGhep } from '../i18n/ghep';

type TabId = 'nghia' | 'ngu-phap' | 'ghi-chu' | 'ai';
type Tab = { id: TabId; readonly label: string };
const TABS: readonly Tab[] = [
    { id: 'nghia', get label() { return t('theTu.tabNghia'); } },
    { id: 'ngu-phap', get label() { return t('khung.nguPhap'); } },
    { id: 'ghi-chu', get label() { return t('theTu.tabGhiChu'); } },
];
/** Tab Hỏi AI: chỉ có khi AI mở cho tài khoản này (xem lib/ai.ts). Phần AI tải riêng, lúc mở tab. */
const TAB_AI: Tab = { id: 'ai', get label() { return t('ai.tab'); } };
const TabHoiAi = lazy(() => import('./ai/TabHoiAi'));

// short: mã ngắn trên nút (giữ nguyên ở mọi ngôn ngữ giao diện)
const GENDER_NAME = { der: 'theTu.giongDuc', die: 'theTu.giongCai', das: 'theTu.giongTrung' } as const satisfies Record<MaoTu, Khoa>;
const PRONOUNS = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie/Sie'];
const IMPERATIV = ['du', 'ihr', 'Sie'];
export const NOTE_MAX = 500;
/** Ngừng gõ ghi chú chừng này thì lưu. */
export const CHO_LUU_GHI_CHU_MS = 600;

export function TheTu() {
    const { ma = '' } = useParams();
    if (!/^\d+$/.test(ma)) {
        return <KhongThay title={t('theTu.khongCo')} message={t('theTu.khongCoMoTa')} back={{ to: '/chu-de', label: t('chung.veDanhSachChuDe') }} />;
    }
    return <WordSheet key={ma} id={ma} />;
}

/** Từ 56rem: thẻ hai cột (từ và các nút bên trái, nghĩa bên phải), cả thẻ lọt một màn máy tính. */
const HAI_COT = 'min-[56rem]:grid min-[56rem]:grid-cols-[23.75rem_minmax(0,1fr)]';
const KHUNG = 'mx-auto max-w-[61.25rem] px-4 pt-1.5 md:px-0 md:pt-0';
/** Không cắt phần tràn: bảng tra chữ mở ra ngoài mép dưới thẻ; thẻ tự cắt thì trình duyệt cuộn bên trong thẻ và đẩy mất hàng nút. */
const THE = `rounded-lg border border-line bg-sheet shadow-sheet ${HAI_COT}`;
const O44 = 'grid size-11 shrink-0 place-items-center rounded-md transition-colors duration-200';
const O_VIEN = `${O44} border border-line-strong hover:bg-sunken`;
const O_TRON = `${O44} text-ink-2 hover:bg-sunken hover:text-ink`;
const CO_TU = 'text-[clamp(1.375rem,100cqi/var(--n)/0.6,2rem*var(--type-scale))] min-[56rem]:text-[clamp(1.375rem,100cqi/var(--n)/0.6,2.5rem*var(--type-scale))]';

function WordSheet({ id }: { id: string }) {
    const { duLieu, loi, taiLai, sua } = useApi<{ data: TheChiTiet }>(`/the/${id}`);
    const word = duLieu?.data;
    useTitle(word?.front ?? '');

    if (loi?.trangThai === 404) {
        return <KhongThay title={t('theTu.khongCo')} message={t('theTu.khongCoMoTa')} back={{ to: '/chu-de', label: t('chung.veDanhSachChuDe') }} />;
    }
    if (!word) return <div className={KHUNG}>{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <XuongThe />}</div>;
    return <The key={word.id} word={word} taiLai={taiLai} sua={sua} />;
}

/** Khung chờ đúng hình của thẻ. */
function XuongThe() {
    return (
        <KhungXuong>
            <div className="flex min-h-11 items-center justify-between">
                <Xuong className="h-5 w-32" />
                <Xuong className="h-5 w-24" />
            </div>
            <div className={`mt-1 ${THE}`}>
                <div className="p-4 min-[56rem]:p-6">
                    <Xuong className="h-9 w-48" />
                    <Xuong className="mt-3 h-5 w-36" />
                    <Xuong className="mt-3 h-7 w-28" />
                    <Xuong className="mt-4 h-11 w-52" />
                </div>
                <div className="border-t border-line p-4 min-[56rem]:border-t-0 min-[56rem]:border-l min-[56rem]:p-6">
                    <Xuong className="h-7 w-40" />
                    <Xuong className="mt-6 h-16" />
                    <Xuong className="mt-2 h-16" />
                </div>
            </div>
        </KhungXuong>
    );
}

/** Đang gõ, đang mở phiếu, hay đang ở trong một dãy tự dùng phím mũi tên (tab, chữ của câu ví dụ). */
const giuMuiTen = (el: EventTarget | null) =>
    el instanceof HTMLElement && !!el.closest('input, textarea, select, [role="tablist"], [role="radiogroup"], [role="group"], [role="dialog"], [role="region"]');

function The({ word, taiLai, sua }: { word: TheChiTiet; taiLai: () => void; sua: (doi: (cu: { data: TheChiTiet }) => { data: TheChiTiet }) => void }) {
    const navigate = useNavigate();
    const { nav } = word;
    // Sang từ trước, từ sau thì nút quay lại vẫn về màn đã mở thẻ (danh sách đang lọc, bài đang học)
    const { duong: tuDau } = useTuDau();
    const link = (huong: 'truoc' | 'sau') => {
        const den = huong === 'truoc' ? nav?.prev : nav?.next;
        return den ? { front: den.front, to: `/tu/${den.id}`, state: { ...(tuDau ? { tu: tuDau, qua: true } : {}), vao: huong === 'truoc' ? 'trai' : 'phai' } } : null;
    };
    const truoc = link('truoc');
    const sau = link('sau');
    const sang = (l: typeof truoc) => (l ? () => void navigate(l.to, { state: l.state }) : null);

    const khung = useRef<HTMLElement>(null);
    useVuotNgang(khung, { truoc: sang(truoc), sau: sang(sau), bat: !!nav });
    useEffect(() => {
        const phim = (e: globalThis.KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.defaultPrevented || giuMuiTen(e.target) || document.querySelector('[data-phieu]')) return;
            const di = e.key === 'ArrowLeft' ? sang(truoc) : e.key === 'ArrowRight' ? sang(sau) : null;
            if (!di) return;
            e.preventDefault();
            di();
        };
        window.addEventListener('keydown', phim);
        return () => window.removeEventListener('keydown', phim);
    });
    // Tải sẵn hai thẻ bên cạnh để sang là có ngay
    const [maTruoc, maSau] = [nav?.prev?.id, nav?.next?.id];
    useEffect(() => {
        const hen = setTimeout(() => {
            if (maSau !== undefined) taiTruoc(`/the/${maSau}`);
            if (maTruoc !== undefined) taiTruoc(`/the/${maTruoc}`);
        }, 400);
        return () => clearTimeout(hen);
    }, [maTruoc, maSau]);

    // Sao và ghi chú đổi riêng từng phần: lưu ghi chú không ghi đè sao vừa bấm, và ngược lại
    const doiSoTay = (moi: Partial<SoTay>) =>
        sua((cu) => ({ data: { ...cu.data, bookmark: { ...cu.data.bookmark, ...moi }, starred: moi.starred ?? cu.data.starred } }));

    const tenChuDe = word.topic ? tachTen(word.topic.name, '—')[0] : '';
    return (
        <div className={KHUNG}>
            <div className="flex items-center justify-between gap-2">
                <nav aria-label={t('chung.viTri')} className="min-w-0">
                    {word.topic ? <NutVe macDinh={`/chu-de/${word.topic.slug}`} nhan={tenChuDe} /> : <NutVe macDinh="/tra-tu" nhan={t('khung.traTu')} />}
                </nav>
                {nav && (
                    <nav aria-label={t('theTu.tuKhac')} className="-mr-2 flex shrink-0 items-center text-label font-bold text-ink-2 tabular-nums md:mr-0">
                        <NutSang l={truoc} khoa="theTu.tuTruoc" Hinh={ChevronLeft} />
                        <span className="min-w-12 text-center">{t('chuDe.trangTrenTong', { trang: nav.index, tong: nav.total })}</span>
                        <NutSang l={sau} khoa="theTu.tuSau" Hinh={ChevronRight} />
                    </nav>
                )}
            </div>

            <article ref={khung} className={`mt-0.5 touch-pan-y ${THE}`}>
                <DauThe word={word} doiSoTay={doiSoTay} taiLai={taiLai} />
                <NoiDungThe word={word} doiSoTay={doiSoTay} />
            </article>
        </div>
    );
}

function NutSang({ l, khoa, Hinh }: { l: { front: string; to: string; state: object } | null; khoa: 'theTu.tuTruoc' | 'theTu.tuSau'; Hinh: typeof ChevronLeft }) {
    if (!l) {
        return (
            <span aria-hidden="true" className={`${O44} opacity-30`}>
                <Hinh size={20} />
            </span>
        );
    }
    return (
        <Link to={l.to} state={l.state} aria-label={t(khoa, { tu: l.front })} className={O_TRON}>
            <Hinh size={20} aria-hidden="true" />
        </Link>
    );
}

/** Ảnh của từ: điện thoại là ô nhỏ cạnh từ (bấm thì xem lớn), máy tính là ảnh rộng trên đầu cột trái. */
function AnhDau({ word }: { word: TheChiTiet }) {
    const [loi, setLoi] = useState(false);
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    if (!word.image_url || loi) return null;
    return (
        <>
            <button
                ref={nut}
                type="button"
                onClick={() => setMo(true)}
                aria-label={t('theTu.xemAnhLon')}
                data-anh-the
                className="col-start-2 row-start-1 size-23 overflow-hidden rounded-md bg-sunken max-[24rem]:size-18 min-[56rem]:col-span-2 min-[56rem]:col-start-1 min-[56rem]:mb-3.5 min-[56rem]:aspect-[16/10] min-[56rem]:size-auto min-[56rem]:w-full"
            >
                <img src={word.image_url} width={640} height={480} alt="" decoding="async" onError={() => setLoi(true)} className="block size-full object-cover" />
            </button>
            {mo && (
                <Phieu tieuDe={<TuDuc the={word} />} langTieuDe="de" onDong={() => setMo(false)} nut={nut}>
                    <img src={word.image_url} width={640} height={480} alt="" className="mt-1 block w-full rounded-md" />
                </Phieu>
            )}
        </>
    );
}

/** Đầu thẻ: từ, dạng và phiên âm, nhãn, rồi một hàng nút (nghe, nghe chậm, ghi âm; sao, thêm lựa chọn). */
function DauThe({ word, doiSoTay, taiLai }: { word: TheChiTiet; doiSoTay: (s: Partial<SoTay>) => void; taiLai: () => void }) {
    const { toi } = useTaiKhoan();
    const id = useId();
    const [loiSao, setLoiSao] = useState(false);
    const [moGhi, setMoGhi] = useState(false);
    const [moThem, setMoThem] = useState(false);
    const nutThem = useRef<HTMLButtonElement>(null);
    const tamNgung = useTamNgung(word.id, word.suspended === true);
    const { dang, phat, loi: loiNghe } = useNghe();
    const mayCham = useCoMayCham();
    // Không có bài mẫu để nghe đối chiếu thì không mời ghi âm (người dùng 23/12)
    const coGhi = useCoMau(word.audio) && (mayCham || coMicro());
    const coThem = !!toi && !toi.guest;

    const batSao = async () => {
        const sao = !word.bookmark.starred;
        rung(sao ? 'dung' : 'cham');
        setLoiSao(false);
        doiSoTay({ starred: sao });
        try {
            const kq = await suaHoacCho<{ data: SoTay }>(`/the/${word.id}/so-tay`, { starred: sao });
            // Mất mạng ('cho'): giữ sao vừa bấm, hàng ghi sau gửi khi có mạng
            if (kq === 'cho') return;
            doiSoTay({ starred: kq.data.starred });
            quenDaTai();
        } catch {
            doiSoTay({ starred: !sao });
            setLoiSao(true);
        }
    };
    // Sắc thái theo tiếng giao diện (G3 tuần 6); chữ máy chủ chưa nhận ra thì hiện nguyên như trước
    const reg = word.extra?.register;
    const sacThai = tenSacThai(word) ?? (typeof reg === 'string' ? reg : null);
    const { ipa } = docMoRong(word.extra);
    const laCau = word.front.length > 30;
    const chuDaiNhat = Math.max(...word.front.split(/[\s-]+/).map((x) => x.length));
    const loaiTu = tenLoaiTu(word.pos);
    const nhan = [word.level, loaiTu && loaiTu.charAt(0).toUpperCase() + loaiTu.slice(1), sacThai, word.own ? t('boThe.theTuViet') : null].filter((x): x is string => !!x);
    const coDangTu = coDang(word);
    const laSoNhieu = word.pos === 'noun' && !!word.forms && word.forms !== '–' && !word.stems;

    return (
        <header data-dau-the className="grid grid-cols-[minmax(0,1fr)_auto] content-start gap-x-3.5 p-4 pb-3.5 min-[56rem]:p-6">
            <AnhDau word={word} />
            <div className="@container col-start-1 row-start-1 min-w-0 min-[56rem]:col-span-2 min-[56rem]:row-start-auto">
                {/* Cỡ chữ co theo bề ngang cột để chữ dài nhất của từ nằm trọn một dòng (khoảng 0,6 em mỗi chữ cái); quá dài mới ngắt */}
                <h1
                    lang="de"
                    style={{ '--n': chuDaiNhat } as CSSProperties}
                    className={`font-display leading-[1.12] font-extrabold tracking-[-0.025em] break-words hyphens-auto ${laCau ? 'text-headline' : CO_TU}`}
                >
                    <TuDuc the={word} />
                </h1>
                {(coDangTu || ipa) && (
                    <p className="mt-1.5 text-ink-2">
                        {coDangTu && (
                            <span className="font-semibold text-ink">
                                {laSoNhieu && <span className="sr-only">{t('hocL.soNhieu')} </span>}
                                <DongDang the={word} />
                            </span>
                        )}
                        {coDangTu && ipa && <span aria-hidden="true"> · </span>}
                        {ipa && (
                            <span lang="de-fonipa" aria-label={t('theTu.phienAm', { ipa })} data-phien-am className="whitespace-nowrap">
                                /{ipa}/
                            </span>
                        )}
                    </p>
                )}
                {nhan.length > 0 && (
                    <ul className="mt-2.5 flex flex-wrap gap-1.5 text-label font-semibold">
                        {nhan.map((x) => (
                            <li key={x} className="rounded-[6px] bg-sunken px-2 py-1">
                                {x}
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <div className="col-span-2 mt-3.5 flex items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => void phat(word.front, { khoa: 'nghe', url: word.audio })}
                    aria-busy={dang === 'nghe'}
                    className="inline-flex min-h-11 items-center gap-2 rounded-md bg-tim pr-4 pl-3 font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong max-[22rem]:px-3"
                >
                    <Volume2 size={20} aria-hidden="true" className={dang === 'nghe' ? 'animate-pulse' : ''} />
                    <span className="max-[22rem]:sr-only">{t('nghe.nghe')}</span>
                </button>
                <button type="button" onClick={() => void phat(word.front, { khoa: 'cham', url: word.audio, cham: true })} aria-busy={dang === 'cham'} aria-label={t('nghe.cham')} title={t('nghe.cham')} className={O_VIEN}>
                    <Snail size={20} aria-hidden="true" className={dang === 'cham' ? 'animate-pulse' : ''} />
                </button>
                {coGhi && (
                    <button
                        type="button"
                        onClick={() => setMoGhi((x) => !x)}
                        aria-expanded={moGhi}
                        aria-controls={moGhi ? `${id}-ghi` : undefined}
                        aria-label={t(mayCham ? 'phatAm.nut' : 'ghiNghe.khoi')}
                        title={t(mayCham ? 'phatAm.nut' : 'ghiNghe.khoi')}
                        className={`${O44} border ${moGhi ? 'border-tim bg-tim text-on-tim' : 'border-line-strong hover:bg-sunken'}`}
                    >
                        <Mic size={20} aria-hidden="true" />
                    </button>
                )}
                <span className="flex-1" />
                <button type="button" aria-pressed={word.bookmark.starred} onClick={() => void batSao()} aria-label={t('theTu.danhDauSao')} title={t('theTu.danhDauSao')} className={O_TRON}>
                    <HinhSao bat={word.bookmark.starred} co={22} />
                </button>
                {coThem && (
                    <button ref={nutThem} type="button" onClick={() => setMoThem(true)} aria-haspopup="dialog" aria-label={t('theTu.them')} title={t('theTu.them')} className={O_TRON}>
                        <Ellipsis size={22} aria-hidden="true" />
                    </button>
                )}
            </div>

            {coGhi && moGhi && (
                <div id={`${id}-ghi`} className="lb-doi col-span-2 mt-2.5">
                    {mayCham ? (
                        <div className="rounded-md bg-sunken px-3 py-2.5 *:mt-0">
                            <NutPhatAm cardId={word.id} chu={word.front} url={word.audio} batDauNgay />
                        </div>
                    ) : (
                        <GhiGon mau={{ chu: word.front, url: word.audio }} toiDaGiay={15} />
                    )}
                </div>
            )}
            {loiNghe && (
                <p role="status" className="col-span-2 mt-2 text-label text-danger-ink">
                    {loiNghe}
                </p>
            )}
            {(loiSao || (tamNgung.loi && !moThem)) && (
                <p role="alert" className="col-span-2 mt-2 text-label text-danger-ink">
                    {t('theTu.luuLoi')}
                </p>
            )}
            {coThem && tamNgung.ngung && (
                <div className="col-span-2 mt-3 flex items-center gap-2 rounded-md bg-sunken py-1 pr-1 pl-3">
                    <PauseCircle size={18} aria-hidden="true" className="shrink-0 text-ink-2" />
                    <p role="status" className="min-w-0 flex-1 text-label font-semibold">
                        {t('theTu.dangTamNgung')}
                    </p>
                    <button type="button" disabled={tamNgung.dangGui} onClick={() => void tamNgung.doi()} className="min-h-11 rounded-md px-3 text-label font-bold underline underline-offset-2 hover:bg-sheet disabled:opacity-60">
                        {t('theTu.hocLai')}
                    </button>
                </div>
            )}
            {moThem && <PhieuCuaThe the={word} tamNgung={tamNgung} onDong={() => setMoThem(false)} onSua={taiLai} nut={nutThem} />}
        </header>
    );
}

/** Các tab của thẻ. Đổi tab bằng phím mũi tên, Home, End; tab Ngữ pháp chỉ có khi thẻ có gì để nói về ngữ pháp. */
function NoiDungThe({ word, doiSoTay }: { word: TheChiTiet; doiSoTay: (s: Partial<SoTay>) => void }) {
    const baseId = useId();
    const { toi } = useTaiKhoan();
    const [tab, setTab] = useState<TabId>('nghia');
    const tabsRef = useRef<HTMLDivElement>(null);
    // Đang mở tab Hỏi AI thì giữ tab dù trạng thái vừa đổi (vd khai ngày sinh xong mà chưa đủ tuổi: vẫn thấy câu giải thích)
    // Thẻ tự viết (G5 tuần 1) chưa dùng AI
    const coAi = (coTabAi(toi?.ai) || tab === 'ai') && word.own !== true;
    const tabs = [...TABS, TAB_AI].filter((x) => (x.id !== 'ngu-phap' || coNguPhap(word)) && (x.id !== 'ai' || coAi));

    const mo = (x: TabId) => {
        if (x !== tab) rung('chon');
        setTab(x);
    };
    const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
        const i = tabs.findIndex((tb) => tb.id === tab);
        const to =
            e.key === 'ArrowRight' ? (i + 1) % tabs.length
            : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length
            : e.key === 'Home' ? 0
            : e.key === 'End' ? tabs.length - 1
            : null;
        if (to === null) return;
        e.preventDefault();
        mo(tabs[to].id);
        tabsRef.current?.querySelector<HTMLButtonElement>(`[data-tab="${tabs[to].id}"]`)?.focus();
    };
    return (
        <div className="min-w-0 border-line max-[56rem]:border-t min-[56rem]:border-l">
            <div
                ref={tabsRef}
                role="tablist"
                aria-label={t('theTu.thongTin')}
                onKeyDown={onTabKey}
                className="flex overflow-x-auto overflow-y-hidden border-b border-line px-1.5 [scrollbar-width:none] min-[56rem]:px-3.5 [&::-webkit-scrollbar]:hidden"
            >
                {tabs.map((tb) => {
                    const on = tb.id === tab;
                    return (
                        <button
                            key={tb.id}
                            type="button"
                            role="tab"
                            data-tab={tb.id}
                            id={`${baseId}-tab-${tb.id}`}
                            aria-selected={on}
                            aria-controls={on ? `${baseId}-panel-${tb.id}` : undefined}
                            tabIndex={on ? 0 : -1}
                            onClick={() => mo(tb.id)}
                            className={`relative min-h-12 shrink-0 px-2.5 text-label font-semibold whitespace-nowrap transition-colors duration-200 after:absolute after:inset-x-2.5 after:bottom-0 after:h-[3px] after:rounded-t-[3px] after:transition-colors ${
                                on ? 'text-ink after:bg-ink' : 'text-ink-2 after:bg-transparent hover:text-ink'
                            }`}
                        >
                            {tb.label}
                        </button>
                    );
                })}
            </div>
            <div
                key={tab}
                role="tabpanel"
                id={`${baseId}-panel-${tab}`}
                aria-labelledby={`${baseId}-tab-${tab}`}
                tabIndex={0}
                className="lb-doi p-4 pb-5 min-[56rem]:px-6 min-[56rem]:py-5.5"
            >
                {tab === 'nghia' && <MeaningTab word={word} />}
                {tab === 'ngu-phap' && <GrammarTab word={word} />}
                {tab === 'ghi-chu' && <NoteTab word={word} onLuu={doiSoTay} />}
                {tab === 'ai' && (
                    <Suspense fallback={<DangTai />}>
                        <TabHoiAi cardId={word.id} />
                    </Suspense>
                )}
            </div>
        </div>
    );
}

/** Tên nhỏ của một phần trong tab Nghĩa. */
const TenPhan = ({ children }: { children: ReactNode }) => <h2 className="mt-4 mb-1.5 text-label font-bold text-ink-2">{children}</h2>;

function MeaningTab({ word }: { word: TheChiTiet }) {
    // Đợt 27: tiếng của nghĩa chỉ chọn ở Cài đặt (ba ô VI, EN, 中 ở đây đã bỏ)
    const { langs } = useStore().settings;
    const none = !langs.vi && !langs.en && !langs.zh;
    // Nghĩa chính chữ lớn (tiếng giao diện trước; thẻ không có nghĩa ở tiếng nào đang bật thì vẫn hiện nghĩa có được), các tiếng khác nhỏ hơn
    const chinh = none ? '' : nghiaChinh(word, langs);
    const tiengChinh = TIENG.find((l) => word.meanings[l] === chinh);
    const khac = TIENG.filter((l) => l !== tiengChinh && langs[l] && word.meanings[l]);
    const moRong = docMoRong(word.extra);
    return (
        <>
            {chinh && tiengChinh && (
                <dl>
                    <div>
                        <dt className="sr-only">{t(`ngonNgu.${tiengChinh}`)}</dt>
                        <dd lang={tiengChinh} data-nghia-chinh className={`font-display text-[calc(1.375rem*var(--type-scale))] leading-tight font-extrabold break-words ${tiengChinh === 'zh' ? 'font-zh' : ''}`}>
                            {chinh}
                        </dd>
                    </div>
                    {khac.map((l) => (
                        <div key={l}>
                            <dt className="sr-only">{t(`ngonNgu.${l}`)}</dt>
                            <dd lang={l} className={`mt-0.5 break-words text-ink-2 ${l === 'zh' ? 'font-zh' : ''}`}>
                                {word.meanings[l]}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
            {none && (
                <p className="text-ink-2">
                    {tGhep('theTu.tatNghiaCaiDat', {
                        caiDat: (
                            <Link to="/cai-dat/viec-hoc" className="font-semibold text-ink underline underline-offset-2">
                                {t('khung.caiDat')}
                            </Link>
                        ),
                    })}
                </p>
            )}
            <GiaiThich chu={word.explain} className="mt-4" />
            <KhoiMoRong m={moRong} />

            {word.examples.length > 0 && (
                <>
                    <TenPhan>{t('theTu.viDu')}</TenPhan>
                    <ul className="space-y-1.5">
                        {word.examples.map((ex) => (
                            <ViDu key={ex.sentence} ex={ex} />
                        ))}
                    </ul>
                </>
            )}

            {word.note && (
                <>
                    <TenPhan>{t('theTu.ghiChuNoiDung')}</TenPhan>
                    <p lang={word.vi?.includes('note') ? 'vi' : undefined} className="whitespace-pre-line">
                        {word.note}
                    </p>
                </>
            )}
            {word.tip && (
                <HopGhiChu loai="meo" lang={word.vi?.includes('tip') ? 'vi' : undefined}>
                    {word.tip}
                </HopGhiChu>
            )}
            {word.mt && <p className="mt-3 text-label text-ink-2">{t('chung.dichMay')}</p>}
            <NguonPhienAm m={moRong} className="mt-4" />
        </>
    );
}
const TIENG = ['vi', 'en', 'zh'] as const;

/** Một câu ví dụ: câu (bấm một chữ để tra), nghĩa, nút nghe ở cuối ô; máy chấm phát âm dùng được thì có thêm nút đọc theo. */
function ViDu({ ex }: { ex: TheChiTiet['examples'][number] }) {
    const { langs } = useStore().settings;
    const { dang, phat, loi } = useNghe();
    const mayCham = useCoMayCham();
    const coGiong = useCoGiongDuc();
    const coDocTheo = mayCham && coGiong && ex.id !== undefined;
    const [moDoc, setMoDoc] = useState(false);
    return (
        <li className="rounded-md bg-sunken py-1 pr-1 pl-3.5" data-vi-du>
            <div className="flex items-center gap-0.5">
                <div className="min-w-0 flex-1 py-1.5">
                    <CauBamDuoc
                        cau={ex.sentence}
                        className="font-semibold"
                        sauCau={TIENG.map((l) =>
                            langs[l] && ex.translations[l] ? (
                                <p key={l} lang={l} className={`text-label leading-snug text-ink-2 ${l === 'zh' ? 'font-zh' : ''}`}>
                                    {ex.translations[l]}
                                </p>
                            ) : null,
                        )}
                    />
                </div>
                {coDocTheo && (
                    <button type="button" onClick={() => setMoDoc((x) => !x)} aria-expanded={moDoc} aria-label={t('phatAm.nutViDu')} title={t('phatAm.nutViDu')} className={`${O44} ${moDoc ? 'bg-tim text-on-tim' : 'text-ink-2 hover:bg-sheet hover:text-ink'}`}>
                        <Mic size={20} aria-hidden="true" />
                    </button>
                )}
                <button type="button" onClick={() => void phat(ex.sentence)} aria-busy={dang !== null} aria-label={t('nghe.viDu')} className={`${O44} text-ink-2 hover:bg-sheet hover:text-ink`}>
                    <Volume2 size={20} aria-hidden="true" className={dang !== null ? 'animate-pulse text-ink' : ''} />
                </button>
            </div>
            {loi && (
                <p role="status" className="pb-2 text-label text-danger-ink">
                    {loi}
                </p>
            )}
            {coDocTheo && moDoc && (
                <div className="lb-doi pr-2 pb-2.5 *:mt-0">
                    <NutPhatAm exampleId={ex.id} chu={ex.sentence} nhan={t('phatAm.nutViDu')} batDauNgay />
                </div>
            )}
        </li>
    );
}

/** Bảng chia 6 ngôi (ich … sie/Sie). */
function BangChia({ tieuDe, dang }: { tieuDe: string; dang: string[] }) {
    return (
        <table className="w-full max-w-sm text-left">
            <caption className="mb-2 text-left text-label font-semibold text-ink-2">{tieuDe}</caption>
            <tbody lang="de" className="divide-y divide-line">
                {dang.slice(0, 6).map((form, i) => (
                    <tr key={PRONOUNS[i]}>
                        <th scope="row" className="py-2 pr-6 font-normal text-ink-2">
                            {PRONOUNS[i]}
                        </th>
                        <td className="py-2 font-semibold">{form}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

/** Thẻ có gì để nói ở tab Ngữ pháp không (cùng điều kiện với GrammarTab): câu, cụm từ thì thường không. */
const coNguPhap = (w: TheChiTiet): boolean => (w.pos === 'noun' && !!w.article) || !!w.verb || (!!w.forms && w.forms !== '–');

function GrammarTab({ word }: { word: TheChiTiet }) {
    const v = word.verb;
    if (word.pos === 'noun' && word.article) {
        return (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3">
                <dt className="text-ink-2">{t('theTu.giong')}</dt>
                <dd>
                    <span lang="de">
                        <Article gender={word.article} />
                    </span>{' '}
                    ({t(GENDER_NAME[word.article])})
                </dd>
                <dt className="text-ink-2">{t('theTu.soIt')}</dt>
                <dd className="font-semibold">
                    <TuDuc the={word} />
                </dd>
                {word.forms && (
                    <>
                        <dt className="text-ink-2">{t('theTu.soNhieu')}</dt>
                        <dd className="font-semibold">
                            <DongDang the={word} />
                        </dd>
                    </>
                )}
            </dl>
        );
    }
    if (v) {
        const chia = v.conjugation;
        return (
            <>
                {(v.form_er || v.preterite || v.perfect) && (
                    <table className="w-full text-left">
                        <caption className="mb-2 text-left text-label font-semibold text-ink-2">{t('theTu.baDang')}</caption>
                        <thead>
                            <tr className="border-b border-line text-label text-ink-2">
                                <th scope="col" className="py-2 pr-4 font-semibold">
                                    {t('theTu.hienTai3')}
                                </th>
                                <th scope="col" className="py-2 pr-4 font-semibold">
                                    {t('theTu.quaKhu')}
                                </th>
                                <th scope="col" className="py-2 font-semibold">
                                    {t('theTu.perfekt')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr lang="de">
                                {[v.form_er, v.preterite, v.perfect].map((x, i) => (
                                    <td key={i} className="py-2 pr-4 font-semibold">
                                        {x ?? '–'}
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                )}
                {v.auxiliary && (
                    <p className="mt-3 text-label text-ink-2">
                        {t('theTu.troDongTu')}:{' '}
                        <span lang="de" className="font-semibold text-ink">
                            {v.auxiliary}
                        </span>
                    </p>
                )}
                {v.is_separable && v.prefix && <p className="mt-1 text-label text-ink-2">{t('theTu.tienTo', { tienTo: v.prefix })}</p>}
                {/* Máy tính: ba thì đứng cạnh nhau; điện thoại: xếp dọc */}
                {(chia?.pres || chia?.prat || chia?.perf) && (
                    <div className="mt-6 grid gap-6 md:grid-cols-3 md:gap-5">
                        {chia?.pres && <BangChia tieuDe={t('theTu.chiaHienTai')} dang={chia.pres} />}
                        {chia?.prat && <BangChia tieuDe={t('theTu.chiaQuaKhu')} dang={chia.prat} />}
                        {chia?.perf && <BangChia tieuDe={t('theTu.chiaPerfekt')} dang={chia.perf} />}
                    </div>
                )}
                {chia?.imp && (
                    <table className="mt-6 w-full max-w-sm text-left">
                        <caption className="mb-2 text-left text-label font-semibold text-ink-2">{t('theTu.menhLenh')}</caption>
                        <tbody lang="de" className="divide-y divide-line">
                            {chia.imp.slice(0, 3).map((form, i) => (
                                <tr key={IMPERATIV[i]}>
                                    <th scope="row" className="py-2 pr-6 font-normal text-ink-2">
                                        {IMPERATIV[i]}
                                    </th>
                                    <td className="py-2 font-semibold">{form}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </>
        );
    }
    // Tính từ: "süßer · am süßesten" là so sánh hơn và so sánh nhất
    const soSanh = (word.pos === 'adj' || word.pos === 'adj_adv') && word.forms ? word.forms.split(' · ') : [];
    if (soSanh.length === 2) {
        return (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3">
                <dt className="text-ink-2">{t('theTu.nguyenDang')}</dt>
                <dd lang="de" className="font-semibold">
                    {word.front}
                </dd>
                <dt className="text-ink-2">{t('theTu.soSanhHon')}</dt>
                <dd lang="de" className="font-semibold">
                    {soSanh[0]}
                </dd>
                <dt className="text-ink-2">{t('theTu.soSanhNhat')}</dt>
                <dd lang="de" className="font-semibold">
                    {soSanh[1]}
                </dd>
            </dl>
        );
    }
    if (word.forms && word.forms !== '–') {
        const nhan: Khoa = word.collection === 'verbprep' ? 'theTu.gioiTuCach' : word.pos === 'verb' || word.pos === 'sepverb' ? 'theTu.dangChia' : 'theTu.dang';
        return (
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3">
                <dt className="text-ink-2">{t('theTu.nguyenMau')}</dt>
                <dd className="font-semibold">
                    <TuDuc the={word} />
                </dd>
                <dt className="text-ink-2">{t(nhan)}</dt>
                <dd lang="de" className="font-semibold">
                    {word.forms}
                </dd>
            </dl>
        );
    }
    return null;
}

type TrangThaiLuu = 'yen' | 'cho' | 'dang-luu' | 'da-luu' | 'se-luu' | 'loi';

/** Ghi chú riêng: ngừng gõ thì tự lưu lên tài khoản; rời trang khi còn chữ chưa lưu thì gửi nốt. */
function NoteTab({ word, onLuu }: { word: TheChiTiet; onLuu: (s: Partial<SoTay>) => void }) {
    const id = useId();
    const [text, setText] = useState(word.bookmark.note ?? '');
    const [luu, setLuu] = useState<TrangThaiLuu>('yen');
    const daGui = useRef(word.bookmark.note ?? '');
    const choGui = useRef<string | null>(null);
    const lanGui = useRef(0);

    const gui = async (chu: string) => {
        const lan = ++lanGui.current;
        choGui.current = null;
        setLuu('dang-luu');
        try {
            const kq = await suaHoacCho<{ data: SoTay }>(`/the/${word.id}/so-tay`, { note: chu });
            if (lan !== lanGui.current) return;
            if (kq === 'cho') {
                // Mất mạng: ghi chú đã cất vào hàng ghi sau, giữ trên thẻ đang hiện
                daGui.current = chu;
                onLuu({ note: chu });
                setLuu('se-luu');
                return;
            }
            daGui.current = kq.data.note ?? '';
            onLuu({ note: kq.data.note });
            quenDaTai();
            setLuu('da-luu');
        } catch {
            if (lan !== lanGui.current) return;
            choGui.current = chu;
            setLuu('loi');
        }
    };

    // Ngừng gõ thì lưu
    useEffect(() => {
        if (text === daGui.current && choGui.current === null) return;
        choGui.current = text;
        const hen = window.setTimeout(() => void gui(text), CHO_LUU_GHI_CHU_MS);
        return () => window.clearTimeout(hen);
        // gui dùng giá trị mới nhất qua ref; chỉ chạy lại khi chữ đổi
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text]);

    // Rời trang (đóng tab, chuyển trang, sang tab khác của thẻ) khi còn chữ chưa gửi: gửi nốt bằng keepalive
    // (trình duyệt giữ yêu cầu dù trang đã đóng) và giữ chữ đó trên thẻ đang hiện
    const luuRef = useRef(onLuu);
    useEffect(() => {
        luuRef.current = onLuu;
    });
    useEffect(() => {
        const guiNot = () => {
            const chu = choGui.current;
            if (chu === null || chu === daGui.current) return;
            api.guiKhiRoiTrang(`/the/${word.id}/so-tay`, { note: chu });
            daGui.current = chu;
            choGui.current = null;
            luuRef.current({ note: chu.trim() === '' ? null : chu });
            quenDaTai();
        };
        window.addEventListener('pagehide', guiNot);
        return () => {
            window.removeEventListener('pagehide', guiNot);
            guiNot();
        };
    }, [word.id]);

    return (
        <>
            <label htmlFor={id} className="text-label font-semibold">
                {t('theTu.ghiChuRieng')}
            </label>
            <textarea
                id={id}
                value={text}
                maxLength={NOTE_MAX}
                rows={5}
                aria-describedby={`${id}-goi-y`}
                onChange={(e) => setText(e.target.value)}
                className="mt-2 block w-full rounded-md border border-line-strong bg-paper px-3 py-2 text-body placeholder:text-ink-2"
                placeholder={t('theTu.ghiChuGoiY')}
            />
            <p id={`${id}-goi-y`} className="mt-2 flex justify-between gap-4 text-label text-ink-2">
                <span>{t('theTu.ghiChuMat')}</span>
                <span className="tabular-nums">
                    {text.length}/{NOTE_MAX}
                </span>
            </p>
            <p role="status" className="mt-1 flex min-h-11 items-center gap-3 text-label text-ink-2">
                {luu === 'dang-luu' && t('theTu.dangLuu')}
                {luu === 'da-luu' && t('theTu.daLuu')}
                {luu === 'se-luu' && t('ghiSau.seLuu')}
                {luu === 'loi' && (
                    <>
                        <span className="text-danger">{t('theTu.luuLoi')}</span>
                        <button type="button" onClick={() => void gui(text)} className="min-h-11 rounded-md border border-line-strong px-3 font-semibold text-ink hover:bg-sunken">
                            {t('theTu.luuLai')}
                        </button>
                    </>
                )}
            </p>
        </>
    );
}
