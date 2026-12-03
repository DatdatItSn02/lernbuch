import type { MaoTu, TheTomTat } from '../lib/noiDung';
import { t } from '../i18n';

const COLOR: Record<MaoTu, string> = { der: 'text-der', die: 'text-die', das: 'text-das' };
/** Mạo từ số nhiều của tiếng Đức (chữ của ngôn ngữ đang học, không dịch). */
const DIE = 'die';

/** Mạo từ tô màu theo giống, luôn có chữ mạo từ để người mù màu vẫn đọc được. */
export function Article({ gender }: { gender?: MaoTu | null }) {
    if (!gender) return null;
    return <span className={`${COLOR[gender]} font-bold`}>{gender}</span>;
}

/** Mặt trước của thẻ (dữ liệu API): mạo từ tô màu khi nó đứng đầu ("das Brötchen"), còn lại giữ nguyên; lang="de". */
export function TuDuc({ the, className = '' }: { the: Pick<TheTomTat, 'article' | 'word' | 'front'>; className?: string }) {
    return (
        <span lang="de" className={className}>
            {the.article ? (
                <>
                    <Article gender={the.article} /> {the.word}
                </>
            ) : (
                the.front
            )}
        </span>
    );
}

/** DongDang có hiện gì không (để biết có cần dấu ngăn trước phần sau). */
export const coDang = (the: Pick<TheTomTat, 'pos' | 'forms' | 'stems'>) => !!the.stems || (!!the.forms && (the.forms !== '–' || the.pos === 'noun'));

/**
 * Dòng dạng của động từ (G3 tuần 6): ba dạng chính "er fährt ab · fuhr ab · ist abgefahren", rồi các mảnh của forms
 * không trùng với chúng (từ đi kèm như "bei sich", "Rekord").
 */
export function dongDongTu(stems: NonNullable<TheTomTat['stems']>, forms: string | null): string {
    const chinh = [stems.er ? `er ${stems.er}` : null, stems.prat, stems.perf].filter((x): x is string => !!x);
    const trung = new Set([stems.er, stems.er ? `er ${stems.er}` : null, stems.prat, stems.perf].filter(Boolean));
    const them = (forms && forms !== '–' ? forms.split(' · ') : []).map((x) => x.trim()).filter((x) => x && !trung.has(x));
    return [...chinh, ...them].join(' · ');
}

/** Dòng dạng từ dưới mặt trước: số nhiều của danh từ ("die" tô màu), dạng chia, giới từ đi kèm; "–" ở danh từ là không có số nhiều. */
export function DongDang({ the }: { the: Pick<TheTomTat, 'pos' | 'forms' | 'stems'> }) {
    if (the.stems) return <span lang="de">{dongDongTu(the.stems, the.forms)}</span>;
    const f = the.forms;
    if (!f || !coDang(the)) return null;
    if (f === '–') return <span>{t('loaiTu.chiSoIt')}</span>;
    if (the.pos === 'noun' && f.startsWith(`${DIE} `)) {
        return (
            <span lang="de">
                <span className="font-bold text-plural">{DIE}</span> {f.slice(DIE.length + 1)}
            </span>
        );
    }
    return <span lang="de">{f}</span>;
}

/** Tên sắc thái của thẻ theo tiếng giao diện; thẻ không có sắc thái thì null. */
export const tenSacThai = (the: Pick<TheTomTat, 'register'>) => (the.register ? t(the.register === 'formal' ? 'sacThai.formal' : 'sacThai.informal') : null);
