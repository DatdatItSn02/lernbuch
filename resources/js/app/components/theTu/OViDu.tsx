import { Mic, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { useCoGiongDuc } from '../../lib/coMau';
import { useNghe } from '../../lib/useNghe';
import { t } from '../../i18n';
import { NutPhatAm, useCoMayCham } from '../ai/ChamPhatAm';
import { CauBamDuoc } from '../CauBamDuoc';

const O44 = 'grid size-11 shrink-0 place-items-center rounded-md transition-colors duration-200';

/**
 * Ô một câu ví dụ ở trang thẻ từ: câu (bấm một chữ để tra), các dòng dịch, nút nghe ở cuối ô. Câu của thẻ có mã (`ma`) và máy chấm phát âm
 * dùng được thì có thêm nút đọc theo; câu AI viết thêm thì không có mã.
 */
export function OViDu({ cau, dich, ma }: { cau: string; dich: { tieng: string; chu: string }[]; ma?: number }) {
    const { dang, phat, loi } = useNghe();
    const mayCham = useCoMayCham();
    const coGiong = useCoGiongDuc();
    const coDocTheo = mayCham && coGiong && ma !== undefined;
    const [moDoc, setMoDoc] = useState(false);
    return (
        <li className="rounded-md bg-sunken py-1 pr-1 pl-3.5" data-vi-du>
            <div className="flex items-center gap-0.5">
                <div className="min-w-0 flex-1 py-1.5">
                    <CauBamDuoc
                        cau={cau}
                        className="font-semibold"
                        sauCau={dich.map((d) => (
                            <p key={d.tieng} lang={d.tieng} className={`text-label leading-snug text-ink-2 ${d.tieng === 'zh' ? 'font-zh' : ''}`}>
                                {d.chu}
                            </p>
                        ))}
                    />
                </div>
                {coDocTheo && (
                    <button type="button" onClick={() => setMoDoc((x) => !x)} aria-expanded={moDoc} aria-label={t('phatAm.nutViDu')} title={t('phatAm.nutViDu')} className={`${O44} ${moDoc ? 'bg-tim text-on-tim' : 'text-ink-2 hover:bg-sheet hover:text-ink'}`}>
                        <Mic size={20} aria-hidden="true" />
                    </button>
                )}
                <button type="button" onClick={() => void phat(cau)} aria-busy={dang !== null} aria-label={t('nghe.viDu')} className={`${O44} text-ink-2 hover:bg-sheet hover:text-ink`}>
                    <Volume2 size={20} aria-hidden="true" className={dang !== null ? 'animate-pulse text-ink' : ''} />
                </button>
            </div>
            {loi && (
                <p role="status" className="pb-2 text-label text-danger-ink">
                    {loi}
                </p>
            )}
            {coDocTheo && moDoc && (
                <div className="lb-doi pr-2 pb-2.5 *:mt-0">
                    <NutPhatAm exampleId={ma} chu={cau} nhan={t('phatAm.nutViDu')} batDauNgay />
                </div>
            )}
        </li>
    );
}
