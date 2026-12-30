import { ChevronDown, Lock } from 'lucide-react';
import type { ComponentProps, ReactNode, RefObject } from 'react';
import { Phieu, useDongPhieu } from './Phieu';
import { TEN_CAP } from '../lib/noiDung';

// Đợt 27 (người dùng 23/12: "không thích các menu A1 A2 B1 B2… mặc định hiển thị theo lộ trình hiện tại và có 1 menu ẩn để chỉnh"):
// không màn nào bày sẵn dãy trình độ; một nút nhỏ mở phiếu này.

/** Nút mở phiếu trình độ (hay phiếu chọn khác): chữ và mũi tên xuống. toi: nằm trên khối tối. */
export function NutCap({ children, toi = false, tran = false, className = '', ...thuoc }: ComponentProps<'button'> & { toi?: boolean; /** Không khung (30/12): chỉ chữ và mũi tên. */ tran?: boolean }) {
    return (
        <button
            {...thuoc}
            type="button"
            aria-haspopup="dialog"
            className={`inline-flex min-h-11 items-center gap-1 rounded-md font-bold whitespace-nowrap ${tran ? 'pl-2' : 'border-[1.5px] pr-2.5 pl-3.5'} ${
                tran ? 'text-ink hover:text-pen' : toi ? 'border-on-box/40 text-on-box hover:bg-box-2' : 'border-line-strong text-ink hover:bg-sunken'
            } ${className}`}
        >
            {children}
            <ChevronDown size={18} aria-hidden="true" className="shrink-0" />
        </button>
    );
}

/** Một ô trình độ: phu là dòng nhỏ ("Đang học", "12 chương", "Premium"), khoa thì có ổ khoá. */
export type OTrinhDo = { cap: number; phu: string; khoa?: boolean };

/** Phiếu trình độ: lưới ô A1 … C2, bấm một ô là chọn và đóng phiếu. children: phần thêm dưới lưới. */
export function PhieuTrinhDo({
    tieuDe,
    cac,
    chon,
    onChon,
    onDong,
    nut,
    children,
}: {
    tieuDe: string;
    cac: OTrinhDo[];
    chon: number | null;
    onChon: (cap: number) => void;
    onDong: () => void;
    nut?: RefObject<HTMLElement | null>;
    children?: ReactNode;
}) {
    return (
        <Phieu tieuDe={tieuDe} onDong={onDong} nut={nut}>
            <LuoiTrinhDo cac={cac} chon={chon} onChon={onChon} />
            {children}
        </Phieu>
    );
}

function LuoiTrinhDo({ cac, chon, onChon }: { cac: OTrinhDo[]; chon: number | null; onChon: (cap: number) => void }) {
    const dong = useDongPhieu();
    return (
        // Hai hay bốn cấp thì hai cột, không để hàng cuối lẻ một ô
        <ul className={`grid gap-2.5 ${cac.length === 2 || cac.length === 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {cac.map((o) => (
                <li key={o.cap}>
                    <button
                        type="button"
                        aria-pressed={o.cap === chon}
                        onClick={() => {
                            onChon(o.cap);
                            dong();
                        }}
                        className={`relative flex min-h-19 w-full flex-col items-center justify-center rounded-md border-[1.5px] px-1.5 text-center ${
                            o.cap === chon ? 'border-ink bg-tim-tint' : 'border-line hover:border-line-strong hover:bg-sunken'
                        }`}
                    >
                        <b className="font-display text-headline leading-none font-bold">{TEN_CAP[o.cap] ?? o.cap}</b>
                        <span className="mt-1.5 text-label leading-tight text-ink-2">{o.phu}</span>
                        {o.khoa && <Lock size={15} aria-hidden="true" className="absolute top-2 right-2 text-ink-2" />}
                    </button>
                </li>
            ))}
        </ul>
    );
}
