import { ArrowRight, Check, ChevronRight, X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { MoiNangCap } from '../../components/Goi';
import { con5Phut, SoGio, useConLai } from '../../components/de/DongHoDe';
import { NutVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { LoiApi } from '../../lib/api';
import { apiDe, duongBaiNop, duongPhan, phanTiep, type DeChiTiet, type LuotDaLam, type LuotDe } from '../../lib/deLuyen';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { ngonNgu, so, t } from '../../i18n';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const NUT_CHINH =
    'inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';
const NUT_NHAN = 'inline-flex min-h-12 w-full items-center rounded-md bg-nhan font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-60';
const NUT_BAT_DAU = `${NUT_NHAN} justify-center px-6 md:w-auto`;
// Một dòng của danh sách phần: chữ bên trái tự xuống dòng, cột phải (điểm, mũi tên, dấu tích) luôn đứng yên ở giữa dòng.
// Trước 25/12 dòng là flex-wrap: tên phần dài thì điểm hay nút rơi xuống dưới, dòng lệch trên lệch dưới.
const HANG_PHAN = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-3';

/** Một đề luyện (G5 tuần 8): xem đề rồi bắt đầu; đang làm (đồng hồ, các phần, nộp đề); kết quả một lượt. */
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
            <Sheet className={LE}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('deLuyen.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </Sheet>
        );
    }
    // Dữ liệu mới (quay về từ màn của một phần) thì dựng lại từ đầu
    return <ManDe key={JSON.stringify(de.doing?.parts.map((p) => p.score) ?? null) + de.attempts.length} de={de} />;
}

function ngayNgan(luc: number): string {
    return new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'short' }).format(new Date(luc * 1000));
}

function chuLoi(x: unknown): string {
    return x instanceof LoiApi && x.ma !== null && x.ma !== 'mat_mang' && x.message ? x.message : t('deLuyen.nopLoi');
}

function ManDe({ de }: { de: DeChiTiet }) {
    const navigate = useNavigate();
    const khach = useTaiKhoan().toi?.guest === true;
    const [dang, setDang] = useState<LuotDe | null>(de.doing);
    const [xem, setXem] = useState<LuotDe | null>(null);
    const [cacLuot, setCacLuot] = useState<LuotDaLam[]>(de.attempts);
    const [dangGui, setDangGui] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    const [loiApi, setLoiApi] = useState<LoiApi | null>(null);
    const [hetGio, setHetGio] = useState(false);
    const tieuDeKq = useRef<HTMLHeadingElement>(null);
    const [lanDua, setLanDua] = useState(0);

    // Ngay trong lần vẽ có kết quả (layout), không chờ hiệu ứng chạy sau: trình đọc màn hình đọc kết quả liền
    useLayoutEffect(() => {
        if (lanDua > 0) tieuDeKq.current?.focus();
    }, [lanDua]);

    const xong = (l: LuotDe) => {
        setDang(null);
        setXem(l);
        setCacLuot((cu) => [
            { id: l.id, no: l.no, finished_at: l.finished_at ?? 0, percent: l.percent ?? 0, passed: l.passed },
            ...cu.filter((c) => c.id !== l.id),
        ]);
        setLanDua((n) => n + 1);
    };

    const goi = async (viec: () => Promise<unknown>) => {
        if (dangGui) return;
        setDangGui(true);
        setLoi(null);
        setLoiApi(null);
        try {
            await viec();
        } catch (x) {
            setLoi(chuLoi(x));
            setLoiApi(x instanceof LoiApi ? x : null);
        } finally {
            setDangGui(false);
        }
    };

    const batDau = () =>
        goi(async () => {
            const r = await apiDe.batDau(de.id);
            const dau = phanTiep(r.data.parts);
            // Đợt 21: vào thẳng phần đầu tiên chưa làm; các phần sau đi bằng nút ở dải đầu màn
            if (dau) return navigate(duongPhan(de.id, r.data.id, dau));
            setXem(null);
            setHetGio(false);
            setDang(r.data);
        });
    const nop = (luot: number) => goi(async () => xong((await apiDe.nop(luot)).data));
    const khiHetGio = (luot: number) =>
        goi(async () => {
            const r = await apiDe.luot(luot);
            if (r.data.status === 'done') {
                setHetGio(true);
                xong(r.data);
            }
        });
    const xemLuot = (luot: number) => goi(async () => {
        setXem((await apiDe.luot(luot)).data);
        setLanDua((n) => n + 1);
    });

    const nutBatDau = !dang && !khach && (
        <div data-bat-dau className={`border-t border-line ${LE} py-5`}>
            <button type="button" onClick={() => void batDau()} disabled={dangGui} className={xem ? NUT_CHINH : NUT_BAT_DAU}>
                {xem ? t('deLuyen.lamLai') : t('deLuyen.batDau')}
            </button>
            {!xem && <p className="mt-2 text-label text-ink-2">{t('deLuyen.cachLam', { n: so(de.minutes) })}</p>}
        </div>
    );

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <NutVe macDinh="/de-luyen" nhan={t('deLuyen.veDanhSach')} />
                <h1 className="text-headline font-bold break-words">{de.title}</h1>
                <p className="mt-1 text-label text-ink-2 tabular-nums">
                    {[
                        de.level,
                        de.scoring
                            ? t('deLuyen.thoiGianThang', { n: so(de.minutes), m: so(de.scoring.scaled_max) })
                            : t('deLuyen.thoiGian', { n: so(de.minutes), p: so(de.pass_percent) }),
                        de.scoring ? (de.scoring.pass_points !== null ? t('deLuyen.datTu', { x: so(de.scoring.pass_points), m: so(de.scoring.scaled_max) }) : t('deLuyen.khongNguong')) : null,
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </p>
                {de.intro && <p className="mt-2 text-ink-2">{de.intro}</p>}
            </div>
            {hetGio && (
                <p role="status" className={`border-t border-line ${LE} py-3 font-semibold`}>
                    {t('deLuyen.hetGio')}
                </p>
            )}
            {loi && (
                <p role="alert" className={`border-t border-line ${LE} py-3 text-danger-ink`}>
                    {loi}
                </p>
            )}
            {loi && <MoiNangCap loi={loiApi} />}
            {/* Chưa làm: nút bắt đầu nằm ngay đầu trang, trên danh sách phần (đề A1 có 11 phần, A2 có 13: để cuối thì không ai thấy) */}
            {!xem && nutBatDau}
            {dang ? (
                <DangLam de={de} luot={dang} dangGui={dangGui} nop={() => void nop(dang.id)} khiHet={() => void khiHetGio(dang.id)} />
            ) : xem ? (
                <KetQua de={de} luot={xem} tieuDe={tieuDeKq} />
            ) : (
                <ChuaLam de={de} />
            )}
            {xem && nutBatDau}
            {!dang && cacLuot.length > 0 && <CacLuot ds={cacLuot} xem={xem?.id ?? null} chon={(id) => void xemLuot(id)} />}
        </Sheet>
    );
}

function ChuaLam({ de }: { de: DeChiTiet }) {
    const id = useId();
    const { toi } = useTaiKhoan();
    // Phần Nói cần AI đã sẵn sàng (đủ tuổi, đã đồng ý); biểu mẫu thì không, nên chỉ xét khi đề có phần Nói
    const thieuAi = toi != null && toi.ai?.state !== 'ready' && de.parts.some((p) => p.skill === 'speak');
    // AI đã mở cho người này, chỉ còn khai ngày sinh hay đồng ý (hỏi ngay ở phần Viết, Nói): nói đúng việc còn lại, đừng nói "chưa bật AI"
    const conKhai = toi?.ai?.state === 'need_birth_date' || toi?.ai?.state === 'need_consent';
    return (
        <section aria-labelledby={`${id}-p`} className={`border-t border-line ${LE} py-5`}>
            <h2 id={`${id}-p`} className="text-title font-bold">
                {t('deLuyen.cacPhan')}
            </h2>
            {thieuAi && <p className="mt-2 text-ink-2">{t(conKhai ? 'deLuyen.canAiKhai' : 'deLuyen.canAi')}</p>}
            <ol className="mt-3 divide-y divide-line">
                {de.parts.map((p) => (
                    <li key={p.id} className={HANG_PHAN}>
                        <span className="min-w-0">
                            <span className="block text-label font-semibold text-ink-2">{t(`deLuyen.kyNang.${p.skill}`)}</span>
                            <span lang="de" className="font-semibold break-words">
                                {p.title}
                            </span>
                        </span>
                        <span className="text-label whitespace-nowrap text-ink-2 tabular-nums">{t('deLuyen.diemToiDa', { n: p.points })}</span>
                    </li>
                ))}
            </ol>
        </section>
    );
}

function DongHo({ hanChot, khiHet, daNop, tong }: { hanChot: number; khiHet: () => void; daNop: number; tong: number }) {
    const con = useConLai(hanChot, khiHet);
    return (
        <div className={`bg-box text-on-box ${LE} pt-4 pb-5`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-label text-on-box-2 tabular-nums">
                <p>
                    <SoGio con={con} className="text-[2.6rem] text-on-box" /> {t('deLuyen.conLai')}
                </p>
                <p>{t('deLuyen.daNopSo', { x: so(daNop), n: so(tong) })}</p>
            </div>
            <p role="status" className="mt-1 font-semibold text-nhan empty:hidden">
                {con5Phut(con) ? t('deLuyen.con5Phut') : ''}
            </p>
        </div>
    );
}

function DangLam({ de, luot, dangGui, nop, khiHet }: { de: DeChiTiet; luot: LuotDe; dangGui: boolean; nop: () => void; khiHet: () => void }) {
    const id = useId();
    const [hoi, setHoi] = useState(false);
    const conLai = luot.parts.filter((p) => !p.done).length;
    const tiep = phanTiep(luot.parts);
    const hopHoi = (
        <div role="group" aria-labelledby={`${id}-h`} className="mt-5 rounded-md border border-line-strong p-4">
            <p id={`${id}-h`} className="font-semibold">
                {conLai > 0 ? t('deLuyen.conPhan', { n: conLai }) : t('deLuyen.nopHoi')}
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" onClick={nop} disabled={dangGui} className={NUT_CHINH}>
                    {t('deLuyen.nop')}
                </button>
                <button type="button" onClick={() => setHoi(false)} className={NUT_VIEN}>
                    {t('deLuyen.lamTiep')}
                </button>
            </div>
        </div>
    );

    return (
        <>
            <DongHo hanChot={luot.deadline_at} khiHet={khiHet} daNop={luot.parts.length - conLai} tong={luot.parts.length} />
            <section aria-labelledby={`${id}-p`} className={`${LE} py-5`}>
                {tiep && (
                    <Link to={duongPhan(de.id, luot.id, tiep)} className={`${NUT_NHAN} justify-between gap-3 px-4 py-2.5`}>
                        <span className="min-w-0 font-semibold break-words">
                            {t('deLuyen.lamTiepPhan')}{' '}
                            <b lang="de" className="font-display font-extrabold">
                                {tiep.title}
                            </b>
                        </span>
                        <ArrowRight size={20} aria-hidden="true" className="shrink-0" />
                    </Link>
                )}
                {!tiep && !hoi && (
                    <button type="button" onClick={() => setHoi(true)} className={`${NUT_NHAN} justify-center px-6`}>
                        {t('deLuyen.nop')}
                    </button>
                )}
                {hoi && !tiep && hopHoi}
                <h2 id={`${id}-p`} className="mt-6 text-title font-bold">
                    {t('deLuyen.cacPhan')}
                </h2>
                <ol className="mt-3 divide-y divide-line">
                    {luot.parts.map((p) => {
                        const chu = (
                            <span className="min-w-0">
                                <span className="block text-label font-semibold text-ink-2">{t(`deLuyen.kyNang.${p.skill}`)}</span>
                                <span lang="de" className={`break-words ${p.id === tiep?.id ? 'font-extrabold' : 'font-semibold'}`}>
                                    {p.title}
                                </span>
                                <span className="block text-label text-ink-2 tabular-nums">
                                    {p.done ? t('deLuyen.phanDaNop', { x: so(p.score ?? 0), m: so(p.points) }) : t('deLuyen.phanChuaLam')}
                                </span>
                            </span>
                        );
                        return (
                            <li key={p.id}>
                                {p.done ? (
                                    <div className={HANG_PHAN}>
                                        {chu}
                                        <Check size={20} strokeWidth={2.6} aria-hidden="true" className="text-success-ink" />
                                    </div>
                                ) : (
                                    <Link to={duongPhan(de.id, luot.id, p)} className={`${HANG_PHAN} -mx-2 rounded-md px-2 transition-colors duration-200 hover:bg-sunken`}>
                                        <span className="sr-only">{t('deLuyen.lamPhan')}:</span>{' '}
                                        {chu}
                                        <ChevronRight size={20} aria-hidden="true" className="text-ink-2" />
                                    </Link>
                                )}
                            </li>
                        );
                    })}
                </ol>
                {tiep &&
                    (hoi ? (
                        hopHoi
                    ) : (
                        <>
                            <button type="button" onClick={() => setHoi(true)} className={`${NUT_VIEN} mt-5 min-h-12 w-full justify-center md:w-auto`}>
                                {t('deLuyen.nop')}
                            </button>
                            <p className="mt-2 text-label text-ink-2">{t('deLuyen.conPhanNho', { n: conLai })}</p>
                        </>
                    ))}
            </section>
        </>
    );
}

function KetQua({ de, luot, tieuDe }: { de: DeChiTiet; luot: LuotDe; tieuDe: RefObject<HTMLHeadingElement | null> }) {
    const phut = Math.max(1, Math.round(((luot.finished_at ?? luot.deadline_at) - luot.started_at) / 60));
    const soTuCham = luot.parts.filter((p) => p.detail?.self).length;
    return (
        <section aria-labelledby="de-kq" className={`border-t border-line ${LE} py-5`}>
            <h2 id="de-kq" ref={tieuDe} tabIndex={-1} className="text-title font-bold outline-none">
                {t('deLuyen.ketQua', { n: luot.no })}
            </h2>
            <p className="mt-3 text-title font-bold tabular-nums">
                {t('deLuyen.tong', { p: so(luot.percent ?? 0), x: so(luot.score ?? 0), m: so(luot.max ?? 0) })}
            </p>
            {luot.scaled && (
                <>
                    <p className="mt-1 font-semibold tabular-nums">
                        {t('deLuyen.thoQuyDoi', { x: so(luot.score ?? 0), m: so(luot.max ?? 0), y: so(luot.scaled.score), n: so(luot.scaled.max) })}
                    </p>
                    <p className="mt-1 text-label text-ink-2">{t('deLuyen.luyenTapThoi')}</p>
                </>
            )}
            {luot.passed !== null && (
                <p className="mt-1">
                    <strong className={luot.passed ? 'text-success-ink' : 'text-danger-ink'}>{luot.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')}</strong>
                    <span className="text-ink-2">
                        {' · '}
                        {luot.scaled && luot.scaled.pass_points !== null
                            ? t('deLuyen.datTu', { x: so(luot.scaled.pass_points), m: so(luot.scaled.max) })
                            : t('deLuyen.mucDat', { p: so(de.pass_percent) })}
                    </span>
                </p>
            )}
            {luot.groups && (
                <ul data-nhom className="mt-2 space-y-1">
                    {luot.groups.map((g) => (
                        <li key={g.skills.join()} className="flex items-center gap-2 tabular-nums">
                            {g.passed ? <Check size={18} strokeWidth={2.6} aria-hidden="true" className="shrink-0 text-success-ink" /> : <X size={18} strokeWidth={2.6} aria-hidden="true" className="shrink-0 text-danger-ink" />}
                            <span>
                                {t('deLuyen.nhom', { ten: g.skills.map((k) => t(`deLuyen.kyNang.${k}`)).join(' + '), x: so(g.percent), m: so(g.min) })}
                                <span className="sr-only">, {g.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')}</span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            {soTuCham > 0 && <p className="mt-1 text-ink-2">{t('deLuyen.soTuCham', { n: soTuCham })}</p>}
            <p className="mt-1 text-ink-2 tabular-nums">{t('deLuyen.daDung', { n: phut })}</p>

            <h3 id="de-kq-kn" className="mt-8 font-bold">
                {t('deLuyen.bangKyNang')}
            </h3>
            <table aria-labelledby="de-kq-kn" className="mt-2 w-full text-left tabular-nums">
                <thead className="text-label text-ink-2">
                    <tr>
                        <th scope="col" className="py-2 pr-3 font-semibold">{t('deLuyen.cotKyNang')}</th>
                        <th scope="col" className="py-2 pr-3 font-semibold">{t('deLuyen.cotDiem')}</th>
                        <th scope="col" className="py-2 font-semibold">{t('deLuyen.cotPhanTram')}</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-line border-t border-line">
                    {luot.skills.map((k) => (
                        <tr key={k.skill}>
                            <th scope="row" className="py-2 pr-3 font-semibold">{t(`deLuyen.kyNang.${k.skill}`)}</th>
                            <td className="py-2 pr-3">{`${so(k.score)}/${so(k.max)}`}</td>
                            <td className="py-2">{`${so(k.percent)}%`}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            <h3 id="de-kq-p" className="mt-8 font-bold">
                {t('deLuyen.bangPhan')}
            </h3>
            <table aria-labelledby="de-kq-p" className="mt-2 w-full text-left tabular-nums">
                <thead className="text-label text-ink-2">
                    <tr>
                        <th scope="col" className="py-2 pr-3 font-semibold">{t('deLuyen.cotPhan')}</th>
                        <th scope="col" className="py-2 pr-3 font-semibold">{t('deLuyen.cotKyNang')}</th>
                        <th scope="col" className="py-2 font-semibold">{t('deLuyen.cotDiem')}</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-line border-t border-line">
                    {luot.parts.map((p) => {
                        // Phần tự chấm không lưu bài nên không có bài để xem lại
                        const bai = p.done && !p.detail?.self ? duongBaiNop(p) : null;
                        return (
                            <tr key={p.id}>
                                <th scope="row" lang="de" className="py-2 pr-3 font-semibold break-words">
                                    {p.title}
                                    {bai && (
                                        <Link to={bai} lang="vi" className="mt-1 flex min-h-11 w-fit items-center text-label font-semibold text-ink underline underline-offset-2">
                                            {t('deLuyen.xemBai')}
                                        </Link>
                                    )}
                                </th>
                                <td className="py-2 pr-3">{t(`deLuyen.kyNang.${p.skill}`)}</td>
                                <td className="py-2">
                                    {p.done ? `${so(p.score ?? 0)}/${so(p.points)}` : t('deLuyen.khongLam', { m: so(p.points) })}
                                    {p.detail?.self && <span className="block text-label text-ink-2">{t('deLuyen.tuCham')}</span>}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </section>
    );
}

function CacLuot({ ds, xem, chon }: { ds: LuotDaLam[]; xem: number | null; chon: (id: number) => void }) {
    const id = useId();
    return (
        <section aria-labelledby={`${id}-l`} className={`border-t border-line ${LE} py-5`}>
            <h2 id={`${id}-l`} className="text-title font-bold">
                {t('deLuyen.cacLuot')}
            </h2>
            <ul className="mt-3 flex flex-col gap-2">
                {ds.map((l) => (
                    <li key={l.id}>
                        <button type="button" aria-pressed={xem === l.id} onClick={() => chon(l.id)} className={`${NUT_VIEN} tabular-nums aria-pressed:bg-sunken`}>
                            {l.passed === null
                                ? t('deLuyen.luotKhongKq', { n: l.no, x: so(l.percent), ngay: ngayNgan(l.finished_at) })
                                : t('deLuyen.luot', {
                                      n: l.no,
                                      x: so(l.percent),
                                      kq: l.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat'),
                                      ngay: ngayNgan(l.finished_at),
                                  })}
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}
