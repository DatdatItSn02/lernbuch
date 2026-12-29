// Trang bìa của một đề (đề thi thử đợt 26): ảnh, tên đề, các phần thi và số phút, luật làm bài, thử loa, rồi một nút "Bắt đầu thi".
// Bắt đầu thì vào trình thi (/de-luyen/:id/thi); bài đang làm dở ở máy này thì là "Làm tiếp". Nội dung mọi phần được tải trước ở
// đây, để giữa giờ thi không phải chờ mạng.
import { ArrowRight, Check, ChevronRight, Clock, EyeOff, Headphones, Sparkles, Timer, Volume2, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { CongAi } from '../../components/ai/CongAi';
import { MoiNangCap } from '../../components/Goi';
import { NutVe } from '../../components/NutVe';
import { Phieu } from '../../components/Phieu';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { LoiApi } from '../../lib/api';
import { apiDe, type DeChiTiet, type LuotDaLam } from '../../lib/deLuyen';
import { nghe } from '../../lib/amThanh';
import { coBoGiong } from '../../lib/giongDoc';
import { canSpeak, germanVoices } from '../../lib/speech';
import { CAU_THU_LOA, TEN_PHAN_THI } from '../../lib/thi/cauLenh';
import { kyNangTuDo, loaiTuDo, phutVe, tachTenDe, type DeThi } from '../../lib/thi/deThi';
import { taiDeThi } from '../../lib/thi/taiDe';
import { baiMoi, boBai, choVao, datBai, hetPhanThi, ketQuaGanNhat, layBai, type BaiThi } from '../../lib/thi/trangThai';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';
import { NUT_GIAY_CHINH, NUT_GIAY_MUC, NUT_GIAY_VIEN, Ray } from '../thi/KhungThi';
import { AnhKyNang } from '../thi/ManPhu';

const KHUNG = 'mx-auto w-full max-w-[38.75rem] px-5';
/** Trang bìa trên máy tính (29/12): ảnh và nút vào thi bên trái, các phần thi và luật bên phải, thấy hết không phải cuộn. */
const HAI_COT = 'lg:grid lg:max-w-none lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:px-0';

export function DeLuyen() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiDe key={id} id={Number(id)} />;
}

function TaiDe({ id }: { id: number }) {
    const { duLieu, loi, taiLai } = useApi<{ data: DeChiTiet }>(`/de-luyen/${id}`);
    const de = duLieu?.data;
    useTitle(de?.title ?? t('deLuyen.tieuDe'));

    if (!de) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <div className={`${KHUNG} py-6`}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('deLuyen.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </div>
        );
    }
    return <Bia key={`${de.doing?.id ?? 0}/${de.attempts.length}`} de={de} taiLai={taiLai} />;
}

/** Đọc được tiếng Đức không: web có bộ giọng sẵn, hay máy có giọng tiếng Đức (Chrome nạp danh sách sau một nhịp: chờ tối đa 1,5 giây). */
function coGiongDuc(): Promise<boolean> {
    if (coBoGiong()) return Promise.resolve(true);
    if (!canSpeak()) return Promise.resolve(false);
    if (window.speechSynthesis.getVoices().length > 0) return Promise.resolve(germanVoices().length > 0);
    return new Promise((tra) => {
        const hen = window.setTimeout(() => tra(germanVoices().length > 0), 1500);
        window.speechSynthesis.addEventListener(
            'voiceschanged',
            () => {
                window.clearTimeout(hen);
                tra(germanVoices().length > 0);
            },
            { once: true },
        );
    });
}

type Loa = 'chua' | 'dang' | 'tot' | 'khong' | 'loi';
type PhieuMo = 'giong' | 'ai' | 'bo' | null;

function chuLoi(x: unknown): string {
    return x instanceof LoiApi && x.ma !== null && x.ma !== 'mat_mang' && x.message ? x.message : t('thi.bia.loiBatDau');
}

function Bia({ de, taiLai }: { de: DeChiTiet; taiLai: () => void }) {
    const navigate = useNavigate();
    const { toi } = useTaiKhoan();
    const chiXem = toi?.guest === true;
    const chung = toi?.shared === true;
    const [thi, setThi] = useState<DeThi | null>(null);
    const [loiTai, setLoiTai] = useState(false);
    const [lanTai, setLanTai] = useState(0);
    const [bai, setBai] = useState<BaiThi | null>(() => layBai(de.id));
    const [loa, setLoa] = useState<Loa>('chua');
    const [phieu, setPhieu] = useState<PhieuMo>(null);
    const [dangGui, setDangGui] = useState(false);
    const [loi, setLoi] = useState<{ chu: string; api: LoiApi | null } | null>(null);

    // Tải trước nội dung mọi phần; nút Bắt đầu chỉ bật khi đủ
    useEffect(() => {
        let con = true;
        taiDeThi(de).then(
            (d) => con && setThi(d),
            () => con && setLoiTai(true),
        );
        return () => {
            con = false;
        };
    }, [de, lanTai]);

    // Bài lưu ở máy mà máy chủ đã chốt lượt (quá hạn, hay nộp từ máy khác): bỏ bài lưu, hiện kết quả của lượt đó
    const luotLuu = bai?.luot ?? null;
    useEffect(() => {
        if (luotLuu === null) return;
        let con = true;
        apiDe.luot(luotLuu).then(
            (r) => {
                if (!con || r.data.status !== 'done') return;
                boBai(de.id);
                setBai(null);
                taiLai();
            },
            (e: unknown) => {
                if (!con || !(e instanceof LoiApi) || e.trangThai !== 404) return;
                boBai(de.id);
                setBai(null);
            },
        );
        return () => {
            con = false;
        };
    }, [luotLuu, de.id, taiLai]);

    // Đề có phần chế độ thi chưa trình bày được (dạng câu hỏi lạ, bài nghe không lời thoại): không cho bắt đầu, kể cả làm tiếp
    const khongLamDuoc = (thi?.khongLamDuoc.length ?? 0) > 0;
    const coNghe = de.parts.some((p) => p.skill === 'listen');
    // Đề có bài viết tự do hay bài nói: một dòng luật nói ai chấm (tờ đề chưa tải xong thì đoán theo kỹ năng của các phần)
    const tuDo = loaiTuDo(thi ? kyNangTuDo(thi) : de.parts.map((p) => p.skill).filter((k) => k === 'write' || k === 'speak'));
    const aiSan = toi?.ai?.state === 'ready';
    const aiCanKhai = toi?.ai?.state === 'need_birth_date' || toi?.ai?.state === 'need_consent';
    // Tài khoản thường: máy chủ có lượt đang làm mà máy này không giữ bài của lượt đó (làm ở máy khác). Khách dùng chung thì mỗi
    // máy một lượt riêng, không xét lượt của người xem thử khác.
    const oMayKhac = !chung && de.doing !== null && bai?.luot !== de.doing.id;
    const dangDo = bai !== null && !oMayKhac;
    const ganNhat: Pick<LuotDaLam, 'id' | 'percent' | 'passed'> | null = chung ? ((k) => (k ? { id: k.luot.id, percent: k.luot.percent ?? 0, passed: k.luot.passed } : null))(ketQuaGanNhat(de.id)) : (de.attempts[0] ?? null);

    const vao = () => {
        choVao(de.id);
        navigate(`/de-luyen/${de.id}/thi`);
    };

    const batDau = async (boNghe = false) => {
        if (!thi || dangGui) return;
        setLoi(null);
        setDangGui(true);
        try {
            if (coNghe && !boNghe && !(await coGiongDuc())) {
                setLoa('khong');
                return setPhieu('giong');
            }
            if (oMayKhac && de.doing) await apiDe.nop(de.doing.id);
            const r = await apiDe.batDau(de.id, chung);
            datBai(baiMoi(thi, r.data.id, boNghe));
            vao();
        } catch (x) {
            setLoi({ chu: chuLoi(x), api: x instanceof LoiApi ? x : null });
        } finally {
            setDangGui(false);
        }
    };

    const boBaiDangLam = async () => {
        if (!bai || dangGui) return;
        setPhieu(null);
        setDangGui(true);
        try {
            await apiDe.nop(bai.luot);
            boBai(de.id);
            setBai(null);
            taiLai();
        } catch (x) {
            setLoi({ chu: chuLoi(x), api: x instanceof LoiApi ? x : null });
        } finally {
            setDangGui(false);
        }
    };

    const thuLoa = async () => {
        setLoa('dang');
        const kq = await nghe(CAU_THU_LOA);
        setLoa(kq === 'ok' || kq === 'interrupted' ? 'tot' : kq === 'error' ? 'loi' : 'khong');
        if (kq === 'no-voice' || kq === 'unsupported') setPhieu('giong');
    };

    const { ten, phu: soDe } = tachTenDe(de.title);
    const moDun = thi?.moDun ?? [];
    const dat = de.scoring ? (de.scoring.pass_points !== null ? t('thi.bia.datDiem', { x: so(de.scoring.pass_points), m: so(de.scoring.scaled_max) }) : null) : t('thi.bia.datPhanTram', { p: so(de.pass_percent) });
    const phanDangDo = bai && thi ? (hetPhanThi(bai, thi) ? t('thi.bia.choCham') : t('thi.bia.dangDoPhan', { ten: t(`deLuyen.kyNang.${thi.moDun[bai.mo]?.skill ?? 'read'}`) })) : null;

    return (
        <div className={`${KHUNG} ${HAI_COT} pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-12 lg:pb-0`}>
            <div className="lg:col-start-1 lg:row-start-1">
            <div className="relative -mx-5 mb-4 md:mx-0 md:mt-5 md:mb-[22px] lg:mt-0">
                <AnhKyNang kyNang="de" sizes="(min-width: 64rem) 44rem, (min-width: 768px) 620px, 100vw" className="h-[148px] md:h-[200px] md:rounded-[18px] lg:h-[min(24rem,40dvh)]" />
                <NutVe macDinh="/de-luyen" nhan={t('deLuyen.veDanhSach')} tren="canh" className="absolute top-2.5 left-3" />
            </div>
            <h1 lang="de" className="font-display text-[2.1rem] leading-[1.12] font-extrabold tracking-[-0.02em] break-words md:text-[2.6rem]">
                {ten}
            </h1>
            {soDe && (
                <p lang="de" className="mt-0.5 font-display text-[1.15rem] font-bold text-ink-2">
                    {soDe}
                </p>
            )}
            </div>

            <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {thi ? (
                <>
                    {moDun.length > 1 && <Ray ds={moDun.map((m) => ({ phut: phutVe(thi, m), o: 'chua' as const }))} className="mt-[22px] lg:mt-0" />}
                    <ol data-phan-thi className={`rounded-[18px] bg-sheet shadow-sheet ${moDun.length > 1 ? 'mt-3' : 'mt-[22px] lg:mt-0'}`}>
                        {moDun.map((m, k) => (
                            <li key={k} className={`grid grid-cols-[52px_minmax(0,1fr)_auto] items-center gap-3 py-2.5 pr-4 pl-2.5 ${k > 0 ? 'border-t border-line' : ''}`}>
                                <AnhKyNang kyNang={m.skill} sizes="52px" className="size-[52px] rounded-md" />
                                <p className="min-w-0">
                                    <b lang="de" className="block font-display text-[1.05rem] leading-tight font-bold">
                                        {TEN_PHAN_THI[m.skill]}
                                    </b>
                                    <span className="text-label text-ink-2">{bai?.boNghe && m.skill === 'listen' ? t('thi.bia.khongLam') : t(`deLuyen.kyNang.${m.skill}`)}</span>
                                </p>
                                {m.phut !== null && <em className="font-bold whitespace-nowrap tabular-nums not-italic">{t('deLuyen.soPhut', { n: so(m.phut) })}</em>}
                            </li>
                        ))}
                    </ol>
                    {/* Đề một phần thi: dòng của phần thi đã ghi số phút, không lặp lại "Cả đề … phút" */}
                    {(moDun.length > 1 || moDun[0]?.phut == null || dat) && (
                        <p className="mt-2.5 flex flex-wrap justify-between gap-x-3 gap-y-0.5 pr-4 pl-3 font-bold tabular-nums">
                            {(moDun.length > 1 || moDun[0]?.phut == null) && <span className="whitespace-nowrap">{t('thi.bia.caDe', { n: so(de.minutes) })}</span>}
                            {dat && <span className="whitespace-nowrap">{dat}</span>}
                        </p>
                    )}
                </>
            ) : loiTai ? (
                <div role="alert" className="mt-[22px] rounded-md border-[1.5px] border-line-strong p-4">
                    <p className="font-semibold">{t('thi.bia.loiTai')}</p>
                    <button
                        type="button"
                        onClick={() => {
                            setLoiTai(false);
                            setLanTai((n) => n + 1);
                        }}
                        className={`${NUT_GIAY_VIEN} mt-3`}
                    >
                        {t('noiDung.thuLai')}
                    </button>
                </div>
            ) : (
                <div aria-busy="true" className="mt-[22px] grid gap-2">
                    <span className="sr-only">{t('thi.bia.dangTai')}</span>
                    {de.format?.modules.map((_, k) => <i key={k} className="block h-[72px] animate-pulse rounded-md bg-sunken motion-reduce:animate-none" />) ?? <i className="block h-[72px] animate-pulse rounded-md bg-sunken motion-reduce:animate-none" />}
                </div>
            )}

            {dangDo && phanDangDo && (
                <p data-dang-do className="mt-[18px] flex items-center gap-2.5 rounded-md bg-gp-nho-nen px-3.5 py-3 text-[0.9375rem] font-semibold text-gp-nho">
                    <Timer size={20} aria-hidden="true" className="shrink-0" />
                    {phanDangDo}
                </p>
            )}
            {oMayKhac && (
                <p data-may-khac className="mt-[18px] flex items-center gap-2.5 rounded-md bg-gp-chu-y-nen px-3.5 py-3 text-[0.9375rem] font-semibold text-gp-chu-y">
                    <Timer size={20} aria-hidden="true" className="shrink-0" />
                    {t('thi.bia.mayKhac')}
                </p>
            )}
            {ganNhat && !dangDo && (
                <button
                    type="button"
                    data-lan-truoc
                    onClick={() => navigate(`/de-luyen/${de.id}/ket-qua/${ganNhat.id}`)}
                    className="mt-[18px] grid min-h-13 w-full grid-cols-[minmax(0,1fr)_auto_auto_20px] items-center gap-2.5 rounded-md bg-sheet pr-2.5 pl-4 text-left font-semibold shadow-sheet transition-colors duration-200 hover:bg-sunken"
                >
                    <span>{t('thi.bia.lanGanNhat')}</span>
                    <b className="font-display text-[1.15rem] font-extrabold tabular-nums">{`${so(ganNhat.percent)}%`}</b>
                    {ganNhat.passed !== null && (
                        <em className={`inline-flex items-center gap-1 text-label font-bold not-italic ${ganNhat.passed ? 'text-success-ink' : 'text-danger-ink'}`}>
                            {ganNhat.passed ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : <X size={16} strokeWidth={3} aria-hidden="true" />}
                            {ganNhat.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')}
                        </em>
                    )}
                    <ChevronRight size={20} aria-hidden="true" className="col-start-4 text-ink-2" />
                </button>
            )}

            <ul className="mt-[26px] grid gap-2.5">
                {coNghe && <Luat icon={<Headphones size={20} aria-hidden="true" />} chu={t('thi.bia.luatNghe')} />}
                <Luat icon={<EyeOff size={20} aria-hidden="true" />} chu={t('thi.bia.luatTra')} />
                {/* Từng phần thi có đồng hồ riêng thì hết giờ phần nào nộp phần đó; cả đề một đồng hồ thì hết giờ là nộp cả bài */}
                <Luat icon={<Clock size={20} aria-hidden="true" />} chu={t(moDun.length > 1 && moDun[0]?.phut != null ? 'thi.bia.luatGio' : 'thi.bia.luatGioMot')} />
                {tuDo && !chiXem && (
                    <li className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-2.5">
                        <Sparkles size={20} aria-hidden="true" className="mt-0.5 text-ink-2" />
                        <div>
                            <p>{t(`thi.bia.${aiSan ? 'luatAi' : 'luatTuCham'}.${tuDo}`)}</p>
                            {/* Khách và tài khoản chưa qua cổng AI: bật ngay tại đây. Dòng riêng cao 44px cho dễ bấm trên điện thoại */}
                            {!aiSan && aiCanKhai && (
                                <button type="button" onClick={() => setPhieu('ai')} className="-mb-2.5 inline-flex min-h-11 items-center font-semibold underline underline-offset-[3px]">
                                    {t('thi.bia.batAi')}
                                </button>
                            )}
                        </div>
                    </li>
                )}
            </ul>

            {coNghe && (
                <div className="mt-[22px] flex items-center gap-3">
                    <button type="button" onClick={() => void thuLoa()} disabled={loa === 'dang'} className={NUT_GIAY_VIEN}>
                        <Volume2 size={20} aria-hidden="true" />
                        {t('thi.bia.thuLoa')}
                    </button>
                    <p role="status" className={`text-label font-semibold ${loa === 'tot' ? 'inline-flex items-center gap-1.5 text-success-ink' : loa === 'chua' ? 'font-normal text-ink-2' : ''}`}>
                        {loa === 'tot' && <Check size={20} aria-hidden="true" />}
                        {t(`thi.bia.loa.${loa}`)}
                    </p>
                </div>
            )}

            {de.intro && (
                <p lang="de" className="mt-[22px] border-t border-line pt-3.5 text-label text-ink-2">
                    {de.intro}
                </p>
            )}

            </div>

            <div className="lg:col-start-1 lg:row-start-2">
            {loi && (
                <div role="alert" className="mt-4">
                    <p className="font-semibold text-danger-ink">{loi.chu}</p>
                    <MoiNangCap loi={loi.api} />
                </div>
            )}

            <div data-an-khi-go className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 grid gap-1 border-t border-line bg-paper px-5 py-3 md:static md:mt-7 md:border-0 md:bg-transparent md:p-0 print:hidden">
                {chiXem || khongLamDuoc ? (
                    <p data-chi-xem={chiXem ? '' : undefined} data-khong-lam-duoc={chiXem ? undefined : ''} className="mx-auto w-full max-w-[32.5rem] rounded-md bg-sunken px-4 py-3 text-center font-semibold md:max-w-none">
                        {t(chiXem ? 'thi.bia.chiXem' : 'thi.bia.khongLamDuoc')}
                    </p>
                ) : (
                    <>
                        <button
                            type="button"
                            data-bat-dau
                            onClick={() => (dangDo ? vao() : void batDau())}
                            disabled={!thi || dangGui}
                            className={`${NUT_GIAY_CHINH} mx-auto w-full max-w-[32.5rem] md:max-w-none`}
                        >
                            {dangDo ? t('deLuyen.lamTiep') : oMayKhac ? t('thi.bia.nopVaBatDau') : ganNhat ? t('deLuyen.lamLai') : t('thi.bia.batDau')}
                            <ArrowRight size={20} aria-hidden="true" />
                        </button>
                        {dangDo && (
                            <button type="button" onClick={() => setPhieu('bo')} disabled={dangGui} className="mx-auto min-h-11 text-label font-semibold text-ink-2 underline underline-offset-[3px]">
                                {t('thi.bia.boBai')}
                            </button>
                        )}
                    </>
                )}
            </div>
            </div>

            {phieu === 'giong' && (
                <Phieu tieuDe={t('thi.giong.tieuDe')} onDong={() => setPhieu(null)}>
                    <p>{t('thi.giong.cach')}</p>
                    <ul className="mt-3 grid gap-2 text-[0.9375rem]">
                        <li>{t('thi.giong.android')}</li>
                        <li>{t('thi.giong.iphone')}</li>
                    </ul>
                    {!dangDo && !chiXem && (
                        <>
                            <p className="mt-3 text-label text-ink-2">{t('thi.giong.boNghe')}</p>
                            <div className="mt-[18px] grid grid-cols-2 gap-2">
                                <button type="button" onClick={() => setPhieu(null)} className={NUT_GIAY_VIEN}>
                                    {t('thi.giong.deSau')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPhieu(null);
                                        void batDau(true);
                                    }}
                                    className={NUT_GIAY_MUC}
                                >
                                    {t('thi.giong.lamBoNghe')}
                                </button>
                            </div>
                        </>
                    )}
                </Phieu>
            )}
            {phieu === 'ai' && (
                <Phieu tieuDe={t('thi.bia.batAi')} onDong={() => setPhieu(null)}>
                    <CongAi>
                        <p className="font-semibold">{t('thi.bia.aiDaBat')}</p>
                        <button type="button" onClick={() => setPhieu(null)} className={`${NUT_GIAY_MUC} mt-4 w-full`}>
                            {t('chung.dong')}
                        </button>
                    </CongAi>
                </Phieu>
            )}
            {phieu === 'bo' && (
                <Phieu tieuDe={t('thi.bia.boHoi')} onDong={() => setPhieu(null)}>
                    <p>{t('thi.bia.boGiai')}</p>
                    <div className="mt-[18px] grid grid-cols-2 gap-2">
                        <button type="button" onClick={() => setPhieu(null)} className={NUT_GIAY_VIEN}>
                            {t('thi.thoat.oLai')}
                        </button>
                        <button type="button" onClick={() => void boBaiDangLam()} className={NUT_GIAY_MUC}>
                            {t('thi.bia.boNop')}
                        </button>
                    </div>
                </Phieu>
            )}
        </div>
    );
}

function Luat({ icon, chu }: { icon: ReactNode; chu: string }) {
    return (
        <li className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-2.5">
            <span className="mt-0.5 text-ink-2">{icon}</span>
            <p>{chu}</p>
        </li>
    );
}
