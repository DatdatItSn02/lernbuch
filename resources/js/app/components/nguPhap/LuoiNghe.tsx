import { Volume2 } from 'lucide-react';
import { ChuMd } from './ChuMau';
import { chuTron, type BangMau } from '../../lib/mauNguPhap';
import { tiengCua } from '../../lib/soanMd';
import { useNghe } from '../../lib/useNghe';
import { t } from '../../i18n';

/** Bảng xếp cặp nhiều lần theo bề ngang ("Letter | Name | Letter | Name …"): trả từng cặp theo cột, đọc hết cặp cột này rồi tới cột sau. */
export function capCuaBang(b: Pick<BangMau, 'dau' | 'hang'>): { dau: [string, string]; cap: [string, string][] } | null {
    const d = b.dau;
    if (!d || d.length < 4 || d.length % 2 !== 0 || d[0].trim() === '') return null;
    for (let j = 2; j < d.length; j += 2) if (d[j] !== d[0] || d[j + 1] !== d[1]) return null;
    const cap: [string, string][] = [];
    for (let j = 0; j < d.length; j += 2) for (const h of b.hang) if ((h[j] ?? '').trim() !== '') cap.push([h[j], h[j + 1] ?? '']);
    // Chữ riêng của tiếng Đức (Ä, ß) bị xếp vào chỗ trống cuối cột: đưa xuống cuối, sau Z
    const rieng = (x: [string, string]) => /^[^A-Za-z\d]/.test(chuTron(x[0]));
    return { dau: [d[0], d[1]], cap: [...cap.filter((x) => !rieng(x)), ...cap.filter(rieng)] };
}

/** Chữ để đọc của một cặp: số thì đọc chữ của số, chữ cái thì đọc chính chữ đó. */
export const docCap = ([a, b]: [string, string]) => (/^\d/.test(chuTron(a)) ? chuTron(b) : chuTron(a));

/** Bảng chữ cái, bảng số (29/12): mỗi chữ một ô lớn, chạm là nghe, thay cho bảng dài phải cuộn. */
export function LuoiCap({ cap }: { cap: [string, string][] }) {
    const { dang, phat, loi } = useNghe();
    return (
        <div className="mt-3.5 first:mt-0">
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2 lg:grid-cols-[repeat(auto-fill,minmax(6rem,1fr))]" data-luoi-cap>
                {cap.map(([a, b], i) => {
                    const doc = docCap([a, b]);
                    return (
                        <li key={i} className={a.length + b.length > 16 ? 'col-span-2' : ''}>
                            <button
                                type="button"
                                onClick={() => void phat(doc, { khoa: String(i) })}
                                className={`flex h-full min-h-19 w-full flex-col items-center justify-center rounded-md px-1.5 py-2 text-center transition-colors duration-200 ${dang === String(i) ? 'bg-nhan text-on-nhan' : `border border-line bg-sheet hover:bg-nhan hover:text-on-nhan`}`}
                            >
                                <span className="sr-only">{t('nguPhap.ngheCau', { cau: '' })}</span>
                                <span lang="de" className="font-display text-headline leading-none font-extrabold">
                                    <ChuMd chu={a} />
                                </span>{' '}
                                <span lang="de" className="mt-1.5 text-label leading-tight font-semibold break-words opacity-80">
                                    <ChuMd chu={b} />
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ul>
            {loi && (
                <p role="status" className="mt-2 text-label text-danger-ink">
                    {loi}
                </p>
            )}
        </div>
    );
}

/** Tách các ví dụ của một ô ("Tag, Name · Mann, kann"), không cắt dấu phẩy nằm trong ngoặc. */
export const tachTu = (o: string) =>
    o
        .split(/\s·\s|;\s|,\s(?![^(]*\))/)
        .map((x) => x.trim())
        .filter((x) => chuTron(x) !== '');

/** Chữ để đọc của một ví dụ trong bảng phát âm: bỏ phiên âm [...], mũi tên ngữ điệu và lời chú trong ngoặc ở cuối. */
export const docTuAm = (x: string) =>
    chuTron(x)
        .replace(/\s*\[[^\]]*\]/g, '')
        .replace(/\s*[↗↘→]+/g, '')
        .replace(/\s*\(.*\)$/, '')
        .trim();

/** Bảng ba cột mà cột cuối là ví dụ tiếng Đức. Cột cuối là nghĩa hay chỗ nhấn ("Meaning", "Stress") thì để nguyên bảng: đọc tiếng Anh bằng giọng Đức là sai. */
export const laBangAm = (b: Pick<BangMau, 'dau'>) => b.dau?.length === 3 && /^(?:Examples?|Beispiele?|Ví dụ|Say it like|Đọc như)/i.test(chuTron(b.dau[2] ?? ''));

/** Bảng phát âm (cách viết, âm, ví dụ): mỗi âm một ô; ví dụ là các nút nghe (30/12: ô trắng gọn, không còn nền màu). */
export function LuoiAm({ b }: { b: Pick<BangMau, 'hang'> }) {
    const { dang, phat, loi } = useNghe();
    return (
        <div className="mt-3.5 first:mt-0">
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" data-luoi-am>
                {b.hang.map((h, i) => (
                    <li key={i} className={"flex flex-col rounded-md border border-line bg-sheet p-2.5"}>
                        <p lang="de" className="font-display text-[1.125rem] leading-tight font-semibold [&_strong]:text-headline [&_strong]:font-extrabold">
                            <ChuMd chu={h[0]} />
                        </p>
                        <p lang={tiengCua(h[1])} className="mt-0.5 text-label leading-snug text-ink-2">
                            <ChuMd chu={h[1]} />
                        </p>
                        <ul className="mt-auto flex flex-wrap gap-1 pt-1.5">
                            {tachTu(h[2] ?? '').map((x, j) => {
                                const khoa = `${i}-${j}`;
                                return (
                                    <li key={j}>
                                        <button
                                            type="button"
                                            onClick={() => void phat(docTuAm(x), { khoa })}
                                            aria-label={t('nguPhap.ngheCau', { cau: chuTron(x) })}
                                            className={`inline-flex min-h-11 items-center gap-1.5 rounded-sm px-2.5 text-left font-semibold transition-colors duration-200 ${dang === khoa ? 'bg-nhan text-on-nhan' : 'bg-sunken hover:bg-nhan hover:text-on-nhan'}`}
                                        >
                                            <Volume2 size={15} aria-hidden="true" className="shrink-0 opacity-60" />
                                            <span lang="de">
                                                <ChuMd chu={x} but="het" />
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </li>
                ))}
            </ul>
            {loi && (
                <p role="status" className="mt-2 text-label text-danger-ink">
                    {loi}
                </p>
            )}
        </div>
    );
}
