import { Download } from 'lucide-react';
import { OfflineCanGoi } from '../components/Goi';
import { coOffline } from '../lib/goi';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { chuLoi } from '../components/ai/CongAi';
import { Choice } from '../components/Choice';
import { MayDangNhap } from '../components/MayDangNhap';
import { MucLucTrang } from '../components/MucLucTrang';
import { Sheet } from '../components/Shell';
import { CAC_NGON_NGU, ghiCookieNgonNgu, laMaNgonNgu, ngonNgu, so, t, trang, type Khoa, type MaNgonNgu } from '../i18n';
import { guiDongY } from '../lib/ai';
import { api, LoiApi } from '../lib/api';
import { useCaiApp } from '../lib/caiApp';
import { taiDuLieu, xinXoa } from '../lib/taiKhoanDuLieu';
import { batPush, dangCoPush, GIO_NHAC, guiLaiPush, tatPush, type KetQuaPush, type NhacHocApi } from '../lib/nhacHoc';
import { cacMuiGio } from '../lib/muiGio';
import { tenThu } from '../lib/thu';
import { cacGoi, donMay, KHO_API, taiNhieu, xoaChuDeTai, xoaHetTai, type GoiChuDe } from '../lib/offline';
import { guiLaiKetQua, soKetQuaCho } from '../lib/baiTap';
import { guiDi, useHangCho } from '../lib/hangCho';
import { guiGhiSau, useGhiSau } from '../lib/ghiSau';
import { cacChuongTai, taiChuong, xoaChuongTai, type ChuongTai } from '../lib/taiVe';
import { laGiaoDienL } from '../lib/giaoDien';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { DAILY_GOALS, NEW_COUNTS, REVIEW_LIMITS, canPersist, useStore, useTuTaiChuDe, type FontSize, type Lang, type NewCount, type ReviewLimit, type Season, type Settings, type Theme } from '../state/store';
import { coMatKhau, MUC_TIEU, useTaiKhoan, type HoSoMoi, type MucTieu, type TrangThaiLuu } from '../state/taiKhoan';

const SEASON_NAME = { spring: 'caiDat.muaXuan', summer: 'caiDat.muaHa', autumn: 'caiDat.muaThu', winter: 'caiDat.muaDong' } as const satisfies Record<Exclude<Season, 'auto'>, Khoa>;
const LANGS = [
    { id: 'vi', khoa: 'ngonNgu.vi' },
    { id: 'en', khoa: 'ngonNgu.en' },
    { id: 'zh', khoa: 'ngonNgu.zh' },
] as const satisfies readonly { id: Lang; khoa: Khoa }[];
const TEN_MUC_TIEU = {
    study_abroad: 'mucTieu.duHoc',
    vocational: 'mucTieu.hocNghe',
    work: 'mucTieu.diLam',
    exam: 'mucTieu.thi',
    travel: 'mucTieu.duLich',
    other: 'mucTieu.khac',
} as const satisfies Record<MucTieu, Khoa>;
const TRINH_DO = { 1: 'trinhDo.a1', 2: 'trinhDo.a2', 3: 'trinhDo.b1', 4: 'trinhDo.b2' } as const satisfies Record<number, Khoa>;
const LUU = { 'dang-luu': 'caiDat.dangLuu', 'da-luu': 'caiDat.daLuu', loi: 'caiDat.luuLoi' } as const satisfies Record<Exclude<TrangThaiLuu, 'yen'>, Khoa>;

export function CaiDat() {
    const { settings, season, dispatch } = useStore();
    const { trangThai, toi, luu } = useTaiKhoan();
    useTitle(t('khung.caiDat'));
    const [saving] = useState(canPersist);
    const uid = useId();
    const goc = useRef<HTMLDivElement>(null);
    const set = (patch: Partial<Settings>) => dispatch({ type: 'settings', patch });
    const coTaiKhoan = trangThai === 'xong' && toi !== null;
    // Khách xem thử dùng chung một tài khoản: cài đặt giao diện của mỗi người chỉ nằm trên trình duyệt
    const theoTaiKhoan = coTaiKhoan && !toi.guest;
    // G3 tuần 8: vừa xin xoá tài khoản (phiên đã hết): chỉ còn lời báo và đường về trang chủ
    const [daXoa, setDaXoa] = useState<number | null>(null);

    if (daXoa !== null) {
        return (
            <Sheet className="mx-auto max-w-[720px] px-5 py-6 md:px-8">
                <h1 className="text-headline font-bold">{t('caiDat.xoaTaiKhoan')}</h1>
                <p role="status" className="mt-4 text-body">
                    {t('caiDat.xoaDaNhan', { ngay: new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'long' }).format(new Date(daXoa * 1000)) })}
                </p>
                <p className="mt-6">
                    <a href="/" className="inline-flex min-h-11 items-center font-semibold text-tim underline-offset-2 hover:underline">
                        {t('caiDat.veTrangChu')}
                    </a>
                </p>
            </Sheet>
        );
    }

    return (
        <Sheet className="mx-auto max-w-[720px] px-5 py-6 md:px-8">
            <div ref={goc}>
            <h1 className="text-headline font-bold">{t('khung.caiDat')}</h1>
            {theoTaiKhoan ? (
                <p className="mt-1 text-ink-2">
                    {t('caiDat.luuTheoTaiKhoan')}{' '}
                    <span role="status" className={luu === 'loi' ? 'font-semibold text-danger' : ''}>
                        {luu === 'yen' ? '' : t(LUU[luu])}
                    </span>
                </p>
            ) : (
                <p role={saving ? undefined : 'alert'} className={`mt-1 ${saving ? 'text-ink-2' : 'font-semibold text-danger'}`}>
                    {saving ? t('caiDat.luuTrenTrinhDuyet') : t('caiDat.biChanLuu')}
                </p>
            )}
            {/* Giao diện L, đợt 5a: trang dài, có mục lục nhảy tới từng mục */}
            {laGiaoDienL() && <MucLucTrang goc={goc} nhan={t('caiDat.denMuc')} />}

            <div className="mt-6 space-y-6">
                <NgonNguGiaoDien theoTaiKhoan={theoTaiKhoan} />
                <Choice<Theme>
                    legend={t('caiDat.giaoDien')}
                    name={`${uid}-giao-dien`}
                    value={settings.theme}
                    onChange={(theme) => set({ theme })}
                    options={[
                        { value: 'light', label: t('caiDat.sang') },
                        { value: 'dark', label: t('caiDat.toi') },
                    ]}
                />
                <Choice<FontSize>
                    legend={t('caiDat.coChu')}
                    name={`${uid}-co-chu`}
                    value={settings.fontSize}
                    onChange={(fontSize) => set({ fontSize })}
                    options={[
                        { value: 'sm', label: t('caiDat.nho') },
                        { value: 'md', label: t('caiDat.vua') },
                        { value: 'lg', label: t('caiDat.lon') },
                    ]}
                />
                <Choice<Season>
                    legend={t('caiDat.canhTheoMua')}
                    name={`${uid}-mua`}
                    value={settings.season}
                    onChange={(s) => set({ season: s })}
                    options={[
                        { value: 'auto', label: t('caiDat.theoThang', { mua: t(SEASON_NAME[season]) }) },
                        { value: 'spring', label: t('caiDat.xuan') },
                        { value: 'summer', label: t('caiDat.ha') },
                        { value: 'autumn', label: t('caiDat.thu') },
                        { value: 'winter', label: t('caiDat.dong') },
                    ]}
                />

                <TroNang />

                <fieldset>
                    <legend className="text-label font-semibold">{t('caiDat.nghiaTrenThe')}</legend>
                    <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                        {LANGS.map((l) => (
                            <label key={l.id} className="flex min-h-11 cursor-pointer items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={settings.langs[l.id]}
                                    onChange={() => set({ langs: { ...settings.langs, [l.id]: !settings.langs[l.id] } })}
                                    className="size-5"
                                />
                                {t(l.khoa)}
                            </label>
                        ))}
                    </div>
                </fieldset>

                <Choice<NewCount>
                    legend={t('caiDat.tuMoiMoiLuot')}
                    name={`${uid}-tu-moi`}
                    value={settings.newPerSession}
                    onChange={(newPerSession) => set({ newPerSession })}
                    options={NEW_COUNTS.map((n) => ({ value: n, label: n === 'all' ? t('chung.tatCa') : String(n) }))}
                />
            </div>

            {theoTaiKhoan && <LichHoc />}
            {theoTaiKhoan && <NhacHocPhan email={toi.email} />}
            {theoTaiKhoan && <MucAi />}
            <GoiPhan />
            {coTaiKhoan && <TaiKhoanPhan onDaXoa={setDaXoa} />}
            </div>
        </Sheet>
    );
}

/** Trợ năng (G3 tuần 5): tương phản cao, giảm chuyển động. Lưu như sáng, tối (khách xem thử: chỉ trên trình duyệt). */
function TroNang() {
    const { settings, dispatch } = useStore();
    const uid = useId();
    const o = [
        { khoa: 'highContrast', ten: t('caiDat.tuongPhanCao'), moTa: t('caiDat.tuongPhanCaoMoTa') },
        { khoa: 'reducedMotion', ten: t('caiDat.giamChuyenDong'), moTa: t('caiDat.giamChuyenDongMoTa') },
    ] as const;

    return (
        <fieldset>
            <legend className="text-label font-semibold">{t('caiDat.troNang')}</legend>
            <div className="mt-2 space-y-2">
                {o.map((x) => (
                    <label key={x.khoa} className="flex min-h-11 cursor-pointer items-start gap-3">
                        <input
                            type="checkbox"
                            checked={settings[x.khoa]}
                            aria-describedby={`${uid}-${x.khoa}`}
                            onChange={(e) => dispatch({ type: 'settings', patch: { [x.khoa]: e.target.checked } })}
                            className="mt-1 size-5 shrink-0 accent-tim"
                        />
                        <span>
                            <span className="font-semibold">{x.ten}</span>
                            <span id={`${uid}-${x.khoa}`} className="block text-label text-ink-2">
                                {x.moTa}
                            </span>
                        </span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

/** Lịch học (G3 tuần 5): ngày học trong tuần, số thẻ ôn tối đa mỗi ngày. Chỉ khi cài đặt lưu theo tài khoản. */
function LichHoc() {
    const { settings, dispatch } = useStore();
    const uid = useId();
    const ngay = settings.studyDays;
    const doiNgay = (thu: number) => {
        const moi = ngay.includes(thu) ? ngay.filter((d) => d !== thu) : [...ngay, thu].sort((a, b) => a - b);
        if (moi.length > 0) dispatch({ type: 'settings', patch: { studyDays: moi } });
    };

    return (
        <section aria-labelledby={`${uid}-lich`} className="mt-10 space-y-6 border-t border-line pt-6">
            <h2 id={`${uid}-lich`} className="text-title font-bold">
                {t('caiDat.lichHoc')}
            </h2>
            <div>
                <Choice<number>
                    legend={t('caiDat.mucTieuNgay')}
                    name={`${uid}-muc-tieu-ngay`}
                    value={settings.dailyGoal}
                    onChange={(dailyGoal) => dispatch({ type: 'settings', patch: { dailyGoal } })}
                    options={[...new Set([...DAILY_GOALS, settings.dailyGoal])].sort((a, b) => a - b).map((n) => ({ value: n, label: String(n) }))}
                />
                <p className="mt-1 text-label text-ink-2">{t('caiDat.mucTieuNgayMoTa')}</p>
            </div>
            {/* Giao diện L, đợt 4: số từ mới mỗi lượt chuyển từ Hôm nay sang đây */}
            {laGiaoDienL() && (
                <div>
                    <Choice<NewCount>
                        legend={t('homNay.soTuMoi')}
                        name={`${uid}-so-tu-moi`}
                        value={settings.newPerSession}
                        onChange={(n) => dispatch({ type: 'settings', patch: { newPerSession: n } })}
                        options={NEW_COUNTS.map((n) => ({ value: n, label: n === 'all' ? t('chung.tatCa') : String(n) }))}
                    />
                    <p className="mt-1 text-label text-ink-2">{t('caiDat.soTuMoiGiaiThich')}</p>
                </div>
            )}
            <fieldset aria-describedby={`${uid}-ngay-mo-ta`}>
                <legend className="text-label font-semibold">{t('caiDat.ngayHocTrongTuan')}</legend>
                <p id={`${uid}-ngay-mo-ta`} className="text-label text-ink-2">
                    {t('caiDat.ngayHocMoTa')}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                    {[1, 2, 3, 4, 5, 6, 7].map((thu) => {
                        const chon = ngay.includes(thu);
                        const cuoi = chon && ngay.length === 1;
                        return (
                            <label key={thu} className={`flex min-h-11 items-center gap-2 ${cuoi ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                                <input
                                    type="checkbox"
                                    checked={chon}
                                    disabled={cuoi}
                                    aria-label={tenThu(thu, 'long')}
                                    onChange={() => doiNgay(thu)}
                                    className="size-5 accent-tim"
                                />
                                <span aria-hidden="true">{tenThu(thu, 'short')}</span>
                            </label>
                        );
                    })}
                </div>
            </fieldset>
            <div>
                <Choice<ReviewLimit>
                    legend={t('caiDat.onToiDa')}
                    name={`${uid}-on-toi-da`}
                    value={settings.reviewLimit}
                    onChange={(reviewLimit) => dispatch({ type: 'settings', patch: { reviewLimit } })}
                    options={REVIEW_LIMITS.map((n) => ({ value: n, label: n === 0 ? t('caiDat.khongGioiHan') : String(n) }))}
                />
                <p className="mt-1 text-label text-ink-2">{t('caiDat.onToiDaMoTa')}</p>
            </div>
        </section>
    );
}

/** AI: đã đồng ý thì rút được; chưa khai, chưa đủ tuổi, chưa đồng ý thì một câu giải thích. AI chưa mở cho tài khoản này thì ẩn. */
function MucAi() {
    const { toi, nhanToi, taiLaiToi } = useTaiKhoan();
    const uid = useId();
    const [loi, setLoi] = useState<string | null>(null);
    const [dangGui, setDangGui] = useState(false);
    const ai = toi?.ai;
    if (!ai || ai.state === 'hidden') return null;

    const rut = async () => {
        setLoi(null);
        setDangGui(true);
        try {
            const { data } = await guiDongY(false, 'consent_version' in ai ? ai.consent_version : '');
            nhanToi(data);
        } catch (e) {
            setLoi(chuLoi(e));
        } finally {
            setDangGui(false);
        }
    };

    return (
        <section aria-labelledby={`${uid}-ai`} className="mt-10 border-t border-line pt-6">
            <h2 id={`${uid}-ai`} className="text-title font-bold">
                {t('ai.caiDat.tieuDe')}
            </h2>
            {ai.state === 'ready' ? (
                <>
                    <p className="mt-2">{t('ai.caiDat.daDongY')}</p>
                    <button
                        type="button"
                        onClick={() => void rut()}
                        disabled={dangGui}
                        className="mt-3 inline-flex min-h-11 items-center rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60"
                    >
                        {t('ai.caiDat.rut')}
                    </button>
                    <label className="mt-5 flex min-h-11 items-start gap-3">
                        <input
                            type="checkbox"
                            checked={toi?.settings.ai_auto_explain === true}
                            disabled={dangGui}
                            aria-describedby={`${uid}-tu-mo-ta`}
                            onChange={async (e) => {
                                setLoi(null);
                                setDangGui(true);
                                try {
                                    await api.sua('/toi/cai-dat', { ai_auto_explain: e.target.checked });
                                    await taiLaiToi();
                                } catch (er) {
                                    setLoi(chuLoi(er));
                                } finally {
                                    setDangGui(false);
                                }
                            }}
                            className="mt-1 size-5 shrink-0 accent-tim"
                        />
                        <span>
                            <span className="font-semibold">{t('ai.caiDat.tuGiaiThich')}</span>
                            <span id={`${uid}-tu-mo-ta`} className="block text-label text-ink-2">
                                {t('ai.caiDat.tuGiaiThichMoTa')}
                            </span>
                        </span>
                    </label>
                </>
            ) : (
                <p className="mt-2 text-ink-2">
                    {ai.state === 'need_birth_date' ? t('ai.caiDat.chuaKhai') : ai.state === 'underage' ? t('ai.chuaDuTuoi', { tuoi: ai.min_age }) : t('ai.caiDat.chuaDongY')}
                </p>
            )}
            {loi && (
                <p role="alert" className="mt-2 text-label font-semibold text-danger">
                    {loi}
                </p>
            )}
        </section>
    );
}

/** G4 tuần 2: gói đang dùng và link tới màn Gói của tôi. */
function GoiPhan() {
    const { toi } = useTaiKhoan();
    const uid = useId();
    if (!toi?.plan) return null;
    return (
        <section aria-labelledby={`${uid}-goi`} className="mt-10 border-t border-line pt-6">
            <h2 id={`${uid}-goi`} className="text-title font-bold">
                {t('caiDat.goi')}
            </h2>
            <p className="mt-2">{toi.plan.open_access ? t('goi.betaNgan') : toi.plan.name}</p>
            <Link to="/goi" className="mt-1 inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                {t('goi.xemChiTiet')}
            </Link>
        </section>
    );
}

/** Mục tiêu học, trình độ, hồ sơ, máy đang đăng nhập và nút đăng xuất: chỉ có khi đã tải được tài khoản. */
function TaiKhoanPhan({ onDaXoa }: { onDaXoa: (han: number) => void }) {
    const { toi, capNhatHoSo } = useTaiKhoan();
    const uid = useId();
    const [tin, setTin] = useState<{ loai: 'xong' | 'loi'; chu: string } | null>(null);
    const [loiTen, setLoiTen] = useState<string | null>(null);
    const [ten, setTen] = useState(toi?.name ?? '');
    if (!toi) return null;

    const luuHoSo = async (thayDoi: HoSoMoi) => {
        setTin(null);
        try {
            await capNhatHoSo(thayDoi);
            setTin({ loai: 'xong', chu: t('caiDat.daLuu') });
            return true;
        } catch (e) {
            const chu = e instanceof LoiApi ? (Object.values(e.loiO)[0]?.[0] ?? (e.trangThai === 0 ? t('loi.matMang') : t('loi.chung'))) : t('loi.chung');
            setTin({ loai: 'loi', chu });
            return false;
        }
    };

    const muiGio = cacMuiGio(toi.timezone);
    const khoa = toi.course;

    return (
        <>
            {khoa && (
                <section aria-labelledby={`${uid}-muc-tieu`} className="mt-10 space-y-6 border-t border-line pt-6">
                    <h2 id={`${uid}-muc-tieu`} className="text-title font-bold">
                        {t('caiDat.mucTieuHoc')}
                    </h2>
                    <Choice<MucTieu | ''>
                        legend={t('caiDat.hocDeLam')}
                        name={`${uid}-muc-dich`}
                        value={khoa.goal ?? ''}
                        onChange={(goal) => void luuHoSo({ goal: goal || null })}
                        options={MUC_TIEU.map((m) => ({ value: m, label: t(TEN_MUC_TIEU[m]) }))}
                    />
                    <Choice<number>
                        legend={t('caiDat.trinhDo')}
                        name={`${uid}-trinh-do`}
                        value={khoa.level ?? 0}
                        onChange={(level) => void luuHoSo({ level })}
                        options={Object.entries(TRINH_DO)
                            .map(([so, k]) => ({ value: Number(so), label: t(k) }))
                            .filter((o) => o.value >= khoa.level_min && o.value <= khoa.level_max)}
                    />
                    <Choice<number>
                        legend={t('caiDat.capMuonDat')}
                        name={`${uid}-cap-muon-dat`}
                        value={khoa.target_level ?? 0}
                        onChange={(target_level) => void luuHoSo({ target_level })}
                        options={Object.entries(TRINH_DO)
                            .map(([so, k]) => ({ value: Number(so), label: t(k) }))
                            .filter((o) => o.value >= khoa.level_min && o.value <= khoa.level_max)}
                    />
                </section>
            )}

            <section aria-labelledby={`${uid}-tro-giup`} className="mt-10 border-t border-line pt-6">
                <h2 id={`${uid}-tro-giup`} className="text-title font-bold">
                    {t('hoTro.troGiup')}
                </h2>
                <ul className="mt-2">
                    <li>
                        <Link to="/tro-giup" className="inline-flex min-h-11 items-center font-semibold text-tim underline-offset-2 hover:underline">
                            {t('hoTro.faq')}
                        </Link>
                    </li>
                    <li>
                        <Link to="/lien-he" className="inline-flex min-h-11 items-center font-semibold text-tim underline-offset-2 hover:underline">
                            {t('hoTro.lienHe')}
                        </Link>
                    </li>
                </ul>
            </section>

            {toi.guest ? (
                <section className="mt-10 border-t border-line pt-6">
                    <p className="text-ink-2">{t('caiDat.xemThu')}</p>
                    <p role="status" className={`mt-3 min-h-6 text-label ${tin?.loai === 'loi' ? 'font-semibold text-danger' : 'text-ink-2'}`}>
                        {tin?.chu}
                    </p>
                </section>
            ) : (
                <section aria-labelledby={`${uid}-tai-khoan`} className="mt-10 border-t border-line pt-6">
                    <h2 id={`${uid}-tai-khoan`} className="text-title font-bold">
                        {t('caiDat.taiKhoan')}
                    </h2>
                    <p className="mt-2 text-ink-2">{t('caiDat.email', { email: toi.email })}</p>
                    {toi.google && <p className="mt-1 text-ink-2">{t('caiDat.daLienKetGoogle')}</p>}
                    <form
                        className="mt-4 flex flex-wrap items-end gap-3"
                        onSubmit={async (e) => {
                            e.preventDefault();
                            setLoiTen(null);
                            const tenMoi = ten.trim();
                            if (!tenMoi) return setLoiTen(t('caiDat.tenTrong'));
                            await luuHoSo({ name: tenMoi });
                        }}
                    >
                        <div className="min-w-60 flex-1">
                            <label htmlFor={`${uid}-ten`} className="block text-label font-semibold">
                                {t('caiDat.ten')}
                            </label>
                            <input
                                id={`${uid}-ten`}
                                value={ten}
                                maxLength={100}
                                autoComplete="name"
                                onChange={(e) => setTen(e.target.value)}
                                aria-invalid={loiTen ? true : undefined}
                                aria-describedby={loiTen ? `${uid}-ten-loi` : undefined}
                                className="mt-1.5 block min-h-11 w-full rounded-md border border-line-strong bg-paper px-3 py-2 text-body"
                            />
                            {loiTen && (
                                <p id={`${uid}-ten-loi`} className="mt-1.5 text-label text-danger">
                                    {loiTen}
                                </p>
                            )}
                        </div>
                        <button type="submit" className="min-h-11 rounded-md border border-line-strong px-4 font-semibold hover:bg-sunken">
                            {t('caiDat.luuTen')}
                        </button>
                    </form>

                    <div className="mt-5">
                        <label htmlFor={`${uid}-mui-gio`} className="block text-label font-semibold">
                            {t('caiDat.muiGio')}
                        </label>
                        <select
                            id={`${uid}-mui-gio`}
                            value={toi.timezone}
                            onChange={(e) => void luuHoSo({ timezone: e.target.value })}
                            aria-describedby={`${uid}-mui-gio-ghi-chu`}
                            className="mt-1.5 block min-h-11 w-full max-w-sm rounded-md border border-line-strong bg-paper px-3 text-body"
                        >
                            {muiGio.map((m) => (
                                <option key={m} value={m}>
                                    {m}
                                </option>
                            ))}
                        </select>
                        <p id={`${uid}-mui-gio-ghi-chu`} className="mt-1.5 text-label text-ink-2">
                            {t('caiDat.muiGioGhiChu')}
                        </p>
                    </div>
                    <p role="status" className={`mt-3 min-h-6 text-label ${tin?.loai === 'loi' ? 'font-semibold text-danger' : 'text-ink-2'}`}>
                        {tin?.chu}
                    </p>
                </section>
            )}

            {!toi.guest && <MayDangNhap />}

            {!toi.guest && <HocNgoaiTuyen />}

            {!toi.guest && <DuLieuPhan email={toi.email} hoiMatKhau={coMatKhau(toi)} onDaXoa={onDaXoa} />}

            <CaiApp />

            {!toi.guest && <DangXuat />}
        </>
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
    const uid = useId();
    // G4 tuần 2: gói không có học offline: báo ở đầu phần; cái đã tải vẫn hiện, vẫn xoá được
    const choTaiMoi = coOffline(useTaiKhoan().toi);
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
    const nut = 'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold hover:bg-sunken disabled:opacity-60';
    const nutXoa = 'inline-flex min-h-11 shrink-0 items-center rounded-md px-3 text-label font-semibold text-ink-2 hover:bg-sunken hover:text-ink';

    return (
        <section aria-labelledby={`${uid}-ngoai-tuyen`} className="mt-10 border-t border-line pt-6">
            <h2 id={`${uid}-ngoai-tuyen`} className="text-title font-bold">
                {t('ngoaiTuyen.tieuDe')}
            </h2>
            {!choTaiMoi && <OfflineCanGoi className="mt-2" />}
            <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-3">
                <input
                    type="checkbox"
                    checked={tuTai}
                    aria-describedby={`${uid}-tu-tai`}
                    onChange={(e) => datTuTai(e.target.checked)}
                    className="mt-1 size-5 shrink-0 accent-tim"
                />
                <span>
                    <span className="font-semibold">{t('ngoaiTuyen.tuTai')}</span>
                    <span id={`${uid}-tu-tai`} className="block text-label text-ink-2">
                        {t('ngoaiTuyen.tuTaiMoTa')}
                    </span>
                </span>
            </label>

            <p className="mt-4">
                {coGi ? t('ngoaiTuyen.daTai', { chuDe: so(daTai.goi.length), the: so(soThe), chuong: so(cacChuong.length) }) : t('ngoaiTuyen.chuaCo')}
            </p>
            {mb !== null && <p className="text-label text-ink-2 tabular-nums">{t('ngoaiTuyen.dungLuong', { mb: so(mb) })}</p>}
            {coGi && (
                <details className="mt-2 max-w-xl">
                    <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline-offset-2 hover:underline">{t('ngoaiTuyen.xemDanhSach')}</summary>
                    <ul className="border-t border-line">
                        {daTai.goi.map((g) => (
                            <li key={`g-${g.slug}`} className="flex items-center gap-3 border-b border-line py-1">
                                <span className="min-w-0 flex-1 break-words">{g.topic.name}</span>
                                <button
                                    type="button"
                                    onClick={() => void xoaChuDeTai(g.slug).then(docLai)}
                                    aria-label={`${t('taiVe.xoa')}: ${g.topic.name}`}
                                    className={nutXoa}
                                >
                                    {t('taiVe.xoa')}
                                </button>
                            </li>
                        ))}
                        {cacChuong.map(([code, ch]) => (
                            <li key={`c-${code}`} className="flex items-center gap-3 border-b border-line py-1">
                                <span className="min-w-0 flex-1 break-words">{ch.name}</span>
                                <button
                                    type="button"
                                    onClick={() => void xoaChuongTai(code).then(docLai)}
                                    aria-label={`${t('taiChuong.xoa')}: ${ch.name}`}
                                    className={nutXoa}
                                >
                                    {t('taiChuong.xoa')}
                                </button>
                            </li>
                        ))}
                    </ul>
                </details>
            )}

            {coGi && (
                <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" onClick={() => void lamMoi()} disabled={dangLam} className={nut}>
                        {t('ngoaiTuyen.lamMoi')}
                    </button>
                    {viec.kieu !== 'hoi-xoa' && (
                        <button type="button" onClick={() => setViec({ kieu: 'hoi-xoa' })} disabled={dangLam} className={nut}>
                            {t('ngoaiTuyen.xoaHet')}
                        </button>
                    )}
                </div>
            )}
            {viec.kieu === 'hoi-xoa' && (
                <div className="mt-3 max-w-xl border-y border-line py-3">
                    <p className="font-semibold">{t('ngoaiTuyen.xoaHetHoi')}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={() => void xoaHet()}
                            className="inline-flex min-h-11 items-center rounded-md border border-danger bg-sheet px-4 font-semibold text-danger hover:bg-danger-tint"
                        >
                            {t('ngoaiTuyen.xoaHetCo')}
                        </button>
                        <button type="button" onClick={() => setViec({ kieu: 'yen' })} className={nut}>
                            {t('caiDat.huy')}
                        </button>
                    </div>
                </div>
            )}
            <p role="status" className={`mt-2 min-h-6 text-label tabular-nums ${viec.kieu === 'loi' ? 'font-semibold text-danger' : 'text-ink-2'}`}>
                {viec.kieu === 'lam-moi' && t('ngoaiTuyen.dangLamMoi', { xong: viec.xong, tong: viec.tong })}
                {viec.kieu === 'loi' && t('taiVe.loi')}
                {viec.kieu === 'da-xoa' && t('ngoaiTuyen.daXoaHet')}
            </p>

            {choGui > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <p className="text-label tabular-nums">{t('ngoaiTuyen.choGui', { luot: so(hang.cho), baiTap: so(baiTap), thayDoi: so(thayDoi) })}</p>
                    <button type="button" onClick={() => void guiNgay()} disabled={hang.dangGui} className={nut}>
                        {t('ngoaiTuyen.guiNgay')}
                    </button>
                </div>
            )}
        </section>
    );
}

/**
 * Dữ liệu của bạn (G3 tuần 8): tải một file JSON; xoá tài khoản (xác nhận tại chỗ bằng email và mật khẩu, không dùng hộp thoại
 * của trình duyệt). Xin xoá xong thì dọn dữ liệu trên máy như khi đăng xuất, rồi cả trang Cài đặt thay bằng lời báo.
 */
function DuLieuPhan({ email, hoiMatKhau, onDaXoa }: { email: string; hoiMatKhau: boolean; onDaXoa: (han: number) => void }) {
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
    const oNhap = 'mt-1.5 block min-h-11 w-full max-w-sm rounded-md border border-line-strong bg-paper px-3 py-2 text-body';

    return (
        <section aria-labelledby={`${uid}-du-lieu`} className="mt-10 border-t border-line pt-6">
            <h2 id={`${uid}-du-lieu`} className="text-title font-bold">
                {t('caiDat.duLieu')}
            </h2>
            <p className="mt-2 text-ink-2">{t('caiDat.taiDuLieuMoTa')}</p>
            <button
                type="button"
                onClick={() => void taiVe()}
                aria-busy={tai === 'dang' || undefined}
                className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold hover:bg-sunken"
            >
                <Download size={18} aria-hidden="true" />
                {t('caiDat.taiDuLieu')}
            </button>
            <p role="status" className={`mt-2 min-h-6 text-label ${tai === 'loi' || tai === 'qua-nhieu' ? 'font-semibold text-danger' : 'text-ink-2'}`}>
                {chuTai}
            </p>

            {!moXoa ? (
                <button
                    type="button"
                    onClick={() => setMoXoa(true)}
                    className="mt-4 min-h-11 rounded-md border border-danger bg-sheet px-4 font-semibold text-danger hover:bg-danger-tint"
                >
                    {t('caiDat.xoaTaiKhoan')}
                </button>
            ) : (
                <form onSubmit={(e) => void xoa(e)} noValidate className="mt-4 space-y-4 border-y border-line py-4">
                    <p className="text-body">{t('caiDat.xoaMoTa', { ngay: 7 })}</p>
                    <div>
                        <label htmlFor={`${uid}-xoa-email`} className="block text-label font-semibold">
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
                            className={oNhap}
                        />
                        {loiO.email && (
                            <p id={`${uid}-xoa-email-loi`} className="mt-1.5 text-label text-danger">
                                {loiO.email}
                            </p>
                        )}
                    </div>
                    {hoiMatKhau && (
                        <div>
                            <label htmlFor={`${uid}-xoa-mat-khau`} className="block text-label font-semibold">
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
                                className={oNhap}
                            />
                            {loiO.password && (
                                <p id={`${uid}-xoa-mat-khau-loi`} className="mt-1.5 text-label text-danger">
                                    {loiO.password}
                                </p>
                            )}
                        </div>
                    )}
                    <div className="flex flex-wrap gap-3">
                        <button
                            type="submit"
                            disabled={dangXoa}
                            className="min-h-11 rounded-md border border-danger bg-sheet px-4 font-bold text-danger hover:bg-danger-tint disabled:opacity-60"
                        >
                            {t('caiDat.xoaXacNhan')}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setMoXoa(false);
                                setLoiO({});
                            }}
                            className="min-h-11 rounded-md border border-line-strong px-4 font-semibold hover:bg-sunken"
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
        </section>
    );
}

/** Cài app lên máy (PWA): nút cài của trình duyệt nếu có, iPhone thì cách thêm vào màn hình chính, đã cài thì báo. */
function CaiApp() {
    const uid = useId();
    const { cach, cai } = useCaiApp();
    return (
        <section aria-labelledby={`${uid}-cai`} className="mt-10 border-t border-line pt-6">
            <h2 id={`${uid}-cai`} className="text-title font-bold">
                {t('caiDat.caiApp')}
            </h2>
            <p className="mt-1.5 text-ink-2">{cach === 'da-cai' ? t('caiDat.daCaiApp') : t('caiDat.caiAppMoTa')}</p>
            {cach === 'nut' && (
                <button
                    type="button"
                    onClick={() => void cai()}
                    className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-md bg-tim px-5 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong"
                >
                    <Download size={18} aria-hidden="true" />
                    {t('caiDat.caiAppNut')}
                </button>
            )}
            {cach === 'ios' && <p className="mt-2 text-label">{t('caiDat.caiAppIos')}</p>}
            {cach === 'menu' && <p className="mt-2 text-label">{t('caiDat.caiAppKhac')}</p>}
        </section>
    );
}

/**
 * Đăng xuất bằng trang của máy chủ; trước đó gửi nốt lượt chấm và dọn dữ liệu của người này trên máy (chủ đề đã tải,
 * bản lưu khi mất mạng), để người dùng máy sau không thấy. Không có mạng thì không đăng xuất được: báo như vậy.
 */
function DangXuat() {
    const [tinh, setTinh] = useState<'yen' | 'dang-don' | 'can-mang'>('yen');
    const onSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (tinh === 'dang-don') return;
        if (!navigator.onLine) {
            setTinh('can-mang');
            return;
        }
        const form = e.currentTarget;
        setTinh('dang-don');
        void donMay().finally(() => form.submit());
    };
    return (
        <form method="post" action="/dang-xuat" onSubmit={onSubmit} className="mt-10 border-t border-line pt-6">
            <input type="hidden" name="_token" value={maCsrf()} />
            <button
                type="submit"
                disabled={tinh === 'dang-don'}
                className="min-h-12 rounded-md border border-line-strong px-5 font-semibold hover:bg-sunken disabled:opacity-60"
            >
                {t('caiDat.dangXuat')}
            </button>
            <p role="status" className="mt-2 min-h-6 text-label text-ink-2">
                {tinh === 'dang-don' ? t('caiDat.dangDon') : tinh === 'can-mang' ? t('caiDat.canMang') : null}
            </p>
        </form>
    );
}

function maCsrf(): string {
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
}

/** Tiếng giao diện: người có tài khoản riêng thì lưu vào hồ sơ, ai cũng được cookie; rồi bỏ bản API cũ và tải lại trang. */
function NgonNguGiaoDien({ theoTaiKhoan }: { theoTaiKhoan: boolean }) {
    const uid = useId();
    const [dangDoi, setDangDoi] = useState<MaNgonNgu | null>(null);
    const [loi, setLoi] = useState(false);
    const hienTai = laMaNgonNgu(ngonNgu()) ? (ngonNgu() as MaNgonNgu) : 'vi';

    const doi = async (ma: MaNgonNgu) => {
        if (ma === hienTai || dangDoi) return;
        setDangDoi(ma);
        setLoi(false);
        try {
            if (theoTaiKhoan) await api.sua('/toi/ho-so', { ui_locale: ma });
            ghiCookieNgonNgu(ma);
            if (typeof caches !== 'undefined') await caches.delete(KHO_API).catch(() => false);
            trang.taiLai();
        } catch {
            setDangDoi(null);
            setLoi(true);
        }
    };

    return (
        <div>
            <Choice<MaNgonNgu>
                legend={t('caiDat.ngonNguGiaoDien')}
                name={`${uid}-ngon-ngu`}
                value={dangDoi ?? hienTai}
                onChange={(ma) => void doi(ma)}
                options={CAC_NGON_NGU.map((ma) => ({ value: ma, label: <span lang={ma}>{t(`ngonNgu.tenRieng.${ma}`)}</span> }))}
            />
            {loi && (
                <p role="alert" className="mt-2 font-semibold text-danger">
                    {t('caiDat.doiNgonNguLoi')}
                </p>
            )}
        </div>
    );
}

/**
 * Nhắc học (G3 tuần 7): email và thông báo trên máy này, giờ nhắc theo múi giờ của tài khoản. Bật kênh đầu tiên khi chưa có
 * giờ thì đặt 20:00; tắt cả hai kênh thì tắt hẳn (time null).
 */
function NhacHocPhan({ email }: { email: string }) {
    const uid = useId();
    const { duLieu, sua } = useApi<{ data: NhacHocApi }>('/nhac-hoc');
    const [push, setPush] = useState(false);
    const [trangThai, setTrangThai] = useState<KetQuaPush | null>(null);
    const [dangBat, setDangBat] = useState(false);

    useEffect(() => {
        let con = true;
        void dangCoPush().then((dk) => {
            if (!con) return;
            setPush(dk !== null);
            if (dk) void guiLaiPush();
        });
        return () => {
            con = false;
        };
    }, []);

    if (!duLieu) return null;
    const d = duLieu.data;
    const luu = async (time: string | null, coEmail: boolean) => {
        sua((cu) => ({ data: { ...cu.data, time, email: coEmail } }));
        try {
            const r = await api.sua<{ data: NhacHocApi }>('/nhac-hoc', { time, email: coEmail });
            sua(() => r);
        } catch {
            sua((cu) => ({ data: { ...cu.data, time: d.time, email: d.email } }));
        }
    };
    const gioKhiBat = d.time ?? '20:00';
    const doiEmail = () => void luu(!d.email ? gioKhiBat : push ? d.time : null, !d.email);
    const doiPush = async () => {
        setDangBat(true);
        setTrangThai(null);
        if (push) {
            await tatPush().catch(() => {});
            setPush(false);
            if (!d.email) await luu(null, false);
        } else {
            const kq = await batPush(d.push_key);
            setTrangThai(kq);
            if (kq === 'bat') {
                setPush(true);
                if (d.time === null) await luu(gioKhiBat, d.email);
            }
        }
        setDangBat(false);
    };
    const cauTrangThai: Partial<Record<KetQuaPush, string>> = {
        'khong-ho-tro': t('caiDat.nhacKhongHoTro'),
        'bi-chan': t('caiDat.nhacBiChan'),
        loi: t('caiDat.nhacLoi'),
    };

    return (
        <section aria-labelledby={`${uid}-nhac`} className="mt-10 space-y-4 border-t border-line pt-6">
            <h2 id={`${uid}-nhac`} className="text-title font-bold">
                {t('caiDat.nhacHoc')}
            </h2>
            <p className="text-label text-ink-2">{t('caiDat.nhacHocMoTa')}</p>
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
                <input type="checkbox" checked={d.email} onChange={doiEmail} className="size-5 accent-tim" />
                {t('caiDat.nhacEmail', { email })}
            </label>
            <div>
                <button
                    type="button"
                    aria-pressed={push}
                    disabled={dangBat}
                    onClick={() => void doiPush()}
                    className={`min-h-11 rounded-md border px-4 font-semibold transition-colors duration-200 ${push ? 'border-tim bg-tim-tint text-ink' : 'border-line-strong hover:bg-sunken'}`}
                >
                    {t('caiDat.nhacPush')}
                </button>
                <p role="status" className="mt-1 min-h-6 text-label text-ink-2">
                    {trangThai ? (cauTrangThai[trangThai] ?? '') : ''}
                </p>
            </div>
            {d.time !== null && (
                <div>
                    <label htmlFor={`${uid}-gio`} className="text-label font-semibold">
                        {t('caiDat.nhacGio')}
                    </label>
                    <select
                        id={`${uid}-gio`}
                        value={d.time}
                        onChange={(e) => void luu(e.target.value, d.email)}
                        aria-describedby={`${uid}-mui-gio`}
                        className="mt-2 block min-h-11 rounded-md border border-line-strong bg-paper px-3 font-semibold tabular-nums"
                    >
                        {[...new Set([...GIO_NHAC, d.time])].sort().map((g) => (
                            <option key={g} value={g}>
                                {g}
                            </option>
                        ))}
                    </select>
                    <p id={`${uid}-mui-gio`} className="mt-1 text-label text-ink-2">
                        {t('caiDat.nhacMuiGio', { tz: d.timezone })}
                    </p>
                </div>
            )}
        </section>
    );
}

