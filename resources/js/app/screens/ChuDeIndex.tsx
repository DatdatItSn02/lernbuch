import { Link } from 'react-router';
import { CayChuDeView, XuongCayChuDe } from '../components/CayChuDe';
import { LoiTai } from '../components/TaiNoiDung';
import { type BoThe, type CayChuDe } from '../lib/noiDung';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { t } from '../i18n';

type Kieu = 'chu-de' | 'giao-tiep';

const KIEU = {
    'chu-de': { bo: 'vocab', duong: '/chu-de', tieuDe: 'noiDung.chuDe', chu: 'chuDeL.tuVung' },
    'giao-tiep': { bo: 'comm', duong: '/giao-tiep', tieuDe: 'noiDung.giaoTiep', chu: 'noiDung.giaoTiep' },
} as const;

/**
 * Chủ đề (Từ vựng) và Giao tiếp: cây chủ đề của một loại thẻ, lấy từ API (CayChuDeView). Tiêu đề chỉ cho trình đọc màn hình; công
 * tắc Từ vựng | Giao tiếp chỉ khi cả hai có thẻ. Lộ trình đổi chương đang học thì lần vào sau mở sẵn chương mới (API trả current).
 */
export function ChuDeIndex({ kieu = 'chu-de' }: { kieu?: Kieu }) {
    const k = KIEU[kieu];
    useTitle(t(k.tieuDe));
    const { duLieu, loi, taiLai } = useApi<{ data: CayChuDe }>(`/chu-de?bo=${k.bo}`);
    const boThe = useApi<{ data: BoThe[] }>('/bo-the');
    const cay = duLieu?.data;
    const coThe = (ma: string) => (boThe.duLieu?.data ?? []).some((b) => b.code === ma && b.card_count > 0);
    const congTac = coThe('vocab') && coThe('comm') && (
        <nav aria-label={t('chuDeL.loaiThe')} className="inline-grid shrink-0 grid-cols-2 gap-0.5 rounded-md bg-sunken p-0.5">
            {(['chu-de', 'giao-tiep'] as const).map((ma) => {
                const on = ma === kieu;
                return (
                    <Link
                        key={ma}
                        to={KIEU[ma].duong}
                        aria-current={on ? 'page' : undefined}
                        className={`inline-flex min-h-11 items-center justify-center rounded-[10px] px-3.5 text-label font-bold whitespace-nowrap transition-colors duration-200 ${on ? 'bg-sheet text-ink shadow-raised' : 'text-ink-2 hover:text-ink'}`}
                    >
                        {t(KIEU[ma].chu)}
                    </Link>
                );
            })}
        </nav>
    );

    return (
        <div className="px-5 pt-3 md:px-8 md:pt-0">
            <h1 className="sr-only">{t(k.tieuDe)}</h1>
            {cay ? (
                cay.groups.length === 0 ? (
                    <>
                        {congTac}
                        <p className="mt-4 text-ink-2">{t('noiDung.chuaCoNoiDung')}</p>
                    </>
                ) : (
                    <CayChuDeView cay={cay} dau={congTac || undefined} />
                )
            ) : loi ? (
                <LoiTai loi={loi} taiLai={taiLai} />
            ) : (
                <XuongCayChuDe dau={congTac || undefined} />
            )}
        </div>
    );
}
