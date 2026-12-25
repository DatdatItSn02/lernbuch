import { Mic, Square, X } from 'lucide-react';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useParams } from 'react-router';
import { MoiNangCap } from '../../components/Goi';
import { AudioButton } from '../../components/AudioButton';
import { chuLoi, CongAi } from '../../components/ai/CongAi';
import { BangDiemL } from '../../components/BangDiemL';
import { DaiDeLuyen } from '../../components/DaiDeLuyen';
import { NutTuCham, TuChamPhan } from '../../components/de/TuChamPhan';
import { ConLuotAi, DsLoi, gioMoi, NUT_AI } from '../../components/ai/KetQuaAi';
import { CanhBai } from '../../components/CanhBai';
import { DaiSong, GhiNgheLai, NutNgheLai } from '../../components/noi/GhiNgheLai';
import { dongHo, SO_COT } from '../../components/noi/useGhiNghe';
import { NutVe, LinkVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { coTabAi } from '../../lib/ai';
import { thanDe, useThamSoDe } from '../../lib/deLuyen';
import { laGiaoDienL } from '../../lib/giaoDien';
import { LoiApi } from '../../lib/api';
import { batDauGhi, coMicro, LoiGhiAm, sangWav16k, type LoiMicro, type PhienGhi } from '../../lib/ghiAm';
import { coNhanGiong, nhanGiong } from '../../lib/nhanGiong';
import { apiNoi, tuCanLuyen, type DeNoiChiTiet, type KetQuaNoi, type LuotNoi, type LuotNoiTomTat } from '../../lib/noi';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { sangBase64 } from '../../lib/wav';
import { ngonNgu, so, t, type Khoa } from '../../i18n';
import { giamChuyenDong } from '../../state/store';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';
import { NoiDai } from './NoiDai';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const TIEU_DE_2 = 'text-title font-bold';
const CHU_MICRO: Record<LoiMicro, Khoa> = { 'tu-choi': 'phatAm.tuChoiMicro', 'khong-co': 'phatAm.khongCoMicro', loi: 'phatAm.loiGhi' };

/** Bài nói theo đề (G5 tuần 7): đề, ghi âm hay trình duyệt nhận giọng, kết quả chấm, ba cách trả lời, các lượt. */
export default function BaiNoi() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiDe key={id} id={Number(id)} />;
}

function TaiDe({ id }: { id: number }) {
    const { duLieu, loi, taiLai } = useApi<{ data: DeNoiChiTiet }>(`/noi/${id}`);
    const de = duLieu?.data;
    useTitle(de?.title ?? t('baiNoi.tieuDe'));

    if (!de) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <Sheet className={LE}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('baiNoi.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </Sheet>
        );
    }
    // Đức–Anh đợt 6: đề nói dài chép lời, chấm theo bảng tiêu chí
    if (de.kind === 'long') return <NoiDai key={de.mode} de={de} />;
    // key: đề tải lại (đổi cách chấm) thì dựng lại màn với dữ liệu mới
    return <NoiDe key={`${de.mode}-${de.latest?.id ?? 0}`} de={de} taiLai={taiLai} />;
}

const la404 = (x: unknown) => x instanceof LoiApi && x.trangThai === 404;

type TrangThai = { o: 'san' } | { o: 'ghi'; giay: number } | { o: 'cham' };

type NhanMuc = (muc: number) => void;

/** Dải sóng của lượt đang ghi (như Ghi và nghe lại của Đọc theo). Tự giữ dãy mức âm, để cả màn không vẽ lại mười lần mỗi giây. */
function SongDangGhi({ nguonRef }: { nguonRef: RefObject<NhanMuc | null> }) {
    const [muc, setMuc] = useState<number[]>([]);
    // useLayoutEffect: nhận mức âm ngay từ nhịp đo đầu tiên
    useLayoutEffect(() => {
        nguonRef.current = (m) => setMuc((cu) => [...cu.slice(1 - SO_COT), m]);
        return () => {
            nguonRef.current = null;
        };
    }, [nguonRef]);
    return (
        <div className="mt-3 flex h-16">
            <DaiSong muc={[...Array<number>(Math.max(0, SO_COT - muc.length)).fill(0), ...muc]} />
        </div>
    );
}

function NoiDe({ de, taiLai }: { de: DeNoiChiTiet; taiLai: () => void }) {
    const id = useId();
    const { toi, taiLaiToi } = useTaiKhoan();
    const [lan, setLan] = useState<LuotNoiTomTat[]>(de.submissions);
    const [quota, setQuota] = useState(de.quota);
    const [moiNhat, setMoiNhat] = useState<LuotNoi | null>(de.latest);
    const [daTai, setDaTai] = useState<Record<number, LuotNoi>>(de.latest ? { [de.latest.id]: de.latest } : {});
    const [xem, setXem] = useState<number | null>(de.latest?.id ?? null);
    const [tt, setTt] = useState<TrangThai>({ o: 'san' });
    const [loi, setLoi] = useState<{ chu: string; them?: string; api?: LoiApi } | null>(null);
    const [loiTai, setLoiTai] = useState<string | null>(null);
    const [daGo, setDaGo] = useState(false);
    const [lanDua, setLanDua] = useState(0);
    const [banGhi, setBanGhi] = useState<Blob | null>(null);
    // G5 tuần 8: mở từ đề luyện thì lượt nộp mang tham số của đề
    const thamDe = useThamSoDe();
    const [ghi, setGhi] = useState<boolean | null>(null);
    const tieuDeKq = useRef<HTMLHeadingElement>(null);
    const nutDung = useRef<HTMLButtonElement>(null);
    const phien = useRef<PhienGhi | null>(null);
    const nghe = useRef<ReturnType<typeof nhanGiong> | null>(null);
    const dem = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
    const baoMuc = useRef<NhanMuc | null>(null);
    const conSong = useRef(true);
    const dangXong = useRef(false);

    const donDep = useCallback(() => {
        if (dem.current !== undefined) clearInterval(dem.current);
        dem.current = undefined;
        phien.current?.huy();
        phien.current = null;
        nghe.current?.huy();
        nghe.current = null;
    }, []);

    useEffect(() => {
        conSong.current = true;
        return () => {
            conSong.current = false;
            donDep();
        };
    }, [donDep]);

    useEffect(() => {
        if (lanDua > 0) tieuDeKq.current?.focus();
    }, [lanDua]);

    useEffect(() => {
        if (tt.o !== 'ghi' || tt.giay !== 0) return;
        nutDung.current?.focus({ preventScroll: true });
        // Khối ghi âm cao hơn dòng chữ trước đây: kéo cả khối (đồng hồ, dải sóng, nút Dừng) vào màn, phía trên thanh điều hướng đáy
        nutDung.current?.closest('[data-khoi-ghi]')?.scrollIntoView?.({ block: 'nearest', behavior: giamChuyenDong() ? 'auto' : 'smooth' });
    }, [tt]);

    const datTt = (v: TrangThai) => {
        if (conSong.current) setTt(v);
    };

    // Lượt đang xem: tải khi chưa có
    useEffect(() => {
        if (xem === null || daTai[xem]) return;
        apiNoi
            .luot(de.id, xem)
            .then((r) => setDaTai((cu) => ({ ...cu, [xem]: r.data })))
            .catch((x) => (la404(x) ? setDaGo(true) : setLoiTai(t('baiNoi.canMang'))));
    }, [xem, daTai, de.id]);

    const nhanKq = (r: KetQuaNoi) => {
        if (!conSong.current) return;
        if (r.exam) setGhi(r.exam.recorded);
        setMoiNhat(r.data);
        setDaTai((cu) => ({ ...cu, [r.data.id]: r.data }));
        setLan((cu) => [{ id: r.data.id, attempt: r.data.attempt, created_at: r.data.created_at, overall: r.data.scores.overall }, ...cu.filter((l) => l.id !== r.data.id)].slice(0, 10));
        setQuota(r.quota);
        setXem(r.data.id);
        setTt({ o: 'san' });
        setLanDua((n) => n + 1);
    };

    const baoLoiApi = (e: unknown) => {
        datTt({ o: 'san' });
        if (la404(e)) return setDaGo(true);
        if (e instanceof LoiApi && e.trangThai === 409) {
            void taiLaiToi();
            taiLai();
        }
        const resetAt = e instanceof LoiApi && typeof e.than.reset_at === 'number' ? e.than.reset_at : null;
        const hetLuot = e instanceof LoiApi && (e.ma === 'noi_het_luot' || e.ma === 'ai_het_luot');
        if (conSong.current) setLoi({ chu: chuLoi(e), them: hetLuot && resetAt !== null ? t('ai.coLuotMoiLuc', { gio: gioMoi(resetAt, toi?.timezone) }) : undefined, api: e instanceof LoiApi ? e : undefined });
    };

    // --- Azure: ghi, đổi sang WAV 16 kHz, gửi
    const guiAzure = async () => {
        const p = phien.current;
        if (!p || dangXong.current) return;
        dangXong.current = true;
        phien.current = null;
        datTt({ o: 'cham' });
        try {
            const blob = await p.dung();
            if (conSong.current) setBanGhi(blob);
            const wav = await sangWav16k(blob);
            nhanKq(await apiNoi.nop(de.id, sangBase64(wav), thanDe(thamDe)));
        } catch (e) {
            if (e instanceof LoiGhiAm) {
                datTt({ o: 'san' });
                if (conSong.current) setLoi({ chu: t(CHU_MICRO[e.loai]) });
            } else baoLoiApi(e);
        } finally {
            dangXong.current = false;
        }
    };

    const ghiAzure = async () => {
        try {
            datTt({ o: 'ghi', giay: 0 });
            phien.current = await batDauGhi({
                toiDaGiay: de.max_seconds,
                onGiay: (g) => datTt({ o: 'ghi', giay: g }),
                onTuDung: () => void guiAzure(),
                onMuc: (m) => baoMuc.current?.(m),
            });
            if (!conSong.current) donDep();
        } catch (e) {
            phien.current = null;
            datTt({ o: 'san' });
            if (conSong.current) setLoi({ chu: t(CHU_MICRO[e instanceof LoiGhiAm ? e.loai : 'loi']) });
        }
    };

    // --- Bản dự phòng: trình duyệt nghe, máy chủ chấm lời chép
    const ngheTrinhDuyet = async () => {
        const n = nhanGiong({ toiDaGiay: de.max_seconds });
        nghe.current = n;
        datTt({ o: 'ghi', giay: 0 });
        let g = 0;
        dem.current = setInterval(() => {
            g = Math.min(de.max_seconds, g + 1);
            datTt({ o: 'ghi', giay: g });
        }, 1000);
        const kq = await n.ketQua;
        if (dem.current !== undefined) clearInterval(dem.current);
        dem.current = undefined;
        if (nghe.current !== n) return; // đã huỷ
        nghe.current = null;
        if ('loi' in kq) {
            datTt({ o: 'san' });
            if (conSong.current) setLoi({ chu: t(kq.loi === 'tu-choi' ? 'phatAm.tuChoiMicro' : kq.loi === 'khong-nghe' ? 'phatAm.im' : 'phatAm.loiGhi') });
            return;
        }
        datTt({ o: 'cham' });
        try {
            nhanKq(await apiNoi.nopDuPhong(de.id, kq.text, thanDe(thamDe)));
        } catch (e) {
            baoLoiApi(e);
        }
    };

    const batDau = () => {
        setLoi(null);
        if (de.mode === 'browser') void ngheTrinhDuyet();
        else void ghiAzure();
    };
    const dungNop = () => {
        if (de.mode === 'browser') nghe.current?.dung();
        else void guiAzure();
    };
    const huy = () => {
        donDep();
        datTt({ o: 'san' });
    };

    const coAi = coTabAi(toi?.ai);
    const viTri = lan.findIndex((l) => l.id === xem);
    const luotXem = xem !== null ? daTai[xem] : undefined;

    // Đợt 21: đang làm đề và phần chưa có điểm thì tự chấm được; bài mẫu chỉ hiện từ lúc tự chấm
    const [moTuCham, setMoTuCham] = useState(false);
    const choTuCham = thamDe !== null && ghi === null;
    const dangTuCham = choTuCham && moTuCham;
    const mayCham = coAi && de.mode !== 'off' && (de.mode === 'azure' ? coMicro() : coNhanGiong());

    // Đợt 18e: máy không chấm được thì vẫn nói, ghi và nghe lại
    const tuGhi = (cau: Khoa) => (
        <>
            <p className="max-w-prose text-ink-2">{t(thamDe !== null ? 'deLuyen.noiTuCham' : cau)}</p>
            {coMicro() && (
                <div className="mt-3">
                    <GhiNgheLai toiDaGiay={de.max_seconds} mau={de.sample && (!choTuCham || dangTuCham) ? { chu: de.sample } : null} />
                </div>
            )}
        </>
    );

    const khoiNoi = () => {
        if (de.mode === 'off') return tuGhi('baiNoi.tamTat');
        if (de.mode === 'browser' && !coNhanGiong()) return tuGhi('phatAm.khongNhanGiong');
        if (de.mode === 'azure' && !coMicro()) return <p className="text-ink-2">{t('phatAm.khongCoMicro')}</p>;
        return (
            <div>
                {tt.o === 'san' && (
                    <>
                        <button type="button" onClick={batDau} className={NUT_AI}>
                            <Mic size={18} aria-hidden="true" />
                            {moiNhat ? t('baiNoi.noiLai') : t('baiNoi.batDau')}
                        </button>
                        {banGhi && (
                            <span className="ml-2">
                                <NutNgheLai blob={banGhi} />
                            </span>
                        )}
                        <p className="mt-2 text-label text-ink-2">{t('baiNoi.khongLuu')}</p>
                        {de.mode === 'browser' && <p className="mt-1 text-label text-ink-2">{t('baiNoi.duPhong')}</p>}
                        {quota.limit >= 0 && <p className="mt-1 text-label text-ink-2">{t('baiNoi.conLuot', { n: Math.max(0, quota.limit - quota.used) })}</p>}
                    </>
                )}
                {tt.o === 'ghi' && (
                    // 25/12: khối mực như Ghi và nghe lại: đồng hồ lớn, dải sóng theo tiếng micro, để thấy app đang thu được tiếng
                    <div data-khoi-ghi className="max-w-[34rem] scroll-mt-28 scroll-mb-24 rounded-[20px] bg-box p-4 text-on-box sm:p-5 md:scroll-mb-6">
                        <p role="status" className="sr-only">
                            {t(de.mode === 'browser' ? 'phatAm.dangNghe' : 'phatAm.dangGhi', { n: tt.giay, toiDa: de.max_seconds })}
                        </p>
                        <div aria-hidden="true" className="flex items-baseline justify-between gap-3">
                            <p className="font-display leading-none font-extrabold tabular-nums">
                                <span className="text-[2.25rem]">{dongHo(tt.giay)}</span>
                                <span className="text-on-box-2"> / {dongHo(de.max_seconds)}</span>
                            </p>
                            {de.mode !== 'browser' && (
                                <p className="flex items-center gap-2 text-label font-semibold">
                                    <span className="size-2.5 rounded-[2px] bg-nhan motion-safe:animate-pulse" />
                                    {t('ghiNghe.dangGhi')}
                                </p>
                            )}
                        </div>
                        {/* Trình duyệt tự nhận giọng (bản dự phòng) không cho đo mức âm */}
                        {de.mode !== 'browser' && <SongDangGhi nguonRef={baoMuc} />}
                        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                            <button
                                ref={nutDung}
                                type="button"
                                onClick={dungNop}
                                className="inline-flex min-h-13 items-center justify-center gap-2.5 rounded-md bg-on-box px-5 font-bold text-box transition-colors duration-200 hover:bg-on-box/85 focus-visible:outline-on-box"
                            >
                                <Square size={18} fill="currentColor" aria-hidden="true" />
                                {t('baiNoi.dungNop')}
                            </button>
                            <button
                                type="button"
                                onClick={huy}
                                className="inline-flex min-h-13 items-center gap-2 rounded-md border border-on-box/40 px-4 font-semibold transition-colors duration-200 hover:bg-on-box/12 focus-visible:outline-on-box"
                            >
                                <X size={18} aria-hidden="true" />
                                {t('baiNoi.huy')}
                            </button>
                        </div>
                    </div>
                )}
                {tt.o === 'cham' && <p role="status">{t('phatAm.dangCham')}</p>}
                {loi && (
                    <div role="alert" className="mt-3">
                        <p className="font-semibold">{loi.chu}</p>
                        {loi.them && <p className="mt-1 text-ink-2">{loi.them}</p>}
                        <MoiNangCap loi={loi.api} hienGio={false} />
                    </div>
                )}
            </div>
        );
    };

    return (
        <Sheet>
            <DaiDeLuyen d={thamDe} ghi={ghi} />
            <CanhBai
                ten="lt-noi"
                rong
                dau={
                    thamDe === null && (
                        <NutVe tren="canh" macDinh="/noi" nhan={t('baiNoi.veDanhSach')} />
                    )
                }
            >
                <h1 lang="de" className="text-headline font-bold break-words">
                    {de.title}
                </h1>
                <p className="mt-1 text-label text-on-box/80 tabular-nums">{[de.level, t('baiNoi.soGiay', { n: de.max_seconds })].filter(Boolean).join(' · ')}</p>
            </CanhBai>
            {daGo ? (
                <div role="alert" className={`border-t border-line ${LE} py-5`}>
                    <p>{t('baiNoi.daGo')}</p>
                    <LinkVe macDinh="/noi" nhan={t('baiNoi.veDanhSach')} className={`${NUT_VIEN} mt-3`} />
                </div>
            ) : (
                <>
                    <section aria-labelledby={`${id}-de`} className={`border-t border-line ${LE} py-5`}>
                        <h2 id={`${id}-de`} className={TIEU_DE_2}>
                            {t('baiNoi.de')}
                        </h2>
                        <p lang="de" className="mt-2 max-w-prose whitespace-pre-line">
                            {de.prompt}
                        </p>
                        {de.note && <p className="mt-2 max-w-prose text-ink-2">{de.note}</p>}
                        {de.points.length > 0 && (
                            <>
                                <p className="mt-3 font-semibold">{t('baiNoi.cacY')}</p>
                                <ul lang="de" className="mt-1 list-disc space-y-1 pl-6">
                                    {de.points.map((y) => (
                                        <li key={y}>{y}</li>
                                    ))}
                                </ul>
                            </>
                        )}
                    </section>

                    <section className={`border-t border-line ${LE} py-5`}>
                        {!coAi || dangTuCham ? tuGhi('baiNoi.khongAi') : <CongAi>{khoiNoi()}</CongAi>}
                        {dangTuCham ? (
                            <TuChamPhan de={thamDe} cacY={de.points} mau={de.sample ?? null} noi onXong={setGhi} />
                        ) : (
                            choTuCham && tt.o === 'san' && <NutTuCham chinh={!mayCham} noi onClick={() => setMoTuCham(true)} />
                        )}
                    </section>

                    {xem !== null && (
                        <section aria-labelledby={`${id}-kq`} className={`border-t border-line ${LE} py-5`}>
                            <h2 id={`${id}-kq`} ref={tieuDeKq} tabIndex={-1} className={`${TIEU_DE_2} outline-none`}>
                                {t('baiNoi.ketQua', { n: lan[viTri]?.attempt ?? 1 })}
                            </h2>
                            {loiTai && !luotXem && <p role="alert">{loiTai}</p>}
                            {!luotXem ? !loiTai && <DangTai /> : <KetQua luot={luotXem} />}
                            {luotXem && <ConLuotAi meta={null} />}
                        </section>
                    )}

                    {lan.length > 1 && (
                        <section aria-labelledby={`${id}-ls`} className={`border-t border-line ${LE} py-5`}>
                            <h2 id={`${id}-ls`} className={TIEU_DE_2}>
                                {t('baiNoi.lichSu')}
                            </h2>
                            <ul className="mt-2 flex flex-wrap gap-2">
                                {lan.map((l) => (
                                    <li key={l.id}>
                                        <button
                                            type="button"
                                            aria-current={l.id === xem ? 'true' : undefined}
                                            onClick={() => setXem(l.id)}
                                            className={`${NUT_VIEN} tabular-nums ${l.id === xem ? 'border-tim bg-sunken' : ''}`}
                                        >
                                            {t('baiNoi.lan', { n: l.attempt, x: so(l.overall), ngay: ngayNgan(l.created_at) })}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </>
            )}
        </Sheet>
    );
}

function ngayNgan(luc: number): string {
    return new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'short' }).format(new Date(luc * 1000));
}

const diemChu = (d: number | null) => (d === null ? t('baiNoi.khongDiem') : `${so(d)}/100`);

const CAC_CACH = [
    ['simple', 'baiNoi.donGian'],
    ['neutral', 'baiNoi.tuNhien'],
    ['advanced', 'baiNoi.nangCao'],
] as const;

function KetQua({ luot }: { luot: LuotNoi }) {
    const s = luot.scores;
    const dong: [Khoa, number | null, string][] = [
        ['baiNoi.phatAm', s.pron, ''],
        ['baiNoi.troiChay', s.fluency, ''],
        ['baiNoi.tuVung', s.vocab, luot.vocab_comment],
        ['baiNoi.nguPhap', s.grammar, luot.grammar_comment],
    ];
    const canLuyen = tuCanLuyen(luot.words);

    return (
        <div className="mt-2 space-y-8">
            <p className="text-label font-semibold text-ink-2">{t('baiNoi.nhanAi')}</p>
            <p className="text-title font-bold tabular-nums">{t('baiNoi.tong', { x: so(s.overall) })}</p>
            <div>
                {laGiaoDienL() ? (
                    <BangDiemL
                        nhan={t('baiNoi.bangDiem')}
                        cot={[t('baiNoi.cotPhan'), t('baiNoi.cotDiem'), t('baiNoi.cotNhanXet')]}
                        dong={dong.map(([ten, d, nx]) => ({ ma: ten, ten: t(ten), diem: diemChu(d), mo: d === null, nhanXet: nx }))}
                    />
                ) : (
                    <table className="w-full table-fixed border-collapse text-left">
                        <caption className="sr-only">{t('baiNoi.bangDiem')}</caption>
                        <thead>
                            <tr className="border-b border-line-strong text-label text-ink-2">
                                <th scope="col" className="w-1/3 py-2 pr-3 font-semibold sm:w-1/4">
                                    {t('baiNoi.cotPhan')}
                                </th>
                                <th scope="col" className="w-24 py-2 pr-3 font-semibold">
                                    {t('baiNoi.cotDiem')}
                                </th>
                                <th scope="col" className="py-2 font-semibold">
                                    {t('baiNoi.cotNhanXet')}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {dong.map(([ten, d, nx]) => (
                                <tr key={ten} className="border-b border-line align-top">
                                    <th scope="row" className="py-2 pr-3 font-semibold break-words">
                                        {t(ten)}
                                    </th>
                                    <td className={`py-2 pr-3 tabular-nums ${d === null ? 'text-ink-2' : ''}`}>{diemChu(d)}</td>
                                    <td className="py-2 break-words">{nx}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {luot.provider === 'browser' && <p className="mt-2 text-label text-ink-2">{t('baiNoi.duPhongKq')}</p>}
            </div>
            <div>
                <h3 className="font-bold">{t('baiNoi.ngheDuoc')}</h3>
                <p lang="de" className="mt-1 max-w-prose">
                    {luot.transcript}
                </p>
            </div>
            {canLuyen.length > 0 && (
                <div>
                    <h3 className="font-bold">{t('baiNoi.tuCanLuyen')}</h3>
                    <ul className="mt-1 space-y-1">
                        {canLuyen.map((w) => (
                            <li key={w.word} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span lang="de" className="font-semibold">
                                    {w.word}
                                </span>
                                <span className="text-label text-ink-2 tabular-nums">
                                    {w.error !== 'none' ? t(`phatAm.loi_${w.error}` as Khoa) : `${so(w.score ?? 0)}/100`}
                                </span>
                                <AudioButton text={w.word} label={t('baiNoi.nghe', { muc: w.word })} iconOnly />
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            <div>
                <h3 className="font-bold">{t('baiNoi.noiDung')}</h3>
                <p className="mt-1 max-w-prose">{luot.content}</p>
            </div>
            <div>
                <h3 className="font-bold">{t('baiNoi.cacLoi')}</h3>
                <div className="mt-1">{luot.errors.length > 0 ? <DsLoi ds={luot.errors} /> : <p>{t('baiNoi.khongLoi')}</p>}</div>
            </div>
            <div>
                <h3 className="font-bold">{t('baiNoi.daSua')}</h3>
                <p lang="de" className="mt-1 max-w-prose">
                    {luot.corrected}
                </p>
            </div>
            <div>
                <h3 className="font-bold">{t('baiNoi.baCach')}</h3>
                <div className="mt-1 divide-y divide-line border-y border-line">
                    {CAC_CACH.map(([k, ten]) => (
                        <div key={k} className="py-3">
                            <h4 className="font-semibold">{t(ten)}</h4>
                            <p lang="de" className="mt-1 max-w-prose">
                                {luot.versions[k].de}
                            </p>
                            <div className="mt-2">
                                <AudioButton text={luot.versions[k].de} label={t('baiNoi.nghe', { muc: t(ten) })} />
                            </div>
                            <p className="mt-2 max-w-prose text-ink-2">{luot.versions[k].vi}</p>
                        </div>
                    ))}
                </div>
            </div>
            {luot.tips.length > 0 && (
                <div>
                    <h3 className="font-bold">{t('baiNoi.nenLuyen')}</h3>
                    <ul className="mt-1 list-disc space-y-1 pl-6">
                        {luot.tips.map((g) => (
                            <li key={g}>{g}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
