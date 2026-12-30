import { Lightbulb } from 'lucide-react';
import type { ReactNode } from 'react';
import type { MaoTu, MeoGiong as Meo, TheTomTat } from '../../lib/noiDung';
import { t, type Khoa } from '../../i18n';
import { tGhep } from '../../i18n/ghep';
import { Article } from '../Article';

const Duc = ({ children }: { children: ReactNode }) => (
    <span lang="de" className="font-semibold">
        {children}
    </span>
);
const Mao = ({ giong }: { giong: MaoTu }) => (
    <span lang="de">
        <Article gender={giong} />
    </span>
);

const TIEN_TO_GE = 'Ge-';

/** Câu riêng của vài đuôi; đuôi khác dùng "Đuôi …: die" hay "thường là die" khi đuôi có ngoại lệ. */
const DUOI_RIENG: Record<string, { khoa: Khoa; chu: string }> = {
    '-e': { khoa: 'meoGiong.duoiE', chu: '-e' },
    '-in': { khoa: 'meoGiong.duoiIn', chu: '-in' },
    '-er': { khoa: 'meoGiong.duoiEr', chu: '-er' },
    '-ent': { khoa: 'meoGiong.duoiEnt', chu: '-ent, -ant, -ist' },
};

function cauMeo(meo: Meo, giong: MaoTu): ReactNode {
    const mao = <Mao giong={giong} />;
    switch (meo.kind) {
        case 'compound':
            return tGhep('meoGiong.ghep', {
                dau: <Duc>{meo.first}</Duc>,
                cuoi: (
                    <Duc>
                        <Article gender={giong} /> {meo.last}
                    </Duc>
                ),
            });
        case 'ending': {
            const rieng = DUOI_RIENG[meo.ending];
            return tGhep(rieng?.khoa ?? (meo.often ? 'meoGiong.duoiThuong' : 'meoGiong.duoi'), { duoi: <Duc>{rieng?.chu ?? meo.ending}</Duc>, giong: mao });
        }
        case 'group':
            return tGhep(`meoGiong.nhom.${meo.group}`, { giong: mao, ge: <Duc>{TIEN_TO_GE}</Duc> });
        case 'exception':
            return tGhep('meoGiong.ngoaiLe', { duoi: <Duc>{meo.ending}</Duc>, thuong: <Mao giong={meo.usual} />, giong: mao });
        case 'person':
            return tGhep('meoGiong.nguoi', { der: <Mao giong="der" />, die: <Mao giong="die" /> });
        default:
            return null;
    }
}

/**
 * Mẹo nhớ giống từ của danh từ (hoàn thiện A1, A2 chặng 3): một dòng nền xanh lá của Mẹo, mạo từ tô màu theo giống. Hiện sau khi lật thẻ,
 * sau khi trả lời và ở trang thẻ từ; thẻ không có mạo từ hay không có mẹo (hoặc mẹo loại mới, app bản cũ chưa biết) thì không vẽ gì.
 * Toàn thẻ span để đặt được trong nút lật thẻ của trình học.
 */
export function MeoGiong({ the, className = '' }: { the: Pick<TheTomTat, 'article' | 'gender_tip'>; className?: string }) {
    if (!the.article || !the.gender_tip) return null;
    const cau = cauMeo(the.gender_tip, the.article);
    if (cau === null) return null;
    return (
        <span data-meo-giong className={`inline-flex max-w-full items-start gap-1.5 rounded-sm bg-gp-meo-nen px-2 py-1 text-left text-label leading-snug font-normal text-ink ${className}`}>
            <Lightbulb size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-gp-meo" />
            <span className="min-w-0 break-words">
                <span className="sr-only">{t('meoGiong.nhan')} </span>
                {cau}
            </span>
        </span>
    );
}
