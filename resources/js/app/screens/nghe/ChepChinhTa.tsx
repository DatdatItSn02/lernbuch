import { ChevronLeft, FileText, Pencil, Sparkles, Volume2 } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { CauBamDuoc } from '../../components/CauBamDuoc';
import { BangPhimTat } from '../../components/nghe/BangPhimTat';
import { TrinhPhat } from '../../components/nghe/TrinhPhat';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { coTabAi } from '../../lib/ai';
import { LoiApi } from '../../lib/api';
import { cham, demLoi, type KetQuaCham, type Manh } from '../../lib/chepChinhTa';
import { apiNghe, cauCanLam, GIOI_HAN_NGHE, type BaiNgheChiTiet, type CauNghe, type KetQuaCau } from '../../lib/nghe';
import { useCoMang } from '../../lib/mang';
import { usePhimCtrl } from '../../lib/phim';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import type { MayPhat, TrangThaiPhat } from '../../lib/youtube';
import { so, t } from '../../i18n';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';

const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const NUT_CHINH =
    'inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';

/** Một lượt làm: các câu sẽ đi qua (cả bài hoặc chỉ câu chưa đạt). */
type Luot = { cau: CauNghe[]; chiChuaDat: boolean };
/** Kết quả của câu đang làm: đã chấm, hoặc bỏ qua. */
type DaKiem = { kq: KetQuaCham; boQua: boolean };

export function ChepChinhTa() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiBai id={Number(id)} />;
}

function TaiBai({ id }: { id: number }) {
    const { duLieu, loi, taiLai } = useApi<{ data: BaiNgheChiTiet }>(`/nghe/${id}`);
    // Bài sau khi sửa lời thoại (lấy thẳng từ kết quả lưu, không chờ tải lại)
    const [baiMoi, setBaiMoi] = useState<{ bai: BaiNgheChiTiet; lan: number } | null>(null);
    const bai = baiMoi?.bai ?? duLieu?.data;
    useTitle(bai?.title ?? t('nghe.tieuDe'));

    if (!bai) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <Sheet className="px-5 md:px-8">
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('nghe.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </Sheet>
        );
    }
    return <LamBai key={baiMoi?.lan ?? 0} bai={bai} sauKhiSua={(moi) => setBaiMoi((cu) => ({ bai: moi, lan: (cu?.lan ?? 0) + 1 }))} />;
}

function LamBai({ bai, sauKhiSua }: { bai: BaiNgheChiTiet; sauKhiSua: (b: BaiNgheChiTiet) => void }) {
    const { toi } = useTaiKhoan();
    const khach = toi?.guest === true;
    const [timKiem, setTimKiem] = useSearchParams();
    const oId = useId();
    const oGo = useRef<HTMLInputElement>(null);

    // Kết quả gần nhất của từng câu (từ máy chủ, cập nhật sau mỗi câu làm ở đây)
    const [tienDo, setTienDo] = useState(bai.progress);
    const [luot, setLuot] = useState<Luot>(() => {
        const chi = timKiem.get('on') === '1';
        return { cau: cauCanLam(bai, chi), chiChuaDat: chi };
    });
    const [viTri, setViTri] = useState(0);
    const [go, setGo] = useState('');
    const [daKiem, setDaKiem] = useState<DaKiem | null>(null);
    const [ketQuaLuot, setKetQuaLuot] = useState<Map<number, boolean>>(new Map());
    const [choGui, setChoGui] = useState<KetQuaCau[]>([]);
    const [dangGui, setDangGui] = useState(false);
    const [sua, setSua] = useState(false);

    const may = useRef<MayPhat | null>(null);
    const [coMay, setCoMay] = useState(false);
    const [trangThai, setTrangThai] = useState<TrangThaiPhat>(bai.kind === 'youtube' ? 'dang-tai' : 'san-sang');

    const cau = luot.cau[viTri] as CauNghe | undefined;
    const het = luot.cau.length > 0 && viTri >= luot.cau.length;
    const phatDuoc = coMay && trangThai !== 'loi' && trangThai !== 'dang-tai';

    useEffect(() => {
        if (!het) oGo.current?.focus();
    }, [viTri, het, luot]);

    const nghe = (cham = false) => {
        if (!cau || !phatDuoc || cau.start_ms === null) return;
        may.current?.datTocDo(cham ? 0.75 : 1);
        may.current?.phat(cau.start_ms, cau.end_ms);
    };

    const gui = async (them: KetQuaCau[]) => {
        if (khach) return;
        const tatCa = [...choGui, ...them];
        if (tatCa.length === 0) return;
        setChoGui(tatCa);
        setDangGui(true);
        try {
            await apiNghe.ketQua(bai.id, tatCa.slice(0, 50));
            setChoGui((cu) => cu.slice(Math.min(50, tatCa.length)));
        } catch {
            // Giữ lại, gửi kèm ở câu sau hoặc khi bấm Gửi lại
        } finally {
            setDangGui(false);
        }
    };

    const ghi = (kq: KetQuaCham, boQua: boolean) => {
        if (!cau || daKiem) return;
        setDaKiem({ kq, boQua });
        setKetQuaLuot((m) => new Map(m).set(cau.id, kq.dat));
        setTienDo((p) => ({ ...p, [cau.id]: { passed: kq.dat, score: kq.diem } }));
        void gui([{ segment_id: cau.id, passed: kq.dat, score: kq.diem }]);
    };

    const kiemTra = () => {
        if (!cau || go.trim() === '') return;
        ghi(cham(cau.text, go), false);
    };
    const boQua = () => {
        if (!cau) return;
        ghi({ ...cham(cau.text, ''), dat: false, diem: 0 }, true);
    };
    const goLai = () => {
        setDaKiem(null);
        setGo('');
        oGo.current?.focus();
    };
    const cauTiep = () => {
        setDaKiem(null);
        setGo('');
        setViTri((v) => v + 1);
    };
    const batDauLuot = (chiChuaDat: boolean, ds?: CauNghe[]) => {
        setLuot({ cau: ds ?? cauCanLam({ segments: bai.segments, progress: tienDo }, chiChuaDat), chiChuaDat });
        setViTri(0);
        setDaKiem(null);
        setGo('');
        setKetQuaLuot(new Map());
    };

    // Việc từ, nghe, đọc A1: Ctrl+Enter nghe chậm, Shift+Enter nghe lại, Enter kiểm hoặc sang câu tiếp, Esc gõ lại
    const phim = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Enter') {
            e.preventDefault();
            if (e.ctrlKey || e.metaKey) nghe(true);
            else if (e.shiftKey) nghe();
            else if (daKiem) cauTiep();
            else kiemTra();
        } else if (e.key === 'Escape' && daKiem) {
            e.preventDefault();
            goLai();
        }
    };
    // Nhả riêng phím Ctrl: nghe lại câu
    usePhimCtrl(() => nghe(), !sua && !het && bai.timed && cau !== undefined && cau.start_ms !== null && phatDuoc);

    const chuaDatLuot = luot.cau.filter((c) => ketQuaLuot.get(c.id) === false);
    const soCauGoc = (c: CauNghe) => bai.segments.findIndex((x) => x.id === c.id) + 1;

    return (
        <Sheet>
            <div className="px-5 pt-6 pb-4 md:px-8">
                <Link to="/nghe" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('nghe.veNghe')}
                </Link>
                <h1 className="text-headline font-bold break-words" lang="de">
                    {bai.title}
                </h1>
                {bai.own && !sua && (
                    <button type="button" onClick={() => setSua(true)} className={`mt-2 ${NUT_VIEN}`}>
                        <Pencil size={18} aria-hidden="true" />
                        {t('nghe.suaLoiThoai')}
                    </button>
                )}
                {!sua && (
                    <p className="mt-2">
                        <Link to={`/nghe/${bai.id}/loi-thoai`} className={NUT_VIEN}>
                            <FileText size={18} aria-hidden="true" />
                            {t('nghe.xemLoiThoai')}
                        </Link>
                    </p>
                )}
                {!sua && !khach && coTabAi(toi?.ai) && bai.segments.length >= 3 && (
                    <p className="mt-2">
                        <Link to={`/nghe/${bai.id}/tu-vung`} className={NUT_VIEN}>
                            <Sparkles size={18} aria-hidden="true" />
                            {t('nghe.rutTu')}
                        </Link>
                    </p>
                )}
            </div>

            {sua ? (
                <FormSua
                    bai={bai}
                    huy={() => setSua(false)}
                    daLuu={(moi) => {
                        setSua(false);
                        sauKhiSua(moi);
                    }}
                />
            ) : (
                <div className="flex flex-col gap-4 border-t border-line px-5 py-5 md:px-8">
                    <TrinhPhat
                        bai={bai}
                        onMay={(m) => {
                            may.current = m;
                            setCoMay(m !== null);
                        }}
                        onTrangThai={setTrangThai}
                    />
                    {trangThai === 'loi' && (
                        <p role="alert" className="text-danger-ink">
                            {t('nghe.videoLoi')}
                        </p>
                    )}

                    {luot.cau.length === 0 ? (
                        <div>
                            <p role="status" className="font-semibold">
                                {t('nghe.khongConCau')}
                            </p>
                            <button
                                type="button"
                                className={`mt-3 ${NUT_CHINH}`}
                                onClick={() => {
                                    setTimKiem({}, { replace: true });
                                    batDauLuot(false, bai.segments);
                                }}
                            >
                                {t('nghe.luyenCaBai')}
                            </button>
                        </div>
                    ) : het ? (
                        <div>
                            <p role="status" className="text-title font-bold tabular-nums">
                                {t('nghe.hetBai', { x: so(luot.cau.length - chuaDatLuot.length), n: so(luot.cau.length) })}
                            </p>
                            {chuaDatLuot.length > 0 && (
                                <p className="mt-1 text-ink-2 tabular-nums">{t('nghe.cauChuaDatSo', { ds: chuaDatLuot.map((c) => so(soCauGoc(c))).join(', ') })}</p>
                            )}
                            <p className="mt-4 flex flex-wrap gap-2">
                                {chuaDatLuot.length > 0 && (
                                    <button type="button" className={NUT_CHINH} onClick={() => batDauLuot(true, chuaDatLuot)}>
                                        {t('nghe.luyenChuaDat')}
                                    </button>
                                )}
                                <Link to="/nghe" className={NUT_VIEN}>
                                    {t('nghe.veNghe')}
                                </Link>
                            </p>
                        </div>
                    ) : (
                        cau && (
                            <div className="flex flex-col gap-3">
                                <p className="text-label font-semibold text-ink-2 tabular-nums">{t('nghe.cauThu', { n: so(viTri + 1), tong: so(luot.cau.length) })}</p>
                                <div aria-hidden="true" className="h-2 overflow-hidden rounded-sm bg-sunken">
                                    <div className="h-full bg-tim" style={{ width: `${(100 * viTri) / luot.cau.length}%` }} />
                                </div>
                                {bai.timed && cau.start_ms !== null && (
                                    <p className="flex flex-wrap gap-2">
                                        <button type="button" className={NUT_VIEN} disabled={!phatDuoc} onClick={() => nghe()} aria-keyshortcuts="Shift+Enter Control">
                                            <Volume2 size={18} aria-hidden="true" />
                                            {t('nghe.ngheCau')}
                                        </button>
                                        <button type="button" className={NUT_VIEN} disabled={!phatDuoc} onClick={() => nghe(true)} aria-keyshortcuts="Control+Enter">
                                            {t('nghe.ngheCham')}
                                        </button>
                                    </p>
                                )}
                                <div>
                                    <label htmlFor={`${oId}-go`} className="block text-label font-semibold">
                                        {t('nghe.oGo')}
                                    </label>
                                    <input
                                        id={`${oId}-go`}
                                        ref={oGo}
                                        value={go}
                                        onChange={(e) => setGo(e.target.value)}
                                        onKeyDown={phim}
                                        readOnly={daKiem !== null}
                                        lang="de"
                                        autoCapitalize="off"
                                        autoCorrect="off"
                                        autoComplete="off"
                                        spellCheck={false}
                                        maxLength={600}
                                        className="mt-1 min-h-11 w-full rounded-md border border-line-strong bg-paper px-3 read-only:bg-sunken"
                                    />
                                </div>
                                {daKiem ? (
                                    <KetQua daKiem={daKiem} cau={cau.text} goLai={goLai} cauTiep={cauTiep} />
                                ) : (
                                    <p className="flex flex-wrap gap-2">
                                        <button type="button" className={NUT_CHINH} disabled={go.trim() === ''} onClick={kiemTra}>
                                            {t('nghe.kiemTra')}
                                        </button>
                                        <button type="button" className={NUT_VIEN} onClick={boQua}>
                                            {t('nghe.boQua')}
                                        </button>
                                    </p>
                                )}
                                <BangPhimTat
                                    ds={[
                                        [t('phim.enter'), t('nghe.phimKiem')],
                                        ...(bai.timed && cau.start_ms !== null
                                            ? ([
                                                  [`${t('phim.ctrl')} / ${t('phim.shiftEnter')}`, t('nghe.phimNgheLai')],
                                                  [t('phim.ctrlEnter'), t('nghe.phimNgheCham')],
                                              ] as [string, string][])
                                            : []),
                                        [t('phim.esc'), t('nghe.phimGoLai')],
                                    ]}
                                />
                            </div>
                        )
                    )}

                    {!khach && het && choGui.length > 0 && (
                        <div role="alert" className="flex flex-wrap items-center gap-3">
                            <p>{t('nghe.chuaGui', { n: so(choGui.length) })}</p>
                            <button type="button" className={NUT_VIEN} disabled={dangGui} onClick={() => void gui([])}>
                                {t('nghe.guiLai')}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </Sheet>
    );
}

const NHAN: Record<Manh['loai'], Parameters<typeof t>[0] | null> = {
    dung: null,
    chinhTa: 'nghe.nhanChinhTa',
    saiGo: 'nghe.nhanSai',
    sai: 'nghe.nhanSai',
    thieu: 'nghe.nhanThieu',
    thua: 'nghe.nhanThua',
};

/** Một mảnh sau khi chấm: mỗi loại có nhãn chữ riêng, không chỉ khác màu. */
function MotManh({ m }: { m: Manh }) {
    const nhan = NHAN[m.loai];
    return (
        <li data-loai={m.loai} className="inline-flex items-baseline gap-1">
            {m.loai === 'dung' && <span>{m.dapAn}</span>}
            {m.loai === 'chinhTa' && (
                <>
                    <del className="text-ink-2">{m.go}</del>
                    <ins className="font-semibold no-underline">{m.dapAn}</ins>
                </>
            )}
            {(m.loai === 'sai' || m.loai === 'saiGo') && (
                <>
                    <del className="text-danger-ink">{m.go}</del>
                    <ins className="font-semibold no-underline">{m.dapAn}</ins>
                </>
            )}
            {m.loai === 'thieu' && <ins className="rounded-sm border border-dashed border-line-strong px-1 font-semibold no-underline">{m.dapAn}</ins>}
            {m.loai === 'thua' && <del className="text-danger-ink">{m.go}</del>}
            {nhan && <span className="text-label text-ink-2">({t(nhan)})</span>}
        </li>
    );
}

function KetQua({ daKiem, cau, goLai, cauTiep }: { daKiem: DaKiem; cau: string; goLai: () => void; cauTiep: () => void }) {
    const { kq, boQua } = daKiem;
    const dem = useMemo(() => demLoi(kq.manh), [kq]);
    const tomTat = boQua
        ? t('nghe.daBoQua')
        : kq.dat
          ? [t('nghe.dungCa'), dem.chinhTa > 0 ? t('nghe.nhacChinhTa') : ''].join(' ').trim()
          : t('nghe.tomTat', { sai: so(dem.sai), thieu: so(dem.thieu), thua: so(dem.thua) });
    return (
        <div className="flex flex-col gap-3">
            {!boQua && (
                <ul lang="de" aria-label={t('nghe.tungTu')} className="flex flex-wrap gap-x-3 gap-y-1 text-body">
                    {kq.manh.map((m, i) => (
                        <MotManh key={i} m={m} />
                    ))}
                </ul>
            )}
            <p aria-live="polite" className={`font-semibold ${kq.dat && !boQua ? 'text-success-ink' : ''}`}>
                {tomTat}
            </p>
            <div>
                <h2 className="text-label font-semibold text-ink-2">{t('nghe.dapAn')}</h2>
                <CauBamDuoc cau={cau} className="mt-1 text-title" />
            </div>
            <p className="flex flex-wrap gap-2">
                <button type="button" className={NUT_VIEN} onClick={goLai}>
                    {t('nghe.goLai')}
                </button>
                <button type="button" className={NUT_CHINH} onClick={cauTiep}>
                    {t('nghe.cauTiep')}
                </button>
            </p>
        </div>
    );
}

function FormSua({ bai, huy, daLuu }: { bai: BaiNgheChiTiet; huy: () => void; daLuu: (b: BaiNgheChiTiet) => void }) {
    const id = useId();
    const coMang = useCoMang();
    const [ten, setTen] = useState(bai.title);
    const [loiThoai, setLoiThoai] = useState(bai.transcript ?? '');
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<LoiApi | null>(null);

    const luu = async (e: FormEvent) => {
        e.preventDefault();
        setDang(true);
        setLoi(null);
        try {
            const { data } = await apiNghe.sua(bai.id, { title: ten, transcript: loiThoai });
            daLuu(data);
        } catch (x) {
            setLoi(x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang'));
        } finally {
            setDang(false);
        }
    };

    const loiTen = loi?.loiCua('title');
    const loiLoiThoai = loi?.loiCua('transcript');
    return (
        <form onSubmit={(e) => void luu(e)} className="flex max-w-2xl flex-col gap-3 border-t border-line px-5 py-5 md:px-8">
            <h2 className="text-title font-bold">{t('nghe.suaLoiThoai')}</h2>
            <O id={`${id}-ten`} nhan={t('nghe.ten')} loi={loiTen}>
                <input
                    id={`${id}-ten`}
                    value={ten}
                    onChange={(e) => setTen(e.target.value)}
                    maxLength={GIOI_HAN_NGHE.ten}
                    required
                    aria-invalid={loiTen ? true : undefined}
                    aria-describedby={loiTen ? `${id}-ten-loi` : undefined}
                    className="mt-1 min-h-11 w-full rounded-md border border-line-strong bg-paper px-3"
                />
            </O>
            <O id={`${id}-lt`} nhan={t('nghe.loiThoai')} loi={loiLoiThoai}>
                <textarea
                    id={`${id}-lt`}
                    value={loiThoai}
                    onChange={(e) => setLoiThoai(e.target.value)}
                    maxLength={GIOI_HAN_NGHE.loiThoai}
                    rows={10}
                    lang="de"
                    aria-invalid={loiLoiThoai ? true : undefined}
                    aria-describedby={`${id}-lt-hd${loiLoiThoai ? ` ${id}-lt-loi` : ''}`}
                    className="mt-1 w-full rounded-md border border-line-strong bg-paper px-3 py-2"
                />
                <p id={`${id}-lt-hd`} className="mt-1 text-label text-ink-2">
                    {t('nghe.loiThoaiHuongDanTay')}
                </p>
            </O>
            {loi && !loiTen && !loiLoiThoai && (
                <p role="alert" className="text-label text-danger-ink">
                    {loi.ma === 'mat_mang' ? t('nghe.canMang') : loi.message}
                </p>
            )}
            <p className="flex flex-wrap gap-2">
                <button type="submit" className={NUT_CHINH} disabled={dang || !coMang || ten.trim() === '' || loiThoai.trim() === ''}>
                    {t('nghe.luu')}
                </button>
                <button type="button" className={NUT_VIEN} onClick={huy}>
                    {t('nghe.huy')}
                </button>
            </p>
        </form>
    );
}

/** Một ô form: nhãn, ô nhập, lỗi ngay dưới ô. */
export function O({ id, nhan, loi, children }: { id: string; nhan: string; loi?: string; children: ReactNode }) {
    return (
        <div>
            <label htmlFor={id} className="block text-label font-semibold">
                {nhan}
            </label>
            {children}
            {loi && (
                <p id={`${id}-loi`} className="mt-1 text-label text-danger-ink">
                    {loi}
                </p>
            )}
        </div>
    );
}
