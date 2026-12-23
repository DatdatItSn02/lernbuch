import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { DongDang, TuDuc } from '../components/Article';
import { FormTheRieng, SuaTheRieng } from '../components/FormTheRieng';
import { Sheet } from '../components/Shell';
import { AnhNho } from '../components/AnhTu';
import { TaiVeMay } from '../components/TaiVeMay';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { LoiApi } from '../lib/api';
import { apiBo, GIOI_HAN, slugBo, type BoChiTiet } from '../lib/boThe';
import { nghiaChinh } from '../lib/luyen';
import { useCoMang } from '../lib/mang';
import type { TheTomTat } from '../lib/noiDung';
import { truyVan } from '../lib/noiDung';
import { xoaChuDeTai } from '../lib/offline';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { useStore } from '../state/store';
import { so, t } from '../i18n';
import { KhongThay } from './KhongThay';
import { LinkThe } from '../components/LinkThe';
import { HocChuDe } from '../components/chuDe/NutHoc';
import { laGiaoDienL } from '../lib/giaoDien';

const NUT_VIEN =
    'inline-flex min-h-11 items-center rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const NUT_CHINH =
    'inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';

export function BoTheChiTiet() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongBo />;
    return <TrangBo key={id} id={Number(id)} />;
}

function KhongBo() {
    return <KhongThay back={{ to: '/bo-the', label: t('boThe.tieuDe') }} />;
}

/** Hỏi lại trước khi xoá: ngay trong trang, không dùng hộp thoại của trình duyệt. */
type Hoi = { kieu: 'xoa-bo' } | { kieu: 'bo-the'; the: TheTomTat };

function TrangBo({ id }: { id: number }) {
    const [params] = useSearchParams();
    const trangHoi = Number(params.get('trang') ?? '1');
    const trang = Number.isInteger(trangHoi) && trangHoi > 1 ? trangHoi : 1;
    const { duLieu, loi, taiLai } = useApi<BoChiTiet>(`/bo-cua-toi/${id}${truyVan({ trang: trang > 1 ? trang : null })}`);
    const navigate = useNavigate();
    const coMang = useCoMang();
    const { settings } = useStore();
    const [hoi, setHoi] = useState<Hoi | null>(null);
    const [bao, setBao] = useState<string | null>(null);
    const [loiGhi, setLoiGhi] = useState<string | null>(null);
    const [dangSua, setDangSua] = useState<number | null>(null);
    const [doiTen, setDoiTen] = useState(false);
    const [dang, setDang] = useState(false);
    useTitle(duLieu?.data.deck.name ?? t('boThe.tieuDe'));

    if (loi?.trangThai === 404) return <KhongBo />;
    if (!duLieu) {
        return <Sheet className="px-5 md:px-8">{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}</Sheet>;
    }
    const { deck, progress, cards } = duLieu.data;
    const meta = duLieu.meta;

    const lam = async (viec: () => Promise<void>) => {
        setDang(true);
        setLoiGhi(null);
        try {
            await viec();
        } catch (e) {
            setLoiGhi(e instanceof LoiApi && e.message ? e.message : t('theTu.luuLoi'));
        } finally {
            setDang(false);
        }
    };

    const boThe = (the: TheTomTat) =>
        lam(async () => {
            await apiBo.boThe(id, the.id);
            setHoi(null);
            setBao(t('boThe.daBo', { bo: deck.name }));
            taiLai();
        });
    const xoaBo = () =>
        lam(async () => {
            await apiBo.xoa(id);
            await xoaChuDeTai(slugBo(id)).catch(() => {});
            navigate('/bo-the');
        });

    return (
        <Sheet>
            <div className="px-5 pt-6 pb-4 md:px-8">
                <Link to="/bo-the" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('boThe.tieuDe')}
                </Link>
                {doiTen ? (
                    <DoiTen
                        id={id}
                        ten={deck.name}
                        moTa={deck.description ?? ''}
                        xong={() => {
                            setDoiTen(false);
                            taiLai();
                        }}
                    />
                ) : (
                    <>
                        <h1 className="text-headline font-bold break-words">{deck.name}</h1>
                        {deck.description && <p className="break-words text-ink-2">{deck.description}</p>}
                    </>
                )}
                <p className="mt-2 text-label font-semibold tabular-nums">{t('boThe.soThe', { n: so(deck.count) })}</p>
                {deck.count > 0 ? (
                    <>
                        <HocChuDe slug={slugBo(id)} tienDo={progress} het={t('boThe.daHocHet')} />
                        <TaiVeMay slug={slugBo(id)} bo="vocab" soThe={deck.count} />
                    </>
                ) : (
                    <p className="mt-4 text-ink-2">{t('boThe.boTrong')}</p>
                )}
                <p role="status" className="mt-2 text-label">
                    {bao}
                </p>
                {loiGhi && (
                    <p role="alert" className="mt-2 text-label text-danger-ink">
                        {loiGhi}
                    </p>
                )}
                {!coMang && <p className="mt-2 text-label text-ink-2">{t('boThe.canMang')}</p>}
            </div>

            {cards.length > 0 && (
                <section aria-label={t('boThe.tieuDe')} className="border-t border-line">
                    <ul className="divide-y divide-line">
                        {cards.map((the) => (
                            <li key={the.id} className="px-5 py-3 md:px-8">
                                {dangSua === the.id ? (
                                    <SuaTheRieng
                                        theId={the.id}
                                        huy={() => setDangSua(null)}
                                        xong={() => {
                                            setDangSua(null);
                                            taiLai();
                                        }}
                                    />
                                ) : (
                                    <div className="flex items-start gap-3">
                                        <div className="min-w-0 flex-1">
                                            <LinkThe id={the.id} className="font-bold break-words underline-offset-2 hover:underline">
                                                <TuDuc the={the} />
                                            </LinkThe>
                                            <span className="ml-2 text-label text-ink-2">
                                                <DongDang the={the} />
                                            </span>
                                            {the.own && <span className="ml-2 text-label font-semibold text-ink-2">{t('boThe.theTuViet')}</span>}
                                            {the.ai && <span className="ml-2 text-label font-semibold text-ink-2">{t('nghe.rutTuNhan')}</span>}
                                            <span className="block break-words">{nghiaChinh(the, settings.langs)}</span>
                                            {hoi?.kieu === 'bo-the' && hoi.the.id === the.id && (
                                                <div
                                                    role="group"
                                                    aria-label={t('boThe.boKhoiBo', { tu: the.front })}
                                                    className="mt-2 flex flex-wrap items-center gap-2"
                                                >
                                                    <p className="w-full text-label">{t('boThe.xoaTheHoi')}</p>
                                                    <button type="button" disabled={dang} onClick={() => void boThe(the)} className={NUT_CHINH}>
                                                        {t('boThe.xoaLuon')}
                                                    </button>
                                                    <button type="button" onClick={() => setHoi(null)} className={NUT_VIEN}>
                                                        {t('boThe.huy')}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                        <AnhNho the={the} className="mt-0.5" />
                                        {the.own && (
                                            <button type="button" disabled={!coMang} onClick={() => setDangSua(the.id)} className={`${NUT_VIEN} shrink-0 px-3`}>
                                                {t('boThe.suaThe')}
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            disabled={!coMang || dang}
                                            aria-label={t('boThe.boKhoiBo', { tu: the.front })}
                                            // Thẻ tự viết chỉ nằm trong bộ này thì bị xoá hẳn: hỏi lại trước
                                            onClick={() => (the.own ? setHoi({ kieu: 'bo-the', the }) : void boThe(the))}
                                            className="flex size-11 shrink-0 items-center justify-center rounded-md border border-line text-ink-2 transition-colors duration-200 hover:bg-sunken disabled:opacity-60"
                                        >
                                            <X size={20} aria-hidden="true" />
                                        </button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                </section>
            )}

            {meta.pages > 1 && (
                <nav aria-label={t('chuDe.phanTrang')} className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 md:px-8">
                    {meta.page > 1 ? (
                        <Link
                            to={{ search: truyVan({ trang: meta.page - 1 > 1 ? meta.page - 1 : null }) }}
                            className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline"
                        >
                            <ChevronLeft size={18} aria-hidden="true" />
                            {t('chuDe.trangTruoc')}
                        </Link>
                    ) : (
                        <span />
                    )}
                    <span className="text-label text-ink-2 tabular-nums">{t('chuDe.trang', { trang: meta.page, tong: meta.pages })}</span>
                    {meta.page < meta.pages ? (
                        <Link
                            to={{ search: truyVan({ trang: meta.page + 1 }) }}
                            className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline"
                        >
                            {t('chuDe.trangSau')}
                            <ChevronRight size={18} aria-hidden="true" />
                        </Link>
                    ) : (
                        <span />
                    )}
                </nav>
            )}

            <div className="border-t border-line px-5 py-5 md:px-8">
                {/* Giao diện L, đợt 5b: form viết thẻ nằm sau một nút */}
                <VietTheMoi
                    luu={async (o) => {
                        await apiBo.vietThe(id, o);
                        setBao(null);
                        taiLai();
                    }}
                />
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-5 md:px-8">
                {hoi?.kieu === 'xoa-bo' ? (
                    <div role="group" aria-label={t('boThe.xoaBo')} className="flex flex-wrap items-center gap-2">
                        <p className="w-full">{t('boThe.xoaBoHoi', { bo: deck.name })}</p>
                        <button type="button" disabled={dang} onClick={() => void xoaBo()} className={NUT_CHINH}>
                            {t('boThe.xoaLuon')}
                        </button>
                        <button type="button" onClick={() => setHoi(null)} className={NUT_VIEN}>
                            {t('boThe.huy')}
                        </button>
                    </div>
                ) : (
                    <>
                        <button type="button" disabled={!coMang} onClick={() => setDoiTen(true)} className={NUT_VIEN}>
                            {t('boThe.doiTen')}
                        </button>
                        <button type="button" disabled={!coMang} onClick={() => setHoi({ kieu: 'xoa-bo' })} className={NUT_VIEN}>
                            {t('boThe.xoaBo')}
                        </button>
                    </>
                )}
            </div>
        </Sheet>
    );
}

/** Form viết thẻ mới của bộ; ở giao diện L nằm sau nút "Viết thẻ mới", mở thì tiêu điểm vào ô đầu tiên, lưu xong vẫn mở. */
function VietTheMoi({ luu }: { luu: Parameters<typeof FormTheRieng>[0]['luu'] }) {
    const l = laGiaoDienL();
    const [mo, setMo] = useState(false);
    const vung = useId();
    const khung = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (mo) khung.current?.querySelector<HTMLElement>('input, textarea, select')?.focus();
    }, [mo]);

    if (!l) return <FormTheRieng tieuDe={t('boThe.vietThe')} luu={luu} />;
    return (
        <>
            <button type="button" aria-expanded={mo} aria-controls={vung} onClick={() => setMo((x) => !x)} className={NUT_VIEN}>
                {t('boThe.vietThe')}
            </button>
            <div id={vung} ref={khung} hidden={!mo} className="mt-4">
                {mo && <FormTheRieng tieuDe={t('boThe.vietThe')} luu={luu} />}
            </div>
        </>
    );
}

function DoiTen({ id, ten, moTa, xong }: { id: number; ten: string; moTa: string; xong: () => void }) {
    const ma = useId();
    const [o, setO] = useState({ ten, moTa });
    const [loi, setLoi] = useState<LoiApi | null>(null);
    const gui = async (e: FormEvent) => {
        e.preventDefault();
        try {
            await apiBo.sua(id, { name: o.ten, description: o.moTa.trim() || null });
            xong();
        } catch (x) {
            setLoi(x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang'));
        }
    };
    const loiTen = loi?.loiCua('name') ?? (loi && !loi.loiCua('description') ? loi.message : undefined);
    return (
        <form onSubmit={(e) => void gui(e)} className="mt-2 flex max-w-xl flex-col gap-3">
            <div>
                <label htmlFor={`${ma}-ten`} className="block text-label font-semibold">
                    {t('boThe.tenBo')}
                </label>
                <input
                    id={`${ma}-ten`}
                    value={o.ten}
                    maxLength={GIOI_HAN.ten}
                    required
                    onChange={(e) => setO({ ...o, ten: e.target.value })}
                    aria-invalid={loiTen ? true : undefined}
                    aria-describedby={loiTen ? `${ma}-loi` : undefined}
                    className="mt-1 min-h-11 w-full rounded-md border border-line-strong bg-paper px-3"
                />
                {loiTen && (
                    <p id={`${ma}-loi`} className="mt-1 text-label text-danger-ink">
                        {loiTen}
                    </p>
                )}
            </div>
            <div>
                <label htmlFor={`${ma}-mo-ta`} className="block text-label font-semibold">
                    {t('boThe.moTaBo')}
                </label>
                <input
                    id={`${ma}-mo-ta`}
                    value={o.moTa}
                    maxLength={GIOI_HAN.moTa}
                    onChange={(e) => setO({ ...o, moTa: e.target.value })}
                    className="mt-1 min-h-11 w-full rounded-md border border-line-strong bg-paper px-3"
                />
            </div>
            <p className="flex gap-2">
                <button type="submit" className={NUT_CHINH}>
                    {t('boThe.luu')}
                </button>
                <button type="button" onClick={xong} className={NUT_VIEN}>
                    {t('boThe.huy')}
                </button>
            </p>
        </form>
    );
}
