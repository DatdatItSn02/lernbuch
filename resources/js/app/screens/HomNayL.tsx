import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { AnhCuaNgay } from '../components/AnhNgay';
import { ChonCheDo } from '../components/ChonCheDo';
import { DaiBaoMoBan, DaiDieuKhoan, dayLabel } from '../components/HomNayChung';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { useAnhHomNay } from '../lib/anhNgay';
import { cheDoBatDau, duongBatDau } from '../lib/cheDoGanNhat';
import { khiNhanLo } from '../lib/hangCho';
import { soOnHomNay, type HomNayData } from '../lib/hoc';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { useStore } from '../state/store';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';
import { tGhep } from '../i18n/ghep';
import { ID_TIEN_DO, KhoiTienDo } from './ThanhTich';

/** Giờ hiện tại (0–23) ở múi giờ của người học; múi giờ sai thì giờ của máy. */
export function gioO(muiGio: string, luc: Date = new Date()): number {
    try {
        return Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: muiGio }).format(luc));
    } catch {
        return luc.getHours();
    }
}

/** Lời chào theo giờ: 4 tới trước 11 giờ sáng, 11 tới trước 18 giờ chiều, còn lại tối. */
export function loiChao(gio: number): string {
    return gio >= 4 && gio < 11 ? t('homNayL.chaoSang') : gio >= 11 && gio < 18 ? t('homNayL.chaoChieu') : t('homNayL.chaoToi');
}

/**
 * Hôm nay ở giao diện L (đợt 4): lời chào, ảnh của ngày, thẻ chính (số thẻ, nút Bắt đầu học mở chế độ gần nhất, đổi chế độ),
 * mục tiêu ngày. Đợt 16 (người dùng 21/12): kéo xuống là Tiến độ (lịch 14 ngày, sáu mức thẻ, đến hạn theo chủ đề, các dòng nhắc,
 * chuỗi, huy hiệu: KhoiTienDo, id tien-do); /thanh-tich chuyển về /hom-nay#tien-do.
 * Điện thoại: một cột, ảnh nằm liền trên thẻ chính. Máy tính: ảnh bên trái, phần còn lại bên phải. Một cây DOM cho cả hai cỡ.
 */
export function HomNayL() {
    const { settings } = useStore();
    const { toi } = useTaiKhoan();
    useTitle(t('khung.homNay'));
    const { duLieu, loi, taiLai } = useApi<{ data: HomNayData }>('/hom-nay');
    const anh = useAnhHomNay().duLieu?.data ?? null;

    useEffect(() => khiNhanLo(() => taiLai()), [taiLai]);

    // Đợt 16: /hom-nay#tien-do (từ /thanh-tich, link "Xem tiến độ", mục Tiến độ của ô Tài khoản) cuộn tới khối Tiến độ
    const { hash, key } = useLocation();
    const coDuLieu = duLieu !== undefined && duLieu !== null;
    useEffect(() => {
        if (hash !== `#${ID_TIEN_DO}` || !coDuLieu) return;
        document.getElementById(ID_TIEN_DO)?.scrollIntoView?.({ block: 'start' });
    }, [hash, key, coDuLieu]);

    if (!duLieu) {
        return (
            <div className="mx-auto w-full max-w-6xl px-5 pt-6 md:px-8">
                <h1 className="sr-only">{t('khung.homNay')}</h1>
                {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}
            </div>
        );
    }

    const d = duLieu.data;
    const newNext = settings.newPerSession === 'all' ? (d.new_topic?.new ?? 0) : Math.min(settings.newPerSession, d.new_available);
    const on = soOnHomNay(d);
    const pct = d.goal === 0 ? 1 : Math.min(1, d.reviewed_today / d.goal);
    // Lộ trình học đợt 5: có bài để học tiếp thì lộ trình là thẻ chính, ôn thẻ xuống dưới
    const tiep = d.course?.next ?? null;

    return (
        <div data-hom-nay-l>
            <DaiDieuKhoan />
            <DaiBaoMoBan />
            <div className="mx-auto grid w-full max-w-6xl px-5 pt-6 pb-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-x-10 md:px-8 md:pt-10">
                <div className="md:col-start-2 md:row-start-1">
                    <p className="text-label text-ink-2">{dayLabel(d.date)}</p>
                    <h1 className="mt-1 text-headline font-bold">{loiChao(gioO(d.timezone))}</h1>
                </div>

                {anh && (
                    <div className="mt-5 rounded-t-lg bg-sheet p-3 pb-0 md:col-start-1 md:row-span-3 md:row-start-1 md:mt-0 md:rounded-none md:bg-transparent md:p-0">
                        <AnhCuaNgay anh={anh} kieu="the" />
                    </div>
                )}

                {tiep && (
                    <section
                        aria-label={t('homNayL.loTrinh')}
                        data-the-lo-trinh
                        className={`bg-sheet p-5 shadow-raised md:col-start-2 md:mt-6 md:rounded-lg md:p-6 ${anh ? 'rounded-b-lg' : 'mt-5 rounded-lg'}`}
                    >
                        <p className="text-label font-semibold text-ink-2">{t('homNayL.loTrinhChuong', { ma: tiep.chapter })}</p>
                        <p lang="de" className="mt-1 text-display font-bold break-words">
                            {tiep.title_de}
                        </p>
                        {tiep.title_en && (
                            <p lang="en" className="mt-1 text-ink-2 break-words">
                                {tiep.title_en}
                            </p>
                        )}
                        <Link
                            to={`/khoa-hoc/${tiep.chapter}/${tiep.section}/hoc`}
                            className="mt-5 flex min-h-13 w-full items-center justify-center rounded-md bg-tim px-5 text-title font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong"
                        >
                            {t('homNayL.hocTiep')}
                        </Link>
                        <Link to="/khoa-hoc" className="mt-3 inline-flex min-h-11 items-center text-label font-semibold text-ink underline underline-offset-2">
                            {t('homNayL.xemLoTrinh')}
                        </Link>
                    </section>
                )}

                <section
                    aria-label={tiep ? t('homNayL.onThe') : t('homNayL.batDau')}
                    className={`bg-sheet p-5 md:col-start-2 md:rounded-lg md:p-6 ${tiep ? 'mt-5 rounded-lg border border-line' : `shadow-raised md:mt-6 ${anh ? 'rounded-b-lg' : 'mt-5 rounded-lg'}`}`}
                >
                    <TheChinh d={d} on={on} newNext={newNext} toi={toi} phu={tiep !== null} />
                </section>

                <div className="mt-6 md:col-start-2">
                    <div className="flex items-baseline justify-between text-label">
                        <span id="muc-tieu-l" className="font-semibold">
                            {t('homNay.mucTieuNgay')}
                        </span>
                        <span className="text-ink-2 tabular-nums">
                            {t('homNay.mucTieuDem', { da: d.reviewed_today, can: d.goal })}
                            {d.reviewed_today >= d.goal && ` · ${t('homNay.datMucTieu')}`}
                        </span>
                    </div>
                    <div
                        role="progressbar"
                        aria-labelledby="muc-tieu-l"
                        aria-valuemin={0}
                        aria-valuemax={d.goal}
                        aria-valuenow={Math.min(d.reviewed_today, d.goal)}
                        className="mt-2 h-2 overflow-hidden rounded-pill bg-sunken"
                    >
                        <div className="h-full origin-left bg-tim transition-transform duration-200" style={{ transform: `scaleX(${pct})` }} />
                    </div>
                    <Link to={{ hash: ID_TIEN_DO }} className="mt-4 inline-flex min-h-11 items-center text-label font-semibold text-ink underline underline-offset-2">
                        {t('homNayL.xemTienDo')}
                    </Link>
                    {/* Đức–Anh đợt 3: lối vào khoá học theo chương (có bài học tiếp thì đã là thẻ chính ở trên) */}
                    {d.course && !tiep && (
                        <Link
                            to={d.course.next ? `/khoa-hoc/${d.course.next.chapter}/${d.course.next.section}` : '/khoa-hoc'}
                            className="mt-4 ml-5 inline-flex min-h-11 items-center text-label font-semibold text-ink underline underline-offset-2"
                        >
                            {d.course.next ? t('khoaHoc.hocTiepDong', { ma: d.course.next.chapter, ten: d.course.next.title_de }) : t('khoaHoc.batDau')}
                        </Link>
                    )}
                </div>
            </div>
            <KhoiTienDo />
        </div>
    );
}

/** Thẻ ôn thẻ: số thẻ, Bắt đầu học (chế độ gần nhất), đổi chế độ. phu: nằm dưới thẻ lộ trình, chữ nhỏ hơn, nút phụ. */
function TheChinh({ d, on, newNext, toi, phu = false }: { d: HomNayData; on: number; newNext: number; toi: Parameters<typeof duongBatDau>[0]; phu?: boolean }) {
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    const vung = useId();

    if (on === 0 && newNext === 0) {
        return (
            <>
                <p className="text-title font-bold">{t('homNay.daOnHet')}</p>
                <p className="mt-2 text-ink-2">
                    {tGhep('homNay.chonThemO', {
                        chuDe: (
                            <Link to="/chu-de" className="font-semibold text-ink underline underline-offset-2">
                                {t('khung.chuDe')}
                            </Link>
                        ),
                    })}
                </p>
            </>
        );
    }

    const dong = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        setMo(false);
        nut.current?.focus();
    };

    return (
        <>
            <p className={`${phu ? 'text-title' : 'text-display'} font-bold tabular-nums`}>{t('homNayL.soThe', { n: on + newNext })}</p>
            <p className="mt-1 text-ink-2">
                {t('homNayL.chiTiet', { on: t('homNay.theCanOn', { n: on }), moi: t('homNay.tuMoiN', { n: newNext }) })}
                {d.new_topic && (
                    <>
                        {t('homNayL.chuDe')}{' '}
                        <Link to={`/chu-de/${d.new_topic.slug}`} className="font-semibold text-ink underline underline-offset-2">
                            {d.new_topic.name}
                        </Link>
                    </>
                )}
                .
            </p>
            <Link
                to={duongBatDau(toi)}
                className={
                    phu
                        ? 'mt-4 flex min-h-12 w-full items-center justify-center rounded-md border border-line-strong bg-sheet px-5 font-bold text-ink transition-colors duration-200 hover:bg-sunken'
                        : 'mt-5 flex min-h-13 w-full items-center justify-center rounded-md bg-tim px-5 text-title font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong'
                }
            >
                {t('homNayL.batDau')}
            </Link>
            <p className="mt-3 text-label text-ink-2">
                {t('homNayL.cheDo', { ten: t(`cheDo.${cheDoBatDau(toi)}`) })}{' '}
                <button
                    ref={nut}
                    type="button"
                    aria-expanded={mo}
                    aria-controls={vung}
                    onClick={() => setMo((x) => !x)}
                    className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2"
                >
                    {t('homNayL.doiCheDo')}
                </button>
            </p>
            <div id={vung} hidden={!mo} onKeyDown={dong} className="mt-2">
                {mo && <ChonCheDo nhan={t('homNay.cheDoHoc')} />}
            </div>
        </>
    );
}
