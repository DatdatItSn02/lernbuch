import { CirclePause } from 'lucide-react';
import { useState } from 'react';
import { NutGiaiThichTu } from '../../components/ai/NutGiaiThichTu';
import { DangTungDong, TuDuc } from '../../components/Article';
import { AudioButton } from '../../components/AudioButton';
import { AnhThe } from '../../components/AnhTu';
import { GiaiThich } from '../../components/GiaiThich';
import { Kbd } from '../../components/Kbd';
import { GRADES, formatInterval, xemTruoc } from '../../lib/srs';
import { t } from '../../i18n';
import { useTieuDiemThe, type CardProps } from './chung';
import { KhungTheL } from './KhungTheL';
import { cacNghiaHien } from '../../lib/luyen';
import { PhienAm } from '../../components/MoRongThe';

/**
 * Thẻ Flashcard ở giao diện L (đợt 4b): từ lớn và hai nút nghe, dạng từ mỗi dạng một dòng, đáp án dưới đường kẻ liền;
 * đáy màn có câu hỏi và bốn nút chấm, chỉ Tốt là nút chính. Logic, phím, tên đọc ra giống CardCu (Hoc.tsx).
 */
export function CardL(props: CardProps) {
    const { card, level, revealed, reviewing, focusReveal, langs } = props;
    // Giờ để tính hạn ôn ghi trên nút: lấy một lần khi thẻ hiện (mỗi thẻ dựng lại Card theo key)
    const [bayGio] = useState(() => Math.floor(Date.now() / 1000));
    const example = card.example;
    const { revealRef, answerRef } = useTieuDiemThe(revealed, focusReveal, !!reviewing);
    const nghia = cacNghiaHien(card, langs);

    const tamNgung = props.onSuspend && (
        <p className="mt-3 text-center">
            <button
                type="button"
                onClick={props.onSuspend}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-label font-semibold text-ink-2 underline-offset-2 hover:text-ink hover:underline"
            >
                <CirclePause size={16} aria-hidden="true" />
                {t('hoc.tamNgung')}
            </button>
        </p>
    );

    return (
        <>
            <KhungTheL the={card} level={level} onLai={props.onLai} duoi={tamNgung}>
                {/* Đợt 14: ảnh chụp thật ở nửa trên thẻ (chỉ Flashcard: từ đã hiện, ảnh không lộ đáp án của chế độ đoán) */}
                <AnhThe the={card} className="mb-4" />
                <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                    <h1 className="min-w-0 flex-1 basis-48 text-study-word font-extrabold break-words">
                        <TuDuc the={card} />
                    </h1>
                    <div className="flex shrink-0 gap-2">
                        <AudioButton text={card.front} url={card.audio} shortcut="P" iconOnly />
                        <AudioButton text={card.front} url={card.audio} slow shortcut="S" iconOnly />
                    </div>
                </div>
                <DangTungDong the={card} />

                {revealed ? (
                    <div ref={answerRef} tabIndex={-1} aria-label={t('hoc.dapAn')} className="lb-reveal mt-6 border-t border-line pt-5">
                        <PhienAm ipa={card.ipa ?? null} nho className="mb-2" />
                        {nghia.map((l, i) => (
                            <p key={l} lang={l} className={i === 0 ? 'text-headline font-bold' : `mt-1 text-ink-2 ${l === 'zh' ? 'font-zh' : ''}`}>
                                {card.meanings[l]}
                            </p>
                        ))}
                        {nghia.length === 0 && <p className="text-ink-2">{t('hoc.tatNghia')}</p>}
                        <GiaiThich chu={card.explain} />
                        {example && (
                            <div className="mt-5 flex items-start gap-3">
                                <AudioButton text={example.sentence} label={t('nghe.viDu')} shortcut="E" iconOnly />
                                <p>
                                    <span lang="de" className="block font-semibold">
                                        {example.sentence}
                                    </span>
                                    {langs.vi && example.translations.vi && <span className="block text-ink-2">{example.translations.vi}</span>}
                                </p>
                            </div>
                        )}
                        <NutGiaiThichTu cardId={card.id} />
                    </div>
                ) : (
                    <p className="mt-6 text-label text-ink-2">{t('hoc.tuNho')}</p>
                )}
            </KhungTheL>

            <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)]">
                <div className="mx-auto max-w-[640px] px-4 py-3">
                    {reviewing ? (
                        <button type="button" onClick={props.onBack} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-md border border-line-strong bg-sheet font-semibold hover:bg-sunken">
                            {t('hoc.veTheDangHoc')} <Kbd>→</Kbd>
                        </button>
                    ) : !revealed ? (
                        <button
                            ref={revealRef}
                            type="button"
                            onClick={props.onReveal}
                            className="flex min-h-14 w-full items-center justify-center gap-3 rounded-md bg-tim text-title font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong"
                        >
                            {t('hoc.latThe')} <Kbd>{t('phim.space')}</Kbd>
                        </button>
                    ) : (
                        <>
                            <p className="mb-2 text-center text-label text-ink-2">{t('hocL.hoiNho')}</p>
                            <div role="group" aria-label={t('hoc.tuCham')} className="grid grid-cols-4 gap-2">
                                {GRADES.map((g) => (
                                    <button
                                        key={g.id}
                                        type="button"
                                        onClick={() => props.onGrade(g.id)}
                                        aria-keyshortcuts={g.key}
                                        className={`flex min-h-16 flex-col items-center justify-center rounded-md px-1 transition-colors duration-200 ${
                                            g.id === 'tot' ? 'bg-tim text-on-tim hover:bg-tim-strong' : 'border border-line-strong bg-sheet text-ink hover:bg-sunken'
                                        }`}
                                    >
                                        <span className="font-bold">{g.label}</span>
                                        <span className="text-label tabular-nums">
                                            {props.onLai ? (g.id === 'quen' ? t('hoc.latNua') : t('hoc.xong')) : formatInterval(xemTruoc({ ...card, box: level }, g.id, bayGio, props.muiGio).intervalDays)}{' '}
                                            <Kbd>{g.key}</Kbd>
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </footer>
        </>
    );
}
