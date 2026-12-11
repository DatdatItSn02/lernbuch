import type { ReactNode } from 'react';
import { tenSacThai } from '../../components/Article';
import { LevelIcon } from '../../components/LevelIcon';
import type { TheHoc } from '../../lib/hoc';
import { levelName } from '../../lib/srs';
import { t } from '../../i18n';

const NHAN = 'inline-flex min-h-7 items-center gap-1 rounded-pill bg-sunken px-2.5';

/**
 * Khung thẻ của phiên học ở giao diện L (đợt 4b): một tấm thẻ phẳng bo góc, dòng nhãn đầu thẻ (mức, chủ đề, sắc thái,
 * Ôn lại). hoi: câu hỏi của chế độ luyện (h1); Flashcard không có hoi vì h1 là từ đang học. duoi: vẽ ngay dưới thẻ.
 */
export function KhungTheL({ the, level, onLai, hoi, children, duoi }: { the: TheHoc; level: number; onLai: boolean; hoi?: string; children: ReactNode; duoi?: ReactNode }) {
    const sacThai = tenSacThai(the);
    return (
        <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-4 pt-4 pb-48">
            <article className="rounded-lg bg-sheet p-5 shadow-raised md:p-7" data-the-l>
                <p className="mb-4 flex flex-wrap items-center gap-2 text-label text-ink-2">
                    <span className={NHAN}>
                        <LevelIcon level={level} size={16} title="" className="text-tim" />
                        {level === 0 ? t('hoc.tuMoi') : levelName(level)}
                    </span>
                    {the.topic && <span className={NHAN}>{the.topic.name}</span>}
                    {sacThai && <span className={NHAN}>{sacThai}</span>}
                    {onLai && <span className={`${NHAN} bg-danger-tint font-semibold text-danger`}>{t('hoc.onLai')}</span>}
                </p>
                {hoi && <h1 className="mb-2 text-label font-semibold text-ink-2">{hoi}</h1>}
                {children}
            </article>
            {duoi}
        </main>
    );
}
