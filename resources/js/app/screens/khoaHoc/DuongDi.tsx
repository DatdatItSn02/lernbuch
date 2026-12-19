// Lộ trình học đợt 1c (docs/viec-lo-trinh-hoc-dot-1c.md mục 3.4): đường đi dọc của bản đồ lộ trình và trang chương.
import { Check, Flag, Lock } from "lucide-react";
import type { ReactNode } from "react";

export type LoaiCham = "xong" | "dang" | "chua" | "moc" | "khoa";

/** Chấm trên đường đi (chỉ để nhìn; trạng thái đọc được bằng chữ ở cột phải). */
export function ChamDuong({ loai, nhan }: { loai: LoaiCham; nhan?: string }) {
    const chung =
        "grid size-[30px] shrink-0 place-items-center text-label font-semibold";
    if (loai === "xong")
        return (
            <span
                aria-hidden="true"
                className={`${chung} rounded-pill bg-tim text-on-tim`}
            >
                <Check size={16} strokeWidth={3} />
            </span>
        );
    if (loai === "dang")
        return (
            <span
                aria-hidden="true"
                className={`${chung} rounded-pill bg-nhan font-bold text-on-nhan ring-4 ring-tim-tint`}
            >
                {nhan}
            </span>
        );
    if (loai === "moc")
        return (
            <span
                aria-hidden="true"
                className={`${chung} rounded-md border border-dashed border-line-strong bg-sheet text-ink-2`}
            >
                <Flag size={16} />
            </span>
        );
    return (
        <span
            aria-hidden="true"
            className={`${chung} rounded-pill border border-line-strong bg-sheet text-ink-2`}
        >
            {loai === "khoa" ? <Lock size={14} /> : nhan}
        </span>
    );
}

/** Một mục của đường đi: chấm và đoạn nối ở cột trái, nội dung ở cột phải. */
export function MucDuong({
    loai,
    nhan,
    noi = "nhat",
    cuoi = false,
    dangO = false,
    children,
}: {
    loai: LoaiCham;
    nhan?: string;
    noi?: "dam" | "nhat";
    cuoi?: boolean;
    dangO?: boolean;
    children: ReactNode;
}) {
    return (
        <li aria-current={dangO ? "step" : undefined} className="flex gap-3">
            <span className="flex flex-col items-center gap-1 pt-1">
                <ChamDuong loai={loai} nhan={nhan} />
                {!cuoi && (
                    <span
                        aria-hidden="true"
                        className={`min-h-2.5 w-[3px] flex-1 rounded-pill ${noi === "dam" ? "bg-tim" : "bg-line"}`}
                    />
                )}
            </span>
            <div className="min-w-0 flex-1 pb-3">{children}</div>
        </li>
    );
}

/** Dòng đầu một giai đoạn trong đường đi: không chấm, chỉ đoạn nối ở cột trái. */
export function DauGiaiDoan({
    id,
    ten,
    phu,
}: {
    id: string;
    ten: string;
    phu: string;
}) {
    return (
        <li className="flex gap-3">
            <span
                aria-hidden="true"
                className="flex w-[30px] shrink-0 justify-center"
            >
                <span className="w-[3px] rounded-pill bg-line" />
            </span>
            <div className="pt-1 pb-2">
                <h2
                    id={id}
                    className="text-label font-bold tracking-wide text-ink-2 uppercase"
                >
                    {ten}
                </h2>
                <p className="text-label text-ink-2">{phu}</p>
            </div>
        </li>
    );
}

/** Thẻ "Bạn đang ở đây" trên đường đi. */
export function TheDangO({
    nhan,
    children,
}: {
    nhan: string;
    children: ReactNode;
}) {
    return (
        <div className="flex flex-col gap-2 rounded-lg border border-ink bg-sheet p-4 shadow-sheet">
            <span className="text-label font-bold tracking-wide text-ink-2 uppercase">
                {nhan}
            </span>
            {children}
        </div>
    );
}

/** Thanh chia đoạn (mỗi bài một đoạn). */
export function ThanhDoan({
    cac,
    nhan,
    cao = "h-1.5",
}: {
    cac: string[];
    nhan: string;
    cao?: string;
}) {
    return (
        <div role="img" aria-label={nhan} className="flex gap-1">
            {cac.map((lop, i) => (
                <span key={i} className={`${cao} flex-1 rounded-pill ${lop}`} />
            ))}
        </div>
    );
}
