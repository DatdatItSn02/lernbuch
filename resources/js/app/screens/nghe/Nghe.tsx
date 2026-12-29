import { Headphones, Link2, RotateCcw, Trash2 } from 'lucide-react';
import { Fragment, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { DongMuc } from '../../components/chuDe/DongMuc';
import { XemChuong, XuongXemChuong } from '../../components/chuDe/XemChuong';
import { MoiNangCap } from '../../components/Goi';
import { CongAi } from '../../components/ai/CongAi';
import { SauNut } from '../../components/SauNut';
import { LoiTai } from '../../components/TaiNoiDung';
import { ChonCapXem } from '../../components/thuVien/ChonCapXem';
import { DauThuVien } from '../../components/thuVien/DauThuVien';
import { KHUNG_THU_VIEN, ThanThuVien, type BaiThuVien } from '../../components/thuVien/TrangThuVien';
import { LoiApi } from '../../lib/api';
import { cacCapCo, useCapXem } from '../../lib/capXem';
import { useCoMang } from '../../lib/mang';
import { apiNghe, GIOI_HAN_NGHE, type AiChep, type BaiChuaDat, type BaiNgheTomTat, type DanhSachNghe } from '../../lib/nghe';
import { docMaBai, mucMoSan, mucNghe, tenBaiNghe, type BaiNgheChuong } from '../../lib/theoChuong';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { useTaiKhoan } from '../../state/taiKhoan';
import { O } from './ChepChinhTa';

const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const NUT_XOA =
    'inline-flex min-h-11 items-center rounded-md border border-danger bg-sheet px-4 font-semibold text-danger-ink transition-colors duration-200 hover:bg-danger-tint disabled:opacity-60';
/** Nền mực: khối này nằm dưới bài nên nghe, nút màu mơ của màn là của bài đó. */
const NUT_CHINH =
    'inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';

/**
 * Nghe (G5 tuần 3, giao diện đợt 27i). Bài nghe của lộ trình xem mỗi lúc một chương như trang Chủ đề, mở sẵn chương đang học; cấp chỉ
 * có bài lẻ thì là danh sách thường. Dưới cùng là câu chưa đạt và đường dẫn YouTube của mình.
 */
export function Nghe() {
    useTitle(t('nghe.tenGon'));
    const { toi, trangThai } = useTaiKhoan();
    const khach = toi?.guest === true;
    const [params] = useSearchParams();
    const { duLieu, loi, taiLai, sua } = useApi<DanhSachNghe>(trangThai === 'dang-tai' ? null : '/nghe');
    const dangHoc = duLieu?.meta.current;
    const thuVien = duLieu?.data.library ?? [];
    const muc = mucNghe(thuVien, { chuong: (n) => t('khoaHoc.chuongSo', { n }), khac: t('nghe.baiKhac') });
    const cacCap = cacCapCo(thuVien);
    const [capSan, datCap] = useCapXem(cacCap, dangHoc);
    // ?chuong= đã nói luôn cấp của nó (link quay lại từ một bài)
    const hoi = muc.find((m) => m.ma === params.get('chuong'));
    const moiCap = params.get('cap') === 'tat-ca';
    const cap = moiCap ? '' : (hoi?.level ?? capSan);
    const cuaCap = (level: string | null) => cap === '' || level === cap || level === null;
    const ds = muc.filter((m) => cuaCap(m.level));

    return (
        <div className={KHUNG_THU_VIEN}>
            <DauThuVien ten={t('nghe.tenGon')}>
                {cacCap.length > 1 && <ChonCapXem cac={cacCap} cap={cap} onChon={datCap} dangHoc={dangHoc?.level} dem={(c) => t('thuVien.soBai', { n: thuVien.filter((b) => b.level === c).length })} />}
            </DauThuVien>
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('nghe.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <XuongXemChuong />
                )
            ) : (
                <>
                    {thuVien.length === 0 ? (
                        <p className="mt-4 text-ink-2">{t('nghe.thuVienTrong')}</p>
                    ) : ds.some((m) => m.chuong !== null) ? (
                        <XemChuong
                            key={cap}
                            ds={ds}
                            viTri={hoi ? ds.indexOf(hoi) : mucMoSan(ds, dangHoc?.chapter)}
                            laChuong
                            thamSo={(ma) => ({ ...(moiCap ? { cap: 'tat-ca' } : {}), chuong: ma })}
                            dem={(m) => ({ chu: t('nghe.vongCau', { x: so(m.daHoc), n: so(m.tong) }), doc: t('nghe.daDat', { x: so(m.daHoc), n: so(m.tong) }) })}
                        >
                            {(k, tu) => <BaiCuaChuong bai={ds[k].bai} tu={tu} />}
                        </XemChuong>
                    ) : (
                        <ThanThuVien
                            ten={t('nghe.thuVien')}
                            anh="lt-nghe"
                            ds={thuVien.filter((b) => cuaCap(b.level)).map(baiThuVien)}
                            nut={t('thuVien.ngheBai')}
                            cap={cap}
                            cacCap={cacCap}
                            onSangCap={datCap}
                            khongKhop={t('nghe.thuVienTrong')}
                        />
                    )}
                    {(duLieu.data.failed.length > 0 || !khach) && (
                        <div className="mt-8 grid gap-7 border-t border-line pt-6 min-[56rem]:grid-cols-2 min-[56rem]:gap-9">
                            {duLieu.data.failed.length > 0 && <ChuaDat ds={duLieu.data.failed} />}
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
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

const phuCua = (b: BaiNgheTomTat) => [b.level, t('nghe.soCau', { n: b.segments })].filter(Boolean).join(' · ');
const datCua = (b: BaiNgheTomTat) => (b.passed > 0 ? t('nghe.daDat', { x: so(b.passed), n: so(b.segments) }) : null);
const xongCua = (b: BaiNgheTomTat) => b.segments > 0 && b.passed >= b.segments;

const baiThuVien = (b: BaiNgheTomTat): BaiThuVien => ({
    id: b.id,
    ten: b.title,
    to: `/nghe/${b.id}`,
    level: b.level,
    khoa: b.locked === true,
    xong: xongCua(b),
    ketQua: b.passed > 0 ? t('thuVien.vong', { x: so(b.passed), n: so(b.segments) }) : null,
    docKetQua: datCua(b),
    phu: phuCua(b),
});


/** Các bài nghe của một chương: hội thoại của từng bài (A, B, C) rồi bài nghe chung của chương. Bài đang làm dở hay chưa làm có nút nghe. */
function BaiCuaChuong({ bai, tu }: { bai: BaiNgheChuong[]; tu: string }) {
    const mo = bai.filter((x) => !x.b.locked && !xongCua(x.b));
    const tiep = mo.find((x) => x.b.passed > 0) ?? mo[0];
    return (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
            {bai.map((x) => {
                const { b } = x;
                const chung = x.chu === '' && docMaBai(b.title) !== null;
                const ten = chung ? t('nghe.baiCuaChuong') : x.ten;
                const den = `/nghe/${b.id}`;
                return (
                    <DongMuc
                        key={b.id}
                        data-bai={b.id}
                        chu={x.chu || <Headphones size={18} />}
                        ten={ten}
                        langTen={chung ? undefined : 'de'}
                        title={phuCua(b)}
                        doc={[phuCua(b), datCua(b), b.locked ? t('goi.khoa') : null].filter(Boolean).join(', ')}
                        to={den}
                        state={{ tu }}
                        kieu={b.locked ? 'khoa' : xongCua(b) ? 'xong' : x === tiep ? 'tiep' : 'thuong'}
                        // 29/12: chỉ bài đang nghe dở mới có thanh tiến độ, theo số thật
                        duoi={!b.locked && b.passed > 0 && !xongCua(b) ? <span aria-hidden="true" data-do className="mt-1.5 block h-1.5 max-w-72 overflow-hidden rounded-[3px] bg-line"><span className="block h-full rounded-[3px] bg-nhan-strong" style={{ width: `${Math.round((b.passed / b.segments) * 100)}%` }} /></span> : undefined}
                        cuoi={b.passed > 0 && !xongCua(b) ? <span data-ket-qua="chua">{t('thuVien.vong', { x: so(b.passed), n: so(b.segments) })}</span> : undefined}
                        nut={x === tiep ? { to: den, chu: t('nghe.nghe'), nhan: `${t('nghe.nghe')}: ${ten}` } : undefined}
                    />
                );
            })}
        </ul>
    );
}

/** Câu chưa đạt của từng bài: bấm là luyện lại đúng các câu đó. */
function ChuaDat({ ds }: { ds: BaiChuaDat[] }) {
    const id = useId();
    return (
        <section aria-labelledby={id} className="min-w-0">
            <h2 id={id} className="text-title font-bold">
                {t('nghe.chuaDat')}
            </h2>
            <ul className="mt-3 grid gap-1.5">
                {ds.map((b) => (
                    <DongMuc
                        key={b.id}
                        chu={<RotateCcw size={18} />}
                        ten={tenBaiNghe(b.title)}
                        langTen="de"
                        doc={`${t('nghe.chuaDatDong', { n: b.count })}, ${t('nghe.luyenLai')}`}
                        to={`/nghe/${b.id}?on=1`}
                        thap
                        cuoi={t('nghe.soCau', { n: b.count })}
                    />
                ))}
            </ul>
        </section>
    );
}

function CuaToi({ ds, meta, daXoa }: { ds: BaiNgheTomTat[]; meta: DanhSachNghe['meta']; daXoa: (id: number) => void }) {
    const id = useId();
    const navigate = useNavigate();
    const [hoi, setHoi] = useState<number | null>(null);
    const [dangXoa, setDangXoa] = useState(false);
    const [loiXoa, setLoiXoa] = useState<string | null>(null);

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
        <section aria-labelledby={`${id}-ct`} className="min-w-0">
            <h2 id={`${id}-ct`} className="text-title font-bold">
                {t('nghe.cuaToi')}
            </h2>
            {ds.length === 0 ? (
                <p className="mt-2 text-ink-2">{t('nghe.cuaToiTrong')}</p>
            ) : (
                <ul className="mt-3 grid gap-1.5">
                    {ds.map((b) => (
                        <Fragment key={b.id}>
                            <DongMuc
                                chu={<Link2 size={18} />}
                                ten={b.title}
                                langTen="de"
                                title={phuCua(b)}
                                doc={[phuCua(b), datCua(b)].filter(Boolean).join(', ')}
                                to={`/nghe/${b.id}`}
                                kieu={xongCua(b) ? 'xong' : 'thuong'}
                                thap
                                cuoi={b.passed > 0 && !xongCua(b) ? <span data-ket-qua="chua">{t('thuVien.vong', { x: so(b.passed), n: so(b.segments) })}</span> : undefined}
                                sau={
                                    <button type="button" onClick={() => setHoi(b.id)} aria-label={t('nghe.xoaTen', { ten: b.title })} className="-mr-1.5 grid size-11 place-items-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink">
                                        <Trash2 size={18} aria-hidden="true" />
                                    </button>
                                }
                            />
                            {hoi === b.id && (
                                <li>
                                    <div role="group" aria-label={t('nghe.xoaTen', { ten: b.title })} className="rounded-md border border-line-strong bg-sheet p-3">
                                        <p>{t('nghe.xoaHoi', { ten: b.title })}</p>
                                        {loiXoa && (
                                            <p role="alert" className="mt-1 text-label text-danger-ink">
                                                {loiXoa}
                                            </p>
                                        )}
                                        <p className="mt-2 flex flex-wrap gap-2">
                                            <button type="button" className={NUT_XOA} disabled={dangXoa} onClick={() => void xoa(b)}>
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
                                </li>
                            )}
                        </Fragment>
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
