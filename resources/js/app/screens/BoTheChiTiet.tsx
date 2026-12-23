import { Ellipsis, PencilLine, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { NutHoc, NutHocDinh } from '../components/chuDe/NutHoc';
import { ThanhThuoc } from '../components/chuDe/ThanhThuoc';
import { DongPhieu } from '../components/DongPhieu';
import { FormTheRieng, SuaTheRieng } from '../components/FormTheRieng';
import { KhungXuong, Xuong } from '../components/KhungXuong';
import { NutVe } from '../components/NutVe';
import { PhanTrang } from '../components/PhanTrang';
import { Phieu, useDongPhieu } from '../components/Phieu';
import { TaiVeMay, NUT_ICON } from '../components/TaiVeMay';
import { LoiTai } from '../components/TaiNoiDung';
import { DongThe, NUT_CUOI_DONG, XuongDongThe } from '../components/theTu/DongThe';
import { KHUNG_THU_VIEN } from '../components/thuVien/TrangThuVien';
import { LoiApi } from '../lib/api';
import { apiBo, GIOI_HAN, slugBo, type Bo, type BoChiTiet } from '../lib/boThe';
import { useCoMang } from '../lib/mang';
import type { TheTomTat } from '../lib/noiDung';
import { truyVan } from '../lib/noiDung';
import { xoaChuDeTai } from '../lib/offline';
import { rung } from '../lib/rung';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { so, t } from '../i18n';
import { KhongThay } from './KhongThay';

const NUT = 'inline-flex min-h-11 items-center justify-center rounded-md px-4 font-bold transition-colors duration-200 disabled:opacity-60';
const NUT_VIEN = `${NUT} border-[1.5px] border-line-strong hover:bg-sunken`;
const NUT_CHINH = `${NUT} bg-nhan text-on-nhan hover:bg-nhan-strong`;
const NUT_XOA = `${NUT} border-[1.5px] border-danger text-danger-ink hover:bg-danger-tint`;

export function BoTheChiTiet() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongBo />;
    return <TrangBo key={id} id={Number(id)} />;
}

function KhongBo() {
    return <KhongThay back={{ to: '/bo-the', label: t('boThe.tieuDe') }} />;
}

/** Phiếu đang mở: viết thẻ mới, các việc của bộ (nút ba chấm), hay sửa một thẻ tự viết. */
type Mo = { kieu: 'viet' } | { kieu: 'viec' } | { kieu: 'sua'; the: number };

/**
 * Trang một bộ thẻ (G5 tuần 1; bày lại ở đợt 27i) cùng dáng với trang một chủ đề: tên, thanh ba màu, nút học, rồi các thẻ. Viết thẻ,
 * sửa thẻ, đổi tên và xoá bộ đều nằm trong phiếu; bỏ thẻ tự viết thì hỏi lại ngay ở dòng của thẻ vì thẻ mất hẳn.
 */
function TrangBo({ id }: { id: number }) {
    const [params] = useSearchParams();
    const trangHoi = Number(params.get('trang') ?? '1');
    const trang = Number.isInteger(trangHoi) && trangHoi > 1 ? trangHoi : 1;
    const { duLieu, loi, taiLai } = useApi<BoChiTiet>(`/bo-cua-toi/${id}${truyVan({ trang: trang > 1 ? trang : null })}`);
    const navigate = useNavigate();
    const coMang = useCoMang();
    const [mo, setMo] = useState<Mo | null>(null);
    const [hoi, setHoi] = useState<number | null>(null);
    const [bao, setBao] = useState<string | null>(null);
    const [loiGhi, setLoiGhi] = useState<string | null>(null);
    const [dang, setDang] = useState(false);
    const nutHoc = useRef<HTMLDivElement>(null);
    // Phiếu đóng thì tiêu điểm về đúng nút đã mở nó
    const nutMo = useRef<HTMLElement | null>(null);
    useTitle(duLieu?.data.deck.name ?? t('boThe.tieuDe'));

    if (loi?.trangThai === 404) return <KhongBo />;
    if (!duLieu) {
        return (
            <div className={KHUNG_THU_VIEN}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} />
                ) : (
                    <>
                        <KhungXuong>
                            <Xuong className="mt-3 h-5 w-28" />
                            <Xuong className="mt-4 h-8 w-56" />
                            <Xuong className="mt-6 mb-8 h-12 md:max-w-72" />
                        </KhungXuong>
                        <XuongDongThe />
                    </>
                )}
            </div>
        );
    }
    const { deck, progress, cards } = duLieu.data;
    const meta = duLieu.meta;

    const lam = async (viec: () => Promise<void>) => {
        setDang(true);
        setLoiGhi(null);
        setBao(null);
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
            rung('chon');
            setHoi(null);
            setBao(t('boThe.daBo', { bo: deck.name }));
            taiLai();
        });
    const moPhieu = (m: Mo, nut: HTMLElement) => {
        nutMo.current = nut;
        setMo(m);
    };
    const dongPhieu = () => setMo(null);

    return (
        <div className={KHUNG_THU_VIEN}>
            <NutVe macDinh="/bo-the" nhan={t('boThe.tieuDe')} />
            <header className="grid gap-4 pb-4.5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-10">
                <div className="min-w-0">
                    <h1 className="text-headline leading-tight font-bold break-words min-[56rem]:text-[calc(2.1rem*var(--type-scale))]">{deck.name}</h1>
                    {deck.description && <p className="mt-0.5 break-words text-ink-2">{deck.description}</p>}
                    <ThanhThuoc tienDo={progress} className="mt-3.5 md:max-w-[26rem]" />
                </div>
                {deck.count > 0 && (
                    <div>
                        <NutHoc goc={nutHoc} slug={slugBo(id)} tienDo={progress} het={t('boThe.daHocHet')} />
                    </div>
                )}
            </header>

            <section aria-label={t('boThe.tieuDe')}>
                <div className="flex min-h-14 flex-wrap items-center gap-x-1 border-t border-line pt-1.5">
                    <h2 className="min-w-0 flex-1 font-bold whitespace-nowrap tabular-nums">{t('homNayL.soThe', { n: so(deck.count) })}</h2>
                    <button type="button" aria-haspopup="dialog" disabled={!coMang} onClick={(e) => moPhieu({ kieu: 'viet' }, e.currentTarget)} className={`${NUT_VIEN} gap-1 pr-3.5 pl-2.5 max-[22rem]:px-2.5`}>
                        <Plus size={20} aria-hidden="true" />
                        {/* Màn 320px: chỉ còn dấu cộng, chữ vẫn là tên của nút */}
                        <span className="max-[22rem]:sr-only">{t('boThe.vietThe')}</span>
                    </button>
                    {deck.count > 0 && <TaiVeMay slug={slugBo(id)} bo="vocab" soThe={deck.count} gon />}
                    <button type="button" aria-haspopup="dialog" aria-label={t('theTu.them')} title={t('theTu.them')} disabled={!coMang} onClick={(e) => moPhieu({ kieu: 'viec' }, e.currentTarget)} className={NUT_ICON}>
                        <Ellipsis size={22} aria-hidden="true" />
                    </button>
                </div>
                <p role="status" className="text-label empty:hidden">
                    {bao}
                </p>
                {loiGhi && (
                    <p role="alert" className="text-label font-semibold text-danger-ink">
                        {loiGhi}
                    </p>
                )}
                {!coMang && <p className="text-label text-ink-2">{t('boThe.canMang')}</p>}

                {cards.length === 0 ? (
                    <p className="py-6 text-ink-2">{t('boThe.trongTheL')}</p>
                ) : (
                    <ul className="mt-2 grid gap-1.5 md:grid-cols-2">
                        {cards.map((the) => (
                            <DongThe
                                key={the.id}
                                the={the}
                                nhan={[the.own && t('boThe.theTuViet'), the.ai && t('nghe.rutTuNhan')]}
                                ngheHep={false}
                                sau={
                                    <>
                                        {the.own && (
                                            <button type="button" aria-haspopup="dialog" disabled={!coMang} aria-label={t('boThe.suaThe')} aria-describedby={`the-${the.id}`} title={t('boThe.suaThe')} onClick={(e) => moPhieu({ kieu: 'sua', the: the.id }, e.currentTarget)} className={NUT_CUOI_DONG}>
                                                <PencilLine size={20} aria-hidden="true" />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            disabled={!coMang || dang}
                                            aria-label={t('boThe.boKhoiBo', { tu: the.front })}
                                            title={t('boThe.boKhoiBo', { tu: the.front })}
                                            aria-expanded={the.own ? hoi === the.id : undefined}
                                            // Thẻ tự viết chỉ nằm trong bộ này thì bị xoá hẳn: hỏi lại trước
                                            onClick={() => (the.own ? setHoi(hoi === the.id ? null : the.id) : void boThe(the))}
                                            className={NUT_CUOI_DONG}
                                        >
                                            <X size={20} aria-hidden="true" />
                                        </button>
                                    </>
                                }
                            >
                                {hoi === the.id && (
                                    <div role="group" aria-label={t('boThe.boKhoiBo', { tu: the.front })} className="lb-doi relative z-[1] mt-2 mb-1.5 flex flex-wrap gap-2">
                                        <p className="w-full text-label">{t('boThe.xoaTheHoi')}</p>
                                        <button type="button" disabled={dang} onClick={() => void boThe(the)} className={NUT_XOA}>
                                            {t('boThe.xoaLuon')}
                                        </button>
                                        <button type="button" onClick={() => setHoi(null)} className={NUT_VIEN}>
                                            {t('boThe.huy')}
                                        </button>
                                    </div>
                                )}
                            </DongThe>
                        ))}
                    </ul>
                )}
            </section>
            <PhanTrang trang={meta.page} tong={meta.pages} den={(n) => ({ search: truyVan({ trang: n > 1 ? n : null }) })} className="mt-4" />

            {mo?.kieu === 'viet' && (
                <Phieu tieuDe={t('boThe.vietThe')} onDong={dongPhieu} nut={nutMo}>
                    <VietThe id={id} sauKhiLuu={taiLai} />
                </Phieu>
            )}
            {mo?.kieu === 'sua' && (
                <Phieu tieuDe={t('boThe.suaThe')} onDong={dongPhieu} nut={nutMo}>
                    <SuaThe theId={mo.the} sauKhiLuu={taiLai} />
                </Phieu>
            )}
            {mo?.kieu === 'viec' && <PhieuCuaBo bo={deck} onDong={dongPhieu} nut={nutMo} sauKhiDoi={taiLai} sauKhiXoa={() => navigate('/bo-the', { replace: true })} />}
            {deck.count > 0 && <NutHocDinh goc={nutHoc} slug={slugBo(id)} tienDo={progress} />}
        </div>
    );
}

/** Viết thẻ mới: lưu xong thì form trống lại, tiêu điểm về ô đầu để viết tiếp thẻ sau. */
function VietThe({ id, sauKhiLuu }: { id: number; sauKhiLuu: () => void }) {
    const khung = useRef<HTMLDivElement>(null);
    const [vuaLuu, setVuaLuu] = useState<{ lan: number; tu: string } | null>(null);
    useEffect(() => {
        khung.current?.querySelector<HTMLElement>('input')?.focus({ preventScroll: true });
        khung.current?.closest('[data-cuon]')?.scrollTo?.({ top: 0 });
    }, [vuaLuu?.lan]);
    return (
        <div ref={khung}>
            <p role="status" className="mb-3 rounded-[8px] bg-gp-meo-nen px-3 py-2 font-semibold text-success-ink empty:hidden">
                {vuaLuu && t('boThe.daLuuThe', { tu: vuaLuu.tu })}
            </p>
            <FormTheRieng
                tieuDe={t('boThe.vietThe')}
                luu={async (o) => {
                    await apiBo.vietThe(id, o);
                    setVuaLuu((x) => ({ lan: (x?.lan ?? 0) + 1, tu: o.front.trim() }));
                    sauKhiLuu();
                }}
            />
        </div>
    );
}

function SuaThe({ theId, sauKhiLuu }: { theId: number; sauKhiLuu: () => void }) {
    const dong = useDongPhieu();
    return (
        <SuaTheRieng
            theId={theId}
            huy={dong}
            xong={() => {
                sauKhiLuu();
                dong();
            }}
        />
    );
}

type PropsPhieuBo = { bo: Bo; onDong: () => void; nut: RefObject<HTMLElement | null>; sauKhiDoi: () => void; sauKhiXoa: () => void };

/** Phiếu của nút ba chấm: đổi tên, xoá bộ. Chọn việc nào thì phiếu đổi sang việc đó; xoá thì hỏi lại trước. */
function PhieuCuaBo({ bo, onDong, nut, sauKhiDoi, sauKhiXoa }: PropsPhieuBo) {
    const [viec, setViec] = useState<'chon' | 'ten' | 'xoa'>('chon');
    return (
        <Phieu tieuDe={viec === 'chon' ? bo.name : t(viec === 'ten' ? 'boThe.doiTen' : 'boThe.xoaBo')} onDong={onDong} nut={nut}>
            {viec === 'chon' && (
                <ul className="-mx-2">
                    <DongPhieu Hinh={PencilLine} chu={t('boThe.doiTen')} onClick={() => setViec('ten')} />
                    <DongPhieu Hinh={Trash2} chu={t('boThe.xoaBo')} nguy onClick={() => setViec('xoa')} />
                </ul>
            )}
            {viec === 'ten' && <DoiTen bo={bo} xong={sauKhiDoi} />}
            {viec === 'xoa' && <XoaBo bo={bo} sauKhiXoa={sauKhiXoa} />}
        </Phieu>
    );
}

function XoaBo({ bo, sauKhiXoa }: { bo: Bo; sauKhiXoa: () => void }) {
    const dong = useDongPhieu();
    const huy = useRef<HTMLButtonElement>(null);
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    // Việc không lấy lại được: tiêu điểm vào nút Huỷ
    useEffect(() => huy.current?.focus({ preventScroll: true }), []);
    const xoa = async () => {
        setDang(true);
        setLoi(null);
        try {
            await apiBo.xoa(bo.id);
        } catch (e) {
            setLoi(e instanceof LoiApi && e.message ? e.message : t('theTu.luuLoi'));
            setDang(false);
            return;
        }
        await xoaChuDeTai(slugBo(bo.id)).catch(() => {});
        sauKhiXoa();
    };
    return (
        <div className="lb-doi">
            <p>{t('boThe.xoaBoHoi', { bo: bo.name })}</p>
            {loi && (
                <p role="alert" className="mt-2 text-label font-semibold text-danger-ink">
                    {loi}
                </p>
            )}
            <div className="mt-4 grid grid-cols-2 gap-2">
                <button ref={huy} type="button" onClick={dong} className={NUT_VIEN}>
                    {t('boThe.huy')}
                </button>
                <button type="button" disabled={dang} onClick={() => void xoa()} className={NUT_XOA}>
                    {t('boThe.xoaLuon')}
                </button>
            </div>
        </div>
    );
}

const O = 'mt-1 min-h-12 w-full rounded-md border border-line-strong bg-paper px-3.5';

function DoiTen({ bo, xong }: { bo: Bo; xong: () => void }) {
    const ma = useId();
    const dong = useDongPhieu();
    const oTen = useRef<HTMLInputElement>(null);
    const [o, setO] = useState({ ten: bo.name, moTa: bo.description ?? '' });
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<LoiApi | null>(null);
    useEffect(() => oTen.current?.focus({ preventScroll: true }), []);
    const gui = async (e: FormEvent) => {
        e.preventDefault();
        setDang(true);
        setLoi(null);
        try {
            await apiBo.sua(bo.id, { name: o.ten, description: o.moTa.trim() || null });
            xong();
            dong();
        } catch (x) {
            setLoi(x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang'));
            setDang(false);
        }
    };
    const loiTen = loi?.loiCua('name') ?? (loi && !loi.loiCua('description') ? loi.message : undefined);
    return (
        <form onSubmit={(e) => void gui(e)} className="lb-doi grid gap-3">
            <div>
                <label htmlFor={`${ma}-ten`} className="block font-semibold">
                    {t('boThe.tenBo')}
                </label>
                <input
                    ref={oTen}
                    id={`${ma}-ten`}
                    value={o.ten}
                    maxLength={GIOI_HAN.ten}
                    required
                    autoComplete="off"
                    onChange={(e) => setO({ ...o, ten: e.target.value })}
                    aria-invalid={loiTen ? true : undefined}
                    aria-describedby={loiTen ? `${ma}-loi` : undefined}
                    className={O}
                />
                {loiTen && (
                    <p id={`${ma}-loi`} className="mt-1 text-label text-danger-ink">
                        {loiTen}
                    </p>
                )}
            </div>
            <div>
                <label htmlFor={`${ma}-mo-ta`} className="block font-semibold">
                    {t('boThe.moTaBo')}
                </label>
                <input id={`${ma}-mo-ta`} value={o.moTa} maxLength={GIOI_HAN.moTa} autoComplete="off" onChange={(e) => setO({ ...o, moTa: e.target.value })} className={O} />
            </div>
            <div className="mt-1 grid grid-cols-2 gap-2">
                <button type="button" onClick={dong} className={NUT_VIEN}>
                    {t('boThe.huy')}
                </button>
                <button type="submit" disabled={dang || o.ten.trim() === ''} className={NUT_CHINH}>
                    {t('boThe.luu')}
                </button>
            </div>
        </form>
    );
}
