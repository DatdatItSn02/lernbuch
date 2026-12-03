import { ChevronLeft, ChevronRight, RefreshCcw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { GiaiThichViet } from '../../components/ChiCoTiengViet';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { api } from '../../lib/api';
import { truyVan, type CauSai as Cau } from '../../lib/noiDung';
import { quenDaTai, useApi } from '../../lib/useApi';
import { so, t } from '../../i18n';

type Trang = { data: Cau[]; meta: { page: number; pages: number; total: number } };

/**
 * Mục "Câu sai" của sổ tay (G3 tuần 5): câu bài tập từng sai mà chưa thuộc, mới sai trước. "Đã hiểu" bỏ câu khỏi sổ
 * (sai lại thì câu quay về), có Hoàn tác. Khách xem thử không có nút "Đã hiểu" (tài khoản dùng chung).
 */
export function CauSai({ trang, khach, doiTrang, daDoi }: { trang: number; khach: boolean; doiTrang: (n: number) => string; daDoi: () => void }) {
    const { duLieu, loi, taiLai, dangTai } = useApi<Trang>(`/so-tay/cau-sai${truyVan({ trang: trang > 1 ? trang : null })}`);
    const [boDi, setBoDi] = useState<number[]>([]);
    const [vuaBo, setVuaBo] = useState<Cau | null>(null);
    const [loiGui, setLoiGui] = useState(false);

    const dat = async (cau: Cau, daHieu: boolean) => {
        setLoiGui(false);
        try {
            await api.sua(`/bai-tap/cau/${cau.id}/da-hieu`, { dismissed: daHieu });
            setBoDi((x) => (daHieu ? [...x, cau.id] : x.filter((id) => id !== cau.id)));
            setVuaBo(daHieu ? cau : null);
            quenDaTai();
            daDoi();
        } catch {
            setLoiGui(true);
        }
    };

    const ds = duLieu?.data.filter((c) => !boDi.includes(c.id));
    const meta = duLieu?.meta;

    return (
        <section aria-label={t('soTay.danhSachCauSai')} aria-busy={dangTai} className="border-t border-line">
            <div className="px-5 py-4 md:px-8">
                <p className="text-ink-2">{t('soTay.cauSaiMoTa')}</p>
                {meta && meta.total > 0 && (
                    <Link
                        to={`/bai-tap/lam${truyVan({ on: 1, n: 15 })}`}
                        className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong"
                    >
                        <RefreshCcw size={18} aria-hidden="true" />
                        {t('soTay.onCauSai')}
                    </Link>
                )}
                <p role="status" className="mt-2 text-label">
                    {vuaBo && (
                        <>
                            {t('soTay.daBoCau')}{' '}
                            <button type="button" onClick={() => void dat(vuaBo, false)} className="min-h-11 font-semibold text-tim underline underline-offset-2">
                                {t('soTay.hoanTac')}
                            </button>
                        </>
                    )}
                    {loiGui && <span className="font-semibold text-danger">{t('loi.chung')}</span>}
                </p>
            </div>

            {!ds || !meta ? (
                loi ? <LoiTai loi={loi} taiLai={taiLai} className="px-5 md:px-8" /> : <DangTai className="px-5 md:px-8" />
            ) : ds.length === 0 ? (
                <p className="border-t border-line px-5 py-8 text-ink-2 md:px-8">{t('soTay.chuaCauSai')}</p>
            ) : (
                <ul className="divide-y divide-line border-t border-line">
                    {ds.map((c) => (
                        <li key={c.id} className="px-5 py-4 md:px-8">
                            <p lang="de" className="font-semibold break-words">
                                {c.prompt}
                            </p>
                            <dl className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-label">
                                <dt className="text-ink-2">{t('soTay.banTraLoi')}</dt>
                                <dd lang="de" className="break-words text-danger">
                                    {c.last_answer ?? '—'}
                                </dd>
                                <dt className="text-ink-2">{t('soTay.dapAnDung')}</dt>
                                <dd lang="de" className="font-semibold break-words">
                                    {c.answer ?? '—'}
                                </dd>
                            </dl>
                            {c.explanation && (
                                <GiaiThichViet viet={c.vi?.includes('explanation') ?? false} className="mt-2 text-ink-2">
                                    {c.explanation}
                                </GiaiThichViet>
                            )}
                            {c.mt && <p className="mt-1 text-label text-ink-2">{t('chung.dichMay')}</p>}
                            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-label text-ink-2">
                                <span className="tabular-nums">{t('soTay.saiNLan', { n: c.wrong_count })}</span>
                                <Link to={`/bai-tap/lam${truyVan({ bo: c.set.slug })}`} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                                    {c.set.title}
                                </Link>
                                {c.lesson && (
                                    <Link to={`/ngu-phap/${c.lesson.slug}`} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                                        {t('soTay.xemBaiNguPhap')}
                                    </Link>
                                )}
                                {!khach && (
                                    <button
                                        type="button"
                                        onClick={() => void dat(c, true)}
                                        className="ml-auto inline-flex min-h-11 items-center rounded-md border border-line-strong px-3 font-semibold text-ink transition-colors duration-200 hover:bg-sunken"
                                    >
                                        {t('soTay.daHieu')}
                                    </button>
                                )}
                            </p>
                        </li>
                    ))}
                </ul>
            )}

            {meta && meta.pages > 1 && (
                <nav aria-label={t('chuDe.phanTrang')} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 md:px-8">
                    {meta.page > 1 ? (
                        <Link to={doiTrang(meta.page - 1)} className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline">
                            <ChevronLeft size={18} aria-hidden="true" />
                            {t('chuDe.trangTruoc')}
                        </Link>
                    ) : (
                        <span />
                    )}
                    <span className="text-label text-ink-2 tabular-nums">{t('chuDe.trang', { trang: so(meta.page), tong: so(meta.pages) })}</span>
                    {meta.page < meta.pages ? (
                        <Link to={doiTrang(meta.page + 1)} className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline">
                            {t('chuDe.trangSau')}
                            <ChevronRight size={18} aria-hidden="true" />
                        </Link>
                    ) : (
                        <span />
                    )}
                </nav>
            )}
        </section>
    );
}
