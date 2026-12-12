import { useRef, useState } from 'react';
import { LevelIcon } from './LevelIcon';
import { PhieuChang } from './PhieuChang';
import { CHANG, tenChang, useDemLen } from '../lib/chang';
import { levelName } from '../lib/srs';
import { so, t } from '../i18n';

/**
 * Đường lên đỉnh (giao diện L, đợt 5c): sáu mức thẻ là sáu chặng leo núi, đỉnh ở trên, thung lũng ở dưới.
 * Mỗi chặng là một nút mở phiếu chặng (ảnh thật, các từ ở đó, nút ôn).
 */
export function DuongLenNui({ levels, due, fresh }: { levels: number[]; due: number[]; fresh: number }) {
    const [mo, setMo] = useState<number | null>(null);
    const nut = useRef<(HTMLButtonElement | null)[]>([]);
    const lonNhat = Math.max(1, ...levels);

    const dong = () => {
        const i = mo;
        setMo(null);
        if (i !== null) requestAnimationFrame(() => nut.current[i]?.focus());
    };

    return (
        <section aria-labelledby="duong-len" className="mt-8 px-5 md:px-8" data-duong-len-nui>
            <h2 id="duong-len" className="text-title font-bold">
                {t('tienDo.duongLen')}
            </h2>
            <p className="mt-1 text-label text-ink-2">{t('tienDo.duongLenMoTa')}</p>
            <ol className="relative mt-4 space-y-2">
                <span aria-hidden="true" className="absolute top-6 bottom-6 left-[1.6rem] border-l-2 border-dashed border-line-strong" />
                {[...CHANG].reverse().map((c) => {
                    const i = c.muc;
                    const phu = i === 0 ? (fresh > 0 ? t('tienDo.sapHocN', { n: fresh }) : null) : due[i] > 0 ? t('tienDo.denHanN', { n: due[i] }) : null;
                    const ten = due[i] > 0 && i > 0
                        ? t('tienDo.changDocDenHan', { ten: tenChang(i), cao: so(c.cao), n: levels[i] ?? 0, d: due[i] })
                        : t('tienDo.changDoc', { ten: tenChang(i), cao: so(c.cao), n: levels[i] ?? 0 });
                    return (
                        <li key={c.ma} className="relative">
                            <button
                                ref={(el) => {
                                    nut.current[i] = el;
                                }}
                                type="button"
                                aria-haspopup="dialog"
                                aria-label={ten}
                                onClick={() => setMo(i)}
                                className="flex min-h-16 w-full items-center gap-3 rounded-lg bg-sheet px-3 py-2 text-left shadow-raised transition-transform duration-200 hover:-translate-y-0.5"
                            >
                                <span className="relative grid size-9 shrink-0 place-items-center rounded-pill bg-tim-tint text-tim">
                                    <LevelIcon level={i} size={24} title="" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block font-bold">{tenChang(i)}</span>
                                    <span className="block text-label text-ink-2">
                                        {levelName(i)} · {t('chang.doCao', { cao: so(c.cao) })}
                                    </span>
                                    <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-pill bg-sunken">
                                        <span
                                            className="block h-full origin-left bg-tim transition-transform duration-500"
                                            style={{ transform: `scaleX(${(levels[i] ?? 0) / lonNhat})` }}
                                        />
                                    </span>
                                </span>
                                <span className="flex shrink-0 flex-col items-end gap-1">
                                    <SoChay n={levels[i] ?? 0} />
                                    {phu && <span className="inline-flex min-h-6 items-center rounded-pill bg-sunken px-2 text-label text-ink-2">{phu}</span>}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
            {mo !== null && <PhieuChang muc={mo} onDong={dong} />}
        </section>
    );
}

function SoChay({ n }: { n: number }) {
    const v = useDemLen(n);
    return (
        <span aria-hidden="true" className="text-title font-bold tabular-nums">
            {so(v)}
        </span>
    );
}
