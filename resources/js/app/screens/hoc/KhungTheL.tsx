import type { ReactNode } from 'react';
import { tenSacThai } from '../../components/Article';
import { LevelIcon } from '../../components/LevelIcon';
import type { TheHoc } from '../../lib/hoc';
import { levelName } from '../../lib/srs';
import { t } from '../../i18n';

const NHAN = 'inline-flex min-h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-label font-semibold';

/** Các nhãn ở đầu thẻ học: mức thuộc, sắc thái, Ôn lại. Tên chủ đề không còn ở đây (đợt 27i): trong phiên nó chỉ là chữ thêm. */
export function NhanThe({ the, level, onLai }: { the: TheHoc; level: number; onLai: boolean }) {
    const sacThai = tenSacThai(the);
    return (
        <p className="flex flex-wrap items-center gap-1.5">
            <span className={`${NHAN} bg-sunken`}>
                <LevelIcon level={level} size={18} title="" />
                {level === 0 ? t('hoc.tuMoi') : levelName(level)}
            </span>
            {sacThai && <span className={`${NHAN} bg-sunken`}>{sacThai}</span>}
            {onLai && <span className={`${NHAN} bg-danger-tint text-danger-ink`}>{t('hoc.onLai')}</span>}
        </p>
    );
}

/** Khung thẻ của các chế độ luyện (đợt 4b, bày lại ở 27i): câu hỏi là tiêu đề ở đầu thẻ, nhãn mức thuộc nằm cuối hàng đó. */
export function KhungTheL({ the, level, onLai, hoi, children }: { the: TheHoc; level: number; onLai: boolean; hoi: string; children: ReactNode }) {
    return (
        <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-4 pt-3 pb-40 lg:max-w-[60rem]">
            <article className="lb-doi rounded-lg bg-sheet p-4 shadow-raised md:p-6" data-the-l>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <h1 className="text-title leading-tight font-bold">{hoi}</h1>
                    <NhanThe the={the} level={level} onLai={onLai} />
                </div>
                {children}
            </article>
        </main>
    );
}
