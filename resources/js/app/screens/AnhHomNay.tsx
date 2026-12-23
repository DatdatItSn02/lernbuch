import { Link } from 'react-router';
import { AnhCuaNgay, NutNghe, NutSao } from '../components/AnhNgay';
import { TuDuc } from '../components/Article';
import { LOP_NGHIA, LOP_TU, PHU_O } from '../components/chuDe/OTu';
import { KhungXuong, Xuong } from '../components/KhungXuong';
import { LinkThe } from '../components/LinkThe';
import { LoiTai } from '../components/TaiNoiDung';
import { DauThuVien } from '../components/thuVien/DauThuVien';
import { KHUNG_THU_VIEN } from '../components/thuVien/TrangThuVien';
import { duongHocCacTu, tuCoThe, useAnhHomNay, type AnhNgay, type TuAnh } from '../lib/anhNgay';
import type { MaoTu } from '../lib/noiDung';
import { useTitle } from '../lib/useTitle';
import { t } from '../i18n';
import { LOP_NUT_CHINH } from './luyenTap/chung';

const HAI_COT = 'mt-2 grid gap-4 min-[56rem]:mt-4 min-[56rem]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] min-[56rem]:items-start min-[56rem]:gap-9';

/**
 * Màn Ảnh hôm nay (/anh-hom-nay, giao diện L đợt 4, dựng lại ở đợt 27i): ảnh nguyên khung với nhãn của mọi từ, nút học các từ có thẻ,
 * rồi từng từ (nghe, lưu Sổ tay, mở thẻ). Máy tính: ảnh bên trái, nút và các từ bên phải, xem hết trong một màn.
 */
export function AnhHomNay() {
    useTitle(t('anhNgay.tieuDe'));
    const { duLieu, loi, taiLai } = useAnhHomNay();
    const anh = duLieu?.data ?? null;

    return (
        <div className={KHUNG_THU_VIEN}>
            <DauThuVien ten={t('anhNgay.tieuDe')} ve="/hom-nay" tenVe={t('khung.homNay')} />
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} />
                ) : (
                    <KhungXuong>
                        <div className={HAI_COT}>
                            <Xuong className="aspect-3/2 rounded-lg" />
                            <div className="grid gap-1.5">
                                {[0, 1, 2, 3].map((i) => (
                                    <Xuong key={i} className="h-[4.25rem]" />
                                ))}
                            </div>
                        </div>
                    </KhungXuong>
                )
            ) : anh ? (
                <NoiDungAnh anh={anh} />
            ) : (
                <div className="mt-4">
                    <p className="text-ink-2">{t('anhNgay.chuaCo')}</p>
                    <Link to="/hom-nay" className="mt-3 inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                        {t('anhNgay.veHomNay')}
                    </Link>
                </div>
            )}
        </div>
    );
}

function NoiDungAnh({ anh }: { anh: AnhNgay }) {
    const hoc = duongHocCacTu(anh);
    return (
        <div className={HAI_COT}>
            <div className="min-w-0">
                <AnhCuaNgay anh={anh} kieu="lon" />
                <p className="mt-2 text-label text-ink-2">
                    <b className="font-bold text-ink">{anh.title}</b>
                    {anh.place && ` · ${anh.place}`}
                </p>
            </div>
            <div className="min-w-0">
                {hoc && (
                    <Link to={hoc} className={`${LOP_NUT_CHINH} w-full`}>
                        {t('anhNgay.hocCacTu', { n: Math.min(3, tuCoThe(anh).length) })}
                    </Link>
                )}
                <h2 className="sr-only">{t('anhNgay.cacTu')}</h2>
                <ul className={`grid gap-1.5 ${hoc ? 'mt-3' : ''}`} data-tu-anh-list>
                    {anh.words.map((w, i) => (
                        <DongTuAnh key={`${i}-${w.front}`} w={w} />
                    ))}
                </ul>
            </div>
        </div>
    );
}

/** Một từ của ảnh, cùng dáng với ô từ ở Tra từ và Sổ tay; từ có thẻ thì bấm chỗ nào của ô cũng mở thẻ. */
function DongTuAnh({ w }: { w: TuAnh }) {
    const [, article, word] = /^(der|die|das) (.+)$/.exec(w.front) ?? [];
    const chu = <TuDuc the={{ front: w.front, article: (article as MaoTu | undefined) ?? null, word: word ?? w.front }} />;
    return (
        <li
            className={`relative flex min-h-[4.25rem] flex-wrap items-center gap-x-1 rounded-md border border-line bg-sheet pr-1 transition-colors duration-200 ${w.card ? 'has-[[data-phu]:active]:bg-sunken hover:border-line-strong' : ''}`}
        >
            <div className="min-w-0 flex-1 py-2 pr-1.5 pl-3.5">
                {w.card ? (
                    <LinkThe id={w.card.id} data-phu className={`lb-yen ${LOP_TU} ${PHU_O}`}>
                        {chu}
                    </LinkThe>
                ) : (
                    <span className={LOP_TU}>{chu}</span>
                )}
                <span className={LOP_NGHIA}>{w.meaning}</span>
            </div>
            <NutNghe tu={w} />
            <NutSao tu={w} />
        </li>
    );
}
