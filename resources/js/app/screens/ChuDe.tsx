import { ArrowRight, Eye, EyeOff, Search, Table2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { BiaLon } from '../components/chuDe/BiaLon';
import { NutHoc, NutHocDinh } from '../components/chuDe/NutHoc';
import { OTu, type Che } from '../components/chuDe/OTu';
import { ThanhThuoc } from '../components/chuDe/ThanhThuoc';
import { DayLoc, LOP_O_LOC, NhomLoc } from '../components/DayLoc';
import { KhungXuong, Xuong } from '../components/KhungXuong';
import { NutVe } from '../components/NutVe';
import { PhanTrang } from '../components/PhanTrang';
import { LoiTai } from '../components/TaiNoiDung';
import { NUT_ICON, TaiVeMay } from '../components/TaiVeMay';
import { useDuongNay, useVe } from '../lib/duongVe';
import { biaTheoChuDe } from '../lib/bia';
import { tenBai } from '../lib/nguPhap';
import { docMaBai } from '../lib/theoChuong';
import {
    demThe,
    docCap,
    docTienDo,
    tachTen,
    TEN_TIEN_DO,
    TIEN_DO,
    tenCap,
    tenLoaiTu,
    trangCuaBo,
    truyVan,
    type TienDo,
    type TrangChuDe,
} from '../lib/noiDung';
import { rung } from '../lib/rung';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { KhongThay } from './KhongThay';
import { so, t } from '../i18n';

/** Gõ trong ô tìm: chờ ngừng gõ chừng này rồi mới hỏi máy chủ. */
export const CHO_TIM_MS = 300;

const LE = 'px-5 md:px-8';
/** Một nhóm ô lọc trong hàng: cách nhóm đứng trước bằng một vạch, nhóm đầu hàng thì không. */
const LOP_NHOM = 'flex shrink-0 gap-1.5 not-first:border-l not-first:border-line not-first:pl-1.5';
const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

export function ChuDe() {
    const { ma = '' } = useParams();
    return <TopicPage key={ma} slug={ma} />;
}

/**
 * Trang một chủ đề (giao diện L, đợt 27g; bản mẫu design/mau/dot-27/chu-de-bai.html): tên, thanh ba màu, nút học, rồi danh sách từ (20
 * thẻ mỗi trang) với một thanh công cụ dính dưới thanh trên: tìm và lọc, che để tự kiểm, tải về máy. Bộ lọc (cấp, tiến độ, loại từ,
 * chữ; máy chủ lọc) nằm trên đường dẫn (?cap=&loai=&tim=&tien_do=&trang=) nên tải lại hay quay lại vẫn giữ.
 */
function TopicPage({ slug }: { slug: string }) {
    const [params, setParams] = useSearchParams();
    const cap = docCap(params.get('cap'));
    const loai = params.get('loai') ?? '';
    const timTrenDuong = params.get('tim') ?? '';
    const tienDo = docTienDo(params.get('tien_do'));
    const trangHoi = Number(params.get('trang') ?? '1');
    const trangXin = Number.isInteger(trangHoi) && trangHoi >= 1 ? trangHoi : 1;
    // Mở từ một bài đang học (đợt 27e): đường về đi theo khi lọc, sang trang, mở thẻ rồi quay lại
    const ve = useVe();
    const duongNay = useDuongNay();
    const { state } = useLocation();

    const [query, setQuery] = useState(timTrenDuong);
    const [che, setChe] = useState<Che>('none');
    const [shown, setShown] = useState<Record<number, boolean>>({});
    // Hàng tìm và lọc đóng mặc định, tự mở khi đường dẫn đã có bộ lọc
    const [moLoc, setMoLoc] = useState(() => ['cap', 'loai', 'tim', 'tien_do'].some((k) => params.has(k)));
    const searchRef = useRef<HTMLInputElement>(null);
    const nutTim = useRef<HTMLButtonElement>(null);
    const dauDs = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLHeadingElement>(null);
    const nutHoc = useRef<HTMLDivElement>(null);
    const lastPage = useRef<number | null>(null);
    const uid = useId();

    const { duLieu, dangTai, loi, taiLai } = useApi<TrangChuDe>(
        `/chu-de/${encodeURIComponent(slug)}${truyVan({ cap: cap.join(','), loai_tu: loai, tim: timTrenDuong.trim(), tien_do: tienDo, trang: trangXin > 1 ? trangXin : null })}`,
    );
    const dl = duLieu?.data;
    const meta = duLieu?.meta;
    useTitle(dl?.topic.name ?? t('khung.chuDe'));

    // Đặt lại bộ lọc trên đường dẫn; đổi lọc thì về trang 1
    const datLoc = (moi: { cap?: number[]; loai?: string; tim?: string; tienDo?: TienDo | '' }) =>
        setParams(
            new URLSearchParams(
                truyVan({ cap: (moi.cap ?? cap).join(','), loai: moi.loai ?? loai, tim: (moi.tim ?? timTrenDuong).trim(), tien_do: moi.tienDo ?? tienDo, ve }).slice(1),
            ),
            { replace: true, state },
        );

    // Ngừng gõ một chút thì mới đổi đường dẫn (và hỏi máy chủ)
    useEffect(() => {
        if (query.trim() === timTrenDuong.trim()) return;
        const hen = window.setTimeout(() => datLoc({ tim: query }), CHO_TIM_MS);
        return () => window.clearTimeout(hen);
        // datLoc đọc params mới nhất mỗi lần render; chỉ cần chạy lại khi chữ gõ đổi
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [query]);

    /** Mở hàng tìm và lọc rồi vào ô tìm; vẽ xong ngay trong cú chạm để bàn phím điện thoại bật lên được. */
    const moTim = () => {
        flushSync(() => setMoLoc(true));
        searchRef.current?.focus();
    };
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
            e.preventDefault();
            moTim();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const page = meta?.page ?? 1;
    // Sang trang khác thì đưa đầu danh sách vào tầm nhìn và đặt tiêu điểm ở đó
    useEffect(() => {
        if (lastPage.current !== null && lastPage.current !== page) {
            dauDs.current?.scrollIntoView?.({ block: 'start' });
            listRef.current?.focus({ preventScroll: true });
        }
        lastPage.current = page;
    }, [page]);

    if (loi?.trangThai === 404) {
        return <KhongThay title={t('chuDe.khongCo')} message={t('chuDe.khongCoMoTa')} back={{ to: '/chu-de', label: t('chung.veDanhSachChuDe') }} />;
    }
    if (!dl || !meta) return <div className={`${LE} lg:px-0`}>{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <XuongChuDe />}</div>;

    const bo = dl.topic.collection.code;
    const laCau = bo === 'comm';
    const danhSach = trangCuaBo(bo);
    const rows = dl.cards;
    const filtered = cap.length > 0 || loai !== '' || timTrenDuong.trim() !== '' || tienDo !== '';
    const conChe = che === 'none' ? 0 : rows.filter((w) => !shown[w.id]).length;
    const boLoc = () => {
        setQuery('');
        setParams(ve ? { ve } : {}, { replace: true, state });
    };
    const doiChe = (c: Che) => {
        rung('chon');
        setChe(c);
        setShown({});
    };
    const [ten, nghiaTen] = tachTen(dl.topic.name, '—');
    const phu = nghiaTen ?? (dl.topic.name_en && dl.topic.name_en !== dl.topic.name ? dl.topic.name_en : null);
    const batCap = (c: number) => datLoc({ cap: cap.includes(c) ? cap.filter((x) => x !== c) : [...cap, c].sort((a, b) => (a || 9) - (b || 9)) });
    // Sang trang là một bước mới trong lịch sử: nút quay lại vẫn về nơi đã mở chủ đề, không lùi từng trang
    const quaTrang = (state as { tu?: string } | null)?.tu ? { ...(state as object), qua: true } : undefined;
    const pageLink = (n: number) => ({ search: truyVan({ cap: cap.join(','), loai, tim: timTrenDuong.trim(), tien_do: tienDo, trang: n > 1 ? n : null, ve }) });
    // Số của từng mục lọc lấy từ tiến độ cả chủ đề (không hỏi thêm máy chủ)
    const lv = dl.progress.levels;
    const demTienDo: Record<TienDo | '', number> = {
        '': dl.topic.card_count,
        'chua-hoc': lv[0] ?? 0,
        'dang-hoc': (lv[1] ?? 0) + (lv[2] ?? 0) + (lv[3] ?? 0),
        'da-thuoc': (lv[4] ?? 0) + (lv[5] ?? 0),
        'den-han': dl.progress.due,
    };
    // Mục không có từ nào thì không bày ra; chỉ còn một mức (chủ đề mới tinh) thì khỏi lọc theo tiến độ
    const mucLoc = TIEN_DO.filter((v) => demTienDo[v] > 0 || v === tienDo);
    const soTu = filtered ? t('chuDe.khopLoc', { khop: so(meta.total), tong: so(dl.topic.card_count) }) : demThe(bo, dl.topic.card_count);

    return (
        <div className={`${LE} lg:grid lg:grid-cols-[minmax(18rem,23rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 lg:px-0`}>
            {/* 29/12: ảnh chương, tên, tiến độ và nút học thành một khối tối; máy tính đứng yên bên trái, danh sách từ dùng hết phần còn lại */}
            <header data-dau-chu-de className="-mx-5 mb-4 overflow-hidden bg-box text-on-box md:mx-0 md:rounded-lg lg:mb-0">
                <div className="relative h-36 md:h-44 lg:h-52">
                    <BiaLon b={biaTheoChuDe(dl.parent?.slug ?? dl.topic.slug) ?? biaTheoChuDe(dl.topic.slug)} nhan="" sizes="(min-width: 64rem) 23rem, 100vw" uuTien />
                    <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_45%,var(--color-box))]" />
                    <nav aria-label={t('chung.viTri')} className="absolute top-3 left-3">
                        {/* Về đúng chương ở trang Chủ đề (?muc=) khi biết nhóm và mục */}
                        <NutVe
                            tren="canh"
                            macDinh={
                                dl.group && dl.parent
                                    ? `${danhSach.to}?nhom=${encodeURIComponent(dl.group.slug)}&muc=${encodeURIComponent(dl.parent.slug)}`
                                    : dl.group
                                      ? `${danhSach.to}?nhom=${encodeURIComponent(dl.group.slug)}`
                                      : danhSach.to
                            }
                            nhan={dl.parent ? tachTen(dl.parent.name, '·')[0] : (dl.group?.name ?? t(danhSach.khoa))}
                        />
                    </nav>
                </div>
                <div className="relative -mt-3 px-5 pb-5 md:grid md:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)] md:items-end md:gap-8 lg:block">
                    <div className="min-w-0">
                        <h1 lang={nghiaTen ? 'de' : undefined} className="text-headline leading-tight font-bold break-words hyphens-auto lg:text-[calc(1.875rem*var(--type-scale))]">
                            {ten}
                        </h1>
                        {phu && (
                            <p lang={nghiaTen ? undefined : 'en'} className="mt-1 text-on-box-2">
                                {phu}
                            </p>
                        )}
                        <ThanhThuoc tienDo={dl.progress} toi className="mt-4" />
                    </div>
                    <div className="mt-4">
                        <NutHoc goc={nutHoc} slug={dl.topic.slug} tienDo={dl.progress} laCau={laCau} het={t('chuDe.daHocHet')} toi />
                    </div>
                </div>
            </header>

            <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <section aria-labelledby={`${uid}-ds`} aria-busy={dangTai}>
                <div ref={dauDs} className="scroll-mt-14 md:scroll-mt-16" />
                <div data-thanh-cong-cu className="sticky top-14 z-10 -mx-5 border-y border-line bg-paper px-5 md:top-16 md:mx-0 md:px-0 lg:border-t-0">
                    <div className="flex min-h-14 flex-wrap items-center gap-x-1">
                        <h2 id={`${uid}-ds`} ref={listRef} tabIndex={-1} aria-live="polite" className={moLoc ? 'sr-only' : 'min-w-0 flex-1 font-bold tabular-nums outline-none'}>
                            {soTu}
                            {meta.pages > 1 && <span className="sr-only"> · {t('chuDe.trangGiuaCau', { trang: page, tong: meta.pages })}</span>}
                        </h2>
                        {moLoc && (
                            <div className="relative min-w-0 flex-1">
                                <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-2" />
                                <input
                                    ref={searchRef}
                                    type="search"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key !== 'Escape' || (!query && filtered)) return;
                                        e.preventDefault();
                                        if (query) return setQuery('');
                                        setMoLoc(false);
                                        nutTim.current?.focus();
                                    }}
                                    aria-label={t('chuDe.timTrong')}
                                    aria-keyshortcuts="/"
                                    placeholder={t('chuDe.timGoiY')}
                                    className="min-h-11 w-full rounded-md border border-line-strong bg-sheet pr-3 pl-9 placeholder:text-ink-2"
                                />
                            </div>
                        )}
                        <button
                            ref={nutTim}
                            type="button"
                            aria-expanded={moLoc}
                            aria-controls={`${uid}-loc`}
                            aria-label={t(moLoc ? 'chuDeL.dongLoc' : 'chuDeL.timLoc')}
                            title={t(moLoc ? 'chuDeL.dongLoc' : 'chuDeL.timLoc')}
                            onClick={() => {
                                if (!moLoc) return moTim();
                                setMoLoc(false);
                                if (filtered || query) boLoc();
                            }}
                            className={NUT_ICON}
                        >
                            {moLoc ? <X size={20} aria-hidden="true" /> : <Search size={20} aria-hidden="true" />}
                        </button>
                        <button
                            type="button"
                            aria-pressed={che !== 'none'}
                            aria-label={t('chuDeL.che')}
                            title={t('chuDeL.che')}
                            onClick={() => doiChe(che === 'none' ? 'vi' : 'none')}
                            className={`${NUT_ICON} ${che !== 'none' ? 'bg-ink text-paper hover:bg-ink hover:text-paper' : ''}`}
                        >
                            {che === 'none' ? <Eye size={20} aria-hidden="true" /> : <EyeOff size={20} aria-hidden="true" />}
                        </button>
                        {/* Đang tìm trên điện thoại thì nhường chỗ cho ô chữ */}
                        <div className={moLoc ? 'contents max-md:hidden' : 'contents'}>
                            <TaiVeMay slug={dl.topic.slug} bo={bo} soThe={dl.topic.card_count} gon />
                        </div>
                    </div>

                    <div id={`${uid}-loc`} hidden={!moLoc} className="lb-doi pb-2.5">
                        <DayLoc className="-mx-5 px-5 md:mx-0 md:px-0">
                            {(mucLoc.length > 1 || tienDo !== '') && (
                                <NhomLoc
                                    ten={t('tienDoThe.loc')}
                                    name={`${uid}-tien-do`}
                                    value={tienDo}
                                    onChange={(v) => datLoc({ tienDo: v })}
                                    options={(['', ...mucLoc] as const).map((v) => ({
                                        value: v,
                                        label: (
                                            <>
                                                {t(TEN_TIEN_DO[v])} <span className="font-normal tabular-nums">{so(demTienDo[v])}</span>
                                            </>
                                        ),
                                    }))}
                                />
                            )}
                            {dl.levels.length > 1 && (
                                <div role="group" aria-label={t('chuDe.locCapThe')} className={LOP_NHOM}>
                                    {dl.levels.map((l) => (
                                        <button key={l.level} type="button" aria-pressed={cap.includes(l.level)} onClick={() => batCap(l.level)} className={LOP_O_LOC(cap.includes(l.level))}>
                                            {tenCap(l.level)}
                                            <span className="font-normal tabular-nums">{so(l.count)}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                            {dl.pos.length > 1 && (
                                <div className={LOP_NHOM}>
                                    <label className="sr-only" htmlFor={`${uid}-loai`}>
                                        {t('chuDe.loaiTu')}
                                    </label>
                                    <select id={`${uid}-loai`} value={loai} onChange={(e) => datLoc({ loai: e.target.value })} className={LOP_O_LOC(loai !== '')}>
                                        <option value="">{t('chuDe.moiLoaiTu')}</option>
                                        {dl.pos.map((p) => (
                                            <option key={p.pos} value={p.pos}>
                                                {`${tenLoaiTu(p.pos)} (${so(p.count)})`}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </DayLoc>
                    </div>

                    {che !== 'none' && (
                        <div className="lb-doi flex items-center gap-1.5 pb-2.5" data-hang-che>
                            <span aria-hidden="true" className="mr-1 text-label font-semibold whitespace-nowrap text-ink-2 max-[22.5rem]:hidden">
                                {t('chuDeL.dangChe')}
                            </span>
                            <NhomLoc
                                ten={t('chuDe.cheCot')}
                                name={`${uid}-che`}
                                value={che}
                                onChange={doiChe}
                                options={[
                                    { value: 'vi', label: t('chuDeL.cheNghia') },
                                    { value: 'de', label: t('ngonNgu.de') },
                                ]}
                            />
                            <button
                                type="button"
                                onClick={() => setShown(conChe > 0 ? Object.fromEntries(rows.map((w) => [w.id, true])) : {})}
                                className="ml-auto min-h-11 rounded-md px-2.5 text-label whitespace-nowrap font-semibold underline underline-offset-2 hover:bg-sunken"
                            >
                                {conChe > 0 ? t('chuDe.hienHet') : t('chuDe.cheLai')}
                            </button>
                        </div>
                    )}
                </div>

                {filtered && rows.length > 0 && (
                    <p aria-hidden="true" className="mt-3 text-label font-semibold text-ink-2 tabular-nums">
                        {soTu}
                    </p>
                )}
                {rows.length === 0 ? (
                    <div className="py-10 text-center">
                        <p className="font-semibold">{t('chuDe.khongKhop')}</p>
                        <button type="button" onClick={boLoc} className="mt-3 min-h-11 rounded-md border border-line-strong bg-sheet px-4 font-semibold hover:bg-sunken">
                            {t('chuDe.boLoc')}
                        </button>
                    </div>
                ) : (
                    <ul aria-label={t('chuDeL.cacTu')} className={`mt-3 grid gap-2 transition-opacity duration-200 md:grid-cols-2 md:gap-2.5 ${laCau ? '' : 'xl:grid-cols-3'} ${dangTai ? 'opacity-60' : ''}`}>
                        {rows.map((w) => (
                            <OTu key={w.id} the={w} che={shown[w.id] ? 'none' : che} moRa={() => setShown((s) => ({ ...s, [w.id]: true }))} />
                        ))}
                    </ul>
                )}
            </section>

            <PhanTrang trang={page} tong={meta.pages} den={pageLink} state={quaTrang} className="mt-4" />
            </div>

            {dl.grammar && dl.grammar.length > 0 && (
                <section aria-labelledby={`${uid}-ngu-phap`} className="mt-7 min-w-0 lg:col-start-1 lg:row-start-2 lg:mt-4">
                    <h2 id={`${uid}-ngu-phap`} className="sr-only">
                        {t('chuDe.nguPhapLienQuan')}
                    </h2>
                    <ul className="grid gap-2">
                        {dl.grammar.map((g) => (
                            <li key={g.slug}>
                                <TheNguPhap g={g} tu={duongNay} />
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            <NutHocDinh goc={nutHoc} slug={dl.topic.slug} tienDo={dl.progress} laCau={laCau} />
        </div>
    );
}

/** Tối đa chừng này điểm trên thẻ ngữ pháp; mở bài thì thấy đủ. */
const DIEM_NGU_PHAP = 4;

/** Bài ngữ pháp đi cùng chủ đề (29/12): mỗi điểm một dòng ngắn, không còn một câu dài có mã bài nối bằng dấu chấm. */
function TheNguPhap({ g, tu }: { g: Parameters<typeof tenBai>[0] & { slug: string }; tu: string }) {
    const m = docMaBai(g.title);
    const tb = tenBai(g);
    const diem = m && !g.title_de ? m.ten.split(' · ').map((x) => x.replace(/\s*…$/, '').trim()).filter(Boolean) : [];
    return (
        <Link to={`/ngu-phap/${g.slug}`} state={{ tu }} className="lb-hang block rounded-lg bg-gp-nho-nen p-4 transition-shadow duration-200 hover:shadow-raised lg:p-5">
            <span className="flex items-center gap-2.5 font-display font-bold text-gp-nho">
                <Table2 size={19} aria-hidden="true" className="shrink-0" />
                <span className="flex-1">{t('khung.nguPhap')}</span>
                <ArrowRight size={19} aria-hidden="true" className="shrink-0" />
            </span>
            {diem.length > 0 ? (
                <span role="list" className="mt-2.5 grid gap-1.5 sm:max-lg:grid-cols-2">
                    {diem.slice(0, DIEM_NGU_PHAP).map((x) => (
                        <span role="listitem" key={x} className="flex gap-2.5 leading-snug font-semibold">
                            <i aria-hidden="true" className="mt-[0.45em] size-1.5 shrink-0 rounded-[2px] bg-gp-nho" />
                            <span className="min-w-0 break-words">{x}</span>
                        </span>
                    ))}
                </span>
            ) : (
                <span className="mt-2 block leading-snug">
                    <span lang={tb.duc ? 'de' : undefined} className="font-bold break-words">
                        {tb.chinh}
                    </span>
                    {tb.phu && <span className="block text-label text-ink-2">{tb.phu}</span>}
                </span>
            )}
        </Link>
    );
}

function XuongChuDe() {
    return (
        <KhungXuong>
            <div className="lg:grid lg:grid-cols-[minmax(18rem,23rem)_minmax(0,1fr)] lg:gap-8">
            <Xuong className="-mx-5 h-80 rounded-none md:mx-0 md:rounded-lg lg:h-96" />
            <div className="mt-8 grid content-start gap-2 md:grid-cols-2 lg:mt-14 xl:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                    <Xuong key={i} className="h-[4.25rem]" />
                ))}
            </div>
            </div>
        </KhungXuong>
    );
}
