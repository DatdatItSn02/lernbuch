import { Volume2 } from 'lucide-react';
import { useNghe } from '../lib/useNghe';
import { ngonNgu, t } from '../i18n';

/**
 * Đức–Anh đợt 1 (docs/viec-de-en-dot-1.md, B2): phát âm IPA, cụm từ, mẫu giới từ trong `cards.extra`.
 * Dữ liệu lạ (không phải chuỗi, danh sách) thì bỏ qua, thẻ không có `extra` không hiện gì.
 */
export type MauGioiTu = { pattern: string; question?: string; meaning?: string; example?: string };
export type MoRong = { ipa: string | null; ipaWiktionary: boolean; cumTu: string[]; mau: MauGioiTu[] };

const chu = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null);

export function docMoRong(extra: Record<string, unknown> | null | undefined): MoRong {
    const x = extra ?? {};
    const ipa = chu(x.ipa)?.replace(/^[/[]+|[/\]]+$/g, '') || null;
    const nguon = chu(x.ipa_source) ?? '';
    const cumTu = Array.isArray(x.collocations) ? x.collocations.map(chu).filter((c): c is string => c !== null).slice(0, 6) : [];
    const mau = Array.isArray(x.patterns)
        ? x.patterns
              .map((m): MauGioiTu | null => {
                  if (typeof m !== 'object' || m === null) return null;
                  const r = m as Record<string, unknown>;
                  const pattern = chu(r.pattern);
                  return pattern ? { pattern, question: chu(r.question) ?? undefined, meaning: chu(r.meaning) ?? undefined, example: chu(r.example) ?? undefined } : null;
              })
              .filter((m): m is MauGioiTu => m !== null)
              .slice(0, 6)
        : [];
    return { ipa, ipaWiktionary: ipa !== null && nguon.includes('wiktionary'), cumTu, mau };
}

/** Dòng IPA `/tɪʃ/`; `nho` cho mặt sau Flashcard và đáp án. */
export function PhienAm({ ipa, nho = false, className = '' }: { ipa: string | null; nho?: boolean; className?: string }) {
    if (!ipa) return null;
    return (
        <p className={`${nho ? 'text-label' : 'text-body'} text-ink-2 ${className}`} data-phien-am>
            <span lang="de-fonipa" aria-label={t('theTu.phienAm', { ipa })}>
                /{ipa}/
            </span>
        </p>
    );
}

/** Dòng ghi công khi phiên âm lấy từ Wiktionary (CC BY-SA 4.0), dẫn tới trang nguồn; đợt 27f: nằm cuối tab Nghĩa. */
export function NguonPhienAm({ m, className = '' }: { m: MoRong; className?: string }) {
    if (!m.ipaWiktionary) return null;
    const tieng = ngonNgu() === 'vi' ? 'vi' : 'en';
    return (
        <p className={`text-label text-ink-2 ${className}`}>
            <a href={`/${tieng}/quellen`} className="underline underline-offset-2 hover:text-ink">
                {t('theTu.nguonPhienAm')}
            </a>
        </p>
    );
}

const TEN_PHAN = 'mt-4 mb-1.5 text-label font-bold text-ink-2';

/** Khối "Cụm từ thường gặp" (nhãn) và "Đi với giới từ" (ô, câu mẫu có nút nghe) ở tab Nghĩa của Thẻ từ. */
export function KhoiMoRong({ m }: { m: MoRong }) {
    return (
        <>
            {m.cumTu.length > 0 && (
                <section data-cum-tu>
                    <h2 className={TEN_PHAN}>{t('theTu.cumTu')}</h2>
                    <ul className="flex flex-wrap gap-1.5">
                        {m.cumTu.map((c) => (
                            <li key={c} lang="de" className="max-w-full rounded-[8px] bg-sunken px-2.5 py-1.5 text-label leading-snug font-semibold break-words">
                                {c}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {m.mau.length > 0 && (
                <section data-mau-gioi-tu>
                    <h2 className={TEN_PHAN}>{t('theTu.mauGioiTu')}</h2>
                    <ul className="space-y-1.5">
                        {m.mau.map((x) => (
                            <MotMau key={x.pattern} x={x} />
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}

/** Một mẫu giới từ: "warten auf + Akkusativ", câu hỏi, nghĩa, câu mẫu kèm nút nghe. */
function MotMau({ x }: { x: MauGioiTu }) {
    const { dang, phat, loi } = useNghe();
    return (
        <li className="flex items-center gap-0.5 rounded-md bg-sunken py-2 pr-1 pl-3.5">
            <div className="min-w-0 flex-1">
                <p lang="de" className="font-bold break-words">
                    {x.pattern}
                    {x.question && <span className="font-normal text-ink-2"> · {x.question}</span>}
                </p>
                {x.meaning && (
                    <p lang="en" className="text-label text-ink-2 break-words">
                        {x.meaning}
                    </p>
                )}
                {x.example && (
                    <p lang="de" className="mt-1 break-words">
                        {x.example}
                    </p>
                )}
                {loi && (
                    <p role="status" className="mt-1 text-label text-danger-ink">
                        {loi}
                    </p>
                )}
            </div>
            {x.example && (
                <button
                    type="button"
                    onClick={() => void phat(x.example ?? '')}
                    aria-busy={dang !== null}
                    aria-label={t('nghe.viDu')}
                    className="grid size-11 shrink-0 place-items-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-sheet hover:text-ink"
                >
                    <Volume2 size={20} aria-hidden="true" className={dang !== null ? 'animate-pulse text-ink' : ''} />
                </button>
            )}
        </li>
    );
}
