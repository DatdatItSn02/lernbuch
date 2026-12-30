// Phần dùng chung của mọi chế độ học: thanh trên cùng, gửi lượt khi xong phiên, bảng tổng kết, phiên rỗng.
import { ArrowRight, Check, CloudOff, Eye, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref, type RefObject } from 'react';
import { Link } from 'react-router';
import { TuDuc } from '../../components/Article';
import { ChoGui } from '../../components/ChoGui';
import { useNoiVe } from '../../components/NutVe';
import { duongVe, idBo } from '../../lib/boThe';
import { baiDangHoc, useTuDau } from '../../lib/duongVe';
import { LevelIcon } from '../../components/LevelIcon';
import { nghe as ngheChu } from '../../lib/amThanh';
import { api } from '../../lib/api';
import { guiDi, themLuot, useHangCho } from '../../lib/hangCho';
import type { CheDo, ConLai, HomNayData, TheHoc } from '../../lib/hoc';
import { tachTen, truyVan, type CayChuDe, type TrangChuDe } from '../../lib/noiDung';
import { MungXong, OSoLieu, TheTienDoXong, TuanHoc } from '../../components/MungXong';
import { bia, biaTheoChuDe } from '../../lib/bia';
import { HIEN_HUY_HIEU } from '../../lib/huyHieu';
import { tenHuyHieu } from '../../lib/thanhTich';
import { boPhienDo, chamTrenMay, danhDauDaCham } from '../../lib/offline';
import { GRADES, SO_CHAM, levelName, muiGioMay, xemTruoc, type Grade } from '../../lib/srs';
import { ulidTangDan } from '../../lib/ulid';
import { useStore } from '../../state/store';
import { useTaiKhoan } from '../../state/taiKhoan';
import { so, t } from '../../i18n';

/** Props của thẻ Flashcard (hoc/CardL.tsx). */
export type CardProps = {
    card: TheHoc;
    level: number;
    muiGio: string;
    revealed: boolean;
    reviewing: Done | null;
    /** Thẻ quay lại sau khi Quên: lượt này chỉ để luyện, không đổi mức. */
    onLai: boolean;
    /** Sau khi chấm, nút vừa bấm biến mất: đặt tiêu điểm vào nút Lật thẻ của thẻ mới (thẻ đầu phiên thì không). */
    focusReveal: boolean;
    langs: { vi: boolean; en: boolean; zh: boolean };
    onReveal: () => void;
    /** Lật lại mặt trước (30/12). */
    onHide: () => void;
    onGrade: (g: Grade) => void;
    onBack: () => void;
    /** Mũi tên lùi, tới (30/12): xem thẻ khác mà không chấm; không có thẻ bên đó thì không truyền. */
    onTruoc?: () => void;
    onSau?: () => void;
};

/** Giữ tiêu điểm trong phiên: thẻ mới đặt vào nút Lật thẻ, lật xong đặt vào phần đáp án để trình đọc màn hình đọc tiếp. */
export function useTieuDiemThe(
    revealed: boolean,
    focusReveal: boolean,
    reviewing: boolean,
): { revealRef: RefObject<HTMLButtonElement | null>; answerRef: RefObject<HTMLDivElement | null> } {
    const revealRef = useRef<HTMLButtonElement>(null);
    const answerRef = useRef<HTMLDivElement>(null);
    const wasRevealed = useRef(revealed);
    useEffect(() => {
        const lost = !document.activeElement || document.activeElement === document.body;
        if (!revealed && focusReveal && lost) revealRef.current?.focus();
    }, [revealed, focusReveal]);
    useEffect(() => {
        if (revealed && !wasRevealed.current && !reviewing) answerRef.current?.focus();
        wasRevealed.current = revealed;
    }, [revealed, reviewing]);
    return { revealRef, answerRef };
}

/** Một lượt chấm trong phiên. ghi = lượt đầu của thẻ trong phiên (gửi lên máy chủ); lượt ôn lại sau khi Quên chỉ để luyện. */
export type Done = { id: number; grade: Grade; before: number; after: number; ghi: boolean };

/** Đường dẫn phiên học (giữ chủ đề, chỉ ôn, chế độ). */
export const duongHoc = (chuDe: string | null, chiOn: boolean, cheDo: CheDo) =>
    `/hoc${truyVan({ 'chu-de': chuDe, on: chiOn ? '1' : null, 'che-do': cheDo === 'flashcard' ? null : cheDo })}`;

/**
 * Ghi lượt chấm của phiên như Lernbuch: chỉ lượt đầu của mỗi thẻ được tính (vào hàng chờ trên máy, rồi gửi theo lô);
 * thẻ Quên quay lại trong phiên chỉ để luyện, không đổi mức. Xong phiên thì chờ ghi hết vào hàng chờ, gửi ngay.
 */
export function useGhiLuot(phienId: number | null, cheDo: CheDo, finished: boolean) {
    const daGhi = useRef(new Set<number>());
    const dangGhi = useRef<Promise<void>[]>([]);
    // Lúc ghi lượt trước: thời gian một lượt tính từ lúc thẻ hiện, hoặc từ lượt trước nếu muộn hơn (Ghép cặp chấm nhiều thẻ một vòng)
    const lanCuoi = useRef(0);
    const [daGuiHet, setDaGuiHet] = useState(false);

    useEffect(() => {
        if (!finished) return;
        let bo = false;
        // Xong phiên: không giữ phiên dở trên máy nữa (mở lại app lúc mất mạng thì lập phiên mới từ chủ đề đã tải)
        void boPhienDo(phienId);
        void Promise.all(dangGhi.current)
            .then(() => guiDi())
            .then(() => !bo && setDaGuiHet(true));
        return () => {
            bo = true;
        };
    }, [finished, phienId]);

    /** Ghi lượt; trả về true nếu là lượt được tính (lượt đầu của thẻ). */
    const ghi = (the: TheHoc, g: Grade, hienLuc: number): boolean => {
        if (daGhi.current.has(the.id)) return false;
        daGhi.current.add(the.id);
        const now = Date.now();
        const bat = Math.max(hienLuc, lanCuoi.current);
        lanCuoi.current = now;
        const viec = themLuot({
            uid: ulidTangDan(now),
            card_id: the.id,
            session_id: phienId,
            mode: cheDo,
            rating: SO_CHAM[g],
            reviewed_at_ms: now,
            duration_ms: Math.max(0, now - bat),
        });
        dangGhi.current.push(viec.catch(() => {}));
        // Chủ đề đã tải và phiên dở trên máy: thẻ này đã ôn (mất mạng mở lại app thì không hỏi lại)
        void chamTrenMay(the.id, SO_CHAM[g], Math.floor(now / 1000));
        void danhDauDaCham(phienId, the.id);
        return true;
    };

    return { ghi, daGhi, daGuiHet };
}

/** Kết quả một lượt: mức sau khi chấm (lượt ôn lại giữ nguyên mức), theo lịch của thẻ (FSRS khi thẻ có trạng thái FSRS). */
export function ketQua(the: TheHoc, g: Grade, before: number, ghi: boolean, muiGio: string): Done {
    const after = ghi ? xemTruoc({ ...the, box: before }, g, Math.floor(Date.now() / 1000), muiGio).level : before;
    return { id: the.id, grade: g, before, after, ghi };
}

/** Múi giờ của người học (chưa tải xong tài khoản thì múi giờ của máy). */
export function useMuiGio(): string {
    const { toi } = useTaiKhoan();
    return toi?.timezone ?? muiGioMay();
}

export function Header(props: { onExit: () => void; pos: number; total: number; finished?: boolean; offline?: boolean }) {
    const { onExit, pos, total, finished = false, offline = false } = props;
    const pct = total === 0 ? 0 : Math.round((Math.min(pos, total) / total) * 100);
    // Giao diện L, đợt 4b: phần đầy chạy bằng transform; đợt 12: nút thoát bo góc, không tròn
    return (
        <>
            <header className="mx-auto flex w-full max-w-[640px] items-center gap-4 px-4 pt-3 pb-2 lg:max-w-[60rem]">
                <button
                    type="button"
                    onClick={onExit}
                    aria-label={t('hoc.thoat')}
                    className={`flex size-11 items-center justify-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink`}
                >
                    <X size={24} aria-hidden="true" />
                </button>
                <div
                    role="progressbar"
                    aria-label={t('hoc.tienDo')}
                    aria-valuemin={0}
                    aria-valuemax={total}
                    aria-valuenow={Math.min(pos, total)}
                    className="h-2.5 flex-1 overflow-hidden rounded-[5px] bg-line"
                >
                    <div className="h-full origin-left bg-nhan-strong transition-transform duration-300 ease-out" style={{ transform: `scaleX(${pct / 100})` }} />
                </div>
                <span className="min-w-10 text-right font-bold tabular-nums">
                    {Math.min(pos + (finished || total === 0 ? 0 : 1), total)}/{total}
                </span>
                <ChoGui />
            </header>
            {offline && (
                <p className="mx-auto flex w-full max-w-[640px] items-center gap-2 px-5 pb-1 text-label text-ink-2">
                    <CloudOff size={16} aria-hidden="true" className="shrink-0" />
                    {t('hoc.dangOffline')}
                </p>
            )}
        </>
    );
}

/** Một câu tổng kết thay cho ô số: bỏ phần bằng 0 cho dễ đọc. */
export function sessionLine(total: number, fresh: number) {
    if (fresh === 0) return t('hoc.tongKetOn', { n: total });
    if (fresh === total) return t('hoc.tongKetMoi', { n: total });
    return t('hoc.tongKet', { n: total, moi: fresh, on: total - fresh });
}

/** Chủ đề nhỏ đứng ngay sau `slug` trong cây (bỏ chủ đề khoá); không có thì null. */
export function chuDeKe(cay: CayChuDe, slug: string): { slug: string; name: string } | null {
    const ds = cay.groups.flatMap((g) => g.parents.flatMap((p) => p.topics));
    const i = ds.findIndex((cd) => cd.slug === slug);
    if (i < 0) return null;
    return ds.slice(i + 1).find((cd) => !cd.locked) ?? null;
}

/**
 * Màn Xong phiên (giao diện L, đợt 12; design/mau/xong-phien.html): ảnh ăn mừng, ba ô số đếm lên, tiến độ của chủ đề,
 * chuỗi bảy ngày, huy hiệu mới; học hết chủ đề thì bản lớn và nút sang chủ đề kế. Danh sách lên chặng nằm trong khối gập.
 */
export function Summary(props: {
    done: Done[];
    byId: Map<number, TheHoc>;
    chuDe: string | null;
    chiOn: boolean;
    cheDo: CheDo;
    tenChuDe?: string;
    daGuiHet: boolean;
    onExit: () => void;
}) {
    const { done, byId, chuDe, chiOn, cheDo, tenChuDe, onExit } = props;
    const { settings } = useStore();
    const { cho } = useHangCho();
    const [conLai, setConLai] = useState<ConLai | null>(null);
    const [trang, setTrang] = useState<TrangChuDe['data'] | null>(null);
    const [homNay, setHomNay] = useState<HomNayData | null>(null);
    const [ke, setKe] = useState<{ slug: string; name: string } | null>(null);
    // Máy chủ đã nhận hết lượt của phiên này (mất mạng thì chờ tới khi hàng chờ gửi được)
    const daGui = props.daGuiHet && cho === 0;
    const laChuDe = chuDe !== null && idBo(chuDe) === null;

    // Biết phiên tới còn gì, tiến độ của chủ đề và chuỗi ngày sau khi máy chủ đã nhận hết lượt; lỗi thì bỏ qua
    useEffect(() => {
        if (!daGui) return;
        let bo = false;
        api.lay<{ data: ConLai }>(`/hoc/con-lai${truyVan({ chu_de: chuDe, on: chiOn ? '1' : null, che_do: cheDo === 'flashcard' ? null : cheDo })}`).then(
            ({ data }) => !bo && setConLai(data),
            () => {},
        );
        api.lay<{ data: HomNayData }>('/hom-nay').then(
            ({ data }) => !bo && setHomNay(data),
            () => {},
        );
        if (laChuDe)
            api.lay<TrangChuDe>(`/chu-de/${chuDe}`).then(
                ({ data }) => !bo && setTrang(data),
                () => {},
            );
        return () => {
            bo = true;
        };
    }, [daGui, chuDe, chiOn, cheDo, laChuDe]);

    // Chỉ lượt được tính (lượt đầu của mỗi thẻ): lượt ôn lại sau khi Quên không đổi mức, không đếm
    const stats = useMemo(() => {
        const tinh = done.filter((d) => d.ghi);
        const grown = tinh.map((d) => ({ id: d.id, from: d.before, to: d.after })).filter((c) => c.to > c.from);
        const perGrade = Object.fromEntries(GRADES.map((g) => [g.id, tinh.filter((d) => d.grade === g.id).length])) as Record<Grade, number>;
        return { total: tinh.length, fresh: tinh.filter((d) => d.before === 0).length, grown, perGrade };
    }, [done]);

    const n = trang?.topic.card_count ?? 0;
    const den = trang ? Math.max(0, n - (trang.progress.levels[0] ?? 0)) : 0;
    const xongChuDe = trang !== null && n > 0 && den >= n && stats.fresh > 0;
    const boChuDe = trang?.topic.collection.code ?? null;

    useEffect(() => {
        if (!xongChuDe || !chuDe || !boChuDe) return;
        let bo = false;
        api.lay<{ data: CayChuDe }>(`/chu-de?bo=${boChuDe}`).then(
            ({ data }) => !bo && setKe(chuDeKe(data, chuDe)),
            () => {},
        );
        return () => {
            bo = true;
        };
    }, [xongChuDe, chuDe, boChuDe]);

    const newLimit = settings.newPerSession === 'all' ? Infinity : settings.newPerSession;
    const more = conLai !== null && conLai.review + conLai.new > 0;
    const xong = conLai !== null && !more;
    const noiVe = useNoiVe(duongVe(chuDe), t(chuDe === null ? 'chung.veHomNay' : idBo(chuDe) !== null ? 'boThe.veBo' : 'chuDe.veChuDe'));
    // Đợt 27e: phiên mở từ một bài của lộ trình (thẳng, hay qua trang chủ đề) thì việc chính là về học tiếp bài đó
    const { duong: tuDau } = useTuDau();
    const bai = baiDangHoc(tuDau);
    const [tenNgan, phuTen] = tenChuDe ? tachTen(tenChuDe, '—') : ['', null];
    const langTen = phuTen ? 'de' : undefined;
    const huyHieu = HIEN_HUY_HIEU ? (homNay?.badges_today ?? []) : [];
    const lopChinh = 'flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-6 font-bold text-on-nhan hover:bg-nhan-strong';
    const lopPhu = 'flex min-h-12 items-center justify-center rounded-md border border-line-strong px-6 font-semibold hover:bg-sunken';
    const tenKe = ke ? tachTen(ke.name, '—')[0] : '';

    return (
        <main className="lb-hai-xong mx-auto w-full max-w-[640px] flex-1 pb-6">
            <MungXong
                bia={biaTheoChuDe(chuDe) ?? bia('dinh-nui')}
                tua={xongChuDe ? t('xongL.xongChuDe') : t('hoc.xongPhien')}
                phu={tenChuDe ? (xongChuDe ? `${tenNgan} · ${t('xongL.soTu', { x: so(n), n: so(n) })}` : tenNgan) : undefined}
                langPhu={langTen}
                kieu={xongChuDe ? 'lon' : 'thuong'}
                dong={{ onClick: onExit }}
                tenDong={t('xongL.dong')}
            />
            <div className="px-4 pt-3.5 md:px-0" data-xong-chi-tiet>
                <OSoLieu
                    ds={[
                        { so: stats.total, nhan: t('xongL.theDaHoc') },
                        { so: stats.total - stats.perGrade.quen, sau: `/${so(stats.total)}`, nhan: t('xongL.nhoDuoc') },
                        { so: stats.grown.length, nhan: t('xongL.lenChang') },
                    ]}
                />
                {props.daGuiHet && cho > 0 && <p className="mt-3 text-label text-ink-2">{t('hoc.conChoGui', { n: cho })}</p>}
                {trang && n > 0 && <TheTienDoXong ten={tenNgan || trang.topic.name} lang={langTen} tu={Math.max(0, den - stats.fresh)} den={den} n={n} />}
                {homNay && <TuanHoc streak={homNay.streak} days={homNay.days} />}
                {huyHieu.length > 0 && (
                    <p className="mt-2.5">
                        <Link to="/thanh-tich" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
                            {t('xongL.huyHieuMoi', { ten: huyHieu.map(tenHuyHieu).join(', ') })}
                        </Link>
                    </p>
                )}

                {xong && !ke && <p className="mt-6 font-semibold">{t('hoc.hetChoNay')}</p>}
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    {bai && (
                        <Link to={bai} onClick={noiVe.tuBai ? noiVe.bam : undefined} className={lopChinh}>
                            {t('chung.veBaiDangHoc')}
                        </Link>
                    )}
                    {ke && !bai ? (
                        <Link to={`/chu-de/${ke.slug}`} className={lopChinh}>
                            {t('xongL.chuDeKe')}
                            <span lang="de" className="text-label font-semibold opacity-80">
                                {tenKe}
                            </span>
                        </Link>
                    ) : (
                        more && (
                            <Link to={duongHoc(chuDe, chiOn, cheDo)} state={tuDau ? { tu: tuDau, qua: true } : undefined} className={bai ? lopPhu : lopChinh}>
                                {conLai.new > 0 ? t('xongL.hocThem') : t('hoc.onTiep')}
                                <span className="text-label font-semibold tabular-nums opacity-80">{t('chuDe.onVaMoi', { on: conLai.review, moi: Math.min(conLai.new, newLimit) })}</span>
                            </Link>
                        )
                    )}
                    {!noiVe.tuBai && (
                        <Link to={noiVe.to} onClick={noiVe.bam} className={more || ke || bai ? lopPhu : lopChinh}>
                            {noiVe.nhan}
                        </Link>
                    )}
                </div>

                {stats.grown.length > 0 && (
                    <details data-len-chang className="mt-5 border-t border-line pt-1">
                        <summary className="lb-gap flex min-h-11 cursor-pointer items-center text-label font-semibold text-ink-2">
                            {t('xongL.theLenChang', { n: so(stats.grown.length) })}
                        </summary>
                        <p className="text-label text-ink-2 tabular-nums">{GRADES.map((g) => `${g.label} ${stats.perGrade[g.id]}`).join(' · ')}</p>
                        <LenChang grown={stats.grown} byId={byId} />
                    </details>
                )}
            </div>
        </main>
    );
}

function LenChang({ grown, byId }: { grown: { id: number; from: number; to: number }[]; byId: Map<number, TheHoc> }) {
    return (
        <section aria-label={t('hoc.lenChang')} className="mt-1">
            <ul className="grid gap-x-8 sm:grid-cols-2">
                {grown.map((c, i) => (
                    <LenChangMot key={c.id} c={c} i={i} the={byId.get(c.id)} />
                ))}
            </ul>
        </section>
    );
}

function LenChangMot({ c, i, the }: { c: { id: number; from: number; to: number }; i: number; the: TheHoc | undefined }) {
    return (
        <li className="flex min-h-12 items-center justify-between gap-4 border-b border-line py-2">
            <span className="min-w-0 font-semibold break-words">{the && <TuDuc the={the} />}</span>
            <span className="flex shrink-0 items-center gap-1 text-label text-ink-2">
                <LevelIcon level={c.from} size={20} title="" className="text-tim" />
                <ArrowRight size={14} aria-hidden="true" />
                <span className="lb-grow inline-flex" style={{ animationDelay: `${i * 80}ms` }}>
                    <LevelIcon level={c.to} size={28} title="" className="text-tim" />
                </span>
                <span className="sr-only">{t('hoc.tuMucLen', { muc: levelName(c.from) })}</span>
                {levelName(c.to)}
            </span>
        </li>
    );
}

export function Empty({ onExit, lyDo }: { onExit: () => void; lyDo?: string }) {
    return (
        <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center px-5 text-center">
            <h1 className="text-headline font-bold">{t('hoc.khongCoThe')}</h1>
            <p className="mt-2 text-ink-2">{lyDo ?? t('hoc.khongCoTheLyDo')}</p>
            <button type="button" onClick={onExit} className="mt-6 min-h-12 rounded-md border border-line-strong px-6 font-semibold hover:bg-sunken">
                {t('chung.quayLai')}
            </button>
        </main>
    );
}

export const laGo = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
export const laNut = (el: EventTarget | null) => el instanceof HTMLElement && !!el.closest('button, a');

/** Phím nghe chung: P nghe, S nghe chậm; đang gõ trong ô thì Alt+P, Alt+S. url: file audio của thẻ (không có thì giọng trình duyệt). */
export function phimNghe(e: KeyboardEvent, chu: string, url: string | null = null): boolean {
    const dangGo = laGo(e.target);
    if (e.ctrlKey || e.metaKey || (dangGo && !e.altKey) || (!dangGo && e.altKey)) return false;
    if (e.code !== 'KeyP' && e.code !== 'KeyS') return false;
    e.preventDefault();
    void ngheChu(chu, { url, cham: e.code === 'KeyS' });
    return true;
}


/** Khối báo đúng sai (vùng thông báo cho trình đọc màn hình): đúng nền xanh lá, gần đúng nền cam, sai nền đỏ; null (chỉ xem đáp án) nền xanh dương. */
export function BaoKetQua({ diem, chu, phu }: { diem: 0 | 1 | 2 | null; chu: string; phu?: ReactNode }) {
    const mau = diem === 2 ? 'bg-gp-meo-nen text-success-ink' : diem === 1 ? 'bg-gp-chu-y-nen text-gp-chu-y' : diem === 0 ? 'bg-danger-tint text-danger-ink' : 'bg-gp-nho-nen text-gp-nho';
    const Icon = diem === null ? Eye : diem === 0 ? X : Check;
    return (
        <p role="status" className={`mt-4 flex flex-wrap items-center gap-x-2 rounded-md px-3.5 py-2.5 font-bold ${mau}`}>
            <Icon size={22} strokeWidth={2.75} aria-hidden="true" />
            {chu}
            {phu && <span className="font-normal text-ink">{phu}</span>}
        </p>
    );
}

/** Nút chính ở đáy màn hình (Kiểm tra, Tiếp), như nút Lật thẻ của Flashcard. */
export function NutDay({ onClick, children, nutRef, disabled = false }: { onClick: () => void; children: ReactNode; nutRef?: Ref<HTMLButtonElement>; disabled?: boolean }) {
    return (
        <footer data-an-khi-go className="fixed inset-x-0 bottom-0 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)]">
            <div className="mx-auto max-w-[640px] px-4 py-3 lg:max-w-[60rem]">
                <button
                    ref={nutRef}
                    type="button"
                    onClick={onClick}
                    disabled={disabled}
                    className="flex min-h-14 w-full items-center justify-center gap-3 rounded-md bg-nhan text-title font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-60"
                >
                    {children}
                </button>
            </div>
        </footer>
    );
}

/** Giao diện L, đợt 18a: dải kết quả dính đáy sau khi chấm: đúng nền xanh, sai nền mực, cạnh đó là nút Tiếp. */
export function DaiKetQua({ tinh = false, diem, chu, phu, onTiep, nutRef, children }: { /** Nằm trong khối chứa nó (ngăn kéo câu hỏi), không dính đáy màn. */ tinh?: boolean; diem: 0 | 1 | 2; chu: string; phu?: ReactNode; onTiep: () => void; nutRef?: Ref<HTMLButtonElement>; children: ReactNode }) {
    const Icon = diem === 0 ? X : Check;
    return (
        <footer
            data-dai-ket-qua={diem}
            className={`${tinh ? 'shrink-0 md:rounded-b-lg' : 'fixed inset-x-0 bottom-0 z-10'} pb-[env(safe-area-inset-bottom)] ${diem === 2 ? 'bg-[oklch(43%_0.09_165)] text-[oklch(97.5%_0.008_75)]' : 'bg-box text-on-box'}`}
        >
            <div className="mx-auto flex max-w-[640px] items-center gap-3 px-4 py-3 lg:max-w-[60rem]">
                <div role="status" className="lb-len min-w-0 flex-1">
                    <p className="flex items-center gap-2 font-display text-title font-extrabold">
                        <Icon size={20} strokeWidth={3} aria-hidden="true" className="shrink-0" />
                        {chu}
                    </p>
                    {phu && <p className="text-label">{phu}</p>}
                </div>
                <button
                    ref={nutRef}
                    type="button"
                    onClick={onTiep}
                    className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-nhan px-5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                >
                    {children}
                </button>
            </div>
        </footer>
    );
}

/** Lúc câu hỏi hiện lên (máy chủ dùng để nhận ra chấm quá nhanh). */
export function useLucHien() {
    const luc = useRef(0);
    useEffect(() => {
        luc.current = Date.now();
    }, []);
    return luc;
}

/** Sau khi trả lời: tiêu điểm vào nút Tiếp, để Enter hay Space đi tiếp. */
export function useTieuDiemTiep(daTraLoi: boolean) {
    const nut = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!daTraLoi) return;
        // Đợt 18a: nút đáy đang ẩn vì thanh nhập còn hiện thì không nhận được tiêu điểm; mở lại trước
        delete document.documentElement.dataset.dangGo;
        nut.current?.focus();
    }, [daTraLoi]);
    return nut;
}
