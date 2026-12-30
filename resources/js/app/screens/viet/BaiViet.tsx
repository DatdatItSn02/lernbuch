import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useParams } from 'react-router';
import { CongAi } from '../../components/ai/CongAi';
import { BangDiemL } from '../../components/BangDiemL';
import { ConLuotAi, DsLoi, NUT_AI, TrangThaiHoi, useHoiAi } from '../../components/ai/KetQuaAi';
import { DeBai, KhungLam, PhanGap } from '../../components/KhungLam';
import { NgheVanBan } from '../../components/nghe/NgheCaBai';
import { tachCauMau } from '../../lib/noi';
import { LinkVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { DuoiO } from '../../components/ThanhNhap';
import { coTabAi } from '../../lib/ai';
import { O_GO_DUC } from '../../lib/banPhim';
import { bia } from '../../lib/bia';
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
    const [chu, setChu] = useState(() => layNhap(de.id) ?? de.latest?.text ?? '');
    const { dangHoi, loi, hoi, thuLai } = useHoiAi<KetQuaNop>();
    const tieuDeKq = useRef<HTMLHeadingElement>(null);
    const [lanDua, setLanDua] = useState(0);
    // 29/12: ô viết và kết quả là hai mặt của cùng một chỗ, chấm xong thì sang mặt kết quả, không nối dài trang
    const [mat, setMat] = useState<'viet' | 'kq'>('viet');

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

    const nop = async () => {
        if (dangHoi || sach === '' || quaDai || chuaSua) return;
        const r = await hoi(() => apiViet.nop(de.id, sach));
        if (!r) return;
        xoaNhap(de.id);
        setMoiNhat(r.data);
        setDaTai((cu) => ({ ...cu, [r.data.id]: r.data }));
        setLan((cu) => [r.data, ...cu.filter((l) => l.id !== r.data.id)].slice(0, 10));
        setQuota(r.quota);
        setXem(r.data.id);
        setMat('kq');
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

    const kyThi = de.rubric ? [de.rubric.certificate, de.rubric.part ? `Teil ${de.rubric.part}` : null].filter(Boolean).join(' · ') : null;
    const toiThieu = de.min_words ?? 0;
    const soTu = demTu(chu);

    return (
        <KhungLam
            anh={bia('lt-viet')}
            ve={{ to: '/viet', nhan: t('baiViet.veDanhSach') }}
            ten={de.title}
            nhan={[de.level, kyThi, !toiThieu && chuSoTu(de.min_words, de.max_words)]}
            de={
                <DeBai
                    de={de.prompt}
                    y={de.points}
                    nhanY={t('baiViet.cacY')}
                    them={
                        <>
                            {/* Ghi chú chỉ nhắc lại tên kỳ thi thì đã có ở nhãn */}
                            {de.note && !(kyThi && de.note.startsWith(kyThi)) && <p className="mt-3 text-label text-on-box-2">{de.note}</p>}
                            <PhanGap ten={t('baiViet.tieuChi')}>
                                <ul className="space-y-2">
                                    {de.criteria.map((c) => (
                                        <li key={c.code}>
                                            <span className="font-semibold text-on-box">{c.name}</span> <span className="tabular-nums">({t('baiViet.toiDa', { n: c.max })})</span>
                                            {c.desc && <span className="block text-label">{c.desc}</span>}
                                        </li>
                                    ))}
                                </ul>
                            </PhanGap>
                            {de.sample && (
                                <PhanGap ten={t('baiViet.baiMau')}>
                                    <NgheVanBan cau={tachCauMau(de.sample)} nhan={t('nghe.ngheBaiMau')} />
                                    <p lang="de" className="mt-3 whitespace-pre-line text-on-box">
                                        {de.sample}
                                    </p>
                                </PhanGap>
                            )}
                        </>
                    }
                />
            }
        >
            {daGo || la404(loi) ? (
                <div role="alert" className={`${LE} py-5`}>
                    <p>{t('baiViet.daGo')}</p>
                    <LinkVe macDinh="/viet" nhan={t('baiViet.veDanhSach')} className={`${NUT_VIEN} mt-3`} />
                </div>
            ) : (
                <>
                    {xem !== null && (
                        <div role="group" aria-label={t('baiViet.haiMat')} className={`${LE} flex gap-1.5 pt-4`}>
                            {(['viet', 'kq'] as const).map((m) => (
                                <button
                                    key={m}
                                    type="button"
                                    aria-pressed={mat === m}
                                    onClick={() => setMat(m)}
                                    className={`min-h-11 rounded-md px-4 font-bold tabular-nums transition-colors duration-200 ${mat === m ? 'bg-tim text-on-tim' : 'bg-sunken text-ink-2 hover:text-ink'}`}
                                >
                                    {m === 'viet' ? t('baiViet.oViet') : t('baiViet.matKetQua', { x: so(lan[0]?.score ?? 0), m: so(lan[0]?.max ?? 0) })}
                                </button>
                            ))}
                        </div>
                    )}
                    {(xem === null || mat === 'viet') && (
                        <section className={`${LE} py-5`}>
                            <label htmlFor={`${id}-chu`} className={xem === null ? `block ${TIEU_DE_2}` : 'sr-only'}>
                                {t('baiViet.oViet')}
                            </label>
                            <textarea
                                id={`${id}-chu`}
                                ref={oViet}
                                {...O_GO_DUC}
                                rows={10}
                                value={chu}
                                onChange={(e) => setChu(e.target.value)}
                                onKeyDown={phim}
                                aria-invalid={quaDai || loiO ? true : undefined}
                                aria-describedby={`${id}-dem${quaDai || loiO ? ` ${id}-loi` : ''}`}
                                className="mt-2 block w-full rounded-md border border-line-strong bg-paper px-4 py-3 lg:min-h-[clamp(12rem,calc(100dvh-27rem),21rem)] lg:leading-relaxed"
                            />
                            <div className="mt-2 flex items-center gap-3">
                                {toiThieu > 0 && (
                                    <span aria-hidden="true" className="h-2 min-w-0 flex-1 overflow-hidden rounded-sm bg-line">
                                        <span className={`block h-full rounded-sm transition-[width] duration-300 ${soTu >= toiThieu ? 'bg-success-ink' : 'bg-nhan-strong'}`} style={{ width: `${Math.min(1, soTu / toiThieu) * 100}%` }} />
                                    </span>
                                )}
                                <p id={`${id}-dem`} className="text-label font-semibold text-ink-2 tabular-nums">
                                    {toiThieu > 0 ? t('baiViet.demTren', { n: so(soTu), m: so(toiThieu) }) : t('baiViet.demTu', { n: soTu })}
                                </p>
                            </div>
                            <DuoiO oRef={oViet} giaTri={chu} />
                            {(quaDai || loiO) && (
                                <p id={`${id}-loi`} className="mt-1 text-label text-danger-ink">
                                    {quaDai ? t('baiViet.daiQua', { n: BAI_TOI_DA }) : loiO}
                                </p>
                            )}
                            {!coAi ? (
                                <p className="mt-3 text-ink-2">{t('baiViet.khongAi')}</p>
                            ) : (
                                <div className="mt-4">
                                    <CongAi>
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                                            <button type="button" onClick={() => void nop()} disabled={dangHoi || sach === '' || quaDai || chuaSua} className={NUT_AI}>
                                                {moiNhat ? t('baiViet.nopLai') : t('baiViet.nop')}
                                            </button>
                                            {chuaSua ? (
                                                <p className="text-label text-ink-2">{t('baiViet.chuaSua')}</p>
                                            ) : (
                                                quota.limit >= 0 && <p className="text-label text-ink-2">{t('baiViet.conLuot', { n: Math.max(0, quota.limit - quota.used) })}</p>
                                            )}
                                        </div>
                                        <TrangThaiHoi dangHoi={dangHoi} loi={loiO || la404(loi) ? null : loi} onThuLai={() => void thuLai()} />
                                    </CongAi>
                                </div>
                            )}
                        </section>
                    )}

                    {xem !== null && mat === 'kq' && (
                        <section aria-labelledby={`${id}-kq`} className={`lb-doi ${LE} py-5`}>
                            <h2 id={`${id}-kq`} ref={tieuDeKq} tabIndex={-1} className="sr-only">
                                {t('baiViet.ketQua', { n: lan[viTri]?.attempt ?? 1 })}
                            </h2>
                            {lan.length > 1 && (
                                <ul aria-label={t('baiViet.lichSu')} className="mb-4 flex flex-wrap gap-1.5">
                                    {lan.map((l) => (
                                        <li key={l.id}>
                                            <button
                                                type="button"
                                                aria-current={l.id === xem ? 'true' : undefined}
                                                onClick={() => setXem(l.id)}
                                                className={`inline-flex min-h-11 items-center rounded-md border px-3 text-label font-semibold tabular-nums transition-colors duration-200 ${l.id === xem ? 'border-ink bg-tim-tint' : 'border-line text-ink-2 hover:border-line-strong'}`}
                                            >
                                                {t('baiViet.lan', { n: l.attempt, x: so(l.score), m: so(l.max), ngay: ngayNgan(l.created_at) })}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {loiTai && !baiXem && <p role="alert">{loiTai}</p>}
                            {!baiXem ? !loiTai && <DangTai /> : <KetQua bai={baiXem} bang={de.rubric !== undefined} thang={de.rubric?.thresholds} />}
                            {baiXem && baiTruoc && (
                                <details className="mt-5 border-t border-line">
                                    <summary className="lb-gap flex min-h-12 cursor-pointer items-center font-semibold">{t('baiViet.soSanh', { n: baiTruoc.attempt })}</summary>
                                    <SoSanh truoc={baiTruoc} sau={baiXem} />
                                </details>
                            )}
                            {baiXem && <ConLuotAi meta={null} />}
                        </section>
                    )}
                </>
            )}
        </KhungLam>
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
        <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <p aria-label={t('baiViet.tong', { x: so(bai.score), m: so(bai.max) })} className="font-display leading-none font-extrabold tabular-nums">
                    <span className="text-display">{so(bai.score)}</span>
                    <span className="text-title text-ink-2">/{so(bai.max)}</span>
                </p>
                <div className="min-w-[16rem] flex-1">
                    {bai.zero && <p className="font-semibold">{t('baiViet.khongDiem')}</p>}
                    {muc && <p className="font-semibold">{t('baiViet.theoThang', { x: muc.label, a: so(muc.min), b: so(muc.max) })}</p>}
                    <p className="leading-snug">{bai.summary}</p>
                </div>
            </div>
            <BangDiemL
                nhan={t('baiViet.bangDiem')}
                cot={[t('baiViet.cotTieuChi'), t('baiViet.cotDiem'), t('baiViet.cotNhanXet')]}
                dong={bai.criteria.map((c) => ({ ma: c.code, ten: c.name, diem: diemTieuChi(c), nhanXet: c.comment }))}
            />
            <div className="grid gap-5 xl:grid-cols-2">
                <div>
                    <h3 className="mb-2 font-bold">{t('baiViet.cacLoi')}</h3>
                    {bai.errors.length > 0 ? <DsLoi ds={bai.errors} /> : <p>{t('baiViet.khongLoi')}</p>}
                </div>
                <div>
                    <h3 className="mb-2 font-bold">{t('baiViet.daSua')}</h3>
                    <p lang="de" className="rounded-md bg-gp-meo-nen px-4 py-3 whitespace-pre-line">
                        {bai.corrected}
                    </p>
                    {bai.tips.length > 0 && (
                        <>
                            <h3 className="mt-4 mb-2 font-bold">{t('baiViet.goiY')}</h3>
                            <ul className="space-y-1.5">
                                {bai.tips.map((g) => (
                                    <li key={g} className="relative pl-4.5 leading-snug before:absolute before:top-[0.5em] before:left-0.5 before:size-[7px] before:rounded-[2px] before:bg-nhan-strong">
                                        {g}
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </div>
            </div>
            <p className="text-label text-ink-2">
                {t('baiViet.nhanAi')} {bang && t('baiViet.uocLuong')}
            </p>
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
        <div>
            <table className="mt-1 w-full table-fixed border-collapse text-left tabular-nums">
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
