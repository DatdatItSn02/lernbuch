// Giao diện L, đợt 17a (docs/viec-giao-dien-l-dot-17.md mục 3; bản mẫu design/mau/goi-thanh-toan.html màn 1): màn Gói mới.
// Đầu trang ảnh, ô chọn kỳ hạn, năm điều Premium thêm, bảng so sánh gập, ô tin cậy, mã giảm giá gập, thanh mua dính đáy.
import { ArrowRight, Check } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { AnhPhu, CHU_TREN_ANH, nenBia } from '../components/OAnh';
import { Sheet } from '../components/Shell';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { ngonNgu, so, t } from '../i18n';
import { tGhep } from '../i18n/ghep';
import { LoiApi } from '../lib/api';
import { bia } from '../lib/bia';
import { apiDon } from '../lib/don';
import { giaThang, kyMacDinh, namDieu, tietKiem, type DieuThem } from '../lib/giaGoi';
import { khoangCap, ngayTat, type BangGoi, type GoiBan } from '../lib/goi';
import { tenCap } from '../lib/noiDung';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { useTaiKhoan } from '../state/taiKhoan';
import { BangSoSanhL, chuKy, DonCuaToi, dongVi, DungThu, giaTien, ngayHet } from './Goi';

const LE = 'px-5 md:px-8';
const LINK = 'inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-[3px]';
const NUT_MUA =
    'inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-nhan px-6 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-60';
const NGAY = 86400;

export function GoiManL() {
    useTitle(t('goi.tieuDe'));
    const [hoi] = useSearchParams();
    const { duLieu, loi, taiLai } = useApi<{ data: BangGoi }>('/goi');
    const vi = dongVi(hoi.get('vi'));

    if (!duLieu) {
        return (
            <Sheet>
                <h1 className={`${LE} pt-6 text-headline font-bold`}>{t('goi.tieuDe')}</h1>
                {loi ? <LoiTai loi={loi} taiLai={taiLai} className={`${LE} py-4`} /> : <DangTai className={`${LE} py-4`} />}
            </Sheet>
        );
    }
    const d = duLieu.data;
    return (
        <Sheet className="md:overflow-hidden">
            <DauGoi d={d} />
            {vi && <p className={`${LE} pt-4 font-semibold`}>{vi}</p>}
            {d.pending_order && (
                <p className={`mx-5 mt-4 flex flex-wrap items-center gap-x-3 rounded-md bg-tim-tint px-4 py-2 md:mx-8`}>
                    <span>{t('goi.donChoMa', { ma: d.pending_order.code })}</span>
                    <Link to={`/don/${d.pending_order.id}`} className={LINK}>
                        {t('goi.tiepTuc')}
                    </Link>
                </p>
            )}
            {/* Danh sách kỳ đổi (tải lại) thì chọn sẵn lại theo danh sách mới */}
            <PhanMua key={d.offers.map((x) => x.code).join()} d={d} taiLai={taiLai} />
            {d.orders && d.orders.length > 0 && <DonCuaToi ds={d.orders} />}
        </Sheet>
    );
}

/** Đầu trang ảnh: nhãn trạng thái, h1, câu phụ; người đang Premium thấy hạn dùng và thanh ngày còn lại. */
function DauGoi({ d }: { d: BangGoi }) {
    const { toi } = useTaiKhoan();
    const b = bia('dinh-nui');
    const [loiAnh, setLoiAnh] = useState(false);
    const beta = d.plan.open_access;
    const prem = !beta && d.plan.tier >= 2;
    const [bay] = useState(() => Date.now() / 1000);
    const conNgay = prem && d.plan.ends_at !== null ? Math.max(0, Math.ceil((d.plan.ends_at - bay) / NGAY)) : null;
    const capMax = Math.max(0, ...(Array.isArray(d.compare.premium?.entitlements.levels) ? d.compare.premium.entitlements.levels : [6]));

    const nhan = beta
        ? t('goi.betaNgan')
        : prem
          ? d.plan.ends_at !== null
              ? t('goi.dangPremToi', {
                    ngay: ngayHet(d.plan.ends_at, toi?.timezone),
                })
              : t('goi.dangPremTronDoi')
          : t('goi.dangFree');

    return (
        <header data-dau-goi style={nenBia(b)} className="relative isolate flex min-h-[236px] flex-col justify-end overflow-hidden bg-box p-5 md:px-8">
            {b && !loiAnh && (
                <span className="absolute inset-0 -z-20">
                    <AnhPhu b={b} sizes="(min-width: 640px) 640px, 100vw" uuTien onLoi={() => setLoiAnh(true)} />
                </span>
            )}
            <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[rgb(15_18_28/0.9)] via-[rgb(15_18_28/0.5)] to-transparent" />
            <span className="mb-auto self-start rounded-sm bg-paper px-3 py-1.5 text-label font-semibold text-ink">{nhan}</span>
            <h1 className={`mt-6 font-display text-[2rem] leading-[1.08] font-extrabold ${CHU_TREN_ANH}`}>
                {prem ? t('goi.tuaPrem') : t('goi.tuaFree', { cap: tenCap(capMax) })}
            </h1>
            {prem ? (
                <>
                    {d.plan.ends_at !== null && (
                        <p className={`mt-1.5 opacity-90 ${CHU_TREN_ANH}`}>
                            {t('goi.toiNgay', {
                                ngay: ngayHet(d.plan.ends_at, toi?.timezone),
                            })}
                        </p>
                    )}
                    {conNgay !== null && (
                        <p className={`mt-2 flex items-center gap-3 text-label ${CHU_TREN_ANH}`}>
                            <span aria-hidden="true" className="h-1 w-32 overflow-hidden rounded-sm bg-[rgb(255_255_255/0.3)]">
                                <span
                                    className="block h-full bg-nhan"
                                    style={{
                                        width: `${Math.min(100, Math.round((conNgay / 365) * 100))}%`,
                                    }}
                                />
                            </span>
                            {t('goi.conNgay', { n: so(conNgay) })}
                        </p>
                    )}
                </>
            ) : (
                <p className={`mt-1.5 opacity-90 ${CHU_TREN_ANH}`}>
                    {beta ? t('goi.beta') : toi?.shared ? t('goi.khachDayDu') : t('goi.phuFree')}
                    {beta && typeof d.plan.open_access_until === 'number' && <> {t('goi.betaToi', { ngay: ngayTat(d.plan.open_access_until, ngonNgu(), true) })}</>}
                </p>
            )}
            {toi?.guest === true && <p className={`mt-2 text-label opacity-90 ${CHU_TREN_ANH}`}>{t('goi.khach')}</p>}
        </header>
    );
}

function chuDieu(x: DieuThem): { chinh: string; free?: string } {
    switch (x.loai) {
        case 'noiDung':
            return {
                chinh: t('goi.dieuNoiDung', { cap: tenCap(x.capMax) }),
                free: khoangCap(x.free) === '' ? undefined : t('goi.dieuNoiDungFree', { cap: khoangCap(x.free) }),
            };
        case 'modes':
            return {
                chinh: t('goi.dieuModes', { n: x.prem }),
                free: t('goi.dieuModesFree', { n: x.free }),
            };
        case 'offline':
            return { chinh: t('goi.dieuOffline') };
        case 'gioiHan':
            return {
                chinh: t('goi.dieuGioiHan'),
                free: t('goi.dieuGioiHanFree', {
                    a: x.free[0],
                    b: x.free[1],
                    c: x.free[2],
                }),
            };
        case 'ai':
            return {
                chinh: x.prem < 0 ? t('goi.dieuAiKhongGioiHan') : t('goi.dieuAi', { n: so(x.prem) }),
                free: t('goi.dieuAiFree', { n: so(x.free) }),
            };
    }
}

/** Một ô kỳ hạn: radio ẩn bọc trong label. */
function OKy({ g, ds, ten, chon, datChon }: { g: GoiBan; ds: GoiBan[]; ten: string; chon: boolean; datChon: (ma: string) => void }) {
    const thang = giaThang(g);
    const pt = tietKiem(g, ds);
    const dai = thang !== null && g.price !== thang && (g.period_unit !== 'month' || g.period_count > 1);
    // Một kỳ đang bán: một ô, không có ô chọn
    const mot = ds.length === 1;
    const Khung = mot ? 'div' : 'label';
    return (
        <Khung
            data-ky={g.code}
            className={`relative grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 rounded-md border-[1.5px] px-4 py-3.5 transition-colors duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${mot ? '' : 'cursor-pointer'} ${chon ? 'border-ink bg-tim-tint' : 'border-line bg-sheet hover:border-line-strong'}`}
        >
            {!mot && <input type="radio" name={ten} value={g.code} checked={chon} onChange={() => datChon(g.code)} className="absolute size-px opacity-0" />}
            <span className="font-display text-[1.125rem] font-bold">
                {chuKy(g)}
                {pt !== null && (
                    <span
                        data-tiet-kiem
                        className={`ml-1.5 inline-block rounded-sm px-2 py-0.5 align-middle text-label font-semibold ${chon ? 'bg-ink text-paper' : 'bg-tim-tint text-ink'}`}
                    >
                        {t('goi.tietKiem', { n: pt })}
                    </span>
                )}
            </span>
            <span className="row-span-2 text-right font-display text-[1.25rem] font-extrabold tabular-nums">
                {t('don.tien', { so: giaTien(g.price) })}
                {g.compare_at_price !== null && g.compare_at_price > g.price && (
                    <s className="ml-1.5 text-label font-normal text-ink-2">
                        <span className="sr-only">{t('goi.giaCu')} </span>
                        {t('don.tien', { so: giaTien(g.compare_at_price) })}
                    </s>
                )}
                {dai && <small className="block font-sans text-label font-normal text-ink-2">{t('goi.moiThang', { gia: giaTien(thang) })}</small>}
            </span>
            <span className="text-label text-ink-2">{g.name}</span>
        </Khung>
    );
}

function PhanMua({ d, taiLai }: { d: BangGoi; taiLai: () => void }) {
    const diTi = useNavigate();
    const [chon, setChon] = useState<string | null>(() => kyMacDinh(d.offers));
    const [dangMua, setDangMua] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    const [moMa, setMoMa] = useState(false);
    const [maGiam, setMaGiam] = useState('');
    const ten = useId();
    const idMa = useId();
    const idVungMa = useId();
    const choMua = d.can_buy === true;
    const g = d.offers.find((x) => x.code === chon) ?? d.offers[0];
    const prem = d.compare.premium;
    const dieu = prem ? namDieu(d.compare.free.entitlements, prem.entitlements) : [];

    const mua = async () => {
        if (!g) return;
        setDangMua(true);
        setLoi(null);
        try {
            const { data } = await apiDon.tao(g.code, maGiam.trim() || undefined);
            void diTi(`/don/${data.id}`);
        } catch (x) {
            setLoi(x instanceof LoiApi && x.ma !== 'mat_mang' && x.message ? x.message : t('noiDung.matMang'));
            setDangMua(false);
        }
    };

    return (
        <div className="md:grid md:grid-cols-[1fr_17rem] md:items-start md:gap-6 md:px-8">
            <div className="px-5 md:px-0">
                {d.trial && (
                    <div className="mt-5">
                        <DungThu thu={d.trial} taiLai={taiLai} />
                    </div>
                )}
                {d.offers.length === 0 ? (
                    <p className="mt-5">{t('goi.sapBan')}</p>
                ) : d.offers.length === 1 ? (
                    <div className="mt-5">
                        <OKy g={d.offers[0]} ds={d.offers} ten={ten} chon datChon={setChon} />
                    </div>
                ) : (
                    <fieldset className="mt-5 grid gap-2.5">
                        <legend className="sr-only">{t('goi.chonKy')}</legend>
                        {d.offers.map((x) => (
                            <OKy key={x.code} g={x} ds={d.offers} ten={ten} chon={x.code === g?.code} datChon={setChon} />
                        ))}
                    </fieldset>
                )}
                {dieu.length > 0 && (
                    <ul data-nam-dieu className="mt-5 grid gap-3">
                        {dieu.map((x) => {
                            const c = chuDieu(x);
                            return (
                                <li key={x.loai} className="grid grid-cols-[1.5rem_1fr] items-start gap-2.5">
                                    <Check size={20} strokeWidth={2.6} aria-hidden="true" className="mt-0.5 text-pen" />
                                    <span>
                                        <b className="font-semibold">{c.chinh}</b>
                                        {c.free && <small className="block text-label text-ink-2">{c.free}</small>}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                )}
                <details className="group mt-3">
                    <summary className={`${LINK} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>{t('goi.xemBang')}</summary>
                    <BangSoSanhL d={d} />
                </details>
                <p className="mt-2 rounded-md bg-sunken px-4 py-3.5 text-ink-2">
                    <b className="text-ink">{t('goi.tinCayDam')}</b> {t('goi.tinCay')}
                    {typeof d.refund_days === 'number' && d.refund_days > 0 && (
                        <>
                            {' '}
                            {tGhep('goi.tinCayHoan', {
                                n: String(d.refund_days),
                                dieuKhoan: (
                                    <a href="/dieu-khoan" target="_blank" rel="noopener" className="font-semibold text-ink underline underline-offset-2">
                                        {t('goi.dieuKhoan')}
                                    </a>
                                ),
                            })}
                        </>
                    )}
                </p>
                {choMua && d.offers.length > 0 && (
                    <div className="mt-1">
                        <button
                            type="button"
                            className={LINK}
                            aria-expanded={moMa}
                            aria-controls={moMa ? idVungMa : undefined}
                            onClick={() => setMoMa((m) => !m)}
                        >
                            {t('goi.coMa')}
                        </button>
                        {moMa && (
                            <div id={idVungMa}>
                                <label htmlFor={idMa} className="block text-label font-semibold">
                                    {t('goi.maGiamGia')}
                                </label>
                                <input
                                    id={idMa}
                                    value={maGiam}
                                    onChange={(e) => setMaGiam(e.target.value)}
                                    maxLength={40}
                                    autoCapitalize="characters"
                                    autoComplete="off"
                                    className="mt-1 min-h-11 w-full max-w-xs rounded-md border border-line-strong bg-paper px-3 uppercase"
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>

            {g && (
                <div
                    data-thanh-mua
                    className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mt-5 border-t border-line bg-paper px-5 pt-3 pb-4 md:static md:mt-5 md:rounded-md md:border md:px-4"
                >
                    <div className="flex items-center justify-between gap-3">
                        <span className="min-w-0">
                            <small className="block text-label text-ink-2">{g.name}</small>
                            <b className="font-display text-[1.25rem] font-extrabold tabular-nums">{t('don.tien', { so: giaTien(g.price) })}</b>
                        </span>
                        {choMua && (
                            <button
                                type="button"
                                className={NUT_MUA}
                                aria-label={t('goi.muaGoi', { ten: g.name })}
                                disabled={dangMua}
                                aria-busy={dangMua || undefined}
                                onClick={() => void mua()}
                            >
                                {t('goi.mua')}
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>
                        )}
                    </div>
                    {loi && (
                        <p role="alert" className="mt-2 text-danger-ink">
                            {loi}
                        </p>
                    )}
                    {choMua ? (
                        <p className="mt-2 text-label text-ink-2">
                            {tGhep('goi.dongYMua', {
                                dieuKhoan: (
                                    <a href="/dieu-khoan" target="_blank" rel="noopener" className="font-semibold text-tim underline underline-offset-2">
                                        {t('homNay.dieuKhoan')}
                                    </a>
                                ),
                            })}
                        </p>
                    ) : (
                        <p className="mt-2 text-ink-2">{t('goi.sapMua')}</p>
                    )}
                </div>
            )}
        </div>
    );
}
