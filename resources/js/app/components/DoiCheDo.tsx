import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { cheDoBatDau } from '../lib/cheDoGanNhat';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';
import { ChonCheDo } from './ChonCheDo';

/**
 * Giao diện L, đợt 5b: dòng "Chế độ: … Đổi chế độ" như Hôm nay L. Bấm nút thì mở bảy ô chế độ (của chủ đề hay bộ thẻ khi có
 * chuDe); Esc trong khối thì đóng và trả tiêu điểm về nút.
 */
export function DoiCheDo({ chuDe, nhan }: { chuDe?: string; nhan: string }) {
    const { toi } = useTaiKhoan();
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    const vung = useId();

    const dong = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        setMo(false);
        nut.current?.focus();
    };

    return (
        <>
            <p className="mt-3 text-label text-ink-2">
                {t('homNayL.cheDo', { ten: t(`cheDo.${cheDoBatDau(toi)}`) })}{' '}
                <button
                    ref={nut}
                    type="button"
                    aria-expanded={mo}
                    aria-controls={vung}
                    onClick={() => setMo((x) => !x)}
                    className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2"
                >
                    {t('homNayL.doiCheDo')}
                </button>
            </p>
            <div id={vung} hidden={!mo} onKeyDown={dong} className="mt-2">
                {mo && <ChonCheDo chuDe={chuDe} nhan={nhan} />}
            </div>
        </>
    );
}
