// G4 tuần 2: màn "Gói của tôi": gói đang dùng, bảng Free và Premium, các gói đang bán (chưa có nút mua).
import { useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Sheet } from '../components/Shell';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { DongThuVien } from '../components/ThuVienL';
import { ngonNgu, so, t, type Khoa } from '../i18n';
import { tGhep } from '../i18n/ghep';
import { LoiApi } from '../lib/api';
import { apiDon } from '../lib/don';
import { laGiaoDienL } from '../lib/giaoDien';
import { chuNoiDungFree, LOAI_KHOA, MA_HAN_MUC, ngayTat, type BangGoi, type DonTomTat, type GoiBan, type QuyenLoiGoi } from '../lib/goi';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { useTaiKhoan } from '../state/taiKhoan';
import { giaTien } from '../lib/tien';
import { GoiManL } from './GoiL';
import { LOP_NUT_CHINH } from './luyenTap/chung';

const LE = 'px-5 md:px-8';
const QUYEN_LOI_SO = ['custom_decks', 'dictation_links', 'exam_prep'] as const;
const QUYEN_LOI_NGAY = ['ai_daily', 'pron_daily', 'writing_daily', 'speaking_daily', 'transcribe_daily', 'subtitle_fetches'] as const;
const CHU_KY = ['day', 'month', 'year', 'lifetime'];

// Đợt 17a: giaTien chuyển sang lib/tien.ts (khối khoá CanGoi cũng dùng); giữ lối xuất cũ cho nơi đang nhập từ đây
export { giaTien };

function oSo(v: unknown, moiNgay: boolean): string {
    const n = typeof v === 'number' ? v : 0;
    if (n < 0) return t('goi.khongGioiHan');
    if (n === 0) return t('goi.khong');
    return moiNgay ? t('goi.moiNgay', { n: so(n) }) : so(n);
}

/** 12 hàng của bảng, theo thứ tự cố định; không có hàng levels, sample_topics. */
function cacHang(): { ma: string; ten: string; o: (q: QuyenLoiGoi, laPrem: boolean) => string }[] {
    return [
        { ma: 'noiDung', ten: t('goi.ql.noiDung'), o: (q, laPrem) => (laPrem ? t('goi.noiDungPremium') : chuNoiDungFree(q)) },
        { ma: 'modes', ten: t('goi.ql.modes'), o: (q) => t('goi.soCheDo', { n: Array.isArray(q.modes) ? q.modes.length : 0 }) },
        { ma: 'offline', ten: t('goi.ql.offline'), o: (q) => t(q.offline === true ? 'goi.co' : 'goi.khong') },
        ...QUYEN_LOI_SO.map((ma) => ({ ma, ten: t(`goi.ql.${ma}`), o: (q: QuyenLoiGoi) => oSo(q[ma], false) })),
        ...QUYEN_LOI_NGAY.map((ma) => ({ ma, ten: t(`goi.ql.${ma}`), o: (q: QuyenLoiGoi) => oSo(q[ma], true) })),
    ];
}

export function chuKy(g: GoiBan): string {
    return CHU_KY.includes(g.period_unit) ? t(`goi.chuKy.${g.period_unit}` as Khoa, { n: g.period_count }) : `${g.period_count} ${g.period_unit}`;
}

export function ngayHet(ends: number, muiGio: string | undefined): string {
    const d = new Date(ends * 1000);
    try {
        return new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'long', timeZone: muiGio }).format(d);
    } catch {
        return new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'long' }).format(d);
    }
}

/** Dòng đầu khi đến từ một chỗ khoá (?vi=read) hay hết lượt (?vi=ai_daily); giá trị lạ thì không có. */
export function dongVi(vi: string | null): string | null {
    if (!vi) return null;
    if ((LOAI_KHOA as readonly string[]).includes(vi)) return t(`goi.can.${vi}` as Khoa);
    if (Object.values(MA_HAN_MUC).includes(vi)) return t('goi.viHanMuc');
    return null;
}

export function Goi() {
    // Giao diện L, đợt 17a: màn Gói mới (screens/GoiL.tsx); giao diện cũ giữ nguyên tới khi dọn (đợt 9 lượt 2)
    return laGiaoDienL() ? <GoiManL /> : <GoiCu />;
}

function GoiCu() {
    useTitle(t('goi.tieuDe'));
    const [hoi] = useSearchParams();
    const { duLieu, loi, taiLai } = useApi<{ data: BangGoi }>('/goi');
    const vi = dongVi(hoi.get('vi'));

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <h1 className="text-headline font-bold">{t('goi.tieuDe')}</h1>
                {vi && <p className="mt-2 font-semibold">{vi}</p>}
            </div>
            {duLieu ? <BangCua d={duLieu.data} taiLai={taiLai} /> : loi ? <LoiTai loi={loi} taiLai={taiLai} className={LE} /> : <DangTai className={LE} />}
        </Sheet>
    );
}

function BangCua({ d, taiLai }: { d: BangGoi; taiLai: () => void }) {
    const { toi } = useTaiKhoan();
    const prem = d.compare.premium;
    const hang = cacHang();

    return (
        <>
            <div className={`border-t border-line ${LE} py-5`}>
                {d.plan.open_access ? (
                    <p>
                        {t('goi.beta')}
                        {typeof d.plan.open_access_until === 'number' && <> {t('goi.betaToi', { ngay: ngayTat(d.plan.open_access_until, ngonNgu(), true) })}</>}
                    </p>
                ) : (
                    <>
                        <p>{t('goi.dangDung', { ten: d.plan.name })}</p>
                        {d.plan.ends_at !== null && <p className="mt-1 text-ink-2">{t('goi.toiNgay', { ngay: ngayHet(d.plan.ends_at, toi?.timezone) })}</p>}
                    </>
                )}
                {toi?.guest === true && <p className="mt-2 text-ink-2">{t('goi.khach')}</p>}
                {toi?.shared === true && !d.plan.open_access && <p className="mt-2 text-ink-2">{t('goi.khachDayDu')}</p>}
            </div>
            <div className={`border-t border-line ${LE} py-5`}>
                <h2 className="text-title font-bold">{t('goi.soSanh')}</h2>
                {laGiaoDienL() ? (
                    <BangSoSanhL d={d} />
                ) : (
                    <table className="mt-3 w-full table-fixed border-collapse text-left">
                        <caption className="sr-only">{t('goi.soSanh')}</caption>
                        <thead>
                            <tr className="border-b border-line-strong">
                                <th scope="col" className="w-2/5 py-2 pr-3 text-label font-semibold text-ink-2">
                                    {t('goi.cotQuyenLoi')}
                                </th>
                                <th scope="col" className="py-2 pr-3 font-semibold">
                                    {d.compare.free.name}
                                </th>
                                {prem && (
                                    <th scope="col" className="py-2 font-semibold">
                                        {prem.name}
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {hang.map((h) => (
                                <tr key={h.ma} className="border-b border-line align-top">
                                    <th scope="row" className="py-2 pr-3 font-normal break-words text-ink-2">
                                        {h.ten}
                                    </th>
                                    <td className="py-2 pr-3 break-words">{h.o(d.compare.free.entitlements, false)}</td>
                                    {prem && <td className="py-2 break-words">{h.o(prem.entitlements, true)}</td>}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>
            <div className={`border-t border-line ${LE} py-5`}>
                {d.trial && <DungThu thu={d.trial} taiLai={taiLai} />}
                <GoiDangBan d={d} />
            </div>
            {d.orders && d.orders.length > 0 && <DonCuaToi ds={d.orders} />}
        </>
    );
}

/** Giao diện L, đợt 5e: bảng so sánh xếp lại trên điện thoại (tên quyền lợi trên, hai giá trị dưới). */
export function BangSoSanhL({ d }: { d: BangGoi }) {
    const prem = d.compare.premium;
    const luoi = prem ? 'grid grid-cols-2 gap-x-3 sm:grid-cols-[2fr_1.5fr_1.5fr]' : 'grid grid-cols-1 gap-x-3 sm:grid-cols-[2fr_3fr]';
    return (
        <div role="table" aria-label={t('goi.soSanh')} className="mt-3">
            <div role="rowgroup">
                <div role="row" className={`${luoi} border-b border-line-strong py-2 font-semibold`}>
                    <span role="columnheader" className="text-label text-ink-2 max-sm:sr-only">
                        {t('goi.cotQuyenLoi')}
                    </span>
                    <span role="columnheader">{d.compare.free.name}</span>
                    {prem && <span role="columnheader">{prem.name}</span>}
                </div>
            </div>
            <div role="rowgroup">
                {cacHang().map((h) => (
                    <div key={h.ma} role="row" className={`${luoi} border-b border-line py-2`}>
                        <span role="rowheader" className="col-span-full text-label break-words text-ink-2 sm:col-span-1">
                            {h.ten}
                        </span>
                        <span role="cell" className="break-words">
                            {h.o(d.compare.free.entitlements, false)}
                        </span>
                        {prem && (
                            <span role="cell" className="font-semibold break-words">
                                {h.o(prem.entitlements, true)}
                            </span>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

const NUT_MUA =
    'inline-flex min-h-11 items-center rounded-md bg-box px-4 font-semibold text-on-box transition-colors duration-200 hover:bg-box/90 disabled:opacity-60';

/** Gói đang bán; G4 tuần 3: nút Mua khi được mua (can_buy), dòng đơn đang chờ. */
function GoiDangBan({ d }: { d: BangGoi }) {
    const diTi = useNavigate();
    const [dangMua, setDangMua] = useState<string | null>(null);
    const [loi, setLoi] = useState<string | null>(null);
    const [maGiam, setMaGiam] = useState('');
    const idMa = useId();
    const choMua = d.can_buy === true;
    const l = laGiaoDienL();

    const mua = async (ma: string) => {
        setDangMua(ma);
        setLoi(null);
        try {
            const { data } = await apiDon.tao(ma, maGiam.trim() || undefined);
            void diTi(`/don/${data.id}`);
        } catch (x) {
            setLoi(x instanceof LoiApi && x.ma !== 'mat_mang' && x.message ? x.message : t('noiDung.matMang'));
            setDangMua(null);
        }
    };

    if (d.offers.length === 0) return <p>{t('goi.sapBan')}</p>;

    return (
        <>
            {d.pending_order && (
                <p className="mb-4">
                    {t('goi.donCho')}{' '}
                    <Link to={`/don/${d.pending_order.id}`} className="font-semibold text-ink underline underline-offset-2">
                        {t('goi.xemDon')}
                    </Link>
                </p>
            )}
            {l ? (
                <ul className="grid gap-3 sm:grid-cols-2">
                    {d.offers.map((g) => (
                        <li key={g.code} className="flex flex-col gap-2 rounded-md border border-line p-4">
                            <span className="font-semibold">{g.name}</span>
                            <span className="text-title font-bold tabular-nums">
                                {t('goi.gia', { gia: giaTien(g.price), chuKy: chuKy(g) })}
                                {g.compare_at_price !== null && g.compare_at_price > g.price && (
                                    <>
                                        {' '}
                                        <s className="text-label font-normal text-ink-2">
                                            <span className="sr-only">{t('goi.giaCu')} </span>
                                            {t('don.tien', { so: giaTien(g.compare_at_price) })}
                                        </s>
                                    </>
                                )}
                            </span>
                            {choMua && (
                                <button
                                    type="button"
                                    className={`${LOP_NUT_CHINH} mt-1 disabled:opacity-60 sm:self-start`}
                                    aria-label={t('goi.muaGoi', { ten: g.name })}
                                    disabled={dangMua !== null}
                                    aria-busy={dangMua === g.code || undefined}
                                    onClick={() => void mua(g.code)}
                                >
                                    {t('goi.mua')}
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            ) : (
                <ul className={choMua ? 'divide-y divide-line' : 'space-y-1'}>
                    {d.offers.map((g) => (
                        <li key={g.code} className={choMua ? 'flex flex-wrap items-center justify-between gap-3 py-3' : undefined}>
                            <span>
                                <span className="font-semibold">{g.name}</span>: {t('goi.gia', { gia: giaTien(g.price), chuKy: chuKy(g) })}
                                {g.compare_at_price !== null && g.compare_at_price > g.price && (
                                    <>
                                        {' '}
                                        <s className="text-ink-2">
                                            <span className="sr-only">{t('goi.giaCu')} </span>
                                            {t('don.tien', { so: giaTien(g.compare_at_price) })}
                                        </s>
                                    </>
                                )}
                            </span>
                            {choMua && (
                                <button
                                    type="button"
                                    className={NUT_MUA}
                                    aria-label={t('goi.muaGoi', { ten: g.name })}
                                    disabled={dangMua !== null}
                                    aria-busy={dangMua === g.code || undefined}
                                    onClick={() => void mua(g.code)}
                                >
                                    {t('goi.mua')}
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {choMua && (
                <div className="mt-4">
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
            {loi && (
                <p role="alert" className="mt-2 text-danger-ink">
                    {loi}
                </p>
            )}
            {choMua && (
                <p className="mt-4 text-label text-ink-2">
                    {tGhep('goi.dongYMua', {
                        dieuKhoan: (
                            <a href="/dieu-khoan" target="_blank" rel="noopener" className="font-semibold text-tim underline underline-offset-2">
                                {t('homNay.dieuKhoan')}
                            </a>
                        ),
                    })}
                </p>
            )}
            {!choMua && <p className="mt-2 text-ink-2">{t('goi.sapMua')}</p>}
        </>
    );
}

/** G4 tuần 4: nút dùng thử Premium (mỗi tài khoản một lần). */
export function DungThu({ thu, taiLai }: { thu: { days: number; plan_name: string }; taiLai: () => void }) {
    const { taiLaiToi } = useTaiKhoan();
    const [dang, setDang] = useState(false);
    const [xong, setXong] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);

    const bat = async () => {
        setDang(true);
        setLoi(null);
        try {
            await apiDon.dungThu();
            setXong(true);
            await taiLaiToi();
            taiLai();
        } catch (x) {
            setLoi(x instanceof LoiApi && x.ma !== 'mat_mang' && x.message ? x.message : t('noiDung.matMang'));
        } finally {
            setDang(false);
        }
    };

    return (
        <div className="mb-5">
            <button type="button" className={laGiaoDienL() ? `${LOP_NUT_CHINH} disabled:opacity-60` : NUT_MUA} disabled={dang || xong} aria-busy={dang || undefined} onClick={() => void bat()}>
                {t('goi.dungThu', { n: thu.days })}
            </button>
            <p className="mt-1 text-ink-2">{t('goi.dungThuGiaiThich', { n: thu.days })}</p>
            <p role="status" className="empty:hidden">
                {xong ? t('goi.dungThuXong') : ''}
            </p>
            {loi && (
                <p role="alert" className="mt-1 text-danger-ink">
                    {loi}
                </p>
            )}
        </div>
    );
}

const TT_DON = ['pending', 'paid', 'expired', 'canceled', 'refunded', 'partially_refunded'];

/** G4 tuần 4: đơn của tôi, tối đa 20 đơn mới nhất. */
function chuTrangThai(d: DonTomTat): string {
    return TT_DON.includes(d.status) ? t(`goi.ttDon.${d.status}` as Khoa) : d.status;
}

export function DonCuaToi({ ds }: { ds: DonTomTat[] }) {
    const id = useId();
    if (laGiaoDienL()) {
        return (
            <div className={`border-t border-line ${LE} py-5`}>
                <h2 id={id} className="text-title font-bold">
                    {t('goi.donCuaToi')}
                </h2>
                <ul aria-labelledby={id} className="mt-3 divide-y divide-line">
                    {ds.map((d) => (
                        <li key={d.id}>
                            <DongThuVien
                                to={`/don/${d.id}`}
                                ten={d.code}
                                duc={false}
                                phu={`${d.plan_name} · ${t('don.tien', { so: giaTien(d.total) })}`}
                                ketQua={chuTrangThai(d)}
                                dat={d.status === 'paid'}
                            />
                        </li>
                    ))}
                </ul>
            </div>
        );
    }
    return (
        <div className={`border-t border-line ${LE} py-5`}>
            <h2 className="text-title font-bold">{t('goi.donCuaToi')}</h2>
            <table className="mt-3 w-full table-fixed border-collapse text-left">
                <caption className="sr-only">{t('goi.donCuaToi')}</caption>
                <thead>
                    <tr className="border-b border-line-strong text-label text-ink-2">
                        <th scope="col" className="py-2 pr-3 font-semibold">
                            {t('goi.cotMa')}
                        </th>
                        <th scope="col" className="py-2 pr-3 font-semibold">
                            {t('goi.cotGoi')}
                        </th>
                        <th scope="col" className="py-2 pr-3 font-semibold">
                            {t('goi.cotTien')}
                        </th>
                        <th scope="col" className="py-2 font-semibold">
                            {t('goi.cotTrangThai')}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {ds.map((d) => (
                        <tr key={d.id} className="border-b border-line align-top">
                            <td className="py-2 pr-3 break-all">
                                <Link to={`/don/${d.id}`} className="font-semibold text-ink underline underline-offset-2">
                                    {d.code}
                                </Link>
                            </td>
                            <td className="py-2 pr-3 break-words">{d.plan_name}</td>
                            <td className="py-2 pr-3 tabular-nums">{t('don.tien', { so: giaTien(d.total) })}</td>
                            <td className="py-2 break-words">{TT_DON.includes(d.status) ? t(`goi.ttDon.${d.status}` as Khoa) : d.status}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
