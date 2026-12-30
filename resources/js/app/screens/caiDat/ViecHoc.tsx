import { Check, Lock } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { chuLoi } from '../../components/ai/CongAi';
import { CongTac } from '../../components/CongTac';
import { DayChon } from '../../components/DayChon';
import { NutCap, PhieuTrinhDo } from '../../components/PhieuTrinhDo';
import { ngonNgu, t, type Khoa } from '../../i18n';
import { guiDongY } from '../../lib/ai';
import { api, LoiApi } from '../../lib/api';
import { capMacDinh, datTrinhDo, type DanhSachKhoaHoc } from '../../lib/khoaHoc';
import { TEN_CAP } from '../../lib/noiDung';
import { tenThu } from '../../lib/thu';
import { quenDaTai, useApi } from '../../lib/useApi';
import { DAILY_GOALS, NEW_COUNTS, REVIEW_LIMITS, useStore, type Lang, type NewCount, type ReviewLimit } from '../../state/store';
import { MUC_TIEU, useTaiKhoan, type HoSoMoi, type MucTieu } from '../../state/taiKhoan';
import { DongLuu, LOP_NUT, LOP_O, OMuc, useTheoTaiKhoan, type Tin } from './khung';

const TIENG = [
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

/** Ô bấm bật tắt nhỏ (thứ tiếng của nghĩa, ngày trong tuần, mục đích học): bật thì chữ đậm, màu nhấn. */
const LOP_CHIP = (on: boolean) =>
    `relative flex min-h-11 min-w-0 items-center justify-center text-center text-label leading-tight transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${
        on ? 'font-extrabold text-pen' : 'text-ink-2 hover:text-ink'
    }`;
const LOP_INPUT = 'absolute inset-0 appearance-none opacity-0';

/** Nhóm Việc học: trình độ của lộ trình, số từ mới, lịch học, nghĩa trên thẻ, mục tiêu, AI. */
export function ViecHoc() {
    const { settings, dispatch } = useStore();
    const { toi, capNhatHoSo } = useTaiKhoan();
    const theoTaiKhoan = useTheoTaiKhoan();
    const uid = useId();
    const [tin, setTin] = useState<Tin | null>(null);

    const luuHoSo = async (thayDoi: HoSoMoi) => {
        setTin(null);
        try {
            await capNhatHoSo(thayDoi);
            setTin({ loai: 'xong', chu: t('caiDat.daLuu') });
        } catch (e) {
            const chu = e instanceof LoiApi ? (Object.values(e.loiO)[0]?.[0] ?? (e.trangThai === 0 ? t('loi.matMang') : t('loi.chung'))) : t('loi.chung');
            setTin({ loai: 'loi', chu });
        }
    };
    const khoa = toi?.course;
    const cacCap = khoa ? [1, 2, 3, 4].filter((c) => c >= khoa.level_min && c <= khoa.level_max) : [];

    return (
        <>
            {theoTaiKhoan && <TrinhDoLoTrinh />}

            <div className={LOP_O}>
                <DayChon<NewCount>
                    to
                    ten={t('caiDat.tuMoiMoiLuot')}
                    name={`${uid}-tu-moi`}
                    value={settings.newPerSession}
                    onChange={(newPerSession) => dispatch({ type: 'settings', patch: { newPerSession } })}
                    options={NEW_COUNTS.map((n) => ({ value: n, label: n === 'all' ? t('chung.tatCa') : String(n) }))}
                />
                <p className="text-label text-ink-2">{t('caiDat.soTuMoiGiaiThich')}</p>
            </div>

            {theoTaiKhoan && <LichHoc />}

            <div className={LOP_O}>
                <fieldset className="min-w-0 sm:flex sm:items-center sm:gap-6">
                    <legend className="font-bold sm:float-left sm:flex-1">{t('caiDat.nghiaTrenThe')}</legend>
                    <div className="-ml-2 flex flex-wrap gap-x-2 sm:-mr-2 sm:ml-0 sm:justify-end">
                        {TIENG.map((l) => {
                            const on = settings.langs[l.id];
                            return (
                                <label key={l.id} className={`${LOP_CHIP(on)} cursor-pointer gap-x-1.5 px-2`}>
                                    <input
                                        type="checkbox"
                                        checked={on}
                                        onChange={() => dispatch({ type: 'settings', patch: { langs: { ...settings.langs, [l.id]: !on } } })}
                                        className={`${LOP_INPUT} cursor-pointer`}
                                    />
                                    {t(l.khoa)}
                                    <Check size={14} strokeWidth={3} aria-hidden="true" className={`shrink-0 ${on ? '' : 'invisible'}`} />
                                </label>
                            );
                        })}
                    </div>
                </fieldset>
            </div>

            {khoa && (
                <OMuc ten={t('caiDat.mucTieuHoc')}>
                    <fieldset className="mt-1">
                        <legend className="text-label font-semibold text-ink-2">{t('caiDat.hocDeLam')}</legend>
                        <div className="grid grid-cols-2 gap-x-2 md:grid-cols-3">
                            {MUC_TIEU.map((m) => {
                                const on = khoa.goal === m;
                                return (
                                    <label key={m} className={`${LOP_CHIP(on)} cursor-pointer !justify-start gap-1.5 py-1.5 !text-left`}>
                                        <input type="radio" name={`${uid}-muc-dich`} checked={on} onChange={() => void luuHoSo({ goal: m })} className={`${LOP_INPUT} cursor-pointer`} />
                                        {on && <Check size={14} strokeWidth={3} aria-hidden="true" className="lb-nay shrink-0" />}
                                        {t(TEN_MUC_TIEU[m])}
                                    </label>
                                );
                            })}
                        </div>
                    </fieldset>
                    <div className="mt-4">
                        <DayCap ten={t('caiDat.capMuonDat')} cac={cacCap} value={khoa.target_level ?? null} onChange={(target_level) => void luuHoSo({ target_level })} />
                    </div>
                </OMuc>
            )}

            {theoTaiKhoan && <MucAi cacCap={cacCap} luuHoSo={luuHoSo} />}
            <DongLuu tin={tin} />
        </>
    );
}

/** Dãy cấp A1 … B2; tên đầy đủ ("B1 · Trung cấp") chỉ cho trình đọc màn hình. */
function DayCap({ ten, cac, value, onChange }: { ten: string; cac: number[]; value: number | null; onChange: (cap: number) => void }) {
    const uid = useId();
    if (cac.length === 0) return null;
    return (
        <DayChon<number>
            ten={ten}
            name={uid}
            value={value}
            onChange={onChange}
            options={cac.map((c) => ({ value: c, label: TEN_CAP[c] ?? c, doc: t(TRINH_DO[c as keyof typeof TRINH_DO]) }))}
        />
    );
}

/** Trình độ của người học trong lộ trình: Lộ trình, Chủ đề mở sẵn theo cấp này. Đổi ở đây là đổi hẳn (ở các màn khác chỉ là xem thử). */
function TrinhDoLoTrinh() {
    const { duLieu, taiLai } = useApi<DanhSachKhoaHoc>('/khoa-hoc');
    const [mo, setMo] = useState(false);
    const [loi, setLoi] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    const meta = duLieu?.meta;
    const chuong = duLieu?.data.chapters ?? [];
    if (!meta || meta.levels.length === 0) return null;
    const cap = capMacDinh(meta, chuong);
    if (cap === null) return null;
    const cuaCap = (l: number) => chuong.filter((c) => c.level === l);
    const biKhoa = (l: number) => cuaCap(l).length > 0 && cuaCap(l).every((c) => c.locked);

    const chon = async (l: number) => {
        if (l === cap) return;
        setLoi(false);
        try {
            await datTrinhDo(l);
            quenDaTai();
            taiLai();
        } catch {
            setLoi(true);
        }
    };

    return (
        <OMuc ten={t('caiDat.trinhDoLoTrinh')}>
            <div className="mt-1 flex items-center gap-3.5">
                <span aria-hidden="true" className="shrink-0 font-display text-headline leading-none font-bold text-pen">
                    {TEN_CAP[cap] ?? cap}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block leading-tight font-bold">
                        <span className="sr-only">{TEN_CAP[cap] ?? cap}, </span>
                        {t(`khoaHoc.capTen.${cap}` as Khoa)}
                    </span>
                    <Link to="/khoa-hoc/xep-trinh-do" className="inline-flex min-h-11 items-center text-label font-semibold text-ink-2 underline underline-offset-3 hover:text-ink">
                        {t('xepTrinhDo.loiVaoKhach')}
                    </Link>
                </span>
                <NutCap tran ref={nut} onClick={() => setMo(true)} aria-label={t('caiDat.doiTrinhDo')}>
                    {t('khoaHoc.doi')}
                </NutCap>
            </div>
            {loi && (
                <p role="alert" className="mt-2 text-label font-semibold text-danger">
                    {t('khoaHoc.khongLuuDuoc')}
                </p>
            )}
            {mo && (
                <PhieuTrinhDo
                    tieuDe={t('caiDat.trinhDoLoTrinh')}
                    cac={meta.levels.map((l) => ({
                        cap: l,
                        khoa: biKhoa(l),
                        phu: l === cap ? t('khoaHoc.dangHocCap') : biKhoa(l) ? 'Premium' : t('khoaHoc.nChuong', { n: cuaCap(l).length }),
                    }))}
                    chon={cap}
                    onChon={(l) => void chon(l)}
                    onDong={() => setMo(false)}
                    nut={nut}
                />
            )}
        </OMuc>
    );
}

/** Lịch học: mục tiêu mỗi ngày, ngày học trong tuần, số thẻ ôn tối đa. Chỉ khi cài đặt lưu theo tài khoản. */
function LichHoc() {
    const { settings, dispatch } = useStore();
    const uid = useId();
    const ngay = settings.studyDays;
    const doiNgay = (thu: number) => {
        const moi = ngay.includes(thu) ? ngay.filter((d) => d !== thu) : [...ngay, thu].sort((a, b) => a - b);
        if (moi.length > 0) dispatch({ type: 'settings', patch: { studyDays: moi } });
    };

    return (
        <OMuc ten={t('caiDat.lichHoc')}>
            <div className="mt-1 grid gap-3">
                <div>
                    <DayChon<number>
                        ten={t('caiDat.mucTieuNgay')}
                        name={`${uid}-muc-tieu-ngay`}
                        value={settings.dailyGoal}
                        onChange={(dailyGoal) => dispatch({ type: 'settings', patch: { dailyGoal } })}
                        options={[...new Set([...DAILY_GOALS, settings.dailyGoal])].sort((a, b) => a - b).map((n) => ({ value: n, label: String(n) }))}
                    />
                    <p className="mt-2 text-label text-ink-2">{t('caiDat.mucTieuNgayMoTa')}</p>
                </div>
                <fieldset aria-describedby={`${uid}-ngay-mo-ta`} className="min-w-0">
                    <legend className="font-semibold">{t('caiDat.ngayHocTrongTuan')}</legend>
                    <div className="grid grid-cols-7 gap-1.5">
                        {[1, 2, 3, 4, 5, 6, 7].map((thu) => {
                            const on = ngay.includes(thu);
                            // Luôn còn ít nhất một ngày học
                            const cuoi = on && ngay.length === 1;
                            return (
                                <label key={thu} className={`${LOP_CHIP(on)} min-h-13 flex-col gap-0.5 ${cuoi ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                                    <input
                                        type="checkbox"
                                        checked={on}
                                        disabled={cuoi}
                                        aria-label={tenThu(thu, 'long')}
                                        onChange={() => doiNgay(thu)}
                                        className={`${LOP_INPUT} cursor-[inherit]`}
                                    />
                                    <span aria-hidden="true">{tenThu(thu, ngonNgu() === 'vi' ? 'narrow' : 'short')}</span>
                                    <Check size={14} strokeWidth={3} aria-hidden="true" className={on ? '' : 'invisible'} />
                                </label>
                            );
                        })}
                    </div>
                    <p id={`${uid}-ngay-mo-ta`} className="mt-2 text-label text-ink-2">
                        {t('caiDat.ngayHocMoTa')}
                    </p>
                </fieldset>
                <div>
                    <DayChon<ReviewLimit>
                        ten={t('caiDat.onToiDa')}
                        name={`${uid}-on-toi-da`}
                        value={settings.reviewLimit}
                        onChange={(reviewLimit) => dispatch({ type: 'settings', patch: { reviewLimit } })}
                        options={REVIEW_LIMITS.map((n) => ({ value: n, label: n === 0 ? t('caiDat.khongGioiHan') : String(n) }))}
                    />
                    <p className="mt-2 text-label text-ink-2">{t('caiDat.onToiDaMoTa')}</p>
                </div>
            </div>
        </OMuc>
    );
}

/** AI: đã đồng ý thì rút được; chưa khai, chưa đủ tuổi, chưa đồng ý thì một câu giải thích. AI chưa mở cho tài khoản này thì ẩn. */
function MucAi({ cacCap, luuHoSo }: { cacCap: number[]; luuHoSo: (thayDoi: HoSoMoi) => Promise<void> }) {
    const { toi, nhanToi, taiLaiToi } = useTaiKhoan();
    const [loi, setLoi] = useState<string | null>(null);
    const [dangGui, setDangGui] = useState(false);
    const ai = toi?.ai;
    if (!ai || ai.state === 'hidden') return null;

    const gui = async (viec: () => Promise<void>) => {
        setLoi(null);
        setDangGui(true);
        try {
            await viec();
        } catch (e) {
            setLoi(chuLoi(e));
        } finally {
            setDangGui(false);
        }
    };

    return (
        <OMuc ten={t('ai.caiDat.tieuDe')}>
            {ai.state === 'ready' ? (
                <>
                    <div className="mt-1.5">
                        <CongTac
                            ten={t('ai.caiDat.tuGiaiThich')}
                            moTa={t('ai.caiDat.tuGiaiThichMoTa')}
                            bat={toi?.settings.ai_auto_explain === true}
                            tat={dangGui}
                            onDoi={(bat) =>
                                void gui(async () => {
                                    await api.sua('/toi/cai-dat', { ai_auto_explain: bat });
                                    await taiLaiToi();
                                })
                            }
                        />
                    </div>
                    <div className="mt-3">
                        <DayCap ten={t('caiDat.trinhDoAi')} cac={cacCap} value={toi?.course?.level ?? null} onChange={(level) => void luuHoSo({ level })} />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line pt-3">
                        <p className="min-w-0 flex-1 basis-48 text-label text-ink-2">{t('ai.caiDat.daDongY')}</p>
                        <button
                            type="button"
                            disabled={dangGui}
                            onClick={() =>
                                void gui(async () => {
                                    const { data } = await guiDongY(false, 'consent_version' in ai ? ai.consent_version : '');
                                    nhanToi(data);
                                })
                            }
                            className={LOP_NUT}
                        >
                            {t('ai.caiDat.rut')}
                        </button>
                    </div>
                </>
            ) : (
                <p className="mt-2 flex items-start gap-2 text-ink-2">
                    <Lock size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
                    {ai.state === 'need_birth_date' ? t('ai.caiDat.chuaKhai') : ai.state === 'underage' ? t('ai.chuaDuTuoi', { tuoi: ai.min_age }) : t('ai.caiDat.chuaDongY')}
                </p>
            )}
            {loi && (
                <p role="alert" className="mt-2 text-label font-semibold text-danger">
                    {loi}
                </p>
            )}
        </OMuc>
    );
}
