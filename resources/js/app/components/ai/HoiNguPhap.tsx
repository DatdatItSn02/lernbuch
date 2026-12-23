import { MessageCircleQuestion } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { ConLuotAi, DoanAi, DsViDu, MucAiKq, NUT_AI_CANH, TrangThaiHoi, useHoiAi } from './KetQuaAi';
import { CongAi } from './CongAi';
import { OHoiAi } from './OHoiAi';
import { t } from '../../i18n';
import { giaiThichNguPhap, GIOI_HAN, hoiNguPhap, type KetQuaAi, type KetQuaDoan, type KetQuaHoi } from '../../lib/ai';

/**
 * Nút "Hỏi AI về phần này" của bài ngữ pháp; mở ra: giải thích phần này, hoặc hỏi câu của mình. tieuDe (giao diện L đợt 27): nút là một ô hình ở
 * cuối hàng tiêu đề thay cho một dòng chữ lặp lại dưới mọi tiêu đề; bài không chia phần thì vẫn là dòng chữ.
 */
export function HoiNguPhap({ slug, phan, ten, tieuDe }: { slug: string; phan: number; ten: string; tieuDe?: ReactNode }) {
    const [mo, setMo] = useState(false);
    const id = useId();
    const thuoc = { type: 'button', 'aria-expanded': mo, 'aria-controls': id, onClick: () => setMo(!mo) } as const;
    return (
        <div className={tieuDe ? '' : 'mt-2'}>
            {tieuDe ? (
                <div className="flex items-start justify-between gap-2">
                    {tieuDe}
                    <button
                        {...thuoc}
                        aria-label={`${t('ai.nguPhap.nut')}: ${ten}`}
                        title={t('ai.nguPhap.nut')}
                        className={`-my-1 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-md text-label font-semibold text-ink-2 hover:bg-sunken hover:text-ink sm:px-2.5 ${mo ? 'bg-sunken text-ink' : ''}`}
                    >
                        <MessageCircleQuestion size={20} aria-hidden="true" />
                        <span className="hidden sm:inline">{t('ai.tab')}</span>
                    </button>
                </div>
            ) : (
                <button {...thuoc} className="inline-flex min-h-11 items-center text-label font-semibold underline underline-offset-2">
                    {t('ai.nguPhap.nut')}
                    {ten && <span className="sr-only">{`: ${ten}`}</span>}
                </button>
            )}
            {mo && (
                <div id={id} className="mt-2 border-y border-line py-3">
                    <CongAi>
                        {/* Bài có phần (h2) thì kết quả là h3; bài không chia phần thì nút nằm ngay dưới h1 */}
                        <Khung slug={slug} phan={phan} cap={ten === '' ? 2 : 3} />
                    </CongAi>
                </div>
            )}
        </div>
    );
}

function Khung({ slug, phan, cap }: { slug: string; phan: number; cap: 2 | 3 }) {
    const giai = useHoiAi<KetQuaAi<KetQuaDoan>>();
    const hoi = useHoiAi<KetQuaAi<KetQuaHoi>>();
    const [cau, setCau] = useState('');
    const d = giai.kq?.data;
    const tl = hoi.kq?.data;
    return (
        <div>
            <button type="button" onClick={() => void giai.hoi(() => giaiThichNguPhap(slug, phan))} disabled={giai.dangHoi} className={NUT_AI_CANH}>
                {t('ai.nguPhap.giaiThich')}
            </button>
            <TrangThaiHoi dangHoi={giai.dangHoi} loi={giai.loi} onThuLai={() => void giai.thuLai()} />
            {d && (
                <div aria-live="polite" className="mt-4 space-y-4">
                    <MucAiKq cap={cap} tieuDe={t('ai.nguPhap.tomTat')}>
                        <DoanAi chu={d.summary} />
                    </MucAiKq>
                    <MucAiKq cap={cap} tieuDe={t('ai.nguPhap.yChinh')} co={d.points.length > 0}>
                        <ul className="list-disc space-y-1 pl-5">
                            {d.points.map((p, i) => (
                                <li key={i}>{p}</li>
                            ))}
                        </ul>
                    </MucAiKq>
                    <MucAiKq cap={cap} tieuDe={t('ai.viDu')} co={d.examples.length > 0}>
                        <DsViDu ds={d.examples} />
                    </MucAiKq>
                </div>
            )}
            <div className="mt-5">
                <OHoiAi
                    nhan={t('ai.nguPhap.cauHoi')}
                    toiDa={GIOI_HAN.hoiNguPhap}
                    giaTri={cau}
                    onDoi={setCau}
                    rows={2}
                    canh
                    nut={t('ai.nguPhap.hoi')}
                    dangGui={hoi.dangHoi}
                    onGui={(c) => void hoi.hoi(() => hoiNguPhap(slug, c))}
                />
                <TrangThaiHoi dangHoi={hoi.dangHoi} loi={hoi.loi} onThuLai={() => void hoi.thuLai()} o="question" />
                {tl && (
                    <div aria-live="polite" className="mt-4 space-y-4">
                        <MucAiKq cap={cap} tieuDe={t('ai.nguPhap.traLoi')}>
                            <DoanAi chu={tl.answer} />
                        </MucAiKq>
                        <MucAiKq cap={cap} tieuDe={t('ai.viDu')} co={tl.examples.length > 0}>
                            <DsViDu ds={tl.examples} />
                        </MucAiKq>
                    </div>
                )}
            </div>
            <ConLuotAi meta={hoi.kq?.meta ?? giai.kq?.meta} />
        </div>
    );
}
