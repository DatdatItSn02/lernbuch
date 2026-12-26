// G4 tuần 3: màn Đơn: mã QR và thông tin chuyển khoản khi còn chờ (tự hỏi lại mỗi 5 giây), biên nhận khi đã trả, báo hết hạn.
// Giao diện L, đợt 17b (docs/viec-giao-dien-l-dot-17.md mục 4, 4b; bản mẫu design/mau/goi-thanh-toan.html): ba bước, số tiền
// lớn, đếm ngược thời gian giữ đơn, thẻ mã QR có logo ngân hàng, tiền về thì ăn mừng; biên nhận không có người bán.
import { Check, Clock, Copy, Download } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { MungXong } from '../components/MungXong';
import { Sheet } from '../components/Shell';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { ngonNgu, t, type Khoa } from '../i18n';
import { LoiApi } from '../lib/api';
import { bia } from '../lib/bia';
import { chuConLai, useConLai } from '../lib/demNguoc';
import { apiDon, conCho, LA_MA_DON, type Don as DonApi } from '../lib/don';
import { useTitle } from '../lib/useTitle';
import { useTaiKhoan } from '../state/taiKhoan';
import { KhongThay } from './KhongThay';
import { giaTien } from './Goi';

const LE = 'px-5 md:px-8';
const LINK = 'font-semibold text-ink underline underline-offset-2';
const NUT_VIEN =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken print:hidden';
const NUT_CHINH =
    'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-6 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong print:hidden';

/** Hỏi lại trạng thái đơn mỗi 5 giây, tối đa 30 phút một lượt. */
export const HOI_MOI_MS = 5000;
export const HOI_TOI_DA_MS = 30 * 60 * 1000;
/** Tên thương hiệu trên bản in (không dịch). */
const TEN_APP = 'Lernbuch';
/** Còn dưới 10 phút thì nhãn đếm ngược đổi màu. */
export const GAP_GIAY = 600;

function dinhDang(luc: number, muiGio: string | undefined, kieu: Intl.DateTimeFormatOptions): string {
    try {
        return new Intl.DateTimeFormat(ngonNgu(), { ...kieu, timeZone: muiGio }).format(new Date(luc * 1000));
    } catch {
        return new Intl.DateTimeFormat(ngonNgu(), kieu).format(new Date(luc * 1000));
    }
}
const gio = (luc: number, muiGio: string | undefined) => dinhDang(luc, muiGio, { dateStyle: 'medium', timeStyle: 'short' });
const ngay = (luc: number, muiGio: string | undefined) => dinhDang(luc, muiGio, { dateStyle: 'medium' });
const tien = (so: number) => t('don.tien', { so: giaTien(so) });

export function Don() {
    const { id = '' } = useParams();
    if (!LA_MA_DON.test(id)) return <KhongThay />;
    return <DonCua key={id} id={id} />;
}

function DonCua({ id }: { id: string }) {
    const [don, setDon] = useState<DonApi | null>(null);
    const [loi, setLoi] = useState<LoiApi | null>(null);
    const [lan, setLan] = useState(0);
    // Đã thấy đơn đang chờ trong lần mở này: tiền về lúc đó thì ăn mừng lớn
    const [daCho, setDaCho] = useState(false);

    const nhan = useCallback((p: Promise<{ data: DonApi }>, bo: () => boolean = () => false) => {
        return p.then(
            ({ data }) => {
                if (bo()) return;
                setDon(data);
                if (data.status === 'pending') setDaCho(true);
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

    if (don) return <ManDon don={don} hoiLai={hoiLai} vuaTra={daCho} />;
    if (loi?.trangThai === 404) return <KhongThay />;
    return (
        <Sheet>
            {loi ? <LoiTai loi={loi} taiLai={() => setLan((n) => n + 1)} className={`${LE} pt-6`} /> : <DangTai className={`${LE} pt-6`} />}
        </Sheet>
    );
}

function ManDon({ don, hoiLai, vuaTra }: { don: DonApi; hoiLai: () => Promise<void>; vuaTra: boolean }) {
    const cho = conCho(don);
    if (cho && don.pay) return <DonCho don={don} hoiLai={hoiLai} />;
    if (don.status === 'paid') return <DonXong don={don} vuaTra={vuaTra} />;
    return <DonHet don={don} coThongTin={cho} />;
}

/** Ba bước: Chọn gói (xong), Chuyển khoản, Xong. */
function BaBuoc({ nay }: { nay: 2 | 3 }) {
    const cac: [Khoa, number][] = [
        ['don.buocChon', 1],
        ['don.buocChuyen', 2],
        ['don.buocXong', 3],
    ];
    return (
        <ol aria-label={t('don.cacBuoc')} className={`flex flex-wrap items-center gap-2 ${LE} pt-5 text-label font-semibold text-ink-2 print:hidden`}>
            {cac.map(([k, so], i) => {
                const xong = so < nay || (so === 3 && nay === 3);
                const dang = so === nay && !xong;
                return (
                    <li key={k} aria-current={dang ? 'step' : undefined} className={`flex items-center gap-1.5 ${dang || xong ? 'text-ink' : ''}`}>
                        {i > 0 && <span aria-hidden="true" className="mr-0.5 h-0.5 w-5 bg-line" />}
                        <span
                            aria-hidden="true"
                            className={`grid size-[22px] place-items-center rounded-sm text-[0.75rem] ${xong ? 'bg-ink text-paper' : dang ? 'bg-nhan text-on-nhan' : 'bg-sunken'}`}
                        >
                            {xong ? <Check size={13} strokeWidth={3} /> : so}
                        </span>
                        {t(k)}
                    </li>
                );
            })}
        </ol>
    );
}

/** Nhãn đếm ngược thời gian giữ đơn; về 0 thì hỏi lại máy chủ một lần. */
function DemNguoc({ het, hoiLai }: { het: number | null; hoiLai: () => Promise<void> }) {
    const { toi } = useTaiKhoan();
    const con = useConLai(het);
    const daHoi = useRef(false);
    useEffect(() => {
        if (con !== 0 || daHoi.current) return;
        daHoi.current = true;
        void hoiLai();
    }, [con, hoiLai]);
    if (con === null || het === null) return null;

    const phut = Math.ceil(con / 60);
    const doc = phut >= 60 ? t('don.conLaiDoc', { gio: Math.floor(phut / 60), phut: phut % 60 }) : t('don.conLaiDocPhut', { phut });
    const gap = con < GAP_GIAY;
    return (
        <p
            role="timer"
            data-gap={gap ? '' : undefined}
            title={t('don.giuToiLuc', { luc: gio(het, toi?.timezone) })}
            className={`mt-2.5 inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-ink-2 ${gap ? 'bg-tim-tint' : 'bg-sunken'}`}
        >
            <Clock size={16} aria-hidden="true" />
            <span aria-hidden="true">{t('don.conLai')}</span>
            <b aria-hidden="true" className={`min-w-[4.6em] text-left font-bold tabular-nums ${gap ? 'text-pen' : 'text-ink'}`}>
                {chuConLai(con)}
            </b>
            <span className="sr-only">{doc}</span>
        </p>
    );
}

/** Một dòng chuyển khoản thủ công; có nút Chép (chỉ biểu tượng, 44px) khi trình duyệt cho chép. */
function DongChep({ ten, giaTri, chep, can }: { ten: string; giaTri: string; chep?: string; can?: boolean }) {
    const [kq, setKq] = useState<'' | 'xong' | 'loi'>('');
    const coChep = chep !== undefined && typeof navigator !== 'undefined' && !!navigator.clipboard;
    const bam = async () => {
        try {
            await navigator.clipboard.writeText(chep ?? giaTri);
            setKq('xong');
            setTimeout(() => setKq(''), 1500);
        } catch {
            setKq('loi');
        }
    };
    return (
        <div className={`py-2.5 ${can ? '-mx-3 rounded-md bg-tim-tint px-3' : 'border-b border-line'}`}>
            <dt className="text-label text-ink-2">{ten}</dt>
            {/* axe definition-list: nút, câu báo và ghi chú đều nằm trong dd */}
            <dd className="flex flex-wrap items-center justify-between gap-x-3">
                <span className="min-w-0 font-semibold tabular-nums break-all">{giaTri}</span>
                {coChep && (
                    <button
                        type="button"
                        aria-label={t('don.chepGi', { ten })}
                        onClick={() => void bam()}
                        className="-mt-5 grid size-11 shrink-0 place-items-center rounded-md border border-line bg-sheet transition-colors duration-200 hover:bg-sunken"
                    >
                        {kq === 'xong' ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
                    </button>
                )}
                {coChep && (
                    <span role="status" className={kq === 'loi' ? 'w-full text-label text-pen' : 'sr-only'}>
                        {kq === 'xong' ? t('don.daChep') : kq === 'loi' ? t('don.chepLoi') : ''}
                    </span>
                )}
                {can && <small className="w-full text-label text-ink-2">{t('don.ghiDung')}</small>}
            </dd>
        </div>
    );
}

function DonCho({ don, hoiLai }: { don: DonApi; hoiLai: () => Promise<void> }) {
    useTitle(t('don.tieuDeCho', { ma: don.code }));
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
    const soTien = tien(pay.amount);
    const logo = pay.bank_logo ?? null;

    return (
        <Sheet>
            <BaBuoc nay={2} />
            <div className={`${LE} pt-5 text-center`}>
                <h1 className="sr-only">{t('don.tieuDeCho', { ma: don.code })}</h1>
                <p className="text-label text-ink-2">{t('don.dongDon', { ten: don.plan.name, ma: don.code })}</p>
                <p className="font-display text-[2.75rem] leading-[1.05] font-extrabold tracking-[-0.03em] tabular-nums">{soTien}</p>
                {don.discount > 0 && <p className="text-label text-ink-2">{t('don.daTru', { tien: tien(don.discount), ma: don.coupon ?? '' })}</p>}
                <DemNguoc het={don.expires_at} hoiLai={hoiLai} />
            </div>

            <div className={`${LE} pt-5`}>
                {/* Thẻ mã QR nền trắng cố định, kể cả bản tối */}
                <div data-the-qr className="rounded-lg border border-line bg-[#fff] px-5 pt-5 pb-4 text-center text-[oklch(22%_0.022_268)] shadow-sheet">
                    <p className="flex items-center justify-center gap-2.5 text-label text-[oklch(42%_0.02_265)]">
                        {logo ? <img src={logo.wide} alt={pay.bank} className="block h-7 w-auto" /> : <b className="text-[oklch(22%_0.022_268)]">{pay.bank}</b>}
                        <span className="border-l border-[oklch(88%_0.01_75)] pl-2.5">{pay.account_name}</span>
                    </p>
                    <div className="relative mx-auto mt-3.5 w-[216px] max-w-full">
                        <img src={pay.qr} width={216} height={216} alt={t('don.qrAlt', { tien: soTien, nganHang: pay.bank, ma: pay.memo })} className="block aspect-square w-full" />
                        {logo?.round && (
                            <img data-logo-giua src={logo.round} alt="" className="absolute inset-[39%] size-[22%] rounded-[50%] bg-[#fff] shadow-[0_0_0_4px_#fff]" />
                        )}
                    </div>
                    <p className="mt-3 text-[oklch(42%_0.02_265)]">{t('don.quetMa')}</p>
                    <a
                        href={pay.qr}
                        download={`lernbuch-${pay.memo}.svg`}
                        target="_blank"
                        rel="noopener"
                        className={`${NUT_VIEN} mt-3 border-[oklch(75%_0.01_75)] hover:bg-[oklch(95%_0.012_75)]`}
                    >
                        <Download size={18} aria-hidden="true" />
                        {t('don.luuQr')}
                    </a>
                </div>
            </div>

            <div className={`${LE} pt-3.5`}>
                <p role="status" className="flex items-center gap-2.5 rounded-md bg-tim-tint px-3.5 py-3">
                    <span aria-hidden="true" className="relative size-2.5 shrink-0 rounded-[3px] bg-pen">
                        <span className="absolute -inset-[5px] rounded-md border-2 border-pen opacity-0 motion-safe:animate-[lb-lan_1.6s_var(--ease-out)_infinite]" />
                    </span>
                    {t('don.dangChoTien')}
                </p>
            </div>

            <div className={`${LE} pt-5`}>
                <h2 className="font-bold">{t('don.thuCong')}</h2>
                <dl className="mt-1.5">
                    <DongChep ten={t('don.nganHang')} giaTri={pay.bank} />
                    <DongChep ten={t('don.soTaiKhoan')} giaTri={pay.account_number} chep={pay.account_number} />
                    <DongChep ten={t('don.chuTaiKhoan')} giaTri={pay.account_name} />
                    <DongChep ten={t('don.soTien')} giaTri={soTien} chep={String(pay.amount)} />
                    <DongChep ten={t('don.noiDung')} giaTri={pay.memo} chep={pay.memo} can />
                </dl>
            </div>

            <p className={`${LE} pt-4 pb-6 text-ink-2`}>
                {thoi && <span className="mb-1 block">{t('don.chuaThay')} </span>}
                {t('don.chanCho')}{' '}
                <button type="button" className={LINK} onClick={kiemLai}>
                    {t('don.kiemLai')}
                </button>{' '}
                {t('don.hoac')}{' '}
                <Link to="/lien-he" className={LINK}>
                    {t('don.nhanLernbuch')}
                </Link>
                .
            </p>
        </Sheet>
    );
}

function DongBn({ ten, giaTri }: { ten: string; giaTri: string }) {
    return (
        <div className="flex justify-between gap-4 border-b border-line py-2.5 last:border-b-0">
            <dt className="text-ink-2">{ten}</dt>
            <dd className="text-right font-semibold tabular-nums">{giaTri}</dd>
        </div>
    );
}

function DonXong({ don, vuaTra }: { don: DonApi; vuaTra: boolean }) {
    useTitle(t('don.tieuDeXong'));
    const { toi, taiLaiToi } = useTaiKhoan();
    const daTai = useRef(false);
    useEffect(() => {
        if (daTai.current) return;
        daTai.current = true;
        void taiLaiToi();
    }, [taiLaiToi]);

    const tz = toi?.timezone;
    const han = don.lifetime ? t('don.tronDoi') : don.plan_ends_at !== null ? ngay(don.plan_ends_at, tz) : '';
    const phu = don.lifetime ? t('don.tronDoiCau') : don.plan_ends_at !== null ? t('don.dungToiCau', { ngay: han }) : undefined;

    return (
        <div data-bien-nhan>
            <div className="print:hidden">
                <MungXong
                    bia={bia('dinh-nui')}
                    tua={t('don.daMo', { ten: don.plan.name })}
                    phu={phu}
                    kieu={vuaTra ? 'lon' : 'thuong'}
                    dong={{ to: '/hom-nay' }}
                    tenDong={t('don.dong')}
                />
            </div>
            {/* Bản in: chỉ logo, tiêu đề, thẻ biên nhận và câu "chưa phải hoá đơn" */}
            <div className="hidden items-center gap-2 pb-4 print:flex">
                <img src="/logo/dau.svg" alt="" width={28} height={28} />
                <span className="text-headline font-extrabold">{TEN_APP}</span>
                <span className="ml-auto text-headline font-bold">{t('don.bienNhanIn')}</span>
            </div>
            <div
                data-the-bien-nhan
                className="relative z-10 mx-5 -mt-3.5 rounded-lg border border-line bg-sheet px-5 pt-5 pb-1.5 shadow-sheet md:mx-8 print:mx-0 print:mt-0 print:border-ink print:shadow-none"
            >
                <p className="border-b-[1.5px] border-dashed border-line-strong pb-4 text-center">
                    <small className="text-label text-ink-2">{t('don.daTra')}</small>
                    <b className="block font-display text-[2.25rem] leading-[1.1] font-extrabold tracking-[-0.03em] tabular-nums">{tien(don.total)}</b>
                </p>
                <dl>
                    <DongBn ten={t('don.maBienNhan')} giaTri={don.code} />
                    {don.paid_at !== null && <DongBn ten={t('don.ngay')} giaTri={gio(don.paid_at, tz)} />}
                    <DongBn ten={t('don.goi')} giaTri={don.plan.name} />
                    <DongBn ten={t('don.hinhThuc')} giaTri={t('don.chuyenKhoan')} />
                    {han !== '' && <DongBn ten={t('don.dungToi')} giaTri={han} />}
                    {don.discount > 0 && (
                        <>
                            <DongBn ten={t('don.tamTinh')} giaTri={tien(don.subtotal)} />
                            <DongBn ten={t('don.maGiam')} giaTri={`${don.coupon ?? ''} −${tien(don.discount)}`.trim()} />
                            <DongBn ten={t('don.tongDaTra')} giaTri={tien(don.total)} />
                        </>
                    )}
                </dl>
            </div>
            <div className={`${LE} grid gap-2.5 pt-5`}>
                <Link to="/hom-nay" className={NUT_CHINH}>
                    {t('don.hocTiep')}
                </Link>
            </div>
            <div className={`flex flex-wrap justify-center gap-x-6 gap-y-2 ${LE} pt-4 print:hidden`}>
                <button type="button" className={`${LINK} min-h-11`} onClick={() => window.print()}>
                    {t('don.in')}
                </button>
                <Link to="/goi" className={`${LINK} inline-flex min-h-11 items-center`}>
                    {t('don.veGoi')}
                </Link>
            </div>
            <p className={`${LE} pt-1 pb-6 text-center text-label text-ink-2 print:pt-4`}>
                <span className="print:hidden">{t('don.daGuiThu')} </span>
                {t('don.bienNhan')}
            </p>
        </div>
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
                <p className="mt-1 text-ink-2">{t('don.dongDon', { ten: don.plan.name, ma: don.code })}</p>
            </div>
            <div className={`border-t border-line ${LE} py-5`}>
                {coThongTin ? <p>{t('don.chuaThay')}</p> : hetHan ? <p>{t('don.hetCau')}</p> : cauTt && <p>{t(cauTt)}</p>}
                <div className="mt-4 flex flex-wrap items-center gap-4">
                    {(hetHan || don.status === 'canceled') && (
                        <Link to="/goi" className={NUT_CHINH}>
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
