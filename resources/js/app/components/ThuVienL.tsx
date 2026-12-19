// Giao diện L, đợt 5d: lọc bằng ô bấm và dòng thư viện dùng chung cho Nghe, Đọc, Viết, Nói, Đề luyện.
import { Check } from 'lucide-react';
import { Link } from 'react-router';
import { LOP_CHIP, LOP_HANG_TAB, LOP_TAB } from '../screens/luyenTap/chung';
import { DauKhoa } from './Goi';

/** Lọc một giá trị bằng ô bấm: ô đầu là "tất cả" (giá trị ''), bấm ô nào thì chọn ô đó. */
export function LocChip<T extends string>({
    nhan,
    tatCa,
    cac,
    gia,
    onDoi,
    dang = 'o',
}: {
    nhan: string;
    tatCa: string;
    cac: { gia: T; ten: string }[];
    gia: '' | T;
    onDoi: (g: '' | T) => void;
    /** Đợt 11: 'tab' là hàng tab gạch chân (lọc cấp ở trang con của Luyện tập). */
    dang?: 'o' | 'tab';
}) {
    const ds: { gia: '' | T; ten: string }[] = [{ gia: '', ten: tatCa }, ...cac];
    return (
        <div role="group" aria-label={nhan} className={dang === 'tab' ? LOP_HANG_TAB : 'flex flex-wrap gap-1.5'}>
            {ds.map((o) => (
                <button key={o.gia} type="button" aria-pressed={gia === o.gia} onClick={() => onDoi(o.gia)} className={dang === 'tab' ? LOP_TAB(gia === o.gia) : LOP_CHIP(gia === o.gia)}>
                    {o.ten}
                </button>
            ))}
        </div>
    );
}

/**
 * Một dòng thư viện: cả dòng là một link. Đợt 11: chỉ còn tên và kết quả; dòng phụ (cấp, độ dài…) thành title và chữ cho
 * trình đọc màn hình. Kết quả không có số (vd "Đã đọc") mà đạt thì là dấu tích.
 */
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
    /** Thanh tiến độ trang trí 0–100 dưới tên (aria-hidden). */
    thanh?: number;
}) {
    const tich = !!ketQua && dat && !/\d/.test(ketQua);
    return (
        <Link to={to} title={phu || undefined} className="group flex min-h-14 items-center gap-3 py-2.5">
            <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 font-semibold">
                    <span lang={ngon ?? (duc ? 'de' : undefined)} className="break-words underline-offset-2 group-hover:underline">
                        {ten}
                    </span>
                    {khoa && <DauKhoa />}
                </span>
                {phu && <span className="sr-only">{`, ${phu}`}</span>}
                {thanh !== undefined && (
                    <span aria-hidden="true" data-thanh className="mt-1.5 block h-1 overflow-hidden rounded-sm bg-sunken">
                        <span className="block h-full bg-tim" style={{ width: `${Math.max(0, Math.min(100, Math.round(thanh)))}%` }} />
                    </span>
                )}
            </span>
            {ketQua &&
                (tich ? (
                    <span data-ket-qua="dat" className="shrink-0 text-tim">
                        <Check size={20} strokeWidth={2.6} aria-hidden="true" />
                        <span className="sr-only">{ketQua}</span>
                    </span>
                ) : (
                    <span
                        data-ket-qua={dat ? 'dat' : 'chua'}
                        className={`inline-flex min-h-7 shrink-0 items-center rounded-sm px-2 text-label font-semibold tabular-nums ${dat ? 'bg-tim-tint text-ink' : 'bg-sunken text-ink-2'}`}
                    >
                        {ketQua}
                    </span>
                ))}
        </Link>
    );
}
