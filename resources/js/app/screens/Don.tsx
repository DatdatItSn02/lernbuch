// G4 tuần 3: màn Đơn: mã QR và thông tin chuyển khoản khi còn chờ (tự hỏi lại mỗi 5 giây), biên nhận khi đã trả, báo hết hạn.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Sheet } from '../components/Shell';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { ngonNgu, t, type Khoa } from '../i18n';
import { LoiApi } from '../lib/api';
import { apiDon, conCho, LA_MA_DON, type Don as DonApi } from '../lib/don';
import { useTitle } from '../lib/useTitle';
import { useTaiKhoan } from '../state/taiKhoan';
import { KhongThay } from './KhongThay';
import { giaTien } from './Goi';

const LE = 'px-5 md:px-8';
const LINK = 'font-semibold text-ink underline underline-offset-2';
const NUT_VIEN =
    'inline-flex min-h-11 items-center rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken print:hidden';

/** Hỏi lại trạng thái đơn mỗi 5 giây, tối đa 30 phút một lượt. */
export const HOI_MOI_MS = 5000;
export const HOI_TOI_DA_MS = 30 * 60 * 1000;

function gio(luc: number, muiGio: string | undefined): string {
    try {
        return new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'medium', timeStyle: 'short', timeZone: muiGio }).format(new Date(luc * 1000));
    } catch {
        return new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(luc * 1000));
    }
}

export function Don() {
    const { id = '' } = useParams();
    if (!LA_MA_DON.test(id)) return <KhongThay />;
    return <DonCua key={id} id={id} />;
}

function DonCua({ id }: { id: string }) {
    const [don, setDon] = useState<DonApi | null>(null);
    const [loi, setLoi] = useState<LoiApi | null>(null);
    const [lan, setLan] = useState(0);

    const nhan = useCallback((p: Promise<{ data: DonApi }>, bo: () => boolean = () => false) => {
        return p.then(
            ({ data }) => {
                if (bo()) return;
                setDon(data);
                setLoi(null);
            },
            (x: unknown) => {
                if (!bo()) setLoi(x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang'));
            },
        );
    }, []);
    const hoiLai = useCallback(() => nhan(apiDon.xem(id)), [nhan, id]);

    useEffect(() => {
        let bo = false;
        void nhan(apiDon.xem(id), () => bo);
        return () => {
            bo = true;
        };
    }, [nhan, id, lan]);

    if (don) return <ManDon don={don} hoiLai={hoiLai} />;
    if (loi?.trangThai === 404) return <KhongThay />;
    return (
        <Sheet>
            {loi ? <LoiTai loi={loi} taiLai={() => setLan((n) => n + 1)} className={`${LE} pt-6`} /> : <DangTai className={`${LE} pt-6`} />}
        </Sheet>
    );
}

function ManDon({ don, hoiLai }: { don: DonApi; hoiLai: () => Promise<void> }) {
    const cho = conCho(don);
    if (cho && don.pay) return <DonCho don={don} hoiLai={hoiLai} />;
    if (don.status === 'paid') return <DonXong don={don} />;
    return <DonHet don={don} coThongTin={cho} />;
}

function DongTt({ ten, giaTri, chep }: { ten: string; giaTri: string; chep?: string }) {
    const [daChep, setDaChep] = useState(false);
    const coChep = chep !== undefined && typeof navigator !== 'undefined' && !!navigator.clipboard;
    const bam = async () => {
        try {
            await navigator.clipboard.writeText(chep ?? giaTri);
            setDaChep(true);
            setTimeout(() => setDaChep(false), 2000);
        } catch {
            // Trình duyệt từ chối chép: người học vẫn đọc được giá trị
        }
    };
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line py-2">
            <dt className="text-ink-2">{ten}</dt>
            <dd className="flex items-center gap-3 font-semibold tabular-nums break-all">
                {giaTri}
                {coChep && (
                    <button type="button" className={`${NUT_VIEN} min-h-11 text-label`} aria-label={daChep ? t('don.daChep') : t('don.chepGi', { ten })} onClick={() => void bam()}>
                        <span aria-live="polite">{daChep ? t('don.daChep') : t('don.chep')}</span>
                    </button>
                )}
            </dd>
        </div>
    );
}

/** G4 tuần 4: có giảm giá thì thêm giá gói và số giảm. */
function DongGiam({ don }: { don: DonApi }) {
    if (!(don.discount > 0)) return null;
    return (
        <>
            <DongTt ten={t('don.giaGoi')} giaTri={t('don.tien', { so: giaTien(don.subtotal) })} />
            <DongTt ten={t('don.giam', { ma: don.coupon ?? '' })} giaTri={`−${t('don.tien', { so: giaTien(don.discount) })}`} />
        </>
    );
}

function DonCho({ don, hoiLai }: { don: DonApi; hoiLai: () => Promise<void> }) {
    useTitle(t('don.tieuDeCho', { ma: don.code }));
    const { toi } = useTaiKhoan();
    const pay = don.pay!;
    const [thoi, setThoi] = useState(false);
    const batDau = useRef(0);

    useEffect(() => {
        if (thoi) return;
        if (batDau.current === 0) batDau.current = Date.now();
        const hen = setInterval(() => {
            if (Date.now() - batDau.current >= HOI_TOI_DA_MS) {
                setThoi(true);
                return;
            }
            if (document.visibilityState === 'visible') void hoiLai();
        }, HOI_MOI_MS);
        return () => clearInterval(hen);
    }, [thoi, hoiLai]);

    const kiemLai = () => {
        batDau.current = Date.now();
        setThoi(false);
        void hoiLai();
    };
    const tien = t('don.tien', { so: giaTien(pay.amount) });

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <h1 className="text-headline font-bold">{t('don.tieuDeCho', { ma: don.code })}</h1>
                <p className="mt-1">
                    {don.plan.name} · {tien}
                </p>
            </div>
            <div className={`border-t border-line ${LE} py-5`}>
                <p>{t('don.huongDan')}</p>
                <div className="mt-4 grid gap-6 md:grid-cols-[auto_1fr] md:items-start">
                    <img
                        src={pay.qr}
                        width={240}
                        height={240}
                        alt={t('don.qrAlt', { tien, nganHang: pay.bank, ma: pay.memo })}
                        className="size-[240px] max-w-full rounded-md bg-white p-3"
                    />
                    <dl>
                        <DongTt ten={t('don.nganHang')} giaTri={pay.bank} />
                        <DongTt ten={t('don.soTaiKhoan')} giaTri={pay.account_number} chep={pay.account_number} />
                        <DongTt ten={t('don.chuTaiKhoan')} giaTri={pay.account_name} />
                        <DongGiam don={don} />
                        <DongTt ten={t('don.soTien')} giaTri={tien} chep={String(pay.amount)} />
                        <DongTt ten={t('don.noiDung')} giaTri={pay.memo} chep={pay.memo} />
                    </dl>
                </div>
                <p className="mt-4 font-semibold">{t('don.dungNoiDung')}</p>
            </div>
            <div className={`border-t border-line ${LE} py-5`}>
                <p role="status">
                    {t('don.dangCho')}
                    {don.expires_at !== null && <> {t('don.giuToi', { luc: gio(don.expires_at, toi?.timezone) })}</>}
                </p>
                {thoi && (
                    <div className="mt-3">
                        <p>{t('don.chuaThay')}</p>
                        <div className="mt-3 flex flex-wrap items-center gap-4">
                            <button type="button" className={NUT_VIEN} onClick={kiemLai}>
                                {t('don.kiemLai')}
                            </button>
                            <Link to="/lien-he" className={LINK}>
                                {t('don.lienHe')}
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </Sheet>
    );
}

/** Dòng người bán trên biên nhận: tên, địa chỉ, mã số thuế nếu có. */
function chuNguoiBan(b: { name: string; address: string; tax_id: string }): string {
    return [b.name, b.address, b.tax_id ? t('don.mst', { so: b.tax_id }) : ''].filter(Boolean).join(', ');
}

function DonXong({ don }: { don: DonApi }) {
    useTitle(t('don.tieuDeXong'));
    const { toi, taiLaiToi } = useTaiKhoan();
    const daTai = useRef(false);
    useEffect(() => {
        if (daTai.current) return;
        daTai.current = true;
        void taiLaiToi();
    }, [taiLaiToi]);

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <h1 className="text-headline font-bold">{t('don.tieuDeXong')}</h1>
                <p className="mt-1">{t('don.xongCau', { ten: don.plan.name })}</p>
            </div>
            <div className={`border-t border-line ${LE} py-5`}>
                <dl>
                    <DongTt ten={t('don.maDon')} giaTri={don.code} />
                    <DongTt ten={t('don.goi')} giaTri={don.plan.name} />
                    <DongGiam don={don} />
                    <DongTt ten={t('don.soTien')} giaTri={t('don.tien', { so: giaTien(don.total) })} />
                    {don.paid_at !== null && <DongTt ten={t('don.thanhToanLuc')} giaTri={gio(don.paid_at, toi?.timezone)} />}
                    <DongTt
                        ten={t('don.dungToi')}
                        giaTri={don.lifetime ? t('don.tronDoi') : don.plan_ends_at !== null ? gio(don.plan_ends_at, toi?.timezone) : ''}
                    />
                    {don.seller && <DongTt ten={t('don.nguoiBan')} giaTri={chuNguoiBan(don.seller)} />}
                </dl>
                <p className="mt-4 text-ink-2">{t('don.bienNhan')}</p>
                <div className="mt-4 flex flex-wrap items-center gap-4 print:hidden">
                    <button type="button" className={NUT_VIEN} onClick={() => window.print()}>
                        {t('don.in')}
                    </button>
                    <Link to="/goi" className={LINK}>
                        {t('don.veGoi')}
                    </Link>
                </div>
            </div>
        </Sheet>
    );
}

const CAU_TT: Record<string, Khoa | undefined> = { refunded: 'don.daHoan', partially_refunded: 'don.daHoanMotPhan', canceled: 'don.daHuy' };

function DonHet({ don, coThongTin }: { don: DonApi; coThongTin: boolean }) {
    // coThongTin: đơn còn chờ nhưng máy chủ không có tài khoản nhận tiền (pay null)
    const tieuDe = coThongTin ? t('don.tieuDeCho', { ma: don.code }) : t('don.tieuDeHet');
    useTitle(tieuDe);
    const hetHan = !coThongTin && (don.status === 'expired' || don.status === 'pending');
    const cauTt = CAU_TT[don.status];
    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <h1 className="text-headline font-bold">{tieuDe}</h1>
            </div>
            <div className={`border-t border-line ${LE} py-5`}>
                {coThongTin ? <p>{t('don.chuaThay')}</p> : hetHan ? <p>{t('don.hetCau')}</p> : cauTt && <p>{t(cauTt)}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-4">
                    {hetHan && (
                        <Link to="/goi" className={NUT_VIEN}>
                            {t('don.taoMoi')}
                        </Link>
                    )}
                    <Link to="/lien-he" className={LINK}>
                        {t('don.lienHe')}
                    </Link>
                </div>
            </div>
        </Sheet>
    );
}
