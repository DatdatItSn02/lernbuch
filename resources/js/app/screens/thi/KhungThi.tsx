// Chế độ thi (đề thi thử đợt 26): khung phòng thi. Ngoài phòng thi là giấy ngà như mọi màn; vào thi thì khung chuyển sang mực tối:
// dải trên có nút rời phòng thi, tên phần thi và Teil, đồng hồ; dưới là thanh các phần thi rộng theo số phút; tờ đề là giấy trắng.
import { Clock, TriangleAlert, X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import type { KyNang } from '../../lib/deLuyen';
import { TEN_PHAN_THI } from '../../lib/thi/cauLenh';
import { t } from '../../i18n';

const NUT = 'inline-flex min-h-[46px] items-center justify-center gap-2 rounded-md px-3 font-bold whitespace-nowrap transition-colors duration-200 disabled:pointer-events-none disabled:opacity-45';
/** Nút nền mực của thanh dưới (Trước, phiếu trả lời, Tiếp khi chưa phải việc chính). */
export const NUT_THI_TOI = `${NUT} bg-box-2 text-on-box hover:bg-on-box/20 focus-visible:outline-on-box`;
/** Nút màu mơ: việc chính của màn (mỗi màn một nút). */
export const NUT_THI_CHINH = `${NUT} bg-nhan text-on-nhan hover:bg-nhan-strong focus-visible:outline-on-box`;
/** Nút trên giấy: viền (việc phụ), mực (xác nhận trong phiếu), mơ (việc chính). */
export const NUT_GIAY_VIEN = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border-[1.5px] border-line-strong bg-sheet px-4 font-bold whitespace-nowrap transition-colors duration-200 hover:bg-sunken disabled:pointer-events-none disabled:opacity-45';
export const NUT_GIAY_MUC = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-tim px-4 font-bold whitespace-nowrap text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';
export const NUT_GIAY_CHINH = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-4 font-bold whitespace-nowrap text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-60';

/** Giây thành m:ss (đồng hồ của phần thi, đồng hồ ghi âm). */
export const phutGiay = (giay: number) => `${Math.floor(Math.max(0, giay) / 60)}:${String(Math.floor(Math.max(0, giay)) % 60).padStart(2, '0')}`;

/** Một đoạn của thanh các phần thi: rộng theo số phút. */
export type DoanRay = { phut: number; o: 'xong' | 'nay' | 'chua' };

/** Dải thời gian của đề: mỗi phần thi một đoạn, rộng theo số phút. Trên bìa các đoạn cùng màu mực; trong phòng thi thì theo tiến độ. */
export function Ray({ ds, trongPhong = false, className = '' }: { ds: DoanRay[]; trongPhong?: boolean; className?: string }) {
    return (
        <div aria-hidden="true" className={`flex gap-[3px] ${className}`}>
            {ds.map((d, k) => (
                <i
                    key={k}
                    style={{ flex: d.phut }}
                    className={`block ${trongPhong ? `h-1 rounded-[2px] ${d.o === 'xong' ? 'bg-on-box-2' : d.o === 'nay' ? 'bg-nhan' : 'bg-on-box/20'}` : 'h-2.5 rounded-[3px] bg-tim'}`}
                />
            ))}
        </div>
    );
}

/**
 * Khung phòng thi: nền mực phủ cả màn, dải trên dính. con: giây còn lại (null thì không có đồng hồ: tấm đầu phần thi, bước chấm).
 * Nền của trang cũng đổi sang mực để chỗ cuộn quá đà không lộ giấy ngà.
 */
export function PhongThi({
    kyNang,
    ten,
    phu,
    con,
    ray,
    onThoat,
    vuaVao = false,
    children,
}: {
    /** Tên phần thi in tiếng Đức (Hören …); ten: tên khác theo ngôn ngữ giao diện (bước chấm). */
    kyNang?: KyNang;
    ten?: string;
    /** Chữ phụ sau tên: "Teil 1/3". */
    phu?: string;
    con: number | null;
    ray: DoanRay[];
    onThoat: () => void;
    /** Vừa bấm Bắt đầu thi: khung khép lại từ trên, tấm giấy trồi lên. */
    vuaVao?: boolean;
    children: ReactNode;
}) {
    useEffect(() => {
        const goc = document.documentElement;
        const cu = goc.style.background;
        goc.style.background = 'var(--color-box)';
        return () => {
            goc.style.background = cu;
        };
    }, []);
    const gap = con !== null && con <= 300;
    return (
        <div data-phong-thi data-vua-vao={vuaVao ? '' : undefined} className="flex min-h-dvh flex-col bg-box text-on-box">
            <header data-dai-thi className="lb-thi-dai sticky top-0 z-20 bg-box">
                <div className="mx-auto grid h-13 max-w-[70rem] grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-1 pr-3 pl-1 min-[60rem]:h-15 min-[60rem]:px-4">
                    <button type="button" onClick={onThoat} aria-label={t('thi.roi')} className="grid size-11 place-items-center rounded-[10px] text-on-box-2 transition-colors duration-200 hover:bg-box-2 hover:text-on-box focus-visible:outline-on-box">
                        <X size={20} aria-hidden="true" />
                    </button>
                    <p className="min-w-0 truncate font-display font-bold">
                        {kyNang ? <span lang="de">{TEN_PHAN_THI[kyNang]}</span> : ten}
                        {phu && <span lang={kyNang ? 'de' : undefined} className="font-semibold text-on-box-2">{` · ${phu}`}</span>}
                    </p>
                    {con !== null && (
                        <p
                            role="timer"
                            aria-label={t('thi.conLai')}
                            data-gap={gap ? '' : undefined}
                            className={`inline-flex min-h-8 items-center gap-1.5 rounded-[8px] px-2.5 font-display font-bold tabular-nums ${gap ? 'bg-nhan text-on-nhan' : 'bg-box-2'}`}
                        >
                            {gap ? <TriangleAlert size={16} aria-hidden="true" /> : <Clock size={16} aria-hidden="true" className="text-on-box-2" />}
                            {phutGiay(con)}
                        </p>
                    )}
                </div>
                <Ray ds={ray} trongPhong className="mx-auto max-w-[70rem] px-3 pb-2 min-[60rem]:px-4 min-[60rem]:pb-2.5" />
            </header>
            {children}
        </div>
    );
}

/** Tấm giấy giữa khung: đầu mỗi phần thi, chờ AI chấm, tự chấm. coChan: màn có thanh dưới (chừa chỗ). */
export function TamGiay({ children, rong = false, coChan = false, giua = true, className = '' }: { children: ReactNode; rong?: boolean; coChan?: boolean; giua?: boolean; className?: string }) {
    return (
        <main className={`grid flex-1 px-4 pt-2 ${giua ? 'content-center' : 'content-start'} ${coChan ? 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]' : 'pb-[calc(1.5rem+env(safe-area-inset-bottom))]'}`}>
            <section data-tam-giay className={`lb-thi-troi mx-auto w-full rounded-[18px] bg-sheet px-5 pt-6 pb-5 text-ink ${rong ? 'max-w-[53.75rem] min-[60rem]:px-8 min-[60rem]:py-7' : 'max-w-[28.75rem]'} ${className}`}>{children}</section>
        </main>
    );
}

/** Thanh dưới của phòng thi (dính đáy): các nút chuyển phần. Đang gõ trên máy chạm thì nhường chỗ cho thanh nhập (data-an-khi-go). */
export function ChanThi({ children, hai = false, nhan }: { children: ReactNode; hai?: boolean; nhan: string }) {
    return (
        <nav
            aria-label={nhan}
            data-chan-thi
            data-an-khi-go
            className={`fixed inset-x-0 bottom-0 z-20 grid h-[calc(4rem+env(safe-area-inset-bottom))] items-center gap-2 bg-box px-3 pb-[env(safe-area-inset-bottom)] ${
                hai
                    ? 'grid-cols-[1fr_1.2fr] gap-3 pl-5 min-[60rem]:grid-cols-[1fr_220px] min-[60rem]:px-[max(1rem,calc(50vw-14.375rem))]'
                    : 'grid-cols-[1fr_1fr_1.5fr] min-[60rem]:grid-cols-[160px_160px_1fr_220px] min-[60rem]:px-[max(1rem,calc(50vw-34rem))] min-[60rem]:[&>:last-child]:col-start-4'
            }`}
        >
            {children}
        </nav>
    );
}

/** Lời báo nổi trong phòng thi (còn 5 phút, hết giờ đã tự nộp): hiện vài giây rồi tự tắt; trình đọc màn hình đọc một lần. */
export function BaoThi({ chu, icon }: { chu: string | null; icon?: ReactNode }) {
    return (
        <p
            role="status"
            data-mo={chu ? '' : undefined}
            className="pointer-events-none fixed top-18 left-1/2 z-40 flex -translate-x-1/2 -translate-y-3 items-center gap-2 rounded-md bg-nhan px-3.5 py-2.5 font-bold whitespace-nowrap text-on-nhan opacity-0 shadow-sheet transition-[opacity,translate] duration-300 data-mo:translate-y-0 data-mo:opacity-100"
        >
            {chu && icon}
            {chu}
        </p>
    );
}
