// Sửa từng chữ của một câu đã gõ (Chép chính tả; giao diện L đợt 18a dùng thêm ở bài tập điền).
import type { Manh } from '../lib/chepChinhTa';
import { t } from '../i18n';

const NHAN: Record<Manh['loai'], Parameters<typeof t>[0] | null> = {
    dung: null,
    chinhTa: 'nghe.nhanChinhTa',
    saiGo: 'nghe.nhanSai',
    sai: 'nghe.nhanSai',
    thieu: 'nghe.nhanThieu',
    thua: 'nghe.nhanThua',
};

/** Một mảnh sau khi chấm: mỗi loại có nhãn chữ riêng, không chỉ khác màu. */
export function MotManh({ m }: { m: Manh }) {
    const nhan = NHAN[m.loai];
    return (
        <li data-loai={m.loai} className="inline-flex items-baseline gap-1">
            {m.loai === 'dung' && <span>{m.dapAn}</span>}
            {m.loai === 'chinhTa' && (
                <>
                    <del className="text-ink-2">{m.go}</del>
                    <ins className="font-semibold no-underline">{m.dapAn}</ins>
                </>
            )}
            {(m.loai === 'sai' || m.loai === 'saiGo') && (
                <>
                    <del className="text-danger-ink">{m.go}</del>
                    <ins className="font-semibold no-underline">{m.dapAn}</ins>
                </>
            )}
            {m.loai === 'thieu' && <ins className="rounded-sm border border-dashed border-line-strong px-1 font-semibold no-underline">{m.dapAn}</ins>}
            {m.loai === 'thua' && <del className="text-danger-ink">{m.go}</del>}
            {nhan && <span className="text-label text-ink-2">({t(nhan)})</span>}
        </li>
    );
}
