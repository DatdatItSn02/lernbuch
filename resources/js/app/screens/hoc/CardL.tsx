import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { NutGiaiThichTu } from '../../components/ai/NutGiaiThichTu';
import { DangTungDong } from '../../components/Article';
import { AudioButton } from '../../components/AudioButton';
import { AnhThe } from '../../components/AnhTu';
import { GiaiThich } from '../../components/GiaiThich';
import { Kbd } from '../../components/Kbd';
import { PhienAm } from '../../components/MoRongThe';
import { MeoGiong } from '../../components/theTu/MeoGiong';
import { TuLon } from '../../components/theTu/TuLon';
import { cacNghiaHien, dichCau } from '../../lib/luyen';
import { GRADES, formatInterval, xemTruoc, type Grade } from '../../lib/srs';
import { t } from '../../i18n';
import { useTieuDiemThe, type CardProps } from './chung';
import { NhanThe } from './KhungTheL';

/** Bốn nút chấm bốn màu: quên đỏ, khó cam, tốt xanh lá (nền đặc: nút hay bấm nhất), dễ xanh dương. Chữ và vị trí vẫn nói đủ khi không phân biệt được màu. */
const MAU_CHAM: Record<Grade, string> = {
    quen: 'bg-danger-tint text-danger-ink hover:border-current',
    kho: 'bg-gp-chu-y-nen text-gp-chu-y hover:border-current',
    tot: 'bg-success-ink text-paper hover:opacity-90',
    de: 'bg-gp-nho-nen text-gp-nho hover:border-current',
};

/** Nút mũi tên lùi, tới dưới thẻ. */
const NUT_DI = 'grid h-11 w-16 place-items-center rounded-md border border-line-strong bg-sheet transition-colors duration-200 hover:bg-sunken disabled:opacity-35';

/**
 * Thẻ Flashcard (đợt 4b; đợt 27i bày lại như một tấm thẻ thật): thẻ cao gần hết khoảng giữa thanh trên và nút Lật thẻ, từ nằm giữa thẻ;
 * lật thì từ trượt lên trên, đáp án mở ra bên dưới (lớp lb-gian, lb-mo, lb-anh-hoc ở app.css). Đáy màn có nút Lật thẻ, rồi bốn nút chấm.
 */
export function CardL(props: CardProps) {
    const { card, level, revealed, reviewing, focusReveal, langs } = props;
    // Giờ để tính hạn ôn ghi trên nút: lấy một lần khi thẻ hiện (mỗi thẻ dựng lại Card theo key)
    const [bayGio] = useState(() => Math.floor(Date.now() / 1000));
    const example = card.example;
    const { revealRef, answerRef } = useTieuDiemThe(revealed, focusReveal, !!reviewing);
    const nghia = cacNghiaHien(card, langs);
    const dich = dichCau(example, langs);
    const lat = revealed ? '' : undefined;

    return (
        <>
            <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-center px-4 pt-1 pb-3 lg:max-w-[60rem]">
                <article data-the-l data-lat={lat} data-co-anh={card.image_url ? '' : undefined} className="lb-the-hoc lb-doi flex flex-col rounded-lg bg-sheet p-4 shadow-raised md:p-6">
                    {/* Máy tính (29/12): ảnh chiếm nửa trái của thẻ, chữ ở nửa phải */}
                    {card.image_url && (
                        <div data-anh-ben className="hidden lg:block">
                            <AnhThe the={card} className="aspect-auto! h-full rounded-none!" />
                        </div>
                    )}
                    <div className="flex items-start justify-between gap-2">
                        <NhanThe the={card} level={level} onLai={props.onLai} />
                        <div className="flex shrink-0 gap-1.5">
                            <AudioButton text={card.front} url={card.audio} shortcut="P" iconOnly />
                            <AudioButton text={card.front} url={card.audio} slow shortcut="S" iconOnly />
                            {revealed && !reviewing && (
                                <button type="button" onClick={props.onHide} aria-label={t('hoc.latLai')} title={t('hoc.latLai')} className="grid size-11 place-items-center rounded-md border border-line-strong transition-colors duration-200 hover:bg-sunken">
                                    <RotateCcw size={18} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </div>
                    <div aria-hidden="true" className="lb-gian" data-lat={lat} />
                    <div className="@container">
                        {/* Ảnh chụp thật ở nửa trên thẻ (chỉ Flashcard: từ đã hiện, ảnh không lộ đáp án của chế độ đoán) */}
                        <div className="lb-anh-hoc mt-3 lg:hidden" data-lat={lat}>
                            <AnhThe the={card} className="aspect-auto! h-full" />
                        </div>
                        <div className="mt-4 text-center">
                            <TuLon the={card} co="hoc" />
                            <DangTungDong the={card} />
                        </div>
                    </div>
                    {revealed && (
                        <div className="lb-mo">
                            <div className="-mx-1 min-h-0 overflow-clip px-1">
                                <div ref={answerRef} tabIndex={-1} aria-label={t('hoc.dapAn')} className="lb-reveal pb-1 text-center">
                                    <PhienAm ipa={card.ipa ?? null} nho className="mt-1" />
                                    <div className="mt-3 border-t border-line pt-3">
                                        {nghia.map((l, i) => (
                                            <p key={l} lang={l} className={i === 0 ? 'text-title leading-tight font-bold text-balance' : `mt-1 text-label text-ink-2 ${l === 'zh' ? 'font-zh' : ''}`}>
                                                {card.meanings[l]}
                                            </p>
                                        ))}
                                        {nghia.length === 0 && <p className="text-ink-2">{t('hoc.tatNghia')}</p>}
                                    </div>
                                    <MeoGiong the={card} className="mt-3" />
                                    <div className="text-left">
                                        <GiaiThich chu={card.explain} />
                                        {example && (
                                            <div className="mt-3 flex items-center gap-3 rounded-md bg-sunken p-2.5">
                                                <AudioButton text={example.sentence} label={t('nghe.viDu')} shortcut="E" iconOnly />
                                                <p className="min-w-0 text-[calc(0.9375rem*var(--type-scale))] leading-snug hyphens-manual">
                                                    <span lang="de" className="block font-semibold break-words">
                                                        {example.sentence}
                                                    </span>
                                                    {dich && (
                                                        <span lang={dich.tieng} className="mt-0.5 block text-label text-ink-2">
                                                            {dich.chu}
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    <NutGiaiThichTu the={card} />
                                </div>
                            </div>
                        </div>
                    )}
                    <div aria-hidden="true" className="flex-1" />
                </article>
                <div className="mt-2 flex justify-between">
                    <button type="button" onClick={props.onTruoc} disabled={!props.onTruoc} aria-label={t('hocBai.theTruoc')} className={NUT_DI}>
                        <ArrowLeft size={20} aria-hidden="true" />
                    </button>
                    <button type="button" onClick={props.onSau} disabled={!props.onSau} aria-label={t('hocBai.theSau')} className={NUT_DI}>
                        <ArrowRight size={20} aria-hidden="true" />
                    </button>
                </div>
            </main>

            <footer className="sticky bottom-0 z-10 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)]">
                <div className="mx-auto max-w-[640px] px-4 py-2 lg:max-w-[44rem]">
                    {reviewing ? (
                        <button type="button" onClick={props.onBack} className="flex min-h-11 w-full items-center justify-center gap-3 rounded-md border-[1.5px] border-line-strong bg-sheet font-bold hover:bg-sunken">
                            {t('hoc.veTheDangHoc')} <Kbd>{t('phim.space')}</Kbd>
                        </button>
                    ) : !revealed ? (
                        <button
                            ref={revealRef}
                            type="button"
                            onClick={props.onReveal}
                            className="flex min-h-11 w-full items-center justify-center gap-3 rounded-md bg-nhan text-body font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                        >
                            {t('hoc.latThe')} <Kbd>{t('phim.space')}</Kbd>
                        </button>
                    ) : (
                            <div role="group" aria-label={t('hoc.tuCham')} className="grid grid-cols-4 gap-1.5">
                                {GRADES.map((g) => (
                                    <button
                                        key={g.id}
                                        type="button"
                                        onClick={() => props.onGrade(g.id)}
                                        aria-keyshortcuts={g.key}
                                        className={`flex min-h-11 flex-col items-center justify-center rounded-md border-[1.5px] border-transparent px-1 leading-tight sm:flex-row sm:gap-2 transition-colors duration-200 ${MAU_CHAM[g.id]}`}
                                    >
                                        <span className="text-label font-bold">{g.label}</span>
                                        <span className="text-label whitespace-nowrap tabular-nums max-[24rem]:text-[0.8125rem] max-[24rem]:tracking-tight">
                                            {props.onLai ? (g.id === 'quen' ? t('hoc.latNua') : t('hoc.xong')) : formatInterval(xemTruoc({ ...card, box: level }, g.id, bayGio, props.muiGio).intervalDays)}{' '}
                                            <Kbd>{g.key}</Kbd>
                                        </span>
                                    </button>
                                ))}
                            </div>
                    )}
                </div>
            </footer>
        </>
    );
}
