import { ArrowRight, BookOpen, Check, ChevronDown, Clock, Headphones, Lock, Mic, PencilLine, Play, type LucideIcon } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { DongMuc } from '../../components/chuDe/DongMuc';
import { LoiTai } from '../../components/TaiNoiDung';
import { ChonCapXem } from '../../components/thuVien/ChonCapXem';
import { DauThuVien } from '../../components/thuVien/DauThuVien';
import { DauLon, NutLon, XuongDauLon } from '../../components/thuVien/DauLon';
import { ThanhTienDo } from '../../components/thuVien/KhoiTiep';
import { HetBai, KHUNG_THU_VIEN, type BaiThuVien } from '../../components/thuVien/TrangThuVien';
import { bia } from '../../lib/bia';
import { cacCapCo, useCapXem, type DangHoc } from '../../lib/capXem';
import type { DeTomTat, KyNang } from '../../lib/deLuyen';
import { useDuongNay } from '../../lib/duongVe';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

const TEN_DE = 'Übungstest';
/** Lưới các tờ đề. */
const LUOI_TO = 'grid grid-cols-3 gap-3 max-[22rem]:grid-cols-2 md:grid-cols-5 md:gap-4 min-[56rem]:gap-5';
const MO_DUN: { ky: KyNang; ten: string; Hinh: LucideIcon }[] = [
    { ky: 'read', ten: 'Lesen', Hinh: BookOpen },
    { ky: 'listen', ten: 'Hören', Hinh: Headphones },
    { ky: 'write', ten: 'Schreiben', Hinh: PencilLine },
    { ky: 'speak', ten: 'Sprechen', Hinh: Mic },
];

/** Gom theo khoá, giữ thứ tự gặp lần đầu. */
function nhomTheo<T>(ds: T[], khoa: (x: T) => string): Map<string, T[]> {
    const m = new Map<string, T[]>();
    for (const x of ds) m.set(khoa(x), [...(m.get(khoa(x)) ?? []), x]);
    return m;
}

/** Dòng phụ: "A1 · 20 phút · 4 phần · Chưa làm", "… · Đang làm", "… · 2 lượt · cao nhất 82% · Đạt". */
export function dongPhuDeLuyen(d: Pick<DeTomTat, 'level' | 'minutes' | 'parts' | 'attempts' | 'best' | 'doing'>): string {
    const trangThai = d.doing
        ? [t('deLuyen.dangLam')]
        : d.best
          ? [t('deLuyen.daLam', { n: d.attempts, x: so(d.best.percent) }), d.best.passed === null ? null : d.best.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')]
          : [t('deLuyen.chuaLam')];
    return [d.level, t('deLuyen.soPhut', { n: d.minutes }), t('deLuyen.soPhan', { n: d.parts }), ...trangThai].filter(Boolean).join(' · ');
}

/** Đã làm xong và không phải làm lại: đạt, hay đề không có ngưỡng đạt. */
const xongDe = (d: DeTomTat) => !d.doing && d.best !== null && d.best.passed !== false;

/** Đề nên làm lúc này: đề đang làm dở, rồi đề chưa làm, rồi đề chưa đạt; -1 là không còn đề nào. */
export function deTiep(ds: DeTomTat[]): number {
    const tim = (dk: (d: DeTomTat) => boolean) => ds.findIndex((d) => !d.locked && dk(d));
    return [tim((d) => d.doing), tim((d) => d.best === null), tim((d) => d.best?.passed === false)].find((i) => i >= 0) ?? -1;
}

/** Đề luyện (G5 tuần 8, giao diện đợt 27i): mở sẵn trình độ đang học; đề thi thử xếp theo kỳ thi, đề luyện viết và đề khác ở dưới. */
export function DanhSachDe() {
    useTitle(t('deLuyen.tieuDe'));
    const { duLieu, loi, taiLai } = useApi<{ data: DeTomTat[]; meta?: { current?: DangHoc | null } }>('/de-luyen');
    const tatCa = duLieu?.data ?? [];
    const dangHoc = duLieu?.meta?.current;
    const cacCap = cacCapCo(tatCa);
    const [cap, datCap] = useCapXem(cacCap, dangHoc);

    return (
        <div className={KHUNG_THU_VIEN}>
            <DauThuVien ten={t('deLuyen.tieuDe')}>
                <ChonCapXem cac={cacCap} cap={cap} onChon={datCap} dangHoc={dangHoc?.level} dem={(c) => t('deLuyen.soDe', { n: tatCa.filter((d) => d.level === c).length })} />
            </DauThuVien>
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('deLuyen.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <XuongDauLon luoi={LUOI_TO} cao="aspect-[4/5] md:aspect-square" n={5} />
                )
            ) : tatCa.length === 0 ? (
                <p className="mt-6 text-ink-2">{t('deLuyen.trong')}</p>
            ) : (
                <ThuVien ds={tatCa.filter((d) => cap === '' || d.level === cap || d.level === null)} cap={cap} cacCap={cacCap} onSangCap={datCap} />
            )}
        </div>
    );
}

function ThuVien({ ds, cap, cacCap, onSangCap }: { ds: DeTomTat[]; cap: string; cacCap: string[]; onSangCap: (cap: string) => void }) {
    const ho = nhomTheo(
        ds.filter((d) => d.mock),
        (d) => d.family ?? '',
    );
    const viet = ds.filter((d) => !d.mock && d.certificate);
    const khac = ds.filter((d) => !d.mock && !d.certificate);
    // Khối đầu nói về đề thi thử; cấp chưa có đề thi thử thì nói về các đề còn lại
    const chinh = ho.size > 0 ? ds.filter((d) => d.mock) : ds;
    const tiep = deTiep(chinh);
    const coMoDun = chinh.some((d) => d.module);

    const baiChinh = chinh.map((d): BaiThuVien => ({ id: d.id, ten: d.title, to: `/de-luyen/${d.id}`, level: d.level, khoa: d.locked === true, xong: xongDe(d), phu: '' }));
    const xong = baiChinh.map((b) => b.xong);
    const soXong = { x: so(xong.filter(Boolean).length), n: so(xong.length) };
    const thanh = <ThanhTienDo xong={xong} chon={tiep >= 0 ? tiep : undefined} nhan={coMoDun ? t('deLuyen.moDunDat', soXong) : t('deLuyen.tienDo', soXong)} />;

    return (
        <>
            <DauLon anh={bia('lt-thi')}>
                <div className="rounded-lg border border-line bg-sheet p-4 shadow-raised md:p-7">
                    {tiep >= 0 ? <ToDe d={chinh[tiep]} /> : <HetBai ds={baiChinh} cap={cap} cacCap={cacCap} onSangCap={onSangCap} />}
                </div>
            </DauLon>
            <section aria-label={t('deLuyen.tieuDe')} className="mt-7 grid min-w-0 gap-8 min-[56rem]:mt-9">
                {[...ho].map(([ten, cac], k) => (
                    <HoDe key={ten} ten={ten} ds={cac} thanh={k === 0 && thanh} />
                ))}
                {(viet.length > 0 || khac.length > 0) && (
                    <div className="grid gap-1.5">
                        <KhoiGap ten={t('deLuyen.khoiViet')} ds={viet} mo={ho.size === 0} tiep={chinh[tiep]} thanh={ho.size === 0 && thanh} />
                        <KhoiGap ten={t('deLuyen.khoiKhac')} ds={khac} mo={ho.size === 0} tiep={chinh[tiep]} />
                    </div>
                )}
            </section>
        </>
    );
}

const HINH = Object.fromEntries(MO_DUN.map((m) => [m.ky, m.Hinh])) as Record<KyNang, LucideIcon>;
const TEN_DUC = Object.fromEntries(MO_DUN.map((m) => [m.ky, m.ten])) as Record<KyNang, string>;

/** Tờ đề ở khối đầu: họ đề, tên đề, dải các phần thi (phần dài thì ô rộng) và nút vào đề. */
function ToDe({ d }: { d: DeTomTat }) {
    const tu = useDuongNay();
    const nut = d.doing ? t('deLuyen.lamTiep') : t('deLuyen.moDe');
    // Tên đề có họ ở trước thì họ thành dòng nhỏ, tên còn lại ngắn
    const tach = d.mock ? { ho: d.family ?? '', ten: TEN_DE, so: d.no } : tachSo(d.title);
    return (
        <>
            <span className="mb-1 flex items-center justify-between gap-3 text-label font-bold">
                {tach?.ho && (
                    <span lang="de" className="text-pen">
                        {tach.ho}
                    </span>
                )}
                <span className="flex shrink-0 items-center gap-1.5 text-ink-2 tabular-nums">
                    <Clock size={16} aria-hidden="true" />
                    {t('deLuyen.soPhut', { n: d.minutes })}
                </span>
            </span>
            <h2 lang={d.mock || d.certificate ? 'de' : undefined} className="font-display text-headline leading-tight font-bold break-words hyphens-auto min-[56rem]:text-[calc(2rem*var(--type-scale))]">
                {tach ? `${tach.ten} ${tach.so}` : d.title}
                {d.module && `: ${TEN_DUC[d.module]}`}
            </h2>
            <DaiPhan d={d} />
            <NutLon to={`/de-luyen/${d.id}`} chu={nut} nhan={`${nut}: ${d.title}`} tu={tu} />
        </>
    );
}

/** Dải các phần thi: bề ngang theo số phút, dưới là tên phần và số phút (cả đề một đồng hồ thì không có số phút riêng). Đề một phần thì không có dải. */
function DaiPhan({ d }: { d: DeTomTat }) {
    const phan = d.modules ?? [];
    if (phan.length < 2) return null;
    const coPhut = phan.every((p) => p.minutes);
    return (
        <ul data-dai-phan className="mt-4 flex gap-1.5">
            {phan.map((p, i) => {
                const Hinh = HINH[p.skill];
                return (
                    <li key={i} className="min-w-0 text-center min-[24rem]:min-w-15" style={{ flex: `${coPhut ? p.minutes : 1} 1 0` }}>
                        <span aria-hidden="true" className="grid h-11 place-items-center rounded-[10px] bg-tim-tint">
                            <Hinh size={20} />
                        </span>
                        <span lang="de" className="mt-1.5 block truncate text-label leading-tight font-bold max-[28rem]:text-[0.75rem] max-[22rem]:sr-only">
                            {TEN_DUC[p.skill]}
                        </span>{' '}
                        {coPhut && (
                            <span className="block text-label text-ink-2 tabular-nums">
                                <span aria-hidden="true">{t('deLuyen.phutNgan', { n: p.minutes ?? 0 })}</span>
                                <span className="sr-only">{t('deLuyen.soPhut', { n: p.minutes ?? 0 })}</span>
                            </span>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

/** Kết quả ở cuối dòng: đang làm, hay phần trăm cao nhất (chưa đạt thì chữ đỏ). Chưa làm thì không ghi gì. */
function KetQuaDe({ d }: { d: DeTomTat }) {
    if (d.doing) return <span className="rounded-[7px] bg-nhan px-2 py-1 font-bold text-on-nhan">{t('deLuyen.dangLam')}</span>;
    if (!d.best) return null;
    return (
        <span data-ket-qua={d.best.passed === false ? 'chua' : 'dat'} className={d.best.passed === false ? 'text-danger-ink' : 'text-ink'}>
            {t('thuVien.phanTram', { x: so(d.best.percent) })}
        </span>
    );
}

/** Một đề trên một dòng: số đề, tên, kết quả. Trình đọc màn hình nghe đủ cấp, số phút, số phần và kết quả. */
function DongDe({ d, chu, ten, langTen, tiep }: { d: DeTomTat; chu: number; ten: string; langTen?: string; tiep?: DeTomTat }) {
    const phu = dongPhuDeLuyen(d);
    const tu = useDuongNay();
    return (
        <DongMuc
            chu={chu}
            ten={ten}
            langTen={langTen}
            title={[d.level, t('deLuyen.soPhut', { n: d.minutes }), t('deLuyen.soPhan', { n: d.parts })].filter(Boolean).join(' · ')}
            doc={[phu, d.locked ? t('goi.khoa') : null].filter(Boolean).join(', ')}
            to={`/de-luyen/${d.id}`}
            state={{ tu }}
            kieu={d.locked ? 'khoa' : xongDe(d) ? 'xong' : d === tiep ? 'dang' : 'thuong'}
            cuoi={<KetQuaDe d={d} />}
        />
    );
}

/** "Goethe-Zertifikat A1 · Schreiben 01" → họ "Goethe-Zertifikat A1", tên "Schreiben", số 1; tên không theo khuôn đó thì null. */
export function tachSo(title: string): { ho: string; ten: string; so: number } | null {
    const m = /^(?:(.+) · )?(\p{L}+) (\d+)$/u.exec(title);
    return m && { ho: m[1] ?? '', ten: m[2], so: Number(m[3]) };
}

/** Khối gấp (đợt 21): đề luyện viết theo chứng chỉ và đề khác; mở sẵn khi cấp đang xem không có đề thi thử. Đề đánh số thì là các tờ đề. */
function KhoiGap({ ten, ds, mo, tiep, thanh }: { ten: string; ds: DeTomTat[]; mo: boolean; tiep?: DeTomTat; thanh?: ReactNode }) {
    const id = useId();
    const to = ds.flatMap((d) => {
        const x = tachSo(d.title);
        return x ? [{ d, ...x }] : [];
    });
    const laTo = to.length === ds.length;
    const cacHo = [...nhomTheo(to, (x) => x.ho)];
    if (ds.length === 0) return null;
    const danhSach = laTo ? (
        cacHo.map(([hoDe, cac]) => (
            <div key={hoDe}>
                {/* Xem mọi cấp: số đề lặp lại ở từng chứng chỉ nên phải ghi tên chứng chỉ */}
                {cacHo.length > 1 && (
                    <h3 lang="de" className="mt-5 font-bold">
                        {hoDe}
                    </h3>
                )}
                <ul className={`lb-doi mt-3 ${LUOI_TO}`}>
                    {cac.map((x) => (
                        <li key={x.d.id} className="min-w-0">
                            <ToNho d={x.d} ten={x.ten} so={x.so} />
                        </li>
                    ))}
                </ul>
            </div>
        ))
    ) : (
        <ul className="mt-1.5 grid gap-1.5 md:grid-cols-2">
            {ds.map((d, i) => (
                <DongDe key={d.id} d={d} chu={i + 1} ten={d.title} langTen={d.certificate ? 'de' : undefined} tiep={tiep} />
            ))}
        </ul>
    );
    // Cấp chỉ có các đề này: danh sách chính của trang, không gấp
    if (laTo && mo) {
        return (
            <section aria-labelledby={id}>
                <div className="flex min-h-8 items-center gap-3">
                    <h2 id={id} className="text-title leading-tight font-bold">
                        {ten}
                    </h2>
                    {thanh && <div className="ml-1 max-w-72 min-w-0 flex-1">{thanh}</div>}
                </div>
                {danhSach}
            </section>
        );
    }
    return (
        <details key={String(mo)} open={mo} className="group/gap">
            <summary className="flex min-h-[3.875rem] cursor-pointer list-none items-center gap-3 rounded-md border border-line bg-sheet px-3 py-2 font-bold transition-colors duration-200 hover:border-line-strong [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-tim-tint">
                    <PencilLine size={18} />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                    {ten}
                    <span className="sr-only">, </span> <span className="text-label font-semibold text-ink-2 tabular-nums">{t('deLuyen.soDe', { n: ds.length })}</span>
                </span>
                <ChevronDown size={20} aria-hidden="true" className="shrink-0 text-ink-2 transition-transform duration-200 group-open/gap:rotate-180 motion-reduce:transition-none" />
            </summary>
            {danhSach}
        </details>
    );
}

/** Một họ đề thi thử ("Goethe-Format A2"): đề đủ kỹ năng mỗi đề một tờ, đề theo mô-đun là bảng bộ đề × phần thi. */
function HoDe({ ten, ds, thanh }: { ten: string; ds: DeTomTat[]; thanh: ReactNode }) {
    const id = useId();
    const du = ds.filter((d) => !d.module);
    const bo = nhomTheo(
        ds.filter((d) => d.module),
        (d) => d.series ?? '',
    );
    return (
        <section aria-labelledby={id} className="min-w-0">
            <div className="flex min-h-8 items-center gap-3">
                <h2 id={id} lang="de" className="text-title leading-tight font-bold">
                    {ten}
                </h2>
                {thanh && <div className="ml-1 max-w-72 min-w-0 flex-1">{thanh}</div>}
            </div>
            {du.length > 0 && (
                <ul className={`lb-doi mt-3 ${LUOI_TO}`}>
                    {du.map((d) => (
                        <li key={d.id} className="min-w-0">
                            <ToNho d={d} ten={TEN_DE} so={d.no ?? 0} />
                        </li>
                    ))}
                </ul>
            )}
            {bo.size > 0 && <BangBoDe bo={[...bo.values()]} />}
        </section>
    );
}

/** Một đề đủ bốn kỹ năng: tờ đề với số lớn, dưới là kết quả. Các đề cùng họ giống hệt nhau về cấu trúc nên không lặp lại số phút, số phần. */
function ToNho({ d, ten, so: soDe }: { d: DeTomTat; ten: string; so: number }) {
    const tu = useDuongNay();
    const xong = xongDe(d);
    return (
        <Link
            to={`/de-luyen/${d.id}`}
            state={{ tu }}
            title={[d.level, t('deLuyen.soPhut', { n: d.minutes }), t('deLuyen.soPhan', { n: d.parts })].filter(Boolean).join(' · ')}
            className={`relative flex aspect-[4/5] flex-col md:aspect-square justify-between overflow-hidden rounded-md border border-line bg-sheet p-2.5 shadow-sheet transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-raised motion-reduce:transition-none md:p-4 ${d.locked ? 'text-ink-2' : ''}`}
        >
            <span lang="de" className="block text-label leading-tight font-bold break-words">
                {ten} <span className="mt-0.5 block font-display text-[calc(3.5rem*var(--type-scale))] leading-none font-extrabold tracking-tight tabular-nums md:text-[calc(4.75rem*var(--type-scale))]">{soDe}</span>
            </span>
            <span className="sr-only">, {[dongPhuDeLuyen(d), d.locked ? t('goi.khoa') : null].filter(Boolean).join(', ')}</span>
            <span aria-hidden="true" className="flex min-h-7 items-center justify-between gap-1 text-label font-bold tabular-nums">
                {d.locked ? (
                    <Lock size={18} />
                ) : d.doing ? (
                    <span className="flex min-h-8 w-full items-center justify-center rounded-[8px] bg-nhan text-on-nhan">
                        <DangLam />
                    </span>
                ) : (
                    <KetQuaDe d={d} />
                )}
                {xong && (
                    <span className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-gp-meo-nen text-success-ink">
                        <Check size={16} strokeWidth={3} />
                    </span>
                )}
                {!d.locked && !d.best && !d.doing && (
                    <span className="grid w-full gap-1.5">
                        <i className="h-[3px] rounded-sm bg-line" />
                        <i className="h-[3px] w-2/3 rounded-sm bg-line" />
                    </span>
                )}
            </span>
        </Link>
    );
}

const COT_BANG = 'grid grid-cols-[2.25rem_repeat(4,minmax(0,1fr))] gap-1.5 md:grid-cols-[4rem_repeat(4,minmax(0,1fr))] md:gap-2.5';

/** Đề có các phần thi làm riêng: mỗi hàng một bộ đề, mỗi cột một phần thi; tên phần và số phút chỉ ghi một lần ở đầu cột. */
function BangBoDe({ bo }: { bo: DeTomTat[][] }) {
    return (
        <div className="lb-doi mt-3 rounded-lg border border-line bg-sheet p-3 shadow-sheet md:p-5">
            <div aria-hidden="true" className={COT_BANG}>
                <span />
                {MO_DUN.map((m) => {
                    const phut = bo.flat().find((d) => d.module === m.ky)?.minutes;
                    return (
                        <span key={m.ky} className="min-w-0 pb-1 text-center text-label leading-tight">
                            <m.Hinh size={20} className="mx-auto mb-1 text-pen" />
                            <b lang="de" className="block truncate font-bold max-[28rem]:text-[0.75rem] max-[22rem]:hidden">
                                {m.ten}
                            </b>
                            {phut !== undefined && <span className="text-ink-2 tabular-nums">{t('deLuyen.phutNgan', { n: phut })}</span>}
                        </span>
                    );
                })}
            </div>
            <ul className="mt-1.5 grid gap-1.5 md:gap-2.5">
                {bo.map((ds) => (
                    <li key={ds[0].series} className={`${COT_BANG} items-center`}>
                        <h3 lang="de" className="font-display text-headline leading-none font-extrabold tabular-nums md:text-[calc(2rem*var(--type-scale))]">
                            <span className="sr-only">{TEN_DE}</span>{' '}
                            {ds[0].no}
                        </h3>
                        {MO_DUN.map((m) => {
                            const d = ds.find((x) => x.module === m.ky);
                            return d ? <OMoDun key={m.ky} d={d} ten={m.ten} /> : <span key={m.ky} />;
                        })}
                    </li>
                ))}
            </ul>
        </div>
    );
}

/** Dấu "đang làm": chỗ hẹp thì chỉ còn hình, chữ vẫn có cho trình đọc màn hình. */
const DangLam = () => (
    <>
        <Play size={16} fill="currentColor" aria-hidden="true" className="md:hidden" />
        <span className="max-md:sr-only">{t('deLuyen.dangLam')}</span>
    </>
);

/** Một phần thi của một bộ: đạt thì nền xanh, chưa đạt chữ đỏ, đang làm màu mơ, chưa làm thì mũi tên. */
function OMoDun({ d, ten }: { d: DeTomTat; ten: string }) {
    const xong = xongDe(d);
    const tu = useDuongNay();
    const mau = d.doing ? 'bg-nhan text-on-nhan hover:bg-nhan-strong' : xong ? 'bg-gp-meo-nen text-success-ink hover:text-ink' : d.best ? 'bg-danger-tint text-danger-ink hover:text-ink' : 'bg-tim-tint hover:bg-nhan';
    return (
        <Link to={`/de-luyen/${d.id}`} state={{ tu }} className={`flex min-h-13 min-w-0 items-center justify-center gap-1 rounded-[10px] px-1 text-center text-label leading-tight font-bold tabular-nums transition-colors duration-200 ${mau}`}>
            <span className="sr-only">
                <span lang="de">{ten}</span>,{' '}
            </span>
            {d.locked ? (
                <>
                    <span className="sr-only">{t('goi.khoa')}</span>
                    <Lock size={16} aria-hidden="true" />
                </>
            ) : d.doing ? (
                <DangLam />
            ) : d.best ? (
                <>
                    {t('thuVien.phanTram', { x: so(d.best.percent) })}
                    {d.best.passed !== null && <span className="sr-only"> · {d.best.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')}</span>}
                    {xong && <Check size={16} strokeWidth={3} aria-hidden="true" className="max-[30rem]:hidden" />}
                </>
            ) : (
                <>
                    <span className="sr-only">{t('deLuyen.soPhut', { n: d.minutes })}</span>
                    <ArrowRight size={18} aria-hidden="true" />
                </>
            )}
        </Link>
    );
}
