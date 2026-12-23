import { ChevronLeft } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router';
import { CongAi } from '../../components/ai/CongAi';
import { BangDiemL } from '../../components/BangDiemL';
import { DaiDeLuyen } from '../../components/DaiDeLuyen';
import { NutTuCham, TuChamPhan } from '../../components/de/TuChamPhan';
import { ConLuotAi, DsLoi, NUT_AI, TrangThaiHoi, useHoiAi } from '../../components/ai/KetQuaAi';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { DuoiO } from '../../components/ThanhNhap';
import { coTabAi } from '../../lib/ai';
import { O_GO_DUC } from '../../lib/banPhim';
import { thanDe, useThamSoDe } from '../../lib/deLuyen';
import { laGiaoDienL } from '../../lib/giaoDien';
import { LoiApi } from '../../lib/api';
import { soSanhTu } from '../../lib/soSanh';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { apiViet, BAI_TOI_DA, chuSoTu, demTu, layNhap, luuNhap, xoaNhap, type BaiNop, type DeVietChiTiet, type KetQuaNop, type LanNop } from '../../lib/viet';
import { ngonNgu, so, t } from '../../i18n';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';
import { BieuMau } from './BieuMau';
import { VietLai } from './VietLai';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const TIEU_DE_2 = 'text-title font-bold';
/** Đợt 21: viết ít hơn thì chưa cho xem bài mẫu để tự chấm. */
const TU_CHAM_TOI_THIEU = 10;

/** Bài viết theo đề (G5 tuần 6): đề, ô viết có nháp trong máy, AI chấm từng tiêu chí, so với lần trước, các lần nộp. */
export default function BaiViet() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiDe key={id} id={Number(id)} />;
}

function TaiDe({ id }: { id: number }) {
    const { duLieu, loi, taiLai } = useApi<{ data: DeVietChiTiet }>(`/viet/${id}`);
    const de = duLieu?.data;
    useTitle(de?.title ?? t('baiViet.tieuDe'));

    if (!de) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <Sheet className={LE}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('baiViet.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </Sheet>
        );
    }
    // Đức–Anh đợt 5: đề biểu mẫu, viết lại câu có màn riêng
    if (de.kind === 'form') return <BieuMau de={de} />;
    if (de.kind === 'rewrite') return <VietLai de={de} />;
    return <VietDe de={de} />;
}

const la404 = (x: unknown) => x instanceof LoiApi && x.trangThai === 404;

function VietDe({ de }: { de: DeVietChiTiet }) {
    const id = useId();
    const { toi } = useTaiKhoan();
    const oViet = useRef<HTMLTextAreaElement>(null);
    const [lan, setLan] = useState<LanNop[]>(de.submissions);
    const [quota, setQuota] = useState(de.quota);
    const [moiNhat, setMoiNhat] = useState<BaiNop | null>(de.latest);
    const [daTai, setDaTai] = useState<Record<number, BaiNop>>(de.latest ? { [de.latest.id]: de.latest } : {});
    const [xem, setXem] = useState<number | null>(de.latest?.id ?? null);
    const [loiTai, setLoiTai] = useState<string | null>(null);
    const [daGo, setDaGo] = useState(false);
    // G5 tuần 8: mở từ đề luyện thì lượt nộp mang tham số của đề
    const thamDe = useThamSoDe();
    const [ghi, setGhi] = useState<boolean | null>(null);
    const [chu, setChu] = useState(() => layNhap(de.id) ?? de.latest?.text ?? '');
    const { dangHoi, loi, hoi, thuLai } = useHoiAi<KetQuaNop>();
    const tieuDeKq = useRef<HTMLHeadingElement>(null);
    const [lanDua, setLanDua] = useState(0);

    // Lưu nháp sau khi ngừng gõ nửa giây
    useEffect(() => {
        const h = window.setTimeout(() => luuNhap(de.id, chu), 500);
        return () => window.clearTimeout(h);
    }, [chu, de.id]);

    useEffect(() => {
        if (lanDua > 0) tieuDeKq.current?.focus();
    }, [lanDua]);

    // Lần đang xem và lần liền trước (danh sách xếp mới nhất trước): tải khi chưa có
    const viTri = lan.findIndex((l) => l.id === xem);
    const truoc = viTri >= 0 ? lan[viTri + 1] : undefined;
    useEffect(() => {
        for (const ma of [xem, truoc?.id]) {
            if (ma == null || daTai[ma]) continue;
            apiViet
                .bai(de.id, ma)
                .then((r) => setDaTai((cu) => ({ ...cu, [ma]: r.data })))
                .catch((x) => (la404(x) && ma === xem ? setDaGo(true) : setLoiTai(t('baiViet.canMang'))));
        }
    }, [xem, truoc?.id, daTai, de.id]);

    const sach = chu.trim();
    const quaDai = sach.length > BAI_TOI_DA;
    const chuaSua = moiNhat !== null && sach === moiNhat.text.trim();
    const loiO = loi?.loiCua('text') ?? null;
    const coAi = coTabAi(toi?.ai);
    // Đợt 21: đang làm đề và phần chưa có điểm thì tự chấm được, có AI hay không
    const [moTuCham, setMoTuCham] = useState(false);
    const choTuCham = thamDe !== null && ghi === null;
    const dangTuCham = choTuCham && moTuCham;
    const itTu = demTu(chu) < TU_CHAM_TOI_THIEU;

    const nop = async () => {
        if (dangHoi || dangTuCham || sach === '' || quaDai || chuaSua) return;
        const r = await hoi(() => apiViet.nop(de.id, sach, thanDe(thamDe)));
        if (!r) return;
        if (r.exam) setGhi(r.exam.recorded);
        xoaNhap(de.id);
        setMoiNhat(r.data);
        setDaTai((cu) => ({ ...cu, [r.data.id]: r.data }));
        setLan((cu) => [r.data, ...cu.filter((l) => l.id !== r.data.id)].slice(0, 10));
        setQuota(r.quota);
        setXem(r.data.id);
        setLanDua((n) => n + 1);
    };
    const phim = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            void nop();
        }
    };

    const baiXem = xem !== null ? daTai[xem] : undefined;
    const baiTruoc = truoc ? daTai[truoc.id] : undefined;

    return (
        <Sheet>
            <DaiDeLuyen d={thamDe} ghi={ghi} />
            <div className={`${LE} pt-6 pb-4`}>
                {thamDe === null && (
                    <Link to="/viet" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                        <ChevronLeft size={18} aria-hidden="true" />
                        {t('baiViet.veDanhSach')}
                    </Link>
                )}
                <h1 lang="de" className="text-headline font-bold break-words">
                    {de.title}
                </h1>
                <p className="mt-1 text-label text-ink-2 tabular-nums">{[de.level, chuSoTu(de.min_words, de.max_words)].filter(Boolean).join(' · ')}</p>
                {de.rubric && <p className="mt-1 text-label text-ink-2">{[de.rubric.certificate, de.rubric.part ? `Teil ${de.rubric.part}` : null].filter(Boolean).join(' · ')}</p>}
            </div>
            {daGo || la404(loi) ? (
                <div role="alert" className={`border-t border-line ${LE} py-5`}>
                    <p>{t('baiViet.daGo')}</p>
                    <Link to="/viet" className={`${NUT_VIEN} mt-3`}>
                        {t('baiViet.veDanhSach')}
                    </Link>
                </div>
            ) : (
                <>
                    <section aria-labelledby={`${id}-de`} className={`border-t border-line ${LE} py-5`}>
                        <h2 id={`${id}-de`} className={TIEU_DE_2}>
                            {t('baiViet.de')}
                        </h2>
                        <p lang="de" className="mt-2 max-w-prose whitespace-pre-line">
                            {de.prompt}
                        </p>
                        {de.note && <p className="mt-2 max-w-prose text-ink-2">{de.note}</p>}
                        {de.points.length > 0 && (
                            <>
                                <p className="mt-3 font-semibold">{t('baiViet.cacY')}</p>
                                <ul lang="de" className="mt-1 list-disc space-y-1 pl-6">
                                    {de.points.map((y) => (
                                        <li key={y}>{y}</li>
                                    ))}
                                </ul>
                            </>
                        )}
                        <details className="mt-4">
                            <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">{t('baiViet.tieuChi')}</summary>
                            <ul className="mt-1 space-y-2">
                                {de.criteria.map((c) => (
                                    <li key={c.code}>
                                        <span className="font-semibold">{c.name}</span> <span className="text-ink-2 tabular-nums">({t('baiViet.toiDa', { n: c.max })})</span>
                                        {c.desc && <span className="block text-ink-2">{c.desc}</span>}
                                    </li>
                                ))}
                            </ul>
                        </details>
                        {de.sample && (thamDe === null || ghi !== null) && (
                            <details className="mt-1">
                                <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">{t('baiViet.baiMau')}</summary>
                                <p lang="de" className="mt-1 max-w-prose whitespace-pre-line">
                                    {de.sample}
                                </p>
                            </details>
                        )}
                    </section>

                    <section className={`border-t border-line ${LE} py-5`}>
                        <label htmlFor={`${id}-chu`} className={`block ${TIEU_DE_2}`}>
                            {t('baiViet.oViet')}
                        </label>
                        <textarea
                            id={`${id}-chu`}
                            ref={oViet}
                            {...O_GO_DUC}
                            rows={10}
                            value={chu}
                            readOnly={dangTuCham}
                            onChange={(e) => setChu(e.target.value)}
                            onKeyDown={phim}
                            aria-invalid={quaDai || loiO ? true : undefined}
                            aria-describedby={`${id}-dem${quaDai || loiO ? ` ${id}-loi` : ''}`}
                            className="mt-2 block w-full rounded-md border border-line-strong bg-paper px-3 py-2"
                        />
                        {!dangTuCham && <DuoiO oRef={oViet} giaTri={chu} />}
                        <p id={`${id}-dem`} className="mt-1 text-label text-ink-2 tabular-nums">
                            {t('baiViet.demTu', { n: demTu(chu) })} · {t(dangTuCham ? 'tuChamDe.daKhoa' : 'baiViet.nhapDaLuu')}
                        </p>
                        {(quaDai || loiO) && (
                            <p id={`${id}-loi`} className="mt-1 text-label text-danger-ink">
                                {quaDai ? t('baiViet.daiQua', { n: BAI_TOI_DA }) : loiO}
                            </p>
                        )}
                        {dangTuCham ? (
                            <TuChamPhan de={thamDe} cacY={de.points} mau={de.sample ?? null} onXong={setGhi} />
                        ) : !coAi ? (
                            thamDe === null && <p className="mt-3 text-ink-2">{t('baiViet.khongAi')}</p>
                        ) : (
                            <CongAi>
                                {chuaSua && <p className="mt-3 text-ink-2">{t('baiViet.chuaSua')}</p>}
                                <button type="button" onClick={() => void nop()} disabled={dangHoi || sach === '' || quaDai || chuaSua} className={`mt-3 ${NUT_AI}`}>
                                    {moiNhat ? t('baiViet.nopLai') : t('baiViet.nop')}
                                </button>
                                {quota.limit >= 0 && (
                                    <p className="mt-2 text-label text-ink-2">{t('baiViet.conLuot', { n: Math.max(0, quota.limit - quota.used) })}</p>
                                )}
                                <TrangThaiHoi dangHoi={dangHoi} loi={loiO || la404(loi) ? null : loi} onThuLai={() => void thuLai()} />
                            </CongAi>
                        )}
                        {choTuCham && !dangTuCham && (
                            <>
                                <NutTuCham chinh={!coAi} disabled={itTu || dangHoi} onClick={() => setMoTuCham(true)} />
                                {itTu && <p className="mt-2 text-label text-ink-2">{t('tuChamDe.itTu', { n: TU_CHAM_TOI_THIEU })}</p>}
                            </>
                        )}
                    </section>

                    {xem !== null && (
                        <section aria-labelledby={`${id}-kq`} className={`border-t border-line ${LE} py-5`}>
                            <h2 id={`${id}-kq`} ref={tieuDeKq} tabIndex={-1} className={`${TIEU_DE_2} outline-none`}>
                                {t('baiViet.ketQua', { n: lan[viTri]?.attempt ?? 1 })}
                            </h2>
                            {loiTai && !baiXem && <p role="alert">{loiTai}</p>}
                            {!baiXem ? !loiTai && <DangTai /> : <KetQua bai={baiXem} bang={de.rubric !== undefined} thang={de.rubric?.thresholds} />}
                            {baiXem && baiTruoc && <SoSanh truoc={baiTruoc} sau={baiXem} />}
                            {baiXem && <ConLuotAi meta={null} />}
                        </section>
                    )}

                    {lan.length > 1 && (
                        <section aria-labelledby={`${id}-ls`} className={`border-t border-line ${LE} py-5`}>
                            <h2 id={`${id}-ls`} className={TIEU_DE_2}>
                                {t('baiViet.lichSu')}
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
                                            {t('baiViet.lan', { n: l.attempt, x: so(l.score), m: so(l.max), ngay: ngayNgan(l.created_at) })}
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

/** Điểm một tiêu chí; đề theo bảng tiêu chí thì kèm mức (vd "B · 7,5/10"). */
const diemTieuChi = (c: BaiNop['criteria'][number]) => `${c.band ? `${c.band} · ` : ''}${so(c.score)}/${so(c.max)}`;

function KetQua({ bai, bang = false, thang }: { bai: BaiNop; bang?: boolean; thang?: { label: string; min: number; max: number }[] }) {
    // Đức–Anh đợt 8: mức theo thang của kỳ thi (vd DTZ)
    const muc = thang?.find((m) => bai.score >= m.min && bai.score <= m.max);
    return (
        <div className="mt-2 space-y-5">
            <p className="text-label font-semibold text-ink-2">{t('baiViet.nhanAi')}</p>
            <div>
                <p className="text-title font-bold tabular-nums">{t('baiViet.tong', { x: so(bai.score), m: so(bai.max) })}</p>
                {bai.zero && <p className="mt-1">{t('baiViet.khongDiem')}</p>}
                {muc && <p className="mt-1 font-semibold">{t('baiViet.theoThang', { x: muc.label, a: so(muc.min), b: so(muc.max) })}</p>}
                {bang && <p className="mt-1 text-label text-ink-2">{t('baiViet.uocLuong')}</p>}
            </div>
            {laGiaoDienL() ? (
                <BangDiemL
                    nhan={t('baiViet.bangDiem')}
                    cot={[t('baiViet.cotTieuChi'), t('baiViet.cotDiem'), t('baiViet.cotNhanXet')]}
                    dong={bai.criteria.map((c) => ({ ma: c.code, ten: c.name, diem: diemTieuChi(c), nhanXet: c.comment }))}
                />
            ) : (
                <table className="w-full table-fixed border-collapse text-left">
                    <caption className="sr-only">{t('baiViet.bangDiem')}</caption>
                    <thead>
                        <tr className="border-b border-line-strong text-label text-ink-2">
                            <th scope="col" className="w-2/5 py-2 pr-3 font-semibold sm:w-1/4">
                                {t('baiViet.cotTieuChi')}
                            </th>
                            <th scope="col" className="w-16 py-2 pr-3 font-semibold">
                                {t('baiViet.cotDiem')}
                            </th>
                            <th scope="col" className="py-2 font-semibold">
                                {t('baiViet.cotNhanXet')}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {bai.criteria.map((c) => (
                            <tr key={c.code} className="border-b border-line align-top">
                                <th scope="row" className="py-2 pr-3 font-semibold break-words">
                                    {c.name}
                                </th>
                                <td className="py-2 pr-3 tabular-nums">{diemTieuChi(c)}</td>
                                <td className="py-2 break-words">{c.comment}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
            <div>
                <h3 className="font-bold">{t('baiViet.nhanXet')}</h3>
                <p className="mt-1 max-w-prose">{bai.summary}</p>
            </div>
            <div>
                <h3 className="font-bold">{t('baiViet.cacLoi')}</h3>
                <div className="mt-1">{bai.errors.length > 0 ? <DsLoi ds={bai.errors} /> : <p>{t('baiViet.khongLoi')}</p>}</div>
            </div>
            <div>
                <h3 className="font-bold">{t('baiViet.daSua')}</h3>
                <p lang="de" className="mt-1 max-w-prose whitespace-pre-line">
                    {bai.corrected}
                </p>
            </div>
            {bai.tips.length > 0 && (
                <div>
                    <h3 className="font-bold">{t('baiViet.goiY')}</h3>
                    <ul className="mt-1 list-disc space-y-1 pl-6">
                        {bai.tips.map((g) => (
                            <li key={g}>{g}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

function doi(truoc: number, sau: number): string {
    if (sau > truoc) return t('baiViet.tang', { n: so(sau - truoc) });
    if (sau < truoc) return t('baiViet.giam', { n: so(truoc - sau) });
    return t('baiViet.giu');
}

function SoSanh({ truoc, sau }: { truoc: BaiNop; sau: BaiNop }) {
    const cu = new Map(truoc.criteria.map((c) => [c.code, c]));
    const dong = sau.criteria.flatMap((c) => {
        const t0 = cu.get(c.code);
        return t0 ? [{ code: c.code, name: c.name, truoc: t0.score, sau: c.score }] : [];
    });
    const manh = soSanhTu(truoc.text, sau.text);

    return (
        <div className="mt-6">
            <h3 className="font-bold">{t('baiViet.soSanh', { n: truoc.attempt })}</h3>
            <table className="mt-2 w-full table-fixed border-collapse text-left tabular-nums">
                <thead>
                    <tr className="border-b border-line-strong text-label text-ink-2">
                        <th scope="col" className="w-2/5 py-2 pr-3 font-semibold">
                            {t('baiViet.cotTieuChi')}
                        </th>
                        <th scope="col" className="py-2 pr-3 font-semibold">
                            {t('baiViet.cotTruoc')}
                        </th>
                        <th scope="col" className="py-2 pr-3 font-semibold">
                            {t('baiViet.cotSau')}
                        </th>
                        <th scope="col" className="py-2 font-semibold">
                            {t('baiViet.cotDoi')}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {dong.map((d) => (
                        <tr key={d.code} className="border-b border-line">
                            <th scope="row" className="py-2 pr-3 font-semibold break-words">
                                {d.name}
                            </th>
                            <td className="py-2 pr-3">{so(d.truoc)}</td>
                            <td className="py-2 pr-3">{so(d.sau)}</td>
                            <td className="py-2">{doi(d.truoc, d.sau)}</td>
                        </tr>
                    ))}
                    <tr className="font-bold">
                        <th scope="row" className="py-2 pr-3">
                            {t('baiViet.tongDong')}
                        </th>
                        <td className="py-2 pr-3">{so(truoc.score)}</td>
                        <td className="py-2 pr-3">{so(sau.score)}</td>
                        <td className="py-2">{doi(truoc.score, sau.score)}</td>
                    </tr>
                </tbody>
            </table>
            {manh.length > 0 && (
                <div className="mt-4">
                    <h4 className="font-semibold">{t('baiViet.chuDoi')}</h4>
                    <p lang="de" className="mt-1 max-w-prose leading-relaxed">
                        {manh.map((m, i) => (
                            <span key={i}>
                                {i > 0 && ' '}
                                {m.loai === 'giu' ? (
                                    m.chu
                                ) : m.loai === 'them' ? (
                                    <ins className="rounded-sm bg-sunken font-semibold underline decoration-2 underline-offset-2">
                                        {m.chu}
                                        <span lang={ngonNgu()} className="sr-only">
                                            {' '}
                                            {t('baiViet.chuThem')}
                                        </span>
                                    </ins>
                                ) : (
                                    <del className="text-ink-2 line-through">
                                        {m.chu}
                                        <span lang={ngonNgu()} className="sr-only">
                                            {' '}
                                            {t('baiViet.chuBo')}
                                        </span>
                                    </del>
                                )}
                            </span>
                        ))}
                    </p>
                </div>
            )}
        </div>
    );
}
