import { ArrowRight, ChevronRight, Coins, Flame } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { CardBox } from '../components/CardBox';
import { Choice } from '../components/Choice';
import { LevelBar } from '../components/LevelBar';
import { Sheet } from '../components/Shell';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { InkSprig, Margin, PenTick } from '../components/Vo';
import { khiNhanLo } from '../lib/hangCho';
import { soOnHomNay, type HomNayData, type NgayHoc } from '../lib/hoc';
import { ngayTat } from '../lib/goi';
import { tenCap } from '../lib/noiDung';
import { tenHuyHieu } from '../lib/thanhTich';
import { ChonCheDo } from '../components/ChonCheDo';
import { dongYDieuKhoan } from '../lib/taiKhoanDuLieu';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { NEW_COUNTS, useStore, type NewCount } from '../state/store';
import { useTaiKhoan } from '../state/taiKhoan';
import { ngonNgu, so, t } from '../i18n';
import { tGhep } from '../i18n/ghep';

// Tên thứ trong tuần theo getUTCDay() (0 = Chủ nhật)
const THU_NGAN = ['ngay.cnNgan', 'ngay.t2Ngan', 'ngay.t3Ngan', 'ngay.t4Ngan', 'ngay.t5Ngan', 'ngay.t6Ngan', 'ngay.t7Ngan'] as const;
const THU_DAI = ['ngay.cn', 'ngay.t2', 'ngay.t3', 'ngay.t4', 'ngay.t5', 'ngay.t6', 'ngay.t7'] as const;

/** Ngày "YYYY-MM-DD" (ngày theo múi giờ người học, máy chủ đã tính) thành thứ, ngày, tháng; không phụ thuộc giờ của máy. */
function phanNgay(ngay: string) {
    const [y, m, d] = ngay.split('-').map(Number);
    return { thu: new Date(Date.UTC(y, m - 1, d)).getUTCDay(), ngay: d, thang: m };
}

const dayLabel = (ngay: string) => {
    const p = phanNgay(ngay);
    return t('ngay.nhan', { thu: t(THU_DAI[p.thu]), ngay: p.ngay, thang: p.thang });
};

export function HomNay() {
    const { season, settings, dispatch } = useStore();
    useTitle(t('khung.homNay'));
    const { duLieu, loi, taiLai } = useApi<{ data: HomNayData }>('/hom-nay');

    // Máy chủ vừa nhận thêm lượt chấm (gửi từ hàng chờ): tải lại số liệu
    useEffect(() => khiNhanLo(() => taiLai()), [taiLai]);

    if (!duLieu) {
        return (
            <Sheet className="px-5 md:px-8">
                <h1 className="sr-only">{t('khung.homNay')}</h1>
                {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}
            </Sheet>
        );
    }

    const d = duLieu.data;
    const newNext = settings.newPerSession === 'all' ? (d.new_topic?.new ?? 0) : Math.min(settings.newPerSession, d.new_available);
    const on = soOnHomNay(d);

    return (
        <Sheet className="overflow-hidden">
            <DaiDieuKhoan />
            <DaiBaoMoBan />
            <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:divide-x md:divide-line">
                <div className="pt-5 pb-6 md:pt-8 md:pb-8">
                    <Margin aside={<InkSprig season={season} size={40} />} className="pr-5 md:pr-8">
                        <p className="text-label text-ink-2">
                            {dayLabel(d.date)}
                            {/* G3 tuần 7: chuỗi và xu mở trang Thành tích */}
                            <Link
                                to="/thanh-tich"
                                className="ml-3 inline-flex min-h-11 items-center gap-3 align-middle tabular-nums underline-offset-2 hover:text-ink hover:underline"
                            >
                                <span className="inline-flex items-center gap-1">
                                    <Flame size={15} aria-hidden="true" className="text-pen" />
                                    {t('homNay.chuoi', { n: d.streak })}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                    <Coins size={15} aria-hidden="true" className="text-warning-ink" />
                                    {t('homNay.xu', { n: so(d.coins) })}
                                </span>
                                <span className="sr-only">{`, ${t('homNay.xemThanhTich')}`}</span>
                            </Link>
                        </p>
                        <h1 className="mt-2 text-headline font-bold">
                            {on === 0 && newNext === 0
                                ? t('homNay.daOnHet')
                                : tGhep('homNay.homNayCo', { on: <Mark>{t('homNay.theCanOn', { n: on })}</Mark>, moi: <Mark>{t('homNay.tuMoiN', { n: newNext })}</Mark> })}
                        </h1>
                    </Margin>

                    <div className="mt-5 px-5 md:px-8">
                        <CardBox counts={d.levels} due={d.due_by_level} fresh={newNext} />
                        <TodayPanel d={d} newNext={newNext} />
                        <Choice<NewCount>
                            className="mt-6"
                            legend={t('homNay.soTuMoi')}
                            name="so-tu-moi"
                            value={settings.newPerSession}
                            onChange={(n) => dispatch({ type: 'settings', patch: { newPerSession: n } })}
                            options={NEW_COUNTS.map((n) => ({ value: n, label: n === 'all' ? t('chung.tatCa') : String(n) }))}
                        />
                    </div>
                </div>

                <div className="border-t border-line py-6 md:border-t-0 md:py-8">
                    <MuoiBonNgay days={d.days} />

                    <section aria-labelledby="den-han" className="mt-8 px-5 md:px-8">
                        <h2 id="den-han" className="text-title font-bold">{t('homNay.denHanTheoChuDe')}</h2>
                        {d.due_topics.length === 0 ? (
                            <p className="mt-2 text-label text-ink-2">{t('homNay.chuaCoDenHan')}</p>
                        ) : (
                            <ul className="mt-3 space-y-3">
                                {d.due_topics.map((cd) => (
                                    <li key={cd.slug}>
                                        <Link to={`/hoc?chu-de=${cd.slug}`} className="group block rounded-md border border-line bg-sheet transition-colors duration-200 hover:border-line-strong">
                                            <span className="flex items-center justify-between gap-3 border-b-2 border-pen/70 px-4 py-2.5">
                                                <span className="min-w-0 font-semibold group-hover:underline">{cd.name}</span>
                                                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ink-3" />
                                            </span>
                                            <span className="block px-4 pt-2 pb-3">
                                                <span className="block text-label text-ink-2 tabular-nums">
                                                    {tGhep('homNay.chuDeDem', { denHan: <span className="font-semibold text-pen">{t('homNay.denHanN', { n: cd.due })}</span>, moi: cd.new, qua: cd.levels[5] })}
                                                </span>
                                                <span className="mt-2 block">
                                                    <LevelBar counts={cd.levels} compact />
                                                </span>
                                            </span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section aria-labelledby="che-do" className="mt-8 px-5 md:px-8">
                        <h2 id="che-do" className="text-title font-bold">{t('homNay.cheDoHoc')}</h2>
                        <div className="mt-3">
                            <ChonCheDo nhan={t('homNay.cheDoHoc')} />
                        </div>
                    </section>
                </div>
            </div>
        </Sheet>
    );
}

/** Chữ được tô như bút dạ quang mực tím nhạt dưới chân chữ. */
function Mark({ children }: { children: string | (string | number)[] }) {
    return <span className="bg-[linear-gradient(transparent_60%,var(--color-tim-tint)_60%)] text-tim">{children}</span>;
}

/** Vòng bút đỏ khoanh ô hôm nay. */
function TodayRing() {
    return (
        <svg viewBox="0 0 24 60" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0.5 h-[calc(100%-4px)] w-[calc(100%-4px)] text-pen" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M15 3C7 2 2.5 12 2.6 30c.1 17 4 27 10 27s9.6-11 9-28C21 13 18 4 10.4 5.4" vectorEffect="non-scaling-stroke" />
        </svg>
    );
}

function MuoiBonNgay({ days }: { days: NgayHoc[] }) {
    const homNay = Math.max(0, days.findIndex((x) => x.kind === 'today'));
    const [selected, setSelected] = useState(homNay);
    const tabsRef = useRef<HTMLDivElement>(null);
    const panelId = useId();
    const day = days[selected] ?? days[homNay];

    const onStripKey = (e: KeyboardEvent<HTMLDivElement>) => {
        const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        const edge = e.key === 'Home' ? 0 : e.key === 'End' ? days.length - 1 : null;
        if (!delta && edge === null) return;
        e.preventDefault();
        const next = edge ?? Math.min(days.length - 1, Math.max(0, selected + delta));
        setSelected(next);
        tabsRef.current?.querySelector<HTMLButtonElement>(`[data-i="${next}"]`)?.focus();
    };

    return (
        <section aria-labelledby="chuoi-ngay" className="px-5 md:px-8">
            <h2 id="chuoi-ngay" className="text-title font-bold">{t('homNay.muoiBonNgay')}</h2>
            <div ref={tabsRef} role="tablist" aria-label={t('homNay.chonNgay')} onKeyDown={onStripKey} className="mt-3 grid grid-cols-14 border-y border-line">
                {days.map((x, i) => {
                    const active = i === selected;
                    const p = phanNgay(x.date);
                    const what =
                        (x.kind === 'future' ? t('homNay.seDenHan', { n: x.count }) : x.count === 0 ? t('homNay.khongHoc') : t('homNay.onN', { n: x.count })) +
                        (x.rest ? ` (${t('homNay.nghi')})` : '') +
                        (x.frozen ? ` (${t('homNay.ngayDongBang')})` : '');
                    return (
                        <button
                            key={x.date}
                            type="button"
                            role="tab"
                            data-i={i}
                            aria-selected={active}
                            aria-controls={panelId}
                            tabIndex={active ? 0 : -1}
                            onClick={() => setSelected(i)}
                            className={`relative flex min-h-16 min-w-0 flex-col items-center justify-between border-r border-line py-1.5 transition-colors duration-200 last:border-r-0 ${
                                active ? 'bg-tim-tint' : x.rest ? 'bg-sunken hover:bg-sunken' : 'hover:bg-sunken'
                            } text-ink-2`}
                        >
                            {/* Tên đọc ra bắt đầu bằng chữ nhìn thấy (T2 16), rồi tới ngày đủ và số thẻ */}
                            <span className={`text-[calc(0.6875rem*var(--type-scale))] leading-none ${x.kind === 'today' ? 'font-bold text-pen' : ''}`}>
                                {x.kind === 'today' ? t('ngay.nayNgan') : t(THU_NGAN[p.thu])}
                            </span>
                            <span className="flex h-4 items-center" aria-hidden="true">
                                {x.kind !== 'future' && x.count > 0 && <PenTick size={15} />}
                                {x.kind === 'future' && x.count > 0 && <span className="text-[calc(0.6875rem*var(--type-scale))] tabular-nums">{x.count}</span>}
                            </span>
                            <span className={`text-label leading-none font-semibold tabular-nums ${x.kind === 'today' ? 'text-pen' : x.kind === 'future' ? 'font-normal text-ink-2' : 'text-ink'}`}>
                                {p.ngay}
                            </span>
                            {x.kind === 'today' && <TodayRing />}
                            <span className="sr-only">{t('homNay.ngayVaViec', { ngay: dayLabel(x.date), viec: what })}</span>
                        </button>
                    );
                })}
            </div>
            <section id={panelId} role="tabpanel" aria-label={day.kind === 'today' ? t('khung.homNay') : dayLabel(day.date)} className="mt-3 text-label text-ink-2">
                {day.kind === 'today' ? (
                    <p>
                        {day.count === 0 ? t('homNay.chuaOn') : t('homNay.daOnN', { n: day.count })} {t('homNay.dauTich')}
                    </p>
                ) : (
                    <p>
                        <span className="font-semibold text-ink">{dayLabel(day.date)}:</span>{' '}
                        {day.kind === 'future'
                            ? day.count === 0
                                ? t('homNay.ngayKhongDenHan')
                                : t('homNay.ngaySeDenHan', { n: day.count })
                            : day.count === 0
                              ? t('homNay.ngayKhongHoc')
                              : t('homNay.ngayDaOn', { n: day.count })}
                    </p>
                )}
            </section>
        </section>
    );
}

function TodayPanel({ d, newNext }: { d: HomNayData; newNext: number }) {
    const pct = d.goal === 0 ? 100 : Math.min(100, Math.round((d.reviewed_today / d.goal) * 100));
    const on = soOnHomNay(d);
    const nothing = on === 0 && newNext === 0;
    return (
        <>
            {nothing ? (
                <p className="mt-4 text-ink-2">
                    {tGhep('homNay.chonThemO', {
                        chuDe: (
                            <Link to="/chu-de" className="font-semibold text-ink underline underline-offset-2">
                                {t('khung.chuDe')}
                            </Link>
                        ),
                    })}
                </p>
            ) : (
                <Link to="/hoc" className="mt-4 flex min-h-14 w-full items-center justify-between gap-4 rounded-md bg-tim px-5 py-3 text-on-tim transition-colors duration-200 hover:bg-tim-strong">
                    <span className="text-title font-bold">{t('homNay.hocNgay')}</span>
                    <span className="flex items-center gap-2 text-label tabular-nums">
                        {t('homNay.denHanVaMoi', { denHan: on, moi: newNext })}
                        <ArrowRight size={20} aria-hidden="true" />
                    </span>
                </Link>
            )}
            {d.new_topic && (
                <p className="mt-3 text-label text-ink-2">
                    {t('homNay.dangHoc')}{' '}
                    <Link to={`/chu-de/${d.new_topic.slug}`} className="font-semibold text-ink underline underline-offset-2">
                        {d.new_topic.name}
                    </Link>
                </p>
            )}

            <div className="mt-6">
                <div className="flex items-baseline justify-between text-label">
                    <span id="muc-tieu" className="font-semibold">{t('homNay.mucTieuNgay')}</span>
                    <span className="tabular-nums text-ink-2">
                        {t('homNay.mucTieuDem', { da: d.reviewed_today, can: d.goal })}
                        {d.reviewed_today >= d.goal && ` · ${t('homNay.datMucTieu')}`}
                    </span>
                </div>
                <div
                    role="progressbar"
                    aria-labelledby="muc-tieu"
                    aria-valuemin={0}
                    aria-valuemax={d.goal}
                    aria-valuenow={Math.min(d.reviewed_today, d.goal)}
                    className="mt-2 h-2 overflow-hidden rounded-sm bg-sunken"
                >
                    <div className="h-full bg-tim transition-[width] duration-300" style={{ width: `${pct}%` }} />
                </div>
            </div>
            <ThemHomNay d={d} />
        </>
    );
}

/** Các dòng của tuần 5 dưới mục tiêu ngày; dòng nào không áp dụng thì không hiện (người chưa đổi gì: không có dòng nào). */
function ThemHomNay({ d }: { d: HomNayData }) {
    const dong: ReactNode[] = [];
    const link = 'font-semibold text-ink underline underline-offset-2';

    if (d.rest_day) dong.push(t('homNay.ngayNghi'));
    if (d.review_left !== null && d.review_left !== undefined && d.due > d.review_left) {
        const de = d.due - d.review_left;
        dong.push(d.review_left > 0 ? t('homNay.conOnToiDa', { n: d.review_left, de }) : t('homNay.daOnDuGioiHan', { n: d.review_limit ?? 0, de }));
    }
    if ((d.mistakes ?? 0) > 0)
        dong.push(
            <Link to="/so-tay?loc=cau-sai" className={link}>
                {t('homNay.cauSaiCanOn', { n: d.mistakes ?? 0 })}
            </Link>,
        );
    // G5 tuần 9: lộ trình học
    if (d.path)
        dong.push(
            d.path.next ? (
                <Link to={`/lo-trinh/${d.path.next.module_id}`} className={link}>
                    {t('homNay.loTrinhTiep', { p: so(d.path.percent), ten: d.path.next.title })}
                </Link>
            ) : (
                <Link to="/lo-trinh" className={link}>
                    {t('homNay.loTrinhXong')}
                </Link>
            ),
        );
    // G5 tuần 8: kỹ năng nên luyện trong 7 ngày qua
    if (d.skill_tip) {
        const kyNang = t(`deLuyen.kyNang.${d.skill_tip.skill}`).toLocaleLowerCase(ngonNgu());
        dong.push(
            <Link to={d.skill_tip.to} className={link}>
                {d.skill_tip.reason === 'low' ? t('homNay.kyNangThap', { kyNang, x: so(d.skill_tip.score ?? 0) }) : t('homNay.kyNangChuaLuyen', { kyNang })}
            </Link>,
        );
    }
    if ((d.suspended ?? 0) > 0)
        dong.push(
            <Link to="/so-tay?loc=tam-ngung" className={link}>
                {t('homNay.theTamNgung', { n: d.suspended ?? 0 })}
            </Link>,
        );
    if (d.target) dong.push(t('homNay.mucTieuCap', { cap: tenCap(d.target.level), da: so(d.target.learned), tong: so(d.target.total) }));
    // G3 tuần 7: huy hiệu mới hôm nay, hôm qua được giữ chuỗi bằng đóng băng
    if (d.badges_today && d.badges_today.length > 0)
        dong.push(
            <Link to="/thanh-tich" className={link}>
                {t('homNay.huyHieuMoi', { ten: d.badges_today.map(tenHuyHieu).join(', ') })}
            </Link>,
        );
    const iHomNay = d.days.findIndex((x) => x.kind === 'today');
    if (iHomNay > 0 && d.days[iHomNay - 1].frozen) dong.push(t('homNay.dongBang'));

    if (dong.length === 0) return null;
    return (
        <ul className="mt-4 space-y-1.5 text-label text-ink-2">
            {dong.map((x, i) => (
                <li key={i}>{x}</li>
            ))}
        </ul>
    );
}

/**
 * G3 tuần 8: người chưa đồng ý Điều khoản và Quyền riêng tư phiên bản hiện tại (khoá legal của GET /toi) thấy một dải mời
 * đồng ý ở đầu Hôm nay. Không chặn học. Đồng ý xong thì bỏ legal khỏi hồ sơ trong máy, dải biến mất.
 */
function DaiDieuKhoan() {
    const { toi, nhanToi } = useTaiKhoan();
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState(false);
    if (!toi?.legal) return null;

    const dongY = async () => {
        setDang(true);
        setLoi(false);
        try {
            await dongYDieuKhoan();
            const conLai = { ...toi };
            delete conLai.legal;
            nhanToi(conLai);
        } catch {
            setLoi(true);
            setDang(false);
        }
    };
    const lien = (href: string, chu: string) => (
        <a href={href} target="_blank" rel="noopener" className="font-semibold text-tim underline underline-offset-2">
            {chu}
        </a>
    );

    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-tim-tint px-5 py-3 md:px-8">
            <p className="flex-1 basis-64 text-body">
                {tGhep('homNay.dieuKhoanMoi', { dieuKhoan: lien('/dieu-khoan', t('homNay.dieuKhoan')), riengTu: lien('/quyen-rieng-tu', t('homNay.riengTu')) })}
            </p>
            <button
                type="button"
                disabled={dang}
                onClick={() => void dongY()}
                className="min-h-11 rounded-md border border-line-strong bg-sheet px-4 font-semibold hover:bg-sunken disabled:opacity-60"
            >
                {t('homNay.dongY')}
            </button>
            {loi && (
                <p role="alert" className="basis-full text-label font-semibold text-danger">
                    {t('loi.chung')}
                </p>
            )}
        </div>
    );
}

const KHOA_BAO = 'lernbuch.baoMoBan';

/**
 * Cổng mở bán: khi quản trị đã đặt ngày tắt "mở đủ chức năng" (plan.open_access_until), Hôm nay có một dải báo trước dưới
 * dải điều khoản. Nút Đóng nhớ theo máy và theo ngày tắt (localStorage, trình duyệt chặn thì dải hiện lại lần sau).
 */
function DaiBaoMoBan() {
    const { toi } = useTaiKhoan();
    const ngay = toi?.plan?.open_access === true ? toi.plan.open_access_until : null;
    const [daDong, setDaDong] = useState<string | null>(() => {
        try {
            return localStorage.getItem(KHOA_BAO);
        } catch {
            return null;
        }
    });
    if (typeof ngay !== 'number' || daDong === String(ngay)) return null;

    const dong = () => {
        try {
            localStorage.setItem(KHOA_BAO, String(ngay));
        } catch {
            // Không lưu được: chỉ ẩn trong lần này
        }
        setDaDong(String(ngay));
    };

    return (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-sunken px-5 py-3 md:px-8">
            <p className="flex-1 basis-64 text-body">
                {t('goi.baoTruoc', { ngay: ngayTat(ngay, ngonNgu()) })}{' '}
                <Link to="/goi" className="font-semibold text-tim underline underline-offset-2">
                    {t('goi.xemGoi')}
                </Link>
            </p>
            <button type="button" onClick={dong} className="min-h-11 rounded-md border border-line-strong bg-sheet px-4 font-semibold hover:bg-paper">
                {t('goi.dong')}
            </button>
        </div>
    );
}
