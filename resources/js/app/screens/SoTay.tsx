import { Headphones, Layers, NotebookPen, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { DayLoc, LOP_O_LOC } from '../components/DayLoc';
import { PhanTrang } from '../components/PhanTrang';
import { LoiTai } from '../components/TaiNoiDung';
import { DongThe, NutSaoThe, XuongDongThe } from '../components/theTu/DongThe';
import { DauThuVien } from '../components/thuVien/DauThuVien';
import { OTim } from '../components/thuVien/OTim';
import { KHUNG_THU_VIEN } from '../components/thuVien/TrangThuVien';
import { api } from '../lib/api';
import { useDuongNay } from '../lib/duongVe';
import { truyVan, type DemSoTay, type PhanTrang as MetaTrang, type SoTay as SoTayApi, type TheSoTay } from '../lib/noiDung';
import { suaHoacCho } from '../lib/ghiSau';
import { rung } from '../lib/rung';
import { quenDaTai, useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { so, t, type Khoa } from '../i18n';
import { useTaiKhoan } from '../state/taiKhoan';
import { CauSai } from './soTay/CauSai';

type Loc = '' | 'sao' | 'ghi-chu' | 'tam-ngung' | 'cau-sai';
const LOC: { id: Loc; khoa: Khoa; dem: keyof DemSoTay }[] = [
    { id: '', khoa: 'soTay.tatCa', dem: 'all' },
    { id: 'sao', khoa: 'soTay.coSao', dem: 'starred' },
    { id: 'ghi-chu', khoa: 'soTay.coGhiChu', dem: 'noted' },
    { id: 'tam-ngung', khoa: 'soTay.tamNgung', dem: 'suspended' },
    { id: 'cau-sai', khoa: 'soTay.cauSai', dem: 'mistakes' },
];

/** Ngừng gõ chừng này thì tìm. */
const CHO_TIM_MS = 300;

/** Sổ tay: thẻ có sao và thẻ có ghi chú riêng của người đang đăng nhập; sửa gần nhất trước, 20 thẻ mỗi trang. */
export function SoTay() {
    useTitle(t('khung.soTay'));
    const [params, setParams] = useSearchParams();
    const loc = (['sao', 'ghi-chu', 'tam-ngung', 'cau-sai'].includes(params.get('loc') ?? '') ? params.get('loc') : '') as Loc;
    const cauSai = loc === 'cau-sai';
    const tamNgung = loc === 'tam-ngung';
    const { toi } = useTaiKhoan();
    const khach = toi?.guest === true;
    const tu = useDuongNay();
    const [baoHocLai, setBaoHocLai] = useState<string | null>(null);
    const tim = params.get('tim') ?? '';
    const trangHoi = Number(params.get('trang') ?? '1');
    const trang = Number.isInteger(trangHoi) && trangHoi > 1 ? trangHoi : 1;
    const [chu, setChu] = useState(tim);

    const { duLieu, loi, taiLai, dangTai, sua } = useApi<{ data: TheSoTay[]; meta: MetaTrang & { counts: DemSoTay } }>(
        // Mục Câu sai tự tải danh sách của nó; ở đây chỉ cần số đếm của các mục
        cauSai ? '/so-tay' : `/so-tay${truyVan({ loc, tim: tim.trim(), trang: trang > 1 ? trang : null })}`,
    );

    useEffect(() => {
        if (chu.trim() === tim.trim()) return;
        const hen = window.setTimeout(() => setParams(new URLSearchParams(truyVan({ loc, tim: chu.trim() }).slice(1)), { replace: true }), CHO_TIM_MS);
        return () => window.clearTimeout(hen);
        // chỉ chạy lại khi chữ gõ đổi
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chu]);

    const boSao = async (the: TheSoTay) => {
        const sao = !the.bookmark.starred;
        rung(sao ? 'dung' : 'cham');
        let kq: { data: SoTayApi } | 'cho' | null = null;
        try {
            kq = await suaHoacCho<{ data: SoTayApi }>(`/the/${the.id}/so-tay`, { starred: sao });
        } finally {
            if (kq === 'cho') {
                // Mất mạng: giữ sao vừa bấm trên danh sách đang hiện; có mạng thì hàng ghi sau gửi
                sua((cu) => ({ ...cu, data: cu.data.map((x) => (x.id === the.id ? { ...x, bookmark: { ...x.bookmark, starred: sao } } : x)) }));
            } else {
                quenDaTai();
                taiLai();
            }
        }
    };

    const hocLai = async (the: TheSoTay) => {
        try {
            await api.sua(`/the/${the.id}/tam-ngung`, { suspended: false });
            setBaoHocLai(t('soTay.daHocLai', { tu: the.front }));
        } finally {
            quenDaTai();
            taiLai();
        }
    };

    const ds = duLieu?.data;
    const meta = duLieu?.meta;
    const duong = (doi: { loc?: Loc; trang?: number }) => ({ search: truyVan({ loc: doi.loc ?? loc, tim: tim.trim(), trang: (doi.trang ?? 1) > 1 ? doi.trang : null }) });
    const coGi = !!meta && (meta.counts.all > 0 || meta.counts.suspended > 0 || meta.counts.mistakes > 0);
    // Mục không có gì thì không bày ra; mục đang mở thì luôn còn để biết mình đang ở đâu
    const cacLoc = LOC.filter((l) => l.id === '' || l.id === loc || (meta?.counts[l.dem] ?? 0) > 0);

    return (
        <div className={KHUNG_THU_VIEN}>
            <DauThuVien ten={t('khung.soTay')} ve="/tra-tu" tenVe={t('khung.traTu')}>
                {coGi && !cauSai && <OTim nhan={t('soTay.timTrong')} value={chu} onChange={setChu} className="hidden w-72 min-[56rem]:block" />}
            </DauThuVien>
            {coGi && !cauSai && <OTim nhan={t('soTay.timTrong')} value={chu} onChange={setChu} className="mt-2 min-[56rem]:hidden" />}
            {coGi && cacLoc.length > 1 && (
                <nav aria-label={t('soTay.loc')} className="mt-3">
                    <DayLoc className="-mx-5 px-5 md:mx-0 md:px-0">
                        {cacLoc.map((l) => (
                            <Link key={l.id} to={duong({ loc: l.id })} aria-current={l.id === loc ? 'page' : undefined} className={`${LOP_O_LOC(l.id === loc)} tabular-nums`}>
                                {t(l.khoa, { n: so(meta.counts[l.dem]) })}
                            </Link>
                        ))}
                    </DayLoc>
                </nav>
            )}

            {cauSai ? (
                <CauSai trang={trang} khach={khach} doiTrang={(n) => `/so-tay${truyVan({ loc: 'cau-sai', trang: n > 1 ? n : null })}`} daDoi={taiLai} />
            ) : (
                <>
                    {tamNgung && (
                        <p role="status" className="mt-2 text-label empty:hidden">
                            {baoHocLai}
                        </p>
                    )}
                    <section aria-label={t('soTay.danhSach')} aria-busy={dangTai} className="mt-3">
                        {!ds || !meta ? (
                            loi ? (
                                <LoiTai loi={loi} taiLai={taiLai} />
                            ) : (
                                <XuongDongThe />
                            )
                        ) : ds.length === 0 ? (
                            <SoTayTrong chu={tamNgung ? (tim.trim() ? t('soTay.khongKhop') : t('soTay.chuaTamNgung')) : meta.counts.all === 0 ? t('soTay.trong') : t('soTay.khongKhop')} moi={meta.counts.all === 0 && !tamNgung} />
                        ) : (
                            <ul className={`grid gap-1.5 transition-opacity duration-200 md:grid-cols-2 xl:grid-cols-3 ${dangTai ? 'opacity-60' : ''}`}>
                                {ds.map((the) => (
                                    <DongThe
                                        key={the.id}
                                        the={the}
                                        sau={
                                            // Mục Tạm ngưng: việc cần làm là học lại, sao nằm ở các mục khác
                                            tamNgung && !khach ? (
                                                <button
                                                    type="button"
                                                    onClick={() => void hocLai(the)}
                                                    aria-describedby={`the-${the.id}`}
                                                    className="relative z-[1] mr-1.5 min-h-11 shrink-0 rounded-md bg-nhan px-3.5 text-label font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                                                >
                                                    {t('soTay.hocLai')}
                                                </button>
                                            ) : (
                                                <NutSaoThe
                                                    bat={the.bookmark.starred}
                                                    nhan={the.bookmark.starred ? t('soTay.boSao', { tu: the.front }) : t('soTay.danhSao', { tu: the.front })}
                                                    onBam={() => void boSao(the)}
                                                />
                                            )
                                        }
                                    >
                                        {the.bookmark.note && (
                                            <p className="mt-1.5 flex w-fit items-start gap-1.5 rounded-[8px] bg-gp-nho-nen px-2 py-1 text-label">
                                                <NotebookPen size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                                                <span className="min-w-0 break-words whitespace-pre-line">
                                                    <span className="sr-only">{t('soTay.ghiChuRieng')} </span>
                                                    {the.bookmark.note}
                                                </span>
                                            </p>
                                        )}
                                    </DongThe>
                                ))}
                            </ul>
                        )}
                    </section>
                    {meta && <PhanTrang trang={meta.page} tong={meta.pages} den={(n) => duong({ trang: n })} className="mt-4" />}
                </>
            )}

            <ul className="mt-7 grid gap-2 border-t border-line pt-5 sm:grid-cols-2">
                {[
                    { to: '/bo-the', Hinh: Layers, ten: t('soTay.boThe') },
                    { to: '/nghe', Hinh: Headphones, ten: t('soTay.nghe') },
                ].map((x) => (
                    <li key={x.to}>
                        <Link to={x.to} state={{ tu }} className="flex min-h-14 items-center gap-3 rounded-md border border-line bg-sheet px-3 leading-tight font-bold transition-colors duration-200 hover:border-line-strong">
                            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-tim-tint">
                                <x.Hinh size={20} aria-hidden="true" />
                            </span>
                            {x.ten}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** Chưa có thẻ nào: ngôi sao, một câu chỉ cách thêm, hai nơi để tìm từ. Tìm không ra thì chỉ có câu báo. */
function SoTayTrong({ chu, moi }: { chu: string; moi: boolean }) {
    if (!moi) return <p className="py-4 text-ink-2">{chu}</p>;
    const nut = 'inline-flex min-h-12 items-center justify-center rounded-md px-5 font-bold transition-colors duration-200';
    return (
        <div className="grid justify-items-center rounded-lg border border-line bg-sheet px-6 py-10 text-center">
            <span aria-hidden="true" className="grid size-16 place-items-center rounded-lg bg-tim-tint">
                <Star size={32} className="fill-nhan text-pen" />
            </span>
            <p className="mt-4 max-w-[32ch]">{chu}</p>
            <p className="mt-5 flex flex-wrap justify-center gap-2">
                <Link to="/chu-de" className={`${nut} bg-nhan text-on-nhan hover:bg-nhan-strong`}>
                    {t('khung.chuDe')}
                </Link>
                <Link to="/tra-tu" className={`${nut} border-[1.5px] border-line-strong hover:bg-sunken`}>
                    {t('khung.traTu')}
                </Link>
            </p>
        </div>
    );
}
