import { ChevronLeft, ChevronRight, Search, Settings2, SlidersHorizontal } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent as PhimReact } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router';
import { TuDuc } from '../components/Article';
import { LevelIcon } from '../components/LevelIcon';
import { Choice } from '../components/Choice';
import { Kbd } from '../components/Kbd';
import { NutVe } from '../components/NutVe';
import { Sheet } from '../components/Shell';
import { NUT_ICON, TaiVeMay } from '../components/TaiVeMay';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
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
    type TheTomTat,
    type TienDo,
    type TrangChuDe,
} from '../lib/noiDung';
import type { TienDoChuDe } from '../lib/hoc';
import { ChonCheDo } from '../components/ChonCheDo';
import { cheDoBatDau, duongHocChuDe } from '../lib/cheDoGanNhat';
import { useDuongNay, useVe } from '../lib/duongVe';
import { nghiaChinh } from '../lib/luyen';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { tenBai } from '../lib/nguPhap';
import { useStore } from '../state/store';
import { AnhNho } from '../components/AnhTu';
import { useTaiKhoan } from '../state/taiKhoan';
import { KhongThay } from './KhongThay';
import { so, t } from '../i18n';

type Cover = 'none' | 'de' | 'vi';

/** Gõ trong ô tìm: chờ ngừng gõ chừng này rồi mới hỏi máy chủ. */
export const CHO_TIM_MS = 300;

const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

export function ChuDe() {
    const { ma = '' } = useParams();
    return <TopicPage key={ma} slug={ma} />;
}

/**
 * Trang chủ đề nhỏ: tên, link về nhóm, khối học, rồi danh sách từ (20 thẻ mỗi trang). Bộ lọc (cấp, tiến độ, loại từ, chữ;
 * máy chủ lọc) nằm sau nút Lọc (đợt 10) và trên đường dẫn (?cap=&loai=&tim=&tien_do=&trang=) nên tải lại hay quay lại vẫn giữ.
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
    const [cover, setCover] = useState<Cover>('none');
    const [shown, setShown] = useState<Record<number, boolean>>({});
    // Đợt 10: khối Lọc đóng mặc định, tự mở khi đường dẫn đã có bộ lọc
    const [moLoc, setMoLoc] = useState(() => ['cap', 'loai', 'tim', 'tien_do'].some((k) => params.has(k)));
    const searchRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLHeadingElement>(null);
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

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
            e.preventDefault();
            setMoLoc(true);
            // Khối Lọc vừa mở: chờ vẽ xong rồi mới đặt tiêu điểm vào ô tìm
            requestAnimationFrame(() => searchRef.current?.focus());
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const page = meta?.page ?? 1;
    // Sang trang khác thì đưa đầu danh sách vào tầm nhìn và đặt tiêu điểm ở đó
    useEffect(() => {
        if (lastPage.current !== null && lastPage.current !== page) {
            listRef.current?.scrollIntoView?.({ block: 'start' });
            listRef.current?.focus();
        }
        lastPage.current = page;
    }, [page]);

    if (loi?.trangThai === 404) {
        return <KhongThay title={t('chuDe.khongCo')} message={t('chuDe.khongCoMoTa')} back={{ to: '/chu-de', label: t('chung.veDanhSachChuDe') }} />;
    }
    if (!dl || !meta) {
        return <Sheet className="px-5 md:px-8">{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}</Sheet>;
    }

    const bo = dl.topic.collection.code;
    const danhSach = trangCuaBo(bo);
    const rows = dl.cards;
    const filtered = cap.length > 0 || loai !== '' || timTrenDuong.trim() !== '' || tienDo !== '';
    const hiddenCount = cover === 'none' ? 0 : rows.filter((w) => !shown[w.id]).length;
    const clearFilters = () => {
        setQuery('');
        setParams(ve ? { ve } : {}, { replace: true, state });
    };
    const soLoc = [cap.length > 0, loai !== '', timTrenDuong.trim() !== '', tienDo !== '', cover !== 'none'].filter(Boolean).length;
    const [ten, nghiaTen] = tachTen(dl.topic.name, '—');
    const phu = nghiaTen ?? (dl.topic.name_en && dl.topic.name_en !== dl.topic.name ? dl.topic.name_en : null);
    const batCap = (c: number) => datLoc({ cap: cap.includes(c) ? cap.filter((x) => x !== c) : [...cap, c].sort((a, b) => (a || 9) - (b || 9)) });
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

    return (
        <Sheet>
            <header className="px-5 pt-2 pb-5 md:px-8 md:pt-5">
                <nav aria-label={t('chung.viTri')}>
                    {/* Đợt 11: về màn của chủ đề vừa (?muc=) khi biết nhóm và mục */}
                    <NutVe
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
                <h1 lang={nghiaTen ? 'de' : undefined} className="text-headline font-bold break-words">
                    {ten}
                </h1>
                {phu && (
                    <p lang={nghiaTen ? undefined : 'en'} className="text-ink-2">
                        {phu}
                    </p>
                )}
                <HocChuDe slug={dl.topic.slug} tienDo={dl.progress} />
            </header>

            <section aria-labelledby={`${uid}-ds`} aria-busy={dangTai}>
                <div className="flex flex-wrap items-center gap-x-1 border-t border-line px-5 py-1 md:px-8">
                    <h2 id={`${uid}-ds`} ref={listRef} tabIndex={-1} aria-live="polite" className="min-w-0 flex-1 text-label font-semibold text-ink-2 tabular-nums">
                        {filtered ? t('chuDe.khopLoc', { khop: so(meta.total), tong: so(dl.topic.card_count) }) : demThe(bo, dl.topic.card_count)}
                        {meta.pages > 1 && ` · ${t('chuDe.trangGiuaCau', { trang: page, tong: meta.pages })}`}
                    </h2>
                    <button
                        type="button"
                        aria-expanded={moLoc}
                        aria-controls={`${uid}-loc`}
                        aria-label={soLoc > 0 ? t('chuDeL.locDangCo', { n: soLoc }) : t('chuDeL.loc')}
                        title={t('chuDeL.loc')}
                        onClick={() => setMoLoc((x) => !x)}
                        className={`${NUT_ICON} ${moLoc ? 'bg-sunken text-ink' : ''}`}
                    >
                        <SlidersHorizontal size={20} aria-hidden="true" />
                        {soLoc > 0 && <span aria-hidden="true" data-testid="cham-loc" className="absolute top-2 right-2 size-2 rounded-full bg-nhan" />}
                    </button>
                    <TaiVeMay slug={dl.topic.slug} bo={bo} soThe={dl.topic.card_count} gon />
                </div>

                <div id={`${uid}-loc`} hidden={!moLoc} className="flex flex-col gap-4 border-t border-line bg-sunken/40 px-5 py-4 md:px-8">
                    {dl.levels.length > 1 && (
                        <div role="group" aria-label={t('chuDe.locCapThe')} className="flex flex-wrap gap-1.5">
                            {dl.levels.map((l) => {
                                const on = cap.includes(l.level);
                                return (
                                    <button
                                        key={l.level}
                                        type="button"
                                        aria-pressed={on}
                                        onClick={() => batCap(l.level)}
                                        className={`flex min-h-11 items-center gap-1.5 rounded-pill border px-3 text-label font-semibold transition-colors duration-200 ${
                                            on ? 'border-tim bg-tim-tint text-ink' : 'border-line text-ink-2 hover:border-line-strong hover:text-ink'
                                        }`}
                                    >
                                        {tenCap(l.level)}
                                        <span className="font-normal tabular-nums">{so(l.count)}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                    <Choice
                        legend={t('tienDoThe.loc')}
                        name={`${uid}-tien-do`}
                        value={tienDo}
                        onChange={(v) => datLoc({ tienDo: v })}
                        options={(['', ...TIEN_DO] as const).map((v) => ({
                            value: v,
                            label: (
                                <>
                                    {t(TEN_TIEN_DO[v])}{' '}
                                    <span className="font-normal tabular-nums">{so(demTienDo[v])}</span>
                                </>
                            ),
                        }))}
                    />
                    <div className="flex min-w-0 gap-2">
                        {dl.pos.length > 1 && (
                            <>
                                <label className="sr-only" htmlFor={`${uid}-loai`}>
                                    {t('chuDe.loaiTu')}
                                </label>
                                <select
                                    id={`${uid}-loai`}
                                    value={loai}
                                    onChange={(e) => datLoc({ loai: e.target.value })}
                                    className="min-h-11 max-w-40 shrink-0 rounded-md border border-line-strong bg-paper px-3 text-label font-semibold"
                                >
                                    <option value="">{t('chuDe.moiLoaiTu')}</option>
                                    {dl.pos.map((p) => (
                                        <option key={p.pos} value={p.pos}>
                                            {`${tenLoaiTu(p.pos)} (${so(p.count)})`}
                                        </option>
                                    ))}
                                </select>
                            </>
                        )}
                        <div className="relative min-w-0 flex-1">
                            <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-2" />
                            <input
                                ref={searchRef}
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Escape' && query) {
                                        e.preventDefault();
                                        setQuery('');
                                    }
                                }}
                                aria-label={t('chuDe.timTrong')}
                                aria-keyshortcuts="/"
                                placeholder={t('chuDe.timGoiY')}
                                className="min-h-11 w-full rounded-md border border-line-strong bg-paper pr-10 pl-9 placeholder:text-ink-2"
                            />
                            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-2">
                                <Kbd>/</Kbd>
                            </span>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                        <Choice
                            legend={t('chuDe.cheCot')}
                            name={`${uid}-che`}
                            value={cover}
                            onChange={(v) => {
                                setCover(v);
                                setShown({});
                            }}
                            options={[
                                { value: 'none', label: t('chuDe.khongChe') },
                                { value: 'de', label: t('ngonNgu.de') },
                                { value: 'vi', label: t('ngonNgu.vi') },
                            ]}
                        />
                        {cover !== 'none' && (
                            <button
                                type="button"
                                onClick={() => setShown(hiddenCount > 0 ? Object.fromEntries(rows.map((w) => [w.id, true])) : {})}
                                className="min-h-11 rounded-md px-3 text-label font-semibold text-tim underline-offset-2 hover:underline"
                            >
                                {hiddenCount > 0 ? t('chuDe.hienHet') : t('chuDe.cheLai')}
                            </button>
                        )}
                    </div>
                    {filtered && rows.length > 0 && (
                        <button type="button" onClick={clearFilters} className="min-h-11 self-start px-1 text-label font-semibold text-tim underline-offset-2 hover:underline">
                            {t('chuDe.boLoc')}
                        </button>
                    )}
                </div>

                {rows.length === 0 ? (
                    <div className="border-t border-line px-5 py-8 md:px-8">
                        <p className="font-semibold">{t('chuDe.khongKhop')}</p>
                        <button type="button" onClick={clearFilters} className="mt-3 min-h-11 rounded-md border border-line-strong px-4 font-semibold hover:bg-sunken">
                            {t('chuDe.boLoc')}
                        </button>
                    </div>
                ) : (
                    <table className="w-full table-fixed border-collapse border-t border-line text-left">
                        <caption className="sr-only">{t('chuDe.bangTu')}</caption>
                        <thead className="sr-only">
                            <tr>
                                <th scope="col">{t('ngonNgu.de')}</th>
                                <th scope="col">{t('ngonNgu.vi')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                            {rows.map((w) => (
                                <Dong key={w.id} the={w} cover={cover} open={!!shown[w.id]} reveal={() => setShown((s) => ({ ...s, [w.id]: true }))} />
                            ))}
                        </tbody>
                    </table>
                )}
            </section>

            {meta.pages > 1 && (
                <nav aria-label={t('chuDe.phanTrang')} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 md:px-8">
                    {page > 1 ? (
                        <Link to={pageLink(page - 1)} className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline">
                            <ChevronLeft size={18} aria-hidden="true" />
                            {t('chuDe.trangTruoc')}
                        </Link>
                    ) : (
                        <span />
                    )}
                    <span className="text-label text-ink-2 tabular-nums">{t('chuDe.trang', { trang: page, tong: meta.pages })}</span>
                    {page < meta.pages ? (
                        <Link to={pageLink(page + 1)} className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline">
                            {t('chuDe.trangSau')}
                            <ChevronRight size={18} aria-hidden="true" />
                        </Link>
                    ) : (
                        <span />
                    )}
                </nav>
            )}

            {dl.grammar && dl.grammar.length > 0 && (
                <section aria-labelledby="ngu-phap-lien-quan" className="border-t border-line px-5 py-4 md:px-8">
                    <h2 id="ngu-phap-lien-quan" className="text-label font-bold">
                        {t('chuDe.nguPhapLienQuan')}
                    </h2>
                    <ul className="mt-1 flex flex-wrap gap-x-4">
                        {dl.grammar.map((g) => {
                            const tb = tenBai(g);
                            return (
                                <li key={g.slug}>
                                    <Link to={`/ngu-phap/${g.slug}`} state={{ tu: duongNay }} className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-2 hover:text-tim">
                                        <span lang={tb.duc ? 'de' : undefined}>{tb.chinh}</span>
                                        {tb.phu && <span className="text-ink-2">{tb.phu}</span>}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}
        </Sheet>
    );
}

/** Một dòng của bảng: tiếng Đức (link sang thẻ từ, biểu tượng mức đứng sau) và nghĩa chính; ô bị che thì chạm để xem. Đợt 10: bỏ dòng phụ. */
function Dong({ the, cover, open, reveal }: { the: TheTomTat; cover: Cover; open: boolean; reveal: () => void }) {
    const { settings } = useStore();
    const duongNay = useDuongNay();
    const nghia = nghiaChinh(the, settings.langs);
    return (
        <tr className="h-14">
            <td className="py-2 pr-3 pl-5 md:pl-8">
                {cover === 'de' && !open ? (
                    <Covered label={t('chuDe.xemTiengDuc', { nghia })} onClick={reveal} />
                ) : (
                    <>
                        <Link to={`/tu/${the.id}`} state={{ tu: duongNay }} className="font-semibold break-words underline-offset-2 hover:underline">
                            <TuDuc the={the} />
                        </Link>
                        {the.box ? <LevelIcon level={the.box} size={16} className="ml-1.5 inline-block align-[-2px] text-tim" /> : null}
                    </>
                )}
            </td>
            <td className="py-2 pr-5 md:pr-8">
                {cover === 'vi' && !open ? (
                    <Covered label={t('chuDe.xemTiengViet', { tu: the.front })} onClick={reveal} />
                ) : (
                    // Đợt 14: ảnh nhỏ cuối dòng; ô nghĩa đang che thì không có (ảnh lộ nghĩa)
                    <span className="flex items-center justify-between gap-3">
                        <span className="min-w-0 break-words">{nghia}</span>
                        <AnhNho the={the} />
                    </span>
                )}
            </td>
        </tr>
    );
}

/** Ô bị che: chạm để xem; nhãn đọc ra từ ở cột bên kia để biết đang xem dòng nào. */
function Covered({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className="flex min-h-11 w-full max-w-48 items-center rounded-sm border border-dashed border-line-strong bg-sunken px-3 text-label text-ink-2 transition-colors duration-200 hover:border-ink-3"
        >
            {t('chuDe.xem')}
        </button>
    );
}

/**
 * Ô học của trang chủ đề (đợt 10): một thanh tiến độ, nút học (chế độ gần nhất) và nút vuông mở bảy ô chế độ ngay dưới.
 * Trang bộ thẻ (G5 tuần 1) dùng lại với slug bo-<id> và bo: nhãn nút thành "Học bộ này", "Ôn bộ này".
 */
export function HocChuDe({ slug, tienDo, bo = false }: { slug: string; tienDo: TienDoChuDe; bo?: boolean }) {
    const { settings } = useStore();
    const moi = settings.newPerSession === 'all' ? tienDo.new : Math.min(settings.newPerSession, tienDo.new);
    const on = Math.min(tienDo.due, ON_MOI_PHIEN);
    const { toi } = useTaiKhoan();
    const duongNay = useDuongNay();
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    const vung = useId();
    const tong = tienDo.levels.reduce((a, n) => a + n, 0);
    const daHoc = tong - (tienDo.levels[0] ?? 0);
    const phanTram = tong > 0 ? Math.round((daHoc / tong) * 100) : 0;
    const nhan = bo ? t(moi > 0 ? 'boThe.hocBo' : 'boThe.onBo') : t(daHoc > 0 ? 'chuDe.hocTiep' : 'chuDeL.batDau');
    const dong = (e: PhimReact<HTMLDivElement>) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        setMo(false);
        nut.current?.focus();
    };
    return (
        <div className="mt-4 max-w-2xl">
            <div
                role="img"
                aria-label={t('chuDeL.thanhTienDo', { x: daHoc, n: tong, d: tienDo.due })}
                className="h-2 overflow-hidden rounded-pill bg-sunken"
            >
                <div className="h-full rounded-pill bg-tim" style={{ width: `${phanTram}%` }} />
            </div>
            {on + moi > 0 ? (
                <>
                    <div className="mt-3 flex gap-2">
                        <Link
                            to={duongHocChuDe(toi, slug)}
                            state={{ tu: duongNay }}
                            aria-label={`${nhan}: ${t('chuDe.onVaMoi', { on, moi })}`}
                            className="flex min-h-12 flex-1 items-center justify-center rounded-md bg-tim px-5 font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong"
                        >
                            {nhan}
                        </Link>
                        <button
                            ref={nut}
                            type="button"
                            aria-expanded={mo}
                            aria-controls={vung}
                            aria-label={t('chuDeL.doiCheDoNhan', { che: t(`cheDo.${cheDoBatDau(toi)}`) })}
                            title={t('chuDeL.doiCheDoNhan', { che: t(`cheDo.${cheDoBatDau(toi)}`) })}
                            onClick={() => setMo((x) => !x)}
                            className={`flex size-12 shrink-0 items-center justify-center rounded-md border border-line-strong transition-colors duration-200 hover:bg-sunken ${mo ? 'bg-sunken' : ''}`}
                        >
                            <Settings2 size={20} aria-hidden="true" />
                        </button>
                    </div>
                    <div id={vung} hidden={!mo} onKeyDown={dong} className="mt-2">
                        {mo && <ChonCheDo chuDe={slug} nhan={t('cheDo.chon')} />}
                    </div>
                </>
            ) : (
                <p className="mt-3 text-label font-semibold">{t(bo ? 'boThe.daHocHet' : 'chuDe.daHocHet')}</p>
            )}
        </div>
    );
}

/** Phiên học lấy tối đa chừng này thẻ đến hạn (máy chủ: PhienHoc::ON_TOI_DA). */
const ON_MOI_PHIEN = 50;
