import { ChevronLeft } from 'lucide-react';
import { Link } from 'react-router';
import { AnhCuaNgay, NutNghe, NutSao } from '../components/AnhNgay';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { LinkThe } from '../components/LinkThe';
import { duongHocCacTu, tuCoThe, useAnhHomNay } from '../lib/anhNgay';
import { useTitle } from '../lib/useTitle';
import { t } from '../i18n';

/** Màn Ảnh hôm nay (/anh-hom-nay, giao diện L đợt 4): ảnh lớn, đủ các từ (nghe, lưu Sổ tay, mở thẻ), nút học các từ có thẻ. */
export function AnhHomNay() {
    useTitle(t('anhNgay.tieuDe'));
    const { duLieu, loi, taiLai } = useAnhHomNay();
    const anh = duLieu?.data ?? null;
    const hoc = anh ? duongHocCacTu(anh) : null;

    return (
        <div className="mx-auto w-full max-w-3xl px-5 pt-4 pb-10 md:px-8 md:pt-8">
            <div className="flex items-center gap-2">
                <Link to="/hom-nay" aria-label={t('anhNgay.veHomNay')} className="-ml-3 grid size-11 shrink-0 place-items-center rounded-pill hover:bg-sunken">
                    <ChevronLeft size={24} aria-hidden="true" />
                </Link>
                <h1 className="text-headline font-bold">{t('anhNgay.tieuDe')}</h1>
            </div>

            {!duLieu ? (
                loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />
            ) : !anh ? (
                <div className="mt-6">
                    <p className="text-ink-2">{t('anhNgay.chuaCo')}</p>
                    <Link to="/hom-nay" className="mt-3 inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                        {t('anhNgay.veHomNay')}
                    </Link>
                </div>
            ) : (
                <>
                    <div className="mt-4">
                        <AnhCuaNgay anh={anh} kieu="lon" />
                    </div>
                    <p className="mt-3 text-label text-ink-2">{[anh.title, anh.place].filter(Boolean).join(', ')}</p>

                    <h2 className="sr-only">{t('anhNgay.cacTu')}</h2>
                    <ol className="mt-4 divide-y divide-line rounded-lg bg-sheet shadow-raised" data-tu-anh-list>
                        {anh.words.map((w, i) => (
                            <li key={`${i}-${w.front}`} className="flex items-center gap-3 px-4 py-2">
                                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-pill bg-box text-label font-semibold text-on-box">
                                    {i + 1}
                                </span>
                                <span className="min-w-0 flex-1">
                                    {w.card ? (
                                        <LinkThe id={w.card.id} className="font-semibold text-ink hover:underline" lang="de">
                                            {w.front}
                                        </LinkThe>
                                    ) : (
                                        <span className="font-semibold" lang="de">
                                            {w.front}
                                        </span>
                                    )}
                                    <span className="block text-label text-ink-2">{w.meaning}</span>
                                </span>
                                <NutNghe tu={w} />
                                <NutSao tu={w} />
                            </li>
                        ))}
                    </ol>

                    {hoc && (
                        <Link
                            to={hoc}
                            className="mt-6 flex min-h-13 w-full items-center justify-center rounded-md bg-tim px-5 text-title font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong"
                        >
                            {t('anhNgay.hocCacTu', { n: Math.min(3, tuCoThe(anh).length) })}
                        </Link>
                    )}
                </>
            )}
        </div>
    );
}
