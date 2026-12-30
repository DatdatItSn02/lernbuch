import { Check } from 'lucide-react';
import { useRef, useState } from 'react';
import { soCuaCap } from '../../lib/capXem';
import { TEN_CAP } from '../../lib/noiDung';
import { t } from '../../i18n';
import { useDongPhieu } from '../Phieu';
import { NutCap, PhieuTrinhDo } from '../PhieuTrinhDo';

type Props = {
    /** Các cấp có nội dung ("A1", "A2"…), từ thấp lên cao. */
    cac: string[];
    /** Cấp đang xem, '' là mọi cấp. */
    cap: string;
    onChon: (cap: string) => void;
    /** Trình độ đang học theo lộ trình (1 đến 6). */
    dangHoc?: number | null;
    /** Dòng nhỏ dưới tên cấp: "20 bài". */
    dem: (cap: string) => string;
    /** Đang tìm trong mọi cấp: nút ẩn đi nhưng vẫn giữ chỗ, các nút bên cạnh không nhảy. */
    an?: boolean;
    /** Nút không khung (30/12). */
    tran?: boolean;
};

/** Nút trình độ của một danh sách luyện: mở phiếu trình độ, có thêm "Mọi cấp". Chỉ một cấp thì không có gì để đổi, không hiện. */
export function ChonCapXem({ cac, cap, onChon, dangHoc, dem, an = false, tran = false }: Props) {
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    if (cac.length < 2) return null;
    const ten = cap || t('doc.tatCaCap');
    return (
        <>
            <NutCap ref={nut} onClick={() => setMo(true)} aria-label={t('thuVien.doiCap', { ten })} tran={tran} className={`${tran ? '' : 'bg-sheet'} ${an ? 'invisible' : ''}`}>
                {ten}
            </NutCap>
            {mo && (
                <PhieuTrinhDo
                    tieuDe={t('chuDeL.trinhDo')}
                    cac={cac.map((c) => ({ cap: soCuaCap(c), phu: soCuaCap(c) === dangHoc ? t('khoaHoc.dangHocCap') : dem(c) }))}
                    chon={cap ? soCuaCap(cap) : null}
                    onChon={(c) => onChon(TEN_CAP[c])}
                    onDong={() => setMo(false)}
                    nut={nut}
                >
                    <MoiCap chon={cap === ''} onChon={() => onChon('')} />
                </PhieuTrinhDo>
            )}
        </>
    );
}

function MoiCap({ chon, onChon }: { chon: boolean; onChon: () => void }) {
    const dong = useDongPhieu();
    return (
        <button
            type="button"
            aria-pressed={chon}
            onClick={() => {
                onChon();
                dong();
            }}
            className={`mt-2.5 flex min-h-12 w-full items-center justify-center gap-2 rounded-md border-[1.5px] font-bold ${chon ? 'border-ink bg-tim-tint' : 'border-line hover:border-line-strong hover:bg-sunken'}`}
        >
            {t('doc.tatCaCap')}
            {chon && <Check size={18} strokeWidth={2.6} aria-hidden="true" />}
        </button>
    );
}
