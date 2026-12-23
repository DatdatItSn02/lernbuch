// Nút quay lại ở đầu màn (đợt 27e). Mở từ một bài của lộ trình thì ghi "Về bài đang học" và về đúng bước đó.
import { ChevronLeft } from 'lucide-react';
import type { MouseEvent, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { t } from '../i18n';
import { useTuDau } from '../lib/duongVe';
import { NUT_TREN_CANH } from './CanhBai';

const boSo = (duong: string) => duong.split(/[?#]/)[0];

/** Nơi về, chữ của nút và hàm bấm: màn đã mở màn này nếu biết, không thì nơi mặc định. */
export function useNoiVe(macDinh: string, nhan: ReactNode): { to: string; nhan: ReactNode; tuBai: boolean; bam: (e: MouseEvent) => void } {
    const { duong, truoc } = useTuDau();
    const navigate = useNavigate();
    const tuBai = !!duong?.startsWith('/khoa-hoc/');
    return {
        to: duong ?? macDinh,
        nhan: tuBai ? t('chung.veBaiDangHoc') : duong && boSo(duong) !== boSo(macDinh) ? t('chung.quayLai') : nhan,
        tuBai,
        // Lùi một bước trong lịch sử thay vì mở thêm: nút lùi của máy không đưa ngược lại màn vừa rời, chỗ đang cuộn còn nguyên
        bam: (e) => {
            if (!truoc || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            void navigate(-1);
        },
    };
}

/** Link chữ về nơi đã mở màn này; dáng do nơi gọi đặt (nút ở cuối bài, ở khối báo nội dung đã gỡ). */
export function LinkVe({ macDinh, nhan, className }: { macDinh: string; nhan: string; className: string }) {
    const noi = useNoiVe(macDinh, nhan);
    return (
        <Link to={noi.to} onClick={noi.bam} className={className}>
            {noi.nhan}
        </Link>
    );
}

/** tren="canh": trên ảnh đầu màn, bình thường chỉ có hình mũi tên (nhan là tên đọc); về bài đang học thì có chữ. */
export function NutVe({ macDinh, nhan, tren = 'trang', className = '' }: { macDinh: string; nhan: string; tren?: 'trang' | 'canh'; className?: string }) {
    const noi = useNoiVe(macDinh, nhan);
    if (tren === 'canh') {
        return noi.tuBai ? (
            <Link
                to={noi.to}
                onClick={noi.bam}
                className={`flex h-11 shrink-0 items-center gap-1 rounded-md bg-box pr-3.5 pl-2 font-semibold text-on-box transition-colors duration-200 hover:bg-box-2 ${className}`}
            >
                <ChevronLeft size={20} aria-hidden="true" />
                {noi.nhan}
            </Link>
        ) : (
            <Link to={noi.to} onClick={noi.bam} aria-label={String(noi.nhan)} className={`${NUT_TREN_CANH} ${className}`}>
                <ChevronLeft size={24} aria-hidden="true" />
            </Link>
        );
    }
    return (
        <Link to={noi.to} onClick={noi.bam} className={`-ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-md pr-2 text-label font-semibold text-ink-2 hover:text-ink ${className}`}>
            <ChevronLeft size={20} aria-hidden="true" className="shrink-0" />
            {noi.nhan}
        </Link>
    );
}
