import { AudioButton } from './AudioButton';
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

/** Dòng ghi công dưới IPA khi phiên âm lấy từ Wiktionary (CC BY-SA 4.0), dẫn tới trang nguồn. */
export function NguonPhienAm({ m }: { m: MoRong }) {
    if (!m.ipaWiktionary) return null;
    const tieng = ngonNgu() === 'vi' ? 'vi' : 'en';
    return (
        <p className="text-label text-ink-2">
            <a href={`/${tieng}/quellen`} className="underline underline-offset-2 hover:text-ink">
                {t('theTu.nguonPhienAm')}
            </a>
        </p>
    );
}

/** Khối "Cụm từ thường gặp" và "Đi với giới từ" ở tab Nghĩa của Thẻ từ. */
export function KhoiMoRong({ m }: { m: MoRong }) {
    return (
        <>
            {m.cumTu.length > 0 && (
                <section className="mt-6" data-cum-tu>
                    <h2 className="text-label font-semibold text-ink-2">{t('theTu.cumTu')}</h2>
                    <ul className="mt-2 space-y-1">
                        {m.cumTu.map((c) => (
                            <li key={c} lang="de" className="break-words">
                                {c}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
            {m.mau.length > 0 && (
                <section className="mt-6" data-mau-gioi-tu>
                    <h2 className="text-label font-semibold text-ink-2">{t('theTu.mauGioiTu')}</h2>
                    <ul className="mt-2 divide-y divide-line">
                        {m.mau.map((x) => (
                            <li key={x.pattern} className="py-3">
                                <p lang="de" className="font-bold break-words">
                                    {x.pattern}
                                </p>
                                {x.question && (
                                    <p lang="de" className="text-ink-2 break-words">
                                        {x.question}
                                    </p>
                                )}
                                {x.meaning && (
                                    <p lang="en" className="text-ink-2 break-words">
                                        {x.meaning}
                                    </p>
                                )}
                                {x.example && (
                                    <div className="mt-1 flex items-start gap-3">
                                        <AudioButton text={x.example} label={t('nghe.viDu')} iconOnly />
                                        <p lang="de" className="min-w-0 flex-1 pt-2 break-words">
                                            {x.example}
                                        </p>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </>
    );
}
