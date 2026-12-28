import { ChevronDown, ChevronRight } from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { LevelBar } from './LevelBar';
import { PenTick } from './Vo';
import { ngayTat } from '../lib/goi';
import type { HomNayData, NgayHoc } from '../lib/hoc';
import { tachTen, tenCap } from '../lib/noiDung';
import { HIEN_HUY_HIEU } from '../lib/huyHieu';
import { tenHuyHieu } from '../lib/thanhTich';
import { dongYDieuKhoan } from '../lib/taiKhoanDuLieu';
import { laGiaoDienL } from '../lib/giaoDien';
import { useTaiKhoan } from '../state/taiKhoan';
import { ngonNgu, so, t } from '../i18n';
import { tGhep } from '../i18n/ghep';

// Phần dùng chung của Hôm nay cũ (screens/HomNay.tsx), Hôm nay L (HomNayL.tsx) và màn Tiến độ (TienDoHoc.tsx), giao diện L đợt 4.

// Tên thứ trong tuần theo getUTCDay() (0 = Chủ nhật)
export const THU_NGAN = ['ngay.cnNgan', 'ngay.t2Ngan', 'ngay.t3Ngan', 'ngay.t4Ngan', 'ngay.t5Ngan', 'ngay.t6Ngan', 'ngay.t7Ngan'] as const;
/** Tên thứ hẹp nhất (tiếng Anh một chữ: M, T, W): cho cột chỉ rộng chừng 18px của bảng 14 ngày trên điện thoại. */
export const THU_HEP = ['ngay.cnHep', 'ngay.t2Hep', 'ngay.t3Hep', 'ngay.t4Hep', 'ngay.t5Hep', 'ngay.t6Hep', 'ngay.t7Hep'] as const;
export const THU_DAI = ['ngay.cn', 'ngay.t2', 'ngay.t3', 'ngay.t4', 'ngay.t5', 'ngay.t6', 'ngay.t7'] as const;

/** Ngày "YYYY-MM-DD" (ngày theo múi giờ người học, máy chủ đã tính) thành thứ, ngày, tháng; không phụ thuộc giờ của máy. */
export function phanNgay(ngay: string) {
    const [y, m, d] = ngay.split('-').map(Number);
    return { thu: new Date(Date.UTC(y, m - 1, d)).getUTCDay(), ngay: d, thang: m };
}

export const dayLabel = (ngay: string) => {
    const p = phanNgay(ngay);
    return t('ngay.nhan', { thu: t(THU_DAI[p.thu]), ngay: p.ngay, thang: p.thang });
};

/** Vòng bút đỏ khoanh ô hôm nay. */
function TodayRing() {
    return (
        <svg viewBox="0 0 24 60" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0.5 h-[calc(100%-4px)] w-[calc(100%-4px)] text-pen" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M15 3C7 2 2.5 12 2.6 30c.1 17 4 27 10 27s9.6-11 9-28C21 13 18 4 10.4 5.4" vectorEffect="non-scaling-stroke" />
        </svg>
    );
}

export function MuoiBonNgay({ days, className = 'px-5 md:px-8' }: { days: NgayHoc[]; className?: string }) {
    const homNay = Math.max(0, days.findIndex((x) => x.kind === 'today'));
    const [selected, setSelected] = useState(homNay);
    const tabsRef = useRef<HTMLDivElement>(null);
    const panelId = useId();
    const day = days[selected] ?? days[homNay];
    // Giao diện L, đợt 5c: mỗi ngày là một cột cao theo số thẻ (ngày sắp tới là dự báo)
    const l = laGiaoDienL();
    const lonNhat = Math.max(1, ...days.map((x) => x.count));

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
        <section aria-labelledby="chuoi-ngay" className={className}>
            <h2 id="chuoi-ngay" className="text-title font-bold">{t('homNay.muoiBonNgay')}</h2>
            <div
                ref={tabsRef}
                role="tablist"
                aria-label={t('homNay.chonNgay')}
                onKeyDown={onStripKey}
                className={l ? 'mt-3 grid grid-cols-14 items-end gap-1' : 'mt-3 grid grid-cols-14 border-y border-line'}
            >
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
                            className={
                                l
                                    ? `flex h-30 min-w-0 flex-col items-center justify-end gap-1 rounded-md py-1.5 transition-colors duration-200 ${active ? 'bg-sunken' : 'hover:bg-sunken'} text-ink-2`
                                    : `relative flex min-h-16 min-w-0 flex-col items-center justify-between border-r border-line py-1.5 transition-colors duration-200 last:border-r-0 ${
                                          active ? 'bg-tim-tint' : x.rest ? 'bg-sunken hover:bg-sunken' : 'hover:bg-sunken'
                                      } text-ink-2`
                            }
                        >
                            {l ? (
                                <>
                                    {x.count > 0 && (
                                        <span aria-hidden="true" className="text-[calc(0.6875rem*var(--type-scale))] leading-none tabular-nums">
                                            {x.count}
                                        </span>
                                    )}
                                    <span
                                        aria-hidden="true"
                                        data-cot
                                        className={`lb-moc w-3/5 max-w-5 rounded-t-sm ${
                                            x.count === 0 ? 'bg-line' : x.rest ? 'bg-sunken' : x.kind === 'future' ? 'border border-tim bg-tim-tint' : 'bg-tim'
                                        }`}
                                        style={{ height: x.count === 0 ? '2px' : `${Math.max(6, (x.count / lonNhat) * 100)}%`, maxHeight: '4.25rem' }}
                                    />
                                    {/* Dưới 640px mỗi cột hẹp hơn chữ "Wed", "Today" (người dùng 25/12: chữ đè nhau): chỉ ghi tên thứ hẹp nhất, hôm nay
                                        nhận ra nhờ ô số ngày nền đậm. Từ 640px mới đủ chỗ cho tên thứ ba chữ và chữ Nay */}
                                    <span data-thu className={`text-[calc(0.6875rem*var(--type-scale))] leading-none ${x.kind === 'today' ? 'font-bold text-ink' : ''}`}>
                                        <span className="sm:hidden">{t(THU_HEP[p.thu])}</span>
                                        <span className="max-sm:hidden">{x.kind === 'today' ? t('ngay.nayNgan') : t(THU_NGAN[p.thu])}</span>
                                    </span>
                                    <span
                                        data-so-ngay={x.kind === 'today' ? 'nay' : undefined}
                                        className={`text-[calc(0.6875rem*var(--type-scale))] leading-none tabular-nums ${
                                            x.kind === 'today' ? '-my-0.5 rounded-[4px] bg-tim px-[3px] py-0.5 font-semibold text-on-tim max-[22.5rem]:px-px' : ''
                                        }`}
                                    >
                                        {p.ngay}
                                    </span>
                                </>
                            ) : (
                                <>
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
                                </>
                            )}
                            <span className="sr-only">{t('homNay.ngayVaViec', { ngay: dayLabel(x.date), viec: what })}</span>
                        </button>
                    );
                })}
            </div>
            <section id={panelId} role="tabpanel" aria-label={day.kind === 'today' ? t('khung.homNay') : dayLabel(day.date)} className="mt-3 text-label text-ink-2">
                {day.kind === 'today' ? (
                    <p>
                        {day.count === 0 ? t('homNay.chuaOn') : t('homNay.daOnN', { n: day.count })}
                        {/* Giao diện L vẽ cột, không có dấu tích để giải thích */}
                        {!l && ` ${t('homNay.dauTich')}`}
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

/** Số chủ đề đến hạn hiện sẵn ở giao diện L (người dùng 28/12); còn lại mở bằng nút. */
export const DEN_HAN_SAN = 3;

/** Đến hạn theo chủ đề: mỗi chủ đề một thẻ mở phiên học của chủ đề đó. Giao diện L: một khối, mỗi chủ đề một dòng. */
export function DenHanTheoChuDe({ topics, className = 'mt-8 px-5 md:px-8' }: { topics: HomNayData['due_topics']; className?: string }) {
    const l = laGiaoDienL();
    const [het, setHet] = useState(false);
    if (l && topics.length > 0) {
        const hien = het ? topics : topics.slice(0, DEN_HAN_SAN);
        return (
            <section aria-labelledby="den-han" className={className}>
                <div className="flex min-h-11 items-center justify-between gap-3">
                    <h2 id="den-han" className="text-title font-bold">
                        {t('homNay.denHanTheoChuDe')}
                    </h2>
                    {topics.length > DEN_HAN_SAN && (
                        <button type="button" aria-expanded={het} onClick={() => setHet(!het)} className="-mr-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-label font-semibold text-ink-2 hover:text-ink">
                            {het ? t('homNay.thuGon') : t('homNay.xemHet', { n: so(topics.length) })}
                            <ChevronDown size={18} aria-hidden="true" className={`transition-transform duration-200 motion-reduce:transition-none ${het ? 'rotate-180' : ''}`} />
                        </button>
                    )}
                </div>
                <ul className="mt-1 divide-y divide-line overflow-hidden rounded-lg border border-line bg-sheet">
                    {hien.map((cd) => {
                        const [ten, sau] = tachTen(cd.name, '—');
                        return (
                            <li key={cd.slug}>
                                <Link to={`/hoc?chu-de=${cd.slug}`} title={sau ?? undefined} className="lb-hang flex min-h-13 items-center gap-3 px-4 py-2 transition-colors duration-200 hover:bg-sunken">
                                    <span lang={sau ? 'de' : undefined} className="min-w-0 flex-1 truncate font-semibold">
                                        {ten}
                                    </span>
                                    <span className="shrink-0 text-label font-semibold text-pen tabular-nums">{t('homNay.denHanN', { n: cd.due })}</span>
                                    <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-line-strong" />
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </section>
        );
    }
    return (
            <section aria-labelledby="den-han" className={className}>
                <h2 id="den-han" className="text-title font-bold">{t('homNay.denHanTheoChuDe')}</h2>
                {topics.length === 0 ? (
                    <p className="mt-2 text-label text-ink-2">{t('homNay.chuaCoDenHan')}</p>
                ) : (
                    <ul className="mt-3 space-y-3">
                        {topics.map((cd) => (
                            <li key={cd.slug}>
                                <Link to={`/hoc?chu-de=${cd.slug}`} className="lb-hang group block rounded-md border border-line bg-sheet transition-colors duration-200 hover:border-line-strong">
                                    <span className={`flex items-center justify-between gap-3 px-4 ${l ? 'pt-3' : 'border-b-2 border-pen/70 py-2.5'}`}>
                                        <span className="min-w-0 font-semibold group-hover:underline">{cd.name}</span>
                                        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ink-3" />
                                    </span>
                                    <span className={`block px-4 pb-3 ${l ? 'pt-0.5' : 'pt-2'}`}>
                                        <span className="block text-label text-ink-2 tabular-nums">
                                            {tGhep(l ? 'homNayL.chuDeDem' : 'homNay.chuDeDem', { denHan: <span className="font-semibold text-pen">{t('homNay.denHanN', { n: cd.due })}</span>, moi: cd.new, qua: cd.levels[5] })}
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
    );
}

/** Các dòng của tuần 5 dưới mục tiêu ngày; dòng nào không áp dụng thì không hiện (người chưa đổi gì: không có dòng nào). */
/** coKhoaHoc: false khi đã có lối vào khoá học ở chỗ khác trên màn (khối Tiến độ trong Hôm nay, đợt 16). */
export function ThemHomNay({ d, coKhoaHoc = true, className = 'mt-4' }: { d: HomNayData; coKhoaHoc?: boolean; className?: string }) {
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
    // Đức–Anh đợt 3: khoá học theo chương
    if (d.course && coKhoaHoc) {
        const tiep = d.course.next;
        dong.push(
            <Link to={tiep ? `/khoa-hoc/${tiep.chapter}/${tiep.section}/hoc` : '/khoa-hoc'} className={link}>
                {tiep ? t('khoaHoc.hocTiepDong', { ma: tiep.chapter, ten: tiep.title_de }) : t('khoaHoc.batDau')}
            </Link>,
        );
    }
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
    if (HIEN_HUY_HIEU && d.badges_today && d.badges_today.length > 0)
        dong.push(
            <Link to="/thanh-tich" className={link}>
                {t('homNay.huyHieuMoi', { ten: d.badges_today.map(tenHuyHieu).join(', ') })}
            </Link>,
        );
    const iHomNay = d.days.findIndex((x) => x.kind === 'today');
    if (iHomNay > 0 && d.days[iHomNay - 1].frozen) dong.push(t('homNay.dongBang'));

    if (dong.length === 0) return null;
    return (
        <ul className={`space-y-1.5 text-label text-ink-2 ${className}`}>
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
export function DaiDieuKhoan() {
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
export function DaiBaoMoBan() {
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
