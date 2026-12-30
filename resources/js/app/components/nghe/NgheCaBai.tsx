import { Pause, Play } from 'lucide-react';
import { useGiongMay } from '../../lib/docDong';
import { useTocDo } from '../../lib/tocDo';
import { t } from '../../i18n';
import { NUT_NGHE } from './DocLoiThoai';
import { MayPhatDay } from './MayPhatDay';

/**
 * Nghe cả một văn bản tiếng Đức, từng câu một, bằng giọng Lernbuch (30/12): bài đọc, đoạn văn của khoá học, bài mẫu.
 * Lúc đầu chỉ là một nút; bấm rồi thì máy phát hiện ra ở đáy (lùi, tới từng câu, tốc độ), trừ kiểu gọn chỉ có nút.
 */
export function useNgheCaBai(cau: readonly string[]) {
    const [tocDo, datTocDo] = useTocDo();
    // useGiongMay tự so nội dung: mảng mới cùng chữ thì giữ máy đang đọc
    const may = useGiongMay(
        cau.map((text) => ({ text })),
        tocDo,
    );
    return { ...may, tocDo, datTocDo };
}
export type MayCaBai = ReturnType<typeof useNgheCaBai>;

export function NutNgheCaBai({ may, nhan }: { may: MayCaBai; nhan: string }) {
    const Hinh = may.dangPhat ? Pause : Play;
    return (
        <div>
            <button type="button" aria-pressed={may.dangPhat} onClick={may.phatDung} className={NUT_NGHE}>
                <Hinh size={18} fill="currentColor" aria-hidden="true" />
                {may.dangPhat ? t('nghe.tamDung') : nhan}
            </button>
            {may.trangThai === 'loi' && (
                <p role="alert" className="mt-2 text-label text-danger-ink">
                    {t('nghe.khongCoGiong')}
                </p>
            )}
        </div>
    );
}

/** Máy phát ở đáy bài, chỉ có sau lần bấm nghe đầu tiên. Khung cha đặt --day-may khi đáy màn có thanh điều hướng. */
export function MayPhatCaBai({ may }: { may: MayCaBai }) {
    if (!may.daPhat || may.trangThai === 'loi') return null;
    return (
        <MayPhatDay
            so={may.so}
            nay={may.nay.i}
            phan={may.nay.kyTu / Math.max(1, may.cau[may.nay.i]?.text.length ?? 1)}
            dang={may.dangPhat}
            tocDo={may.tocDo}
            onChon={may.phatTu}
            onPhatDung={may.phatDung}
            onTocDo={may.datTocDo}
            day="var(--day-may, 0px)"
        />
    );
}

/** Nút nghe gọn cho bài mẫu và đoạn văn ngắn: một nút, không máy phát. */
export function NgheVanBan({ cau, nhan }: { cau: readonly string[]; nhan: string }) {
    const may = useNgheCaBai(cau);
    return <NutNgheCaBai may={may} nhan={nhan} />;
}
