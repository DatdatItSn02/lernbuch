import { ChevronLeft, Trash2 } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { DauKhoa, MoiNangCap } from '../../components/Goi';
import { CongAi } from '../../components/ai/CongAi';
import { Sheet } from '../../components/Shell';
import { SauNut } from '../../components/SauNut';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { LoiApi } from '../../lib/api';
import { laGiaoDienL } from '../../lib/giaoDien';
import { useCoMang } from '../../lib/mang';
import { apiNghe, GIOI_HAN_NGHE, type AiChep, type BaiNgheTomTat, type DanhSachNghe } from '../../lib/nghe';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { useTaiKhoan } from '../../state/taiKhoan';
import { O } from './ChepChinhTa';

const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const NUT_CHINH =
    'inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';
const LE = 'px-5 md:px-8';

/** Nghe chép chính tả (G5 tuần 3): thư viện, câu chưa đạt, đường dẫn YouTube của tôi. */
export function Nghe() {
    useTitle(t('nghe.tieuDe'));
    const { toi, trangThai } = useTaiKhoan();
    const khach = toi?.guest === true;
    const { duLieu, loi, taiLai, sua } = useApi<DanhSachNghe>(trangThai === 'dang-tai' ? null : '/nghe');

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/bai-tap" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t(laGiaoDienL() ? 'khung.luyenTap' : 'khung.baiTap')}
                </Link>
                <h1 className="text-headline font-bold">{t('nghe.tieuDe')}</h1>
                <p className="mt-1 text-ink-2">{t('baiTap.chepChinhTaMoTa')}</p>
            </div>
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} className={LE}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('nghe.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai className={LE} />
                )
            ) : (
                <>
                    {duLieu.data.failed.length > 0 && (
                        <section aria-labelledby="nghe-chua-dat" className={`border-t border-line ${LE} py-5`}>
                            <h2 id="nghe-chua-dat" className="text-title font-bold">
                                {t('nghe.chuaDat')}
                            </h2>
                            <ul className="mt-2 divide-y divide-line">
                                {duLieu.data.failed.map((b) => (
                                    <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                                        <span>
                                            <span lang="de" className="font-semibold break-words">
                                                {b.title}
                                            </span>
                                            <span className="block text-label text-ink-2 tabular-nums">{t('nghe.chuaDatDong', { n: b.count })}</span>
                                        </span>
                                        <Link to={`/nghe/${b.id}?on=1`} className={NUT_VIEN} aria-label={`${t('nghe.luyenLai')}: ${b.title}`}>
                                            {t('nghe.luyenLai')}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                    <ThuVien ds={duLieu.data.library} />
                    {!khach && (
                        <CuaToi
                            ds={duLieu.data.mine}
                            meta={duLieu.meta}
                            daXoa={(id) =>
                                sua((cu) => ({
                                    data: { ...cu.data, mine: cu.data.mine.filter((b) => b.id !== id), failed: cu.data.failed.filter((b) => b.id !== id) },
                                    meta: { ...cu.meta, can_create: true },
                                }))
                            }
                        />
                    )}
                </>
            )}
        </Sheet>
    );
}

const LOP_LINK_PHU_L =
    'inline-flex min-h-11 items-center rounded-pill border border-line px-3 text-label font-semibold transition-colors duration-200 hover:border-line-strong hover:bg-sunken';

function DongBai({ b }: { b: BaiNgheTomTat }) {
    if (laGiaoDienL()) {
        const coHieu = b.questions !== undefined && b.questions > 0;
        const coLoi = !b.locked && b.segments > 0;
        return (
            <>
                <DongThuVien
                    to={`/nghe/${b.id}`}
                    ten={b.title}
                    khoa={b.locked}
                    phu={[b.level, t('nghe.soCau', { n: b.segments })].filter(Boolean).join(' · ')}
                    ketQua={b.passed > 0 ? t('nghe.daDat', { x: so(b.passed), n: so(b.segments) }) : null}
                    dat={b.passed >= b.segments}
                />
                {(coHieu || coLoi) && (
                    <p className="flex flex-wrap gap-2 pb-2">
                        {coHieu && (
                            <Link to={`/nghe/${b.id}/cau-hoi`} className={LOP_LINK_PHU_L}>
                                {t('nghe.hieu', { n: b.questions ?? 0 })}
                            </Link>
                        )}
                        {coLoi && (
                            <Link to={`/nghe/${b.id}/loi-thoai`} aria-label={`${t('nghe.loiThoai')}: ${b.title}`} className={LOP_LINK_PHU_L}>
                                {t('nghe.loiThoai')}
                            </Link>
                        )}
                    </p>
                )}
            </>
        );
    }
    return (
        <>
            <Link to={`/nghe/${b.id}`} lang="de" className="font-bold break-words underline-offset-2 hover:underline">
                {b.title}
            </Link>
            {b.locked && <DauKhoa className="ml-1.5" />}
            <p className="text-label text-ink-2 tabular-nums">
                {[b.level, t('nghe.soCau', { n: b.segments }), t('nghe.daDat', { x: so(b.passed), n: so(b.segments) })].filter(Boolean).join(' · ')}
            </p>
            <p className="flex flex-wrap gap-x-4">
                {b.questions !== undefined && b.questions > 0 && (
                    <Link to={`/nghe/${b.id}/cau-hoi`} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                        {t('nghe.hieu', { n: b.questions })}
                    </Link>
                )}
                {!b.locked && b.segments > 0 && (
                    <Link to={`/nghe/${b.id}/loi-thoai`} aria-label={`${t('nghe.loiThoai')}: ${b.title}`} className="inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                        {t('nghe.loiThoai')}
                    </Link>
                )}
            </p>
        </>
    );
}

function ThuVien({ ds }: { ds: BaiNgheTomTat[] }) {
    const id = useId();
    const [cap, setCap] = useState('');
    const cacCap = useMemo(() => [...new Set(ds.map((b) => b.level).filter((c): c is string => c !== null))], [ds]);
    const hien = cap === '' ? ds : ds.filter((b) => b.level === cap);
    const l = laGiaoDienL();

    return (
        <section aria-labelledby={`${id}-tv`} className={`border-t border-line ${LE} py-5`}>
            <div className={l ? 'flex flex-col gap-3' : 'flex flex-wrap items-end justify-between gap-3'}>
                <h2 id={`${id}-tv`} className="text-title font-bold">
                    {t('nghe.thuVien')}
                </h2>
                {cacCap.length > 1 && (
                    l ? (
                        <LocChip nhan={t('nghe.locCap')} tatCa={t('nghe.tatCaCap')} cac={cacCap.map((c) => ({ gia: c, ten: c }))} gia={cap} onDoi={setCap} />
                    ) : (
                        <div>
                            <label htmlFor={`${id}-cap`} className="block text-label font-semibold">
                                {t('nghe.locCap')}
                            </label>
                            <select
                                id={`${id}-cap`}
                                value={cap}
                                onChange={(e) => setCap(e.target.value)}
                                className="mt-1 min-h-11 rounded-md border border-line-strong bg-paper px-3"
                            >
                                <option value="">{t('nghe.tatCaCap')}</option>
                                {cacCap.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )
                )}
            </div>
            {hien.length === 0 ? (
                <p className="mt-2 text-ink-2">{t('nghe.thuVienTrong')}</p>
            ) : (
                <ul className="mt-2 divide-y divide-line">
                    {hien.map((b) => (
                        <li key={b.id} className={l ? undefined : 'py-2'}>
                            <DongBai b={b} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function CuaToi({ ds, meta, daXoa }: { ds: BaiNgheTomTat[]; meta: DanhSachNghe['meta']; daXoa: (id: number) => void }) {
    const id = useId();
    const navigate = useNavigate();
    const [hoi, setHoi] = useState<number | null>(null);
    const [dangXoa, setDangXoa] = useState(false);
    const [loiXoa, setLoiXoa] = useState<string | null>(null);
    const l = laGiaoDienL();

    const xoa = async (b: BaiNgheTomTat) => {
        setDangXoa(true);
        setLoiXoa(null);
        try {
            await apiNghe.xoa(b.id);
            setHoi(null);
            daXoa(b.id);
        } catch (x) {
            setLoiXoa(x instanceof LoiApi && x.ma !== 'mat_mang' ? x.message : t('nghe.canMang'));
        } finally {
            setDangXoa(false);
        }
    };

    return (
        <section aria-labelledby={`${id}-ct`} className={`border-t border-line ${LE} py-5`}>
            <h2 id={`${id}-ct`} className="text-title font-bold">
                {t('nghe.cuaToi')}
            </h2>
            {ds.length === 0 ? (
                <p className="mt-2 text-ink-2">{t('nghe.cuaToiTrong')}</p>
            ) : (
                <ul className="mt-2 divide-y divide-line">
                    {ds.map((b) => (
                        <li key={b.id} className={l ? undefined : 'py-2'}>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className={l ? 'min-w-0 flex-1' : 'min-w-0'}>
                                    <DongBai b={b} />
                                </div>
                                {hoi !== b.id && (
                                    <button type="button" className={NUT_VIEN} onClick={() => setHoi(b.id)} aria-label={t('nghe.xoaTen', { ten: b.title })}>
                                        <Trash2 size={18} aria-hidden="true" />
                                        {t('nghe.xoa')}
                                    </button>
                                )}
                            </div>
                            {hoi === b.id && (
                                <div role="group" aria-label={t('nghe.xoaTen', { ten: b.title })} className="mt-2 rounded-md border border-line-strong p-3">
                                    <p>{t('nghe.xoaHoi', { ten: b.title })}</p>
                                    {loiXoa && (
                                        <p role="alert" className="mt-1 text-label text-danger-ink">
                                            {loiXoa}
                                        </p>
                                    )}
                                    <p className="mt-2 flex flex-wrap gap-2">
                                        <button type="button" className={NUT_CHINH} disabled={dangXoa} onClick={() => void xoa(b)}>
                                            {t('nghe.xoa')}
                                        </button>
                                        <button
                                            type="button"
                                            className={NUT_VIEN}
                                            onClick={() => {
                                                setHoi(null);
                                                setLoiXoa(null);
                                            }}
                                        >
                                            {t('nghe.huy')}
                                        </button>
                                    </p>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            <div className="mt-4">
                {meta.can_create ? (
                    <SauNut nhan={t('nghe.them')}>
                        <FormThem
                            sauKhiTao={(moi) => navigate(`/nghe/${moi}`)}
                            coPhuDe={meta.subtitles === true}
                            phutAiChep={meta.ai_transcribe === true ? (meta.ai_transcribe_minutes ?? 10) : null}
                        />
                    </SauNut>
                ) : (
                    <p className="text-ink-2">{t('nghe.hetLuot', { n: so(meta.limit) })}</p>
                )}
            </div>
        </section>
    );
}

/** Mã lỗi tải subtitle mà người học có thể tự lấy thay: mở sẵn phần hướng dẫn. */
const MO_HUONG_DAN = ['phu_de_tat', 'phu_de_khong_co', 'phu_de_het_luot', 'phu_de_het_thang', 'phu_de_loi'];

/** AI chép lời thoại (G5 tuần 4, phần C): hỏi lại mỗi 10 giây, tối đa 36 lần (6 phút). */
export const AI_CHEP_HOI_MS = 10_000;
export const AI_CHEP_HOI_TOI_DA = 36;

function FormThem({ sauKhiTao, coPhuDe, phutAiChep }: { sauKhiTao: (id: number) => void; coPhuDe: boolean; phutAiChep: number | null }) {
    const id = useId();
    const coMang = useCoMang();
    const [link, setLink] = useState('');
    const [ten, setTen] = useState('');
    const [loiThoai, setLoiThoai] = useState('');
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<LoiApi | null>(null);
    // G5 tuần 4: nút Tải subtitle và phần hướng dẫn tự lấy
    const [dangPhuDe, setDangPhuDe] = useState(false);
    const [hoiThay, setHoiThay] = useState(false);
    const [baoPhuDe, setBaoPhuDe] = useState<string | null>(null);
    const [loiPhuDe, setLoiPhuDe] = useState<string | null>(null);
    const [loiPhuDeApi, setLoiPhuDeApi] = useState<LoiApi | null>(null);
    const [moHuongDan, setMoHuongDan] = useState(false);
    const oLoiThoai = useRef<HTMLTextAreaElement>(null);
    const [maLoiPhuDe, setMaLoiPhuDe] = useState<string | null>(null);
    const [aiCho, setAiCho] = useState<string | null>(null);
    const [lanHoi, setLanHoi] = useState(0);

    const nhanAi = (d: AiChep) => {
        setAiCho(null);
        setLoiThoai(d.transcript ?? '');
        setBaoPhuDe(t('nghe.aiChepXong', { n: so(d.sentences ?? 0) }));
        setMaLoiPhuDe(null);
        setLoiPhuDe(null);
        setLoiPhuDeApi(null);
        oLoiThoai.current?.focus();
    };

    const nhoAi = async () => {
        setLoiPhuDe(null);
        setLoiPhuDeApi(null);
        setBaoPhuDe(null);
        try {
            const { data } = await apiNghe.aiChep(link);
            if (data.status === 'ok') nhanAi(data);
            else {
                setLanHoi(0);
                setAiCho(data.video_id ?? null);
                setBaoPhuDe(t('nghe.aiDangChep'));
            }
        } catch (x) {
            const l = x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang');
            setLoiPhuDe(l.ma === 'mat_mang' ? t('nghe.canMang') : (l.loiCua('url') ?? l.message));
            setLoiPhuDeApi(l);
        }
    };

    // Đang chép: hỏi lại máy chủ; rời màn thì dừng (dọn hẹn giờ)
    useEffect(() => {
        if (aiCho === null) return;
        const themLan = () => {
            if (lanHoi + 1 >= AI_CHEP_HOI_TOI_DA) {
                setAiCho(null);
                setBaoPhuDe(t('nghe.aiChepLau'));
            } else setLanHoi(lanHoi + 1);
        };
        const hen = window.setTimeout(() => {
            apiNghe
                .aiChepXem(aiCho)
                .then(({ data }) => {
                    if (data.status === 'ok') nhanAi(data);
                    else if (data.status === 'error') {
                        setAiCho(null);
                        setBaoPhuDe(null);
                        setLoiPhuDe(t('nghe.aiChepHong'));
                    } else themLan();
                })
                .catch(themLan);
        }, AI_CHEP_HOI_MS);
        return () => window.clearTimeout(hen);
    }, [aiCho, lanHoi]);

    const taiPhuDe = async () => {
        setHoiThay(false);
        setDangPhuDe(true);
        setBaoPhuDe(null);
        setLoiPhuDe(null);
        setLoiPhuDeApi(null);
        setMaLoiPhuDe(null);
        try {
            const { data } = await apiNghe.phuDe(link);
            setLoiThoai(data.transcript);
            const khac = data.lang !== data.wanted ? ` ${t('nghe.phuDeKhacTieng', { lang: data.lang.toUpperCase() })}` : '';
            setBaoPhuDe(t('nghe.daTaiPhuDe', { n: so(data.sentences) }) + khac);
            oLoiThoai.current?.focus();
        } catch (x) {
            const l = x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang');
            setLoiPhuDe(l.ma === 'mat_mang' ? t('nghe.canMang') : (l.loiCua('url') ?? l.message));
            setLoiPhuDeApi(l);
            if (l.ma !== null && MO_HUONG_DAN.includes(l.ma)) setMoHuongDan(true);
            setMaLoiPhuDe(l.ma);
        } finally {
            setDangPhuDe(false);
        }
    };
    const bamPhuDe = () => {
        if (loiThoai.trim() !== '') setHoiThay(true);
        else void taiPhuDe();
    };

    const gui = async (e: FormEvent) => {
        e.preventDefault();
        setDang(true);
        setLoi(null);
        try {
            const { data } = await apiNghe.tao({ url: link, title: ten, transcript: loiThoai });
            sauKhiTao(data.id);
        } catch (x) {
            setLoi(x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang'));
        } finally {
            setDang(false);
        }
    };

    const loiO = (o: string) => loi?.loiCua(o);
    const moTa = (o: string, them = '') => [them, loiO(o) ? `${id}-${o}-loi` : ''].filter(Boolean).join(' ') || undefined;
    const coLoiO = ['url', 'title', 'transcript'].some((o) => loiO(o));

    return (
        <form onSubmit={(e) => void gui(e)} className="flex max-w-2xl flex-col gap-3">
            <h3 className="text-title font-bold">{t('nghe.them')}</h3>
            <O id={`${id}-url`} nhan={t('nghe.link')} loi={loiO('url')}>
                <input
                    id={`${id}-url`}
                    type="url"
                    inputMode="url"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    maxLength={GIOI_HAN_NGHE.link}
                    required
                    aria-invalid={loiO('url') ? true : undefined}
                    aria-describedby={moTa('url')}
                    className="mt-1 min-h-11 w-full rounded-md border border-line-strong bg-paper px-3"
                />
            </O>
            {coPhuDe && (
                <p>
                    <button
                        type="button"
                        className={NUT_VIEN}
                        onClick={bamPhuDe}
                        disabled={dangPhuDe || !coMang || link.trim() === ''}
                        aria-busy={dangPhuDe || undefined}
                    >
                        {dangPhuDe ? t('nghe.dangTaiPhuDe') : t('nghe.taiPhuDe')}
                    </button>
                </p>
            )}
            {hoiThay && (
                <div role="group" aria-label={t('nghe.thayLoiThoai')} className="rounded-md border border-line-strong p-3">
                    <p>{t('nghe.thayLoiThoai')}</p>
                    <p className="mt-2 flex flex-wrap gap-2">
                        <button type="button" className={NUT_CHINH} onClick={() => void taiPhuDe()}>
                            {t('nghe.thay')}
                        </button>
                        <button type="button" className={NUT_VIEN} onClick={() => setHoiThay(false)}>
                            {t('nghe.huy')}
                        </button>
                    </p>
                </div>
            )}
            <p role="status" className="text-label empty:hidden">
                {baoPhuDe}
            </p>
            {loiPhuDe && (
                <p role="alert" className="text-label text-danger-ink">
                    {loiPhuDe}
                </p>
            )}
            {loiPhuDe && <MoiNangCap loi={loiPhuDeApi} />}
            {phutAiChep !== null && maLoiPhuDe === 'phu_de_khong_co' && (
                <CongAi>
                    <p>
                        <button type="button" className={NUT_VIEN} onClick={() => void nhoAi()} disabled={aiCho !== null || !coMang} aria-busy={aiCho !== null || undefined}>
                            {t('nghe.nhoAiChep')}
                        </button>
                    </p>
                    <p className="mt-1 text-label text-ink-2">{t('nghe.aiChepGioiHan', { n: so(phutAiChep) })}</p>
                </CongAi>
            )}
            <details open={moHuongDan} onToggle={(e) => setMoHuongDan(e.currentTarget.open)} className="max-w-xl">
                <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold underline-offset-2 hover:underline">
                    {t('nghe.huongDanPhuDe')}
                </summary>
                <ol className="list-decimal space-y-1 ps-6">
                    <li>{t('nghe.hdB1')}</li>
                    <li>{t('nghe.hdB2')}</li>
                    <li>{t('nghe.hdB3')}</li>
                    <li>{t('nghe.hdB4')}</li>
                </ol>
                <p className="mt-2 text-ink-2">{t('nghe.hdKhongCo')}</p>
            </details>
            <O id={`${id}-title`} nhan={t('nghe.ten')} loi={loiO('title')}>
                <input
                    id={`${id}-title`}
                    value={ten}
                    onChange={(e) => setTen(e.target.value)}
                    maxLength={GIOI_HAN_NGHE.ten + 1}
                    aria-invalid={loiO('title') ? true : undefined}
                    aria-describedby={moTa('title')}
                    className="mt-1 min-h-11 w-full rounded-md border border-line-strong bg-paper px-3"
                />
            </O>
            <O id={`${id}-transcript`} nhan={t('nghe.loiThoai')} loi={loiO('transcript')}>
                <textarea
                    ref={oLoiThoai}
                    id={`${id}-transcript`}
                    value={loiThoai}
                    onChange={(e) => setLoiThoai(e.target.value)}
                    maxLength={GIOI_HAN_NGHE.loiThoai}
                    rows={8}
                    required
                    lang="de"
                    aria-invalid={loiO('transcript') ? true : undefined}
                    aria-describedby={moTa('transcript', `${id}-hd`)}
                    className="mt-1 w-full rounded-md border border-line-strong bg-paper px-3 py-2"
                />
                <p id={`${id}-hd`} className="mt-1 text-label text-ink-2">
                    {coPhuDe ? t('nghe.loiThoaiHuongDan') : t('nghe.loiThoaiHuongDanTay')}
                </p>
            </O>
            <p className="text-label text-ink-2">{t('nghe.quyenDung')}</p>
            {loi && !coLoiO && (
                <p role="alert" className="text-label text-danger-ink">
                    {loi.ma === 'mat_mang' ? t('nghe.canMang') : loi.message}
                </p>
            )}
            {loi && !coLoiO && <MoiNangCap loi={loi} />}
            {!coMang && <p className="text-label text-ink-2">{t('nghe.canMang')}</p>}
            <p>
                <button type="submit" disabled={dang || !coMang || link.trim() === '' || loiThoai.trim() === ''} className={NUT_CHINH}>
                    {t('nghe.luu')}
                </button>
            </p>
        </form>
    );
}
