// Giao diện L, đợt 5d: lọc bằng ô bấm và dòng thư viện dùng chung cho Nghe, Đọc, Viết, Nói, Đề luyện.
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { LOP_CHIP } from '../screens/luyenTap/chung';
import { DauKhoa } from './Goi';

/** Lọc một giá trị bằng ô bấm: ô đầu là "tất cả" (giá trị ''), bấm ô nào thì chọn ô đó. */
export function LocChip<T extends string>({
    nhan,
    tatCa,
    cac,
    gia,
    onDoi,
}: {
    nhan: string;
    tatCa: string;
    cac: { gia: T; ten: string }[];
    gia: '' | T;
    onDoi: (g: '' | T) => void;
}) {
    const ds: { gia: '' | T; ten: string }[] = [{ gia: '', ten: tatCa }, ...cac];
    return (
        <div role="group" aria-label={nhan} className="flex flex-wrap gap-1.5">
            {ds.map((o) => (
                <button key={o.gia} type="button" aria-pressed={gia === o.gia} onClick={() => onDoi(o.gia)} className={LOP_CHIP(gia === o.gia)}>
                    {o.ten}
                </button>
            ))}
        </div>
    );
}

/** Một dòng thư viện: cả dòng là một link; kết quả (nếu có) nằm trong ô bo tròn bên phải. */
export function DongThuVien({
    to,
    ten,
    duc = true,
    khoa,
    phu,
    ketQua,
    dat = false,
    ngon,
    thanh,
}: {
    to: string;
    ten: string;
    duc?: boolean;
    khoa?: boolean;
    phu: string;
    ketQua?: string | null;
    dat?: boolean;
    /** lang của tên; không có thì theo duc. */
    ngon?: string;
    /** Thanh tiến độ trang trí 0–100 dưới dòng phụ (aria-hidden). */
    thanh?: number;
}) {
    return (
        <Link to={to} className="group flex min-h-14 items-center gap-3 py-3">
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-bold">
                    <span lang={ngon ?? (duc ? 'de' : undefined)} className="break-words underline-offset-2 group-hover:underline">
                        {ten}
                    </span>
                    {khoa && <DauKhoa />}
                </span>
                <span className="block text-label text-ink-2 tabular-nums">{phu}</span>
                {thanh !== undefined && (
                    <span aria-hidden="true" data-thanh className="mt-1.5 block h-1.5 overflow-hidden rounded-pill bg-sunken">
                        <span className="block h-full bg-tim" style={{ width: `${Math.max(0, Math.min(100, Math.round(thanh)))}%` }} />
                    </span>
                )}
            </span>
            {ketQua && (
                <span
                    data-ket-qua={dat ? 'dat' : 'chua'}
                    className={`inline-flex min-h-7 shrink-0 items-center rounded-pill px-2.5 text-label font-semibold tabular-nums ${dat ? 'bg-tim-tint text-ink' : 'bg-sunken text-ink-2'}`}
                >
                    {ketQua}
                </span>
            )}
            <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ink-2" />
        </Link>
    );
}
