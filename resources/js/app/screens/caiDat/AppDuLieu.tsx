import { CircleCheck, Download, RotateCw, Send, Trash2 } from 'lucide-react';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { CongTac } from '../../components/CongTac';
import { OfflineCanGoi } from '../../components/Goi';
import { so, t } from '../../i18n';
import { LoiApi } from '../../lib/api';
import { guiLaiKetQua, soKetQuaCho } from '../../lib/baiTap';
import { useCaiApp } from '../../lib/caiApp';
import { guiGhiSau, useGhiSau } from '../../lib/ghiSau';
import { choTaiVe, coOffline } from '../../lib/goi';
import { guiDi, useHangCho } from '../../lib/hangCho';
import { cacGoi, donMay, taiNhieu, xoaChuDeTai, xoaHetTai, type GoiChuDe } from '../../lib/offline';
import { taiDuLieu, xinXoa } from '../../lib/taiKhoanDuLieu';
import { cacChuongTai, taiChuong, xoaChuongTai, type ChuongTai } from '../../lib/taiVe';
import { useTuTaiChuDe } from '../../state/store';
import { coMatKhau, useTaiKhoan } from '../../state/taiKhoan';
import { LOP_NHAP, LOP_NUT, OMuc, useTheoTaiKhoan } from './khung';

const LOP_NGUY = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-danger bg-sheet px-4 font-semibold text-danger hover:bg-danger-tint disabled:opacity-60';

/** Nhóm App và dữ liệu: cài app, những gì đã tải để học khi mất mạng, tải dữ liệu của mình, xoá tài khoản. */
export function AppDuLieu({ onDaXoa }: { onDaXoa: (han: number) => void }) {
    const { toi } = useTaiKhoan();
    const theoTaiKhoan = useTheoTaiKhoan();
    return (
        <>
            <CaiApp />
            {theoTaiKhoan && toi && (
                <>
                    <HocNgoaiTuyen />
                    <DuLieu email={toi.email} hoiMatKhau={coMatKhau(toi)} onDaXoa={onDaXoa} />
                </>
            )}
        </>
    );
}

/** Cài app lên máy (PWA): nút cài của trình duyệt nếu có, iPhone thì cách thêm vào màn hình chính, đã cài thì báo. */
function CaiApp() {
    const { cach, cai } = useCaiApp();
    const coTaiVe = choTaiVe(useTaiKhoan().toi);
    return (
        <OMuc ten={t('caiDat.caiApp')}>
            {cach === 'da-cai' ? (
                <p className="mt-2 flex items-start gap-2">
                    <CircleCheck size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-success-ink" />
                    {t('caiDat.daCaiApp')}
                </p>
            ) : (
                <>
                    {coTaiVe && <p className="mt-1 text-label text-ink-2">{t('caiDat.caiAppMoTa')}</p>}
                    {cach === 'nut' ? (
                        <button type="button" onClick={() => void cai()} className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-md bg-nhan px-5 font-bold text-on-nhan hover:bg-nhan-strong max-sm:w-full max-sm:justify-center">
                            <Download size={18} aria-hidden="true" />
                            {t('caiDat.caiAppNut')}
                        </button>
                    ) : (
                        <p className="mt-2 text-label">{t(cach === 'ios' ? 'caiDat.caiAppIos' : 'caiDat.caiAppKhac')}</p>
                    )}
                </>
            )}
        </OMuc>
    );
}

type DaTai = { goi: GoiChuDe[]; chuong: Record<string, ChuongTai> };

/** Những gì đã tải về máy này, dung lượng đang dùng (MB, trình duyệt không cho biết thì null), số kết quả bài tập chờ gửi. */
async function docMay(): Promise<{ daTai: DaTai; mb: number | null; baiTap: number }> {
    let mb: number | null = null;
    try {
        const uoc = await navigator.storage?.estimate?.();
        if (uoc?.usage !== undefined) mb = Math.round(uoc.usage / 1048576);
    } catch {
        // không có thì ẩn dòng dung lượng
    }
    return { daTai: { goi: await cacGoi(), chuong: cacChuongTai() }, mb, baiTap: soKetQuaCho() };
}
type ViecTai = { kieu: 'yen' } | { kieu: 'lam-moi'; xong: number; tong: number } | { kieu: 'hoi-xoa' } | { kieu: 'da-xoa' } | { kieu: 'loi' };

/**
 * Học khi mất mạng (G3 tuần 9): công tắc tự tải, những gì đã tải về máy này (xoá từng cái), dung lượng, làm mới tất cả,
 * xoá tất cả (xác nhận tại chỗ), và số việc còn chờ gửi. Chỉ cho tài khoản thật (khách xem thử không có).
 */
function HocNgoaiTuyen() {
    // G4 tuần 2: gói không có học offline: báo ở đầu phần; cái đã tải vẫn hiện, vẫn xoá được
    const { toi } = useTaiKhoan();
    const choTaiMoi = coOffline(toi);
    const coTaiVe = choTaiVe(toi);
    const [tuTai, datTuTai] = useTuTaiChuDe();
    const [daTai, setDaTai] = useState<DaTai | null>(null);
    const [mb, setMb] = useState<number | null>(null);
    const [viec, setViec] = useState<ViecTai>({ kieu: 'yen' });
    const hang = useHangCho();
    const thayDoi = useGhiSau();
    const [baiTap, setBaiTap] = useState(soKetQuaCho);

    const ap = (kq: Awaited<ReturnType<typeof docMay>>) => {
        setDaTai(kq.daTai);
        setMb(kq.mb);
        setBaiTap(kq.baiTap);
    };
    const docLai = () => docMay().then(ap);
    useEffect(() => {
        let huy = false;
        void docMay().then((kq) => !huy && ap(kq));
        return () => {
            huy = true;
        };
    }, []);

    if (!daTai) return null;
    const cacChuong = Object.entries(daTai.chuong);
    const soThe = daTai.goi.reduce((n, g) => n + g.cards.length, 0);
    const coGi = daTai.goi.length + cacChuong.length > 0;
    const choGui = hang.cho + baiTap + thayDoi;
    const dangLam = viec.kieu === 'lam-moi';
    // Web tắt tải về máy (31/12): phần này chỉ còn để xoá cái đã tải trước đó và gửi kết quả đang chờ
    if (!coTaiVe && !coGi && choGui === 0 && viec.kieu === 'yen') return null;

    const lamMoi = async () => {
        const slugs = daTai.goi.map((g) => g.slug);
        const ma = cacChuong.map(([code]) => code);
        const tong = slugs.length + ma.length;
        setViec({ kieu: 'lam-moi', xong: 0, tong });
        const kq = await taiNhieu(slugs, ({ xong }) => setViec({ kieu: 'lam-moi', xong, tong }));
        let loi = kq.loi !== null;
        let xong = slugs.length;
        for (const code of ma) {
            if (loi) break;
            try {
                await taiChuong(code);
            } catch {
                loi = true;
            }
            setViec({ kieu: 'lam-moi', xong: ++xong, tong });
        }
        setViec(loi ? { kieu: 'loi' } : { kieu: 'yen' });
        await docLai();
    };
    const xoaHet = async () => {
        await xoaHetTai();
        setViec({ kieu: 'da-xoa' });
        await docLai();
    };
    const guiNgay = async () => {
        await Promise.all([guiDi(), guiLaiKetQua(), guiGhiSau()].map((p) => Promise.resolve(p).catch(() => {})));
        setBaiTap(soKetQuaCho());
    };

    return (
        <OMuc ten={t('ngoaiTuyen.tieuDe')}>
            {coTaiVe && !choTaiMoi && <OfflineCanGoi className="mt-2" />}
            {coTaiVe && (
                <div className="mt-1.5 border-b border-line pb-1">
                    <CongTac ten={t('ngoaiTuyen.tuTai')} moTa={t('ngoaiTuyen.tuTaiMoTa')} bat={tuTai} onDoi={datTuTai} />
                </div>
            )}

            <p className="mt-3">{coGi ? t('ngoaiTuyen.daTai', { chuDe: so(daTai.goi.length), the: so(soThe), chuong: so(cacChuong.length) }) : t('ngoaiTuyen.chuaCo')}</p>
            {mb !== null && <p className="text-label text-ink-2 tabular-nums">{t('ngoaiTuyen.dungLuong', { mb: so(mb) })}</p>}
            {coGi && (
                <details className="mt-1">
                    <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold underline-offset-2 hover:underline">{t('ngoaiTuyen.xemDanhSach')}</summary>
                    <ul className="divide-y divide-line border-y border-line">
                        {daTai.goi.map((g) => (
                            <DongDaTai key={`g-${g.slug}`} ten={g.topic.name} nhan={t('taiVe.xoa')} onXoa={() => void xoaChuDeTai(g.slug).then(docLai)} />
                        ))}
                        {cacChuong.map(([code, ch]) => (
                            <DongDaTai key={`c-${code}`} ten={ch.name} nhan={t('taiChuong.xoa')} onXoa={() => void xoaChuongTai(code).then(docLai)} />
                        ))}
                    </ul>
                </details>
            )}

            {coGi && (
                <div className="mt-3 flex flex-wrap gap-2">
                    {coTaiVe && (
                        <button type="button" onClick={() => void lamMoi()} disabled={dangLam} className={LOP_NUT}>
                            <RotateCw size={16} aria-hidden="true" className={dangLam ? 'animate-spin motion-reduce:animate-none' : ''} />
                            {t('ngoaiTuyen.lamMoi')}
                        </button>
                    )}
                    {viec.kieu !== 'hoi-xoa' && (
                        <button type="button" onClick={() => setViec({ kieu: 'hoi-xoa' })} disabled={dangLam} className={LOP_NUT}>
                            <Trash2 size={16} aria-hidden="true" />
                            {t('ngoaiTuyen.xoaHet')}
                        </button>
                    )}
                </div>
            )}
            {viec.kieu === 'hoi-xoa' && (
                <div className="lb-doi mt-3">
                    <p className="font-semibold">{t('ngoaiTuyen.xoaHetHoi')}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => void xoaHet()} className={LOP_NGUY}>
                            {t('ngoaiTuyen.xoaHetCo')}
                        </button>
                        <button type="button" onClick={() => setViec({ kieu: 'yen' })} className={LOP_NUT}>
                            {t('caiDat.huy')}
                        </button>
                    </div>
                </div>
            )}
            <p role="status" className={`mt-2 text-label tabular-nums empty:hidden ${viec.kieu === 'loi' ? 'font-semibold text-danger' : 'text-ink-2'}`}>
                {viec.kieu === 'lam-moi' && t('ngoaiTuyen.dangLamMoi', { xong: viec.xong, tong: viec.tong })}
                {viec.kieu === 'loi' && t('taiVe.loi')}
                {viec.kieu === 'da-xoa' && t('ngoaiTuyen.daXoaHet')}
            </p>

            {choGui > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <p className="min-w-0 flex-1 basis-48 text-label tabular-nums">{t('ngoaiTuyen.choGui', { luot: so(hang.cho), baiTap: so(baiTap), thayDoi: so(thayDoi) })}</p>
                    <button type="button" onClick={() => void guiNgay()} disabled={hang.dangGui} className={LOP_NUT}>
                        <Send size={16} aria-hidden="true" />
                        {t('ngoaiTuyen.guiNgay')}
                    </button>
                </div>
            )}
        </OMuc>
    );
}

/** Một chủ đề hay chương đã tải: tên và nút xoá khỏi máy. */
function DongDaTai({ ten, nhan, onXoa }: { ten: string; nhan: string; onXoa: () => void }) {
    return (
        <li className="flex items-center gap-2 py-1">
            <span className="min-w-0 flex-1 break-words">{ten}</span>
            <button type="button" onClick={onXoa} aria-label={`${nhan}: ${ten}`} title={nhan} className="grid size-11 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink">
                <Trash2 size={18} aria-hidden="true" />
            </button>
        </li>
    );
}

/**
 * Dữ liệu của bạn (G3 tuần 8): tải một file JSON; xoá tài khoản (xác nhận tại chỗ bằng email và mật khẩu, không dùng hộp thoại
 * của trình duyệt). Xin xoá xong thì dọn dữ liệu trên máy như khi đăng xuất, rồi cả trang Cài đặt thay bằng lời báo.
 */
function DuLieu({ email, hoiMatKhau, onDaXoa }: { email: string; hoiMatKhau: boolean; onDaXoa: (han: number) => void }) {
    const uid = useId();
    const [tai, setTai] = useState<'yen' | 'dang' | 'xong' | 'loi' | 'qua-nhieu'>('yen');
    const [moXoa, setMoXoa] = useState(false);
    const [nhapEmail, setNhapEmail] = useState('');
    const [matKhau, setMatKhau] = useState('');
    const [dangXoa, setDangXoa] = useState(false);
    const [loiO, setLoiO] = useState<{ email?: string; password?: string; chung?: string }>({});

    const taiVe = async () => {
        if (tai === 'dang') return;
        setTai('dang');
        try {
            await taiDuLieu();
            setTai('xong');
        } catch (e) {
            setTai(e instanceof LoiApi && e.trangThai === 429 ? 'qua-nhieu' : 'loi');
        }
    };

    const xoa = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (dangXoa) return;
        setLoiO({});
        setDangXoa(true);
        try {
            const han = await xinXoa(nhapEmail.trim(), hoiMatKhau ? matKhau : undefined);
            await donMay().catch(() => {});
            onDaXoa(han);
        } catch (loi) {
            if (loi instanceof LoiApi && loi.trangThai === 422 && (loi.loiCua('email') || loi.loiCua('password'))) {
                setLoiO({ email: loi.loiCua('email'), password: loi.loiCua('password') });
            } else {
                setLoiO({ chung: loi instanceof LoiApi && loi.trangThai === 0 ? t('loi.matMang') : loi instanceof LoiApi && loi.message && loi.ma ? loi.message : t('loi.chung') });
            }
            setDangXoa(false);
        }
    };

    const chuTai = { yen: '', dang: t('caiDat.dangTai'), xong: t('caiDat.daTai'), loi: t('loi.chung'), 'qua-nhieu': t('caiDat.taiDuLieuQuaNhieu') }[tai];

    return (
        <OMuc ten={t('caiDat.duLieu')} moTa={t('caiDat.taiDuLieuMoTa')}>
            <button type="button" onClick={() => void taiVe()} aria-busy={tai === 'dang' || undefined} className={`${LOP_NUT} mt-3`}>
                <Download size={18} aria-hidden="true" />
                {t('caiDat.taiDuLieu')}
            </button>
            <p role="status" className={`mt-2 text-label empty:hidden ${tai === 'loi' || tai === 'qua-nhieu' ? 'font-semibold text-danger' : 'text-ink-2'}`}>
                {chuTai}
            </p>

            <div className="mt-4 border-t border-line pt-4">
                {!moXoa ? (
                    <button type="button" onClick={() => setMoXoa(true)} className={LOP_NGUY}>
                        <Trash2 size={18} aria-hidden="true" />
                        {t('caiDat.xoaTaiKhoan')}
                    </button>
                ) : (
                    <form onSubmit={(e) => void xoa(e)} noValidate className="lb-doi space-y-4">
                        <p>{t('caiDat.xoaMoTa', { ngay: 7 })}</p>
                        <div>
                            <label htmlFor={`${uid}-xoa-email`} className="block font-semibold">
                                {t('caiDat.xoaNhapEmail')}
                            </label>
                            <input
                                id={`${uid}-xoa-email`}
                                type="email"
                                autoComplete="off"
                                value={nhapEmail}
                                placeholder={email}
                                onChange={(e) => setNhapEmail(e.target.value)}
                                aria-invalid={loiO.email ? true : undefined}
                                aria-describedby={loiO.email ? `${uid}-xoa-email-loi` : undefined}
                                className={LOP_NHAP}
                            />
                            {loiO.email && (
                                <p id={`${uid}-xoa-email-loi`} className="mt-1.5 text-label font-semibold text-danger">
                                    {loiO.email}
                                </p>
                            )}
                        </div>
                        {hoiMatKhau && (
                            <div>
                                <label htmlFor={`${uid}-xoa-mat-khau`} className="block font-semibold">
                                    {t('caiDat.xoaMatKhau')}
                                </label>
                                <input
                                    id={`${uid}-xoa-mat-khau`}
                                    type="password"
                                    autoComplete="current-password"
                                    value={matKhau}
                                    onChange={(e) => setMatKhau(e.target.value)}
                                    aria-invalid={loiO.password ? true : undefined}
                                    aria-describedby={loiO.password ? `${uid}-xoa-mat-khau-loi` : undefined}
                                    className={LOP_NHAP}
                                />
                                {loiO.password && (
                                    <p id={`${uid}-xoa-mat-khau-loi`} className="mt-1.5 text-label font-semibold text-danger">
                                        {loiO.password}
                                    </p>
                                )}
                            </div>
                        )}
                        <div className="flex flex-wrap gap-2">
                            <button type="submit" disabled={dangXoa} className={`${LOP_NGUY} font-bold`}>
                                {t('caiDat.xoaXacNhan')}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setMoXoa(false);
                                    setLoiO({});
                                }}
                                className={LOP_NUT}
                            >
                                {t('caiDat.huy')}
                            </button>
                        </div>
                        {loiO.chung && (
                            <p role="alert" className="text-label font-semibold text-danger">
                                {loiO.chung}
                            </p>
                        )}
                    </form>
                )}
            </div>
        </OMuc>
    );
}
