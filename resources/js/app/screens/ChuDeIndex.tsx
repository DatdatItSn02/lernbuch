import { Link, useSearchParams } from 'react-router';
import { CayChuDeView, timMuc } from '../components/CayChuDe';
import { Sheet } from '../components/Shell';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { type BoThe, type CayChuDe } from '../lib/noiDung';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { t } from '../i18n';

type Kieu = 'chu-de' | 'giao-tiep';

const KIEU = {
    'chu-de': { bo: 'vocab', duong: '/chu-de', tieuDe: 'noiDung.chuDe' },
    'giao-tiep': { bo: 'comm', duong: '/giao-tiep', tieuDe: 'noiDung.giaoTiep' },
} as const;

/**
 * Chủ đề (Từ vựng) và Giao tiếp: cây chủ đề của một loại thẻ, lấy từ API. Giao diện L, đợt 10: tiêu đề chỉ cho trình đọc
 * màn hình, công tắc Từ vựng | Giao tiếp chỉ khi cả hai có thẻ, rồi một nhóm (CayChuDeView).
 */
export function ChuDeIndex({ kieu = 'chu-de' }: { kieu?: Kieu }) {
    const k = KIEU[kieu];
    useTitle(t(k.tieuDe));
    const { duLieu, loi, taiLai } = useApi<{ data: CayChuDe }>(`/chu-de?bo=${k.bo}`);
    const boThe = useApi<{ data: BoThe[] }>('/bo-the');
    const cay = duLieu?.data;
    const coThe = (ma: string) => (boThe.duLieu?.data ?? []).some((b) => b.code === ma && b.card_count > 0);
    const congTac = coThe('vocab') && coThe('comm');
    // Đợt 11: màn một chủ đề vừa (?muc=) có h1 riêng ở banner
    const [params] = useSearchParams();
    const coMuc = cay ? timMuc(cay, params.get('muc')) !== null : false;

    return (
        <Sheet>
            <div className="px-5 py-5 md:px-8 md:py-6">
                {!coMuc && <h1 className="sr-only">{t(k.tieuDe)}</h1>}
                {congTac && !coMuc && (
                    <nav aria-label={t('chuDeL.loaiThe')} className="mb-3 inline-flex rounded-pill border border-line p-0.5">
                        {(['chu-de', 'giao-tiep'] as const).map((ma) => {
                            const on = ma === kieu;
                            return (
                                <Link
                                    key={ma}
                                    to={KIEU[ma].duong}
                                    aria-current={on ? 'page' : undefined}
                                    className={`inline-flex min-h-11 items-center rounded-pill px-4 text-label font-semibold transition-colors duration-200 ${
                                        on ? 'bg-tim text-on-tim' : 'text-ink-2 hover:text-ink'
                                    }`}
                                >
                                    {t(ma === 'chu-de' ? 'chuDeL.tuVung' : 'noiDung.giaoTiep')}
                                </Link>
                            );
                        })}
                    </nav>
                )}
                {cay ? (
                    cay.groups.length === 0 ? (
                        <p className="mt-2 text-ink-2">{t('noiDung.chuaCoNoiDung')}</p>
                    ) : (
                        <CayChuDeView cay={cay} />
                    )
                ) : loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} />
                ) : (
                    <DangTai />
                )}
            </div>
        </Sheet>
    );
}
