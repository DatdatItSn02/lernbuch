import { BookOpen, Check, ListChecks, RefreshCcw, X, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { GiaiThichViet } from '../../components/ChiCoTiengViet';
import { PhanTrang } from '../../components/PhanTrang';
import { LoiTai } from '../../components/TaiNoiDung';
import { KhungXuong, Xuong } from '../../components/KhungXuong';
import { api } from '../../lib/api';
import { kemVe, useDuongNay } from '../../lib/duongVe';
import { truyVan, type CauSai as Cau } from '../../lib/noiDung';
import { rung } from '../../lib/rung';
import { quenDaTai, useApi } from '../../lib/useApi';
import { t } from '../../i18n';

type Trang = { data: Cau[]; meta: { page: number; pages: number; total: number } };

/**
 * Mục "Câu sai" của sổ tay (G3 tuần 5; bày lại ở đợt 27i): mỗi câu bài tập từng sai mà chưa thuộc là một ô có câu trả lời của mình và
 * đáp án, mới sai trước. "Đã hiểu" bỏ câu khỏi sổ (sai lại thì câu quay về), ô đổi thành một dòng có Hoàn tác ngay tại chỗ.
 * Khách xem thử không có nút "Đã hiểu" (tài khoản dùng chung).
 */
export function CauSai({ trang, khach, doiTrang, daDoi }: { trang: number; khach: boolean; doiTrang: (n: number) => string; daDoi: () => void }) {
    const { duLieu, loi, taiLai, dangTai } = useApi<Trang>(`/so-tay/cau-sai${truyVan({ trang: trang > 1 ? trang : null })}`);
    const [daBo, setDaBo] = useState<number[]>([]);
    const noiNay = useDuongNay();
    const ds = duLieu?.data;
    const meta = duLieu?.meta;

    const dat = async (id: number, daHieu: boolean) => {
        await api.sua(`/bai-tap/cau/${id}/da-hieu`, { dismissed: daHieu });
        setDaBo((x) => (daHieu ? [...x, id] : x.filter((y) => y !== id)));
        quenDaTai();
        daDoi();
    };

    return (
        <section aria-label={t('soTay.danhSachCauSai')} aria-busy={dangTai} className="mt-3">
            {!ds || !meta ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} />
                ) : (
                    <KhungXuong>
                        <div className="grid gap-2 md:grid-cols-2">
                            {[0, 1, 2, 3].map((i) => (
                                <Xuong key={i} className="h-44" />
                            ))}
                        </div>
                    </KhungXuong>
                )
            ) : ds.length === 0 ? (
                <p className="py-4 text-ink-2">{t('soTay.chuaCauSai')}</p>
            ) : (
                <>
                    <Link
                        to={kemVe(`/bai-tap/lam${truyVan({ on: 1, n: 15 })}`, noiNay)}
                        state={{ tu: noiNay }}
                        className="mb-3 flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong md:inline-flex"
                    >
                        <RefreshCcw size={20} aria-hidden="true" />
                        {t('soTay.onCauSai')}
                    </Link>
                    <ul className="grid gap-2 md:grid-cols-2 md:gap-2.5">
                        {ds.map((c) => (
                            <MotCau key={c.id} cau={c} khach={khach} daBo={daBo.includes(c.id)} dat={(x) => dat(c.id, x)} noiNay={noiNay} />
                        ))}
                    </ul>
                </>
            )}
            {meta && <PhanTrang trang={meta.page} tong={meta.pages} den={doiTrang} className="mt-4" />}
        </section>
    );
}

function MotCau({ cau: c, khach, daBo, dat, noiNay }: { cau: Cau; khach: boolean; daBo: boolean; dat: (daHieu: boolean) => Promise<void>; noiNay: string }) {
    const id = useId();
    const [loi, setLoi] = useState(false);
    const [dang, setDang] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    const vuaDoi = useRef(false);
    // Bấm xong thì nút cũ biến mất: đưa tiêu điểm sang nút thay chỗ nó (Hoàn tác, hay Đã hiểu)
    useEffect(() => {
        if (vuaDoi.current) nut.current?.focus({ preventScroll: true });
        vuaDoi.current = false;
    }, [daBo]);

    const bam = async (daHieu: boolean) => {
        setDang(true);
        setLoi(false);
        vuaDoi.current = true;
        try {
            await dat(daHieu);
            rung('chon');
        } catch {
            vuaDoi.current = false;
            setLoi(true);
        } finally {
            setDang(false);
        }
    };
    const baoLoi = loi && (
        <p role="alert" className="mt-1 w-full text-label font-semibold text-danger-ink">
            {t('loi.chung')}
        </p>
    );

    if (daBo) {
        return (
            <li className="lb-doi flex min-h-14 flex-wrap items-center justify-between gap-x-3 rounded-md border border-dashed border-line-strong py-1 pr-1.5 pl-4">
                <p id={`${id}-bo`} className="text-label">
                    {t('soTay.daBoCau')}
                </p>
                <button ref={nut} type="button" disabled={dang} onClick={() => void bam(false)} aria-describedby={`${id}-bo`} className="min-h-11 rounded-md px-3 font-bold underline underline-offset-2 hover:bg-sunken disabled:opacity-60">
                    {t('soTay.hoanTac')}
                </button>
                {baoLoi}
            </li>
        );
    }
    return (
        <li className="flex flex-col rounded-md border border-line bg-sheet p-4 pb-2">
            <p id={`${id}-de`} lang="de" className="leading-snug font-bold break-words">
                {c.prompt}
            </p>
            <dl className="mt-2.5 grid gap-1.5">
                <TraLoi Hinh={X} nhan={t('soTay.banTraLoi')} chu={c.last_answer} mau="bg-danger-tint text-danger-ink">
                    {c.wrong_count > 1 && (
                        <dd title={t('soTay.saiNLan', { n: c.wrong_count })} className="ml-auto shrink-0 pl-2 font-bold tabular-nums">
                            <span aria-hidden="true">×{c.wrong_count}</span>
                            <span className="sr-only">{t('soTay.saiNLan', { n: c.wrong_count })}</span>
                        </dd>
                    )}
                </TraLoi>
                <TraLoi Hinh={Check} nhan={t('soTay.dapAnDung')} chu={c.answer} mau="bg-gp-meo-nen text-success-ink" />
            </dl>
            {c.explanation && (
                <GiaiThichViet viet={c.vi?.includes('explanation') ?? false} className="mt-2.5">
                    {c.explanation}
                </GiaiThichViet>
            )}
            {c.mt && <p className="mt-1 text-label text-ink-2">{t('chung.dichMay')}</p>}
            <div className="mt-auto flex flex-wrap items-center pt-2">
                {c.lesson && (
                    <Lien to={`/ngu-phap/${c.lesson.slug}`} tu={noiNay} Hinh={BookOpen} nhan={t('soTay.xemBaiNguPhap')}>
                        {t('soTay.nguPhapNgan')}
                    </Lien>
                )}
                <Lien to={kemVe(`/bai-tap/lam${truyVan({ bo: c.set.slug })}`, noiNay)} tu={noiNay} Hinh={ListChecks} nhan={t('soTay.lamLaiBoNhan', { ten: c.set.title })}>
                    {t('soTay.lamLaiBo')}
                </Lien>
                {!khach && (
                    <button
                        ref={nut}
                        type="button"
                        disabled={dang}
                        onClick={() => void bam(true)}
                        aria-describedby={`${id}-de`}
                        className="ml-auto inline-flex min-h-11 items-center rounded-md border-[1.5px] border-line-strong px-3.5 font-bold transition-colors duration-200 hover:bg-sunken disabled:opacity-60"
                    >
                        {t('soTay.daHieu')}
                    </button>
                )}
                {baoLoi}
            </div>
        </li>
    );
}

/** Một câu trả lời: dấu và nền màu nói đúng hay sai, nhãn chữ chỉ dành cho trình đọc màn hình. */
function TraLoi({ Hinh, nhan, chu, mau, children }: { Hinh: LucideIcon; nhan: string; chu: string | null; mau: string; children?: ReactNode }) {
    return (
        <div className={`flex items-start gap-2 rounded-[8px] px-2.5 py-1.5 ${mau}`}>
            <dt className="mt-[0.2em] shrink-0">
                <Hinh size={18} strokeWidth={2.75} aria-hidden="true" />
                <span className="sr-only">{nhan}</span>
            </dt>
            <dd lang="de" className="min-w-0 font-semibold break-words">
                {chu || '—'}
            </dd>
            {children}
        </div>
    );
}

function Lien({ to, tu, Hinh, nhan, children }: { to: string; tu: string; Hinh: LucideIcon; nhan: string; children: string }) {
    return (
        <Link
            to={to}
            state={{ tu }}
            aria-label={nhan}
            title={nhan}
            className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-label font-semibold whitespace-nowrap transition-colors duration-200 not-first:ml-0 hover:bg-sunken"
        >
            <Hinh size={18} aria-hidden="true" className="shrink-0 text-ink-2 max-[24rem]:hidden" />
            {children}
        </Link>
    );
}
