import { Check, Flag, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { THU_NGAN, phanNgay } from './HomNayChung';
import { AnhPhu, nenBia } from './OAnh';
import type { Bia } from '../lib/bia';
import { useDemLen } from '../lib/demLen';
import type { NgayHoc } from '../lib/hoc';
import { rung } from '../lib/rung';
import { giamChuyenDong } from '../state/store';
import { so as dinhSo, t } from '../i18n';

/** Năm màu giấy rơi (design/mau/xong-phien.html). */
const MAU = ['oklch(80% 0.12 62)', 'oklch(97.5% 0.008 75)', 'oklch(86% 0.09 68)', 'oklch(74% 0.07 250)', 'oklch(90% 0.06 95)'];
export const SO_GIAY = { thuong: 30, lon: 64 } as const;

/** Số giả ngẫu nhiên có hạt cố định: giấy rơi giống nhau mỗi lần (test ổn định). */
function rnd(hat: number) {
    let s = hat;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function Giay({ n }: { n: number }) {
    const ds = useMemo(() => {
        const r = rnd(7 + n);
        return Array.from({ length: n }, (_, i) => ({
            '--x': `${Math.round(r() * 100)}%`,
            '--dx': `${Math.round(r() * 80 - 40)}px`,
            '--r': `${Math.round(r() * 900 - 450)}deg`,
            '--d': `${1300 + Math.round(r() * 1100)}ms`,
            '--t': `${150 + Math.round(r() * 650)}ms`,
            width: `${5 + Math.round(r() * 4)}px`,
            height: `${8 + Math.round(r() * 7)}px`,
            background: MAU[i % MAU.length],
        }));
    }, [n]);
    return (
        <span aria-hidden="true" data-giay className="lb-giay pointer-events-none absolute inset-0 overflow-hidden">
            {ds.map((st, i) => (
                <i key={i} className="lb-roi absolute -top-4 left-[var(--x)] rounded-[2px]" style={st as CSSProperties} />
            ))}
        </span>
    );
}

/**
 * Giao diện L, đợt 12: đầu màn khi học xong: dải ảnh, giấy rơi (chỉ trong khối này), ô dấu nảy lên, h1 và dòng phụ trượt vào, nút
 * đóng ở góc. Chạy một lần, dưới 2,5 giây; giảm chuyển động thì không giấy, không rung. Đợt 27i: như CanhBai, ảnh tan vào nền box
 * và chữ bắt đầu từ mép dưới của ảnh, không chữ nào nằm trên ảnh.
 */
export function MungXong({
    bia,
    tua,
    phu,
    langPhu,
    kieu = 'thuong',
    dong,
    tenDong,
}: {
    bia: Bia | null;
    tua: string;
    phu?: string;
    langPhu?: string;
    kieu?: 'thuong' | 'lon';
    dong: { onClick: () => void } | { to: string };
    tenDong: string;
}) {
    const [loi, setLoi] = useState(false);
    const [conGiay, setConGiay] = useState(true);
    const h1 = useRef<HTMLHeadingElement>(null);
    const giam = giamChuyenDong();
    const coAnh = bia !== null && !loi;

    useEffect(() => {
        h1.current?.focus();
    }, []);
    // Rung nhẹ một lần (mỗi kiểu); giấy rơi gỡ khỏi DOM sau 3,5 giây
    useEffect(() => {
        if (giam) return;
        rung(kieu === 'lon' ? 'xongLon' : 'xong');
        const h = window.setTimeout(() => setConGiay(false), 3500);
        return () => window.clearTimeout(h);
    }, [kieu, giam]);

    const lopDong =
        'absolute top-2.5 left-2.5 z-10 grid size-11 place-items-center rounded-md bg-[rgb(15_18_28/0.55)] text-[oklch(97.5%_0.008_75)] transition-colors duration-200 hover:bg-[rgb(15_18_28/0.75)]';
    return (
        <div data-mung={kieu} className="relative overflow-hidden bg-box text-on-box md:rounded-b-lg">
            <div data-mung-anh style={coAnh ? nenBia(bia) : undefined} className="relative h-[168px] overflow-hidden md:h-[224px]">
                {coAnh && (
                    <span className="lb-anh absolute inset-0 block">
                        <AnhPhu b={bia} sizes="(min-width: 640px) 640px, 100vw" uuTien onLoi={() => setLoi(true)} />
                    </span>
                )}
                <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,transparent_50%,var(--color-box))]" />
            </div>
            {!giam && conGiay && <Giay key={kieu} n={SO_GIAY[kieu]} />}
            {'to' in dong ? (
                <Link to={dong.to} aria-label={tenDong} className={lopDong}>
                    <X size={22} aria-hidden="true" />
                </Link>
            ) : (
                <button type="button" onClick={dong.onClick} aria-label={tenDong} className={lopDong}>
                    <X size={22} aria-hidden="true" />
                </button>
            )}
            <div data-mung-chu className="relative z-10 -mt-[23px] px-4 pb-4.5">
                <span key={kieu} className="lb-bat lb-ve grid size-[46px] place-items-center rounded-md bg-nhan text-on-nhan" style={{ animationDelay: '120ms' }}>
                    {kieu === 'lon' ? <Flag size={26} strokeWidth={2.6} aria-hidden="true" /> : <Check size={26} strokeWidth={3} aria-hidden="true" />}
                </span>
                <h1
                    ref={h1}
                    tabIndex={-1}
                    className="lb-len mt-2.5 font-display text-headline leading-tight font-extrabold break-words"
                    style={{ animationDelay: '240ms' }}
                >
                    {tua}
                </h1>
                {phu && (
                    <p lang={langPhu} className="lb-len mt-1 font-semibold break-words text-on-box-2" style={{ animationDelay: '320ms' }}>
                        {phu}
                    </p>
                )}
            </div>
        </div>
    );
}

function SoDem({ so, sau, nhan, tre }: { so: number; sau?: string; nhan: string; tre: number }) {
    const hien = useDemLen(so);
    return (
        <div className="lb-len flex flex-col rounded-md border border-line bg-sheet px-2.5 pt-3 pb-2.5" style={{ animationDelay: `${tre}ms` }}>
            <span aria-hidden="true" className="font-display text-headline leading-none font-extrabold tabular-nums">
                {dinhSo(hien)}
                {sau && <small className="text-[0.9375rem] font-bold text-ink-2">{sau}</small>}
            </span>
            <span aria-hidden="true" className="mt-1.5 text-label font-semibold text-ink-2">
                {nhan}
            </span>
            <span className="sr-only">{`${dinhSo(so)}${sau ?? ''} ${nhan}`}</span>
        </div>
    );
}

/** Ba ô số liệu đếm lên; giá trị cuối cho trình đọc màn hình là chữ sr-only. */
export function OSoLieu({ ds }: { ds: { so: number; sau?: string; nhan: string }[] }) {
    return (
        <div data-so-lieu className="grid grid-cols-3 gap-2">
            {ds.map((x, i) => (
                <SoDem key={x.nhan} {...x} tre={420 + i * 80} />
            ))}
        </div>
    );
}

/** Thẻ tiến độ của chủ đề: thanh chạy từ số từ đã học trước phiên (`tu`) tới sau phiên (`den`). */
export function TheTienDoXong({ ten, lang, tu, den, n }: { ten: string; lang?: string; tu: number; den: number; n: number }) {
    const hien = useDemLen(den, { tu, cho: 900 });
    const k = Math.max(0, den - tu);
    const phan = (x: number) => (n > 0 ? `${(Math.min(x, n) / n) * 100}%` : '0%');
    return (
        <div
            role="img"
            aria-label={t('xongL.tienDoNhan', { ten, den: dinhSo(den), n: dinhSo(n), k: dinhSo(k) })}
            data-tien-do-xong
            className="lb-len mt-2.5 rounded-md border border-line bg-sheet px-3.5 py-3"
            style={{ animationDelay: '680ms' }}
        >
            <div className="flex items-baseline justify-between gap-2.5">
                <b lang={lang} className="min-w-0 break-words">
                    {ten}
                </b>
                <span className="shrink-0 text-label font-semibold whitespace-nowrap text-ink-2 tabular-nums">
                    {t('xongL.soTu', { x: dinhSo(hien), n: dinhSo(n) })}
                    {k > 0 && (
                        <span data-cong className="lb-bat ml-1.5 inline-block rounded-sm bg-tim-tint px-1.5 py-0.5 text-[0.75rem] font-bold text-ink" style={{ animationDelay: '1650ms' }}>
                            {`+${dinhSo(k)}`}
                        </span>
                    )}
                </span>
            </div>
            <div className="relative mt-2.5 h-2 overflow-hidden rounded-sm bg-sunken">
                <i data-moi className="lb-day absolute inset-y-0 left-0 rounded-sm bg-nhan" style={{ '--tu': phan(tu), '--den': phan(den) } as CSSProperties} />
                <i data-cu className="absolute inset-y-0 left-0 rounded-sm bg-ink-2" style={{ width: phan(tu) }} />
            </div>
        </div>
    );
}

/** Chuỗi ngày và bảy ngày gần nhất tới hôm nay (từ `days` của /hom-nay); chuỗi 0 thì không vẽ. */
export function TuanHoc({ streak, days }: { streak: number; days: NgayHoc[] }) {
    if (streak <= 0) return null;
    const bay = days.filter((d) => d.kind !== 'future').slice(-7);
    return (
        <div data-tuan-hoc className="lb-len mt-2.5 rounded-md border border-line bg-sheet px-3.5 py-3" style={{ animationDelay: '760ms' }}>
            <p className="sr-only">{`${t('xongL.chuoi', { n: dinhSo(streak) })}, ${t('xongL.homNayDaHoc')}`}</p>
            <div aria-hidden="true" className="flex items-baseline justify-between gap-2.5">
                <b>{t('xongL.chuoi', { n: dinhSo(streak) })}</b>
                <span className="text-label font-semibold text-ink-2">{t('xongL.homNayDaHoc')}</span>
            </div>
            <div aria-hidden="true" className="mt-2.5 grid grid-cols-7 gap-1.5">
                {bay.map((d) => {
                    const nay = d.kind === 'today';
                    const co = d.count > 0 || d.frozen === true;
                    return (
                        <span key={d.date} data-ngay={nay ? 'nay' : co ? 'co' : 'khong'} className={`flex flex-col items-center gap-1 text-[0.6875rem] font-semibold ${nay ? 'font-bold text-ink' : 'text-ink-2'}`}>
                            <i className={`block h-[26px] w-full rounded-sm ${nay ? 'lb-bat bg-nhan' : co ? 'bg-ink-2' : 'bg-sunken'}`} style={nay ? { animationDelay: '1250ms' } : undefined} />
                            {t(THU_NGAN[phanNgay(d.date).thu])}
                        </span>
                    );
                })}
            </div>
        </div>
    );
}
