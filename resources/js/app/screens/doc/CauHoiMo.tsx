import { useId, useRef, useState } from 'react';
import { DuoiO } from '../../components/ThanhNhap';
import { O_GO_DUC } from '../../lib/banPhim';
import type { CauHoiDoc } from '../../lib/doc';
import { tiengDich } from '../../lib/soanMd';
import { t } from '../../i18n';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';

/**
 * Câu hỏi mở của bài đọc (Đức–Anh đợt 4): người học viết, bấm xem bài mẫu Đức–Anh và tự kiểm theo tiêu chí. Không gửi đi đâu,
 * không tính điểm; câu trả lời chỉ giữ trong trang.
 */
export function CauHoiMo({ cauHoi }: { cauHoi: CauHoiDoc[] }) {
    const id = useId();
    if (cauHoi.length === 0) return null;
    return (
        <section aria-labelledby={`${id}-mo`} className={`border-t border-line ${LE} py-5`}>
            <h2 id={`${id}-mo`} className="text-title font-bold">
                {t('doc.cauHoiMo')}
            </h2>
            <p className="mt-1 text-ink-2">{t('doc.khongTinhDiem')}</p>
            {cauHoi.map((q) => (
                <MotCau key={q.id} q={q} />
            ))}
        </section>
    );
}

function MotCau({ q }: { q: CauHoiDoc }) {
    const id = useId();
    const [viet, setViet] = useState('');
    const oViet = useRef<HTMLTextAreaElement>(null);
    const [moMau, setMoMau] = useState(false);
    return (
        <div className="mt-4 border-t border-line pt-4">
            <p lang="de" className="font-semibold">
                {q.question}
            </p>
            <label htmlFor={`${id}-tl`} className="mt-2 block text-label font-semibold">
                {t('doc.cauTraLoiCuaBan')}
            </label>
            <textarea
                id={`${id}-tl`}
                value={viet}
                onChange={(e) => setViet(e.target.value)}
                rows={3}
                ref={oViet}
                {...O_GO_DUC}
                maxLength={2000}
                className="mt-1 block w-full rounded-md border border-line-strong bg-paper px-3 py-2"
            />
            <DuoiO oRef={oViet} giaTri={viet} />
            {!moMau ? (
                <button type="button" onClick={() => setMoMau(true)} className={`${NUT_VIEN} mt-3`}>
                    {t('doc.xemBaiMau')}
                </button>
            ) : (
                <div className="mt-3 rounded-md bg-sunken px-3 py-2">
                    <p className="text-label font-semibold text-ink-2">{t('doc.baiMau')}</p>
                    <p lang="de">{q.sample?.de}</p>
                    {q.sample?.en && (
                        <p lang={tiengDich(q.sample.en)} className="text-ink-2">
                            {q.sample.en}
                        </p>
                    )}
                    {(q.criteria ?? []).length > 0 && (
                        <fieldset className="mt-2">
                            <legend className="text-label font-semibold text-ink-2">{t('doc.tuKiem')}</legend>
                            {(q.criteria ?? []).map((c) => (
                                <label key={c} className="flex min-h-11 items-center gap-3">
                                    <input type="checkbox" className="size-5 accent-tim" />
                                    <span lang="de">{c}</span>
                                </label>
                            ))}
                        </fieldset>
                    )}
                </div>
            )}
        </div>
    );
}
