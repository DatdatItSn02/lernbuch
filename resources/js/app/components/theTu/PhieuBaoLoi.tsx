import { CircleCheck } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { t } from '../../i18n';
import type { LoaiMuc } from '../../lib/hoTro';
import { FormBaoLoi } from '../NutBaoLoi';
import { Phieu, useDongPhieu } from '../Phieu';

/** Câu cảm ơn sau khi gửi báo lỗi trong một phiếu; tiêu điểm ở nút Đóng. */
export function DaGuiBaoLoi() {
    const dong = useDongPhieu();
    const nut = useRef<HTMLButtonElement>(null);
    useLayoutEffect(() => nut.current?.focus(), []);
    return (
        <div className="py-2">
            <p role="status" className="flex items-center gap-2 font-semibold">
                <CircleCheck size={20} aria-hidden="true" className="shrink-0 text-success-ink" />
                {t('hoTro.daGui')}
            </p>
            <button ref={nut} type="button" onClick={dong} className="mt-4 inline-flex min-h-11 items-center rounded-md border border-line-strong px-4 font-semibold hover:bg-sunken">
                {t('chung.dong')}
            </button>
        </div>
    );
}

/** Phiếu báo lỗi của đúng một mục (vd lời giải thích AI): chọn lý do, gửi, cảm ơn. */
export function PhieuBaoLoi({ loai, ma, onDong, nut }: { loai: LoaiMuc; ma: number; onDong: () => void; nut: RefObject<HTMLElement | null> }) {
    return (
        <Phieu tieuDe={t('hoTro.baoLoi')} onDong={onDong} nut={nut}>
            <NoiDung loai={loai} ma={ma} />
        </Phieu>
    );
}

function NoiDung({ loai, ma }: { loai: LoaiMuc; ma: number }) {
    const dong = useDongPhieu();
    const [daGui, setDaGui] = useState(false);
    return daGui ? <DaGuiBaoLoi /> : <FormBaoLoi loai={loai} ma={ma} onXong={() => setDaGui(true)} onHuy={dong} />;
}
