import { Check, ChevronRight, Lock } from 'lucide-react';
import { Link } from 'react-router';
import { daHocHet } from '../../lib/cayChuDe';
import { duongHocChuDe } from '../../lib/cheDoGanNhat';
import { tachTen, type ChuDeNho } from '../../lib/noiDung';
import { useTaiKhoan } from '../../state/taiKhoan';
import { t } from '../../i18n';

/**
 * Một chủ đề nhỏ trong chương đang chọn (đợt 27g): cả dòng mở trang chủ đề. tiep: chủ đề nên học lúc này, viền đậm và có nút học vào
 * thẳng phiên thẻ (nút chính duy nhất của trang). Chủ đề cần gói thì có ổ khoá, bấm tới màn Gói. tu: đường quay lại đúng chương này.
 */
export function DongChuDe({ cd, chu, tiep, thap, tu, laCau }: { cd: ChuDeNho; chu: string; tiep: boolean; thap: boolean; tu: string; laCau: boolean }) {
    const { toi } = useTaiKhoan();
    const [ten, sau] = tachTen(cd.name, '—');
    const het = daHocHet(cd);
    return (
        <li
            data-chu-de={tiep ? 'tiep' : cd.locked ? 'khoa' : het ? 'xong' : 'thuong'}
            className={`relative flex items-center gap-3 rounded-md border bg-sheet py-1.5 pr-2.5 pl-3 transition-colors duration-200 has-[a:active]:bg-sunken ${thap ? 'min-h-13' : 'min-h-[3.875rem]'} ${
                tiep ? 'border-ink shadow-raised' : 'border-line hover:border-line-strong'
            }`}
        >
            <span
                aria-hidden="true"
                className={`grid size-9 shrink-0 place-items-center rounded-[10px] font-display font-extrabold tabular-nums ${tiep ? 'bg-nhan text-on-nhan' : het ? 'bg-gp-meo-nen text-success-ink' : 'bg-sunken'}`}
            >
                {chu}
            </span>
            <span className="min-w-0 flex-1">
                {/* after: phủ cả dòng để bấm chỗ nào cũng mở chủ đề */}
                <Link
                    to={cd.locked ? '/goi?vi=topic' : `/chu-de/${cd.slug}`}
                    state={{ tu }}
                    title={sau ?? undefined}
                    className={`lb-yen block leading-tight break-words hyphens-auto after:absolute after:inset-0 after:content-[''] ${cd.locked ? 'font-semibold text-ink-2' : 'font-bold'}`}
                >
                    <span lang={sau ? 'de' : undefined}>{ten}</span>
                    <span className="sr-only">, {cd.locked ? t('goi.khoa') : t(laCau ? 'chuDeL.daHocCauSr' : 'chuDeL.daHocSr', { x: cd.learned_count, n: cd.card_count })}</span>
                </Link>
                {!cd.locked && (
                    <span aria-hidden="true" className="mt-1.5 block h-[5px] max-w-37 overflow-hidden rounded-sm bg-line">
                        <span className="block h-full rounded-sm bg-nhan-strong" style={{ width: `${cd.card_count > 0 ? (Math.min(cd.learned_count, cd.card_count) / cd.card_count) * 100 : 0}%` }} />
                    </span>
                )}
            </span>
            {tiep ? (
                <Link
                    to={duongHocChuDe(toi, cd.slug)}
                    state={{ tu }}
                    aria-label={`${t(cd.learned_count > 0 ? 'chuDe.hocTiep' : 'chuDeL.hoc')}: ${ten}`}
                    className="relative z-[1] inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-nhan px-4 text-label font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                >
                    {t(cd.learned_count > 0 ? 'chuDe.hocTiep' : 'chuDeL.hoc')}
                </Link>
            ) : cd.locked ? (
                <Lock size={18} aria-hidden="true" className="mr-1 shrink-0 text-ink-2" />
            ) : het ? (
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-gp-meo-nen text-success-ink">
                    <Check size={16} strokeWidth={3} />
                </span>
            ) : (
                <span aria-hidden="true" className="flex shrink-0 items-center gap-1.5 text-label font-bold text-ink-2 tabular-nums">
                    {cd.learned_count}/{cd.card_count}
                    <ChevronRight size={18} className="text-line-strong" />
                </span>
            )}
        </li>
    );
}
