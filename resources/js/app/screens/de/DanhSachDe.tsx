import { Check, ChevronDown, ChevronRight, Headphones, BookOpen, Lock, Mic, PencilLine, type LucideIcon } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';
import { DongMuc } from '../../components/chuDe/DongMuc';
import { LoiTai } from '../../components/TaiNoiDung';
import { ChonCapXem } from '../../components/thuVien/ChonCapXem';
import { DauThuVien } from '../../components/thuVien/DauThuVien';
import { COT_TRAI, HAI_COT, KhoiDau, KHUNG_THU_VIEN, XuongThuVien, type BaiThuVien } from '../../components/thuVien/TrangThuVien';
import { cacCapCo, useCapXem, type DangHoc } from '../../lib/capXem';
import type { DeTomTat, KyNang } from '../../lib/deLuyen';
import { useDuongNay } from '../../lib/duongVe';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

const TEN_DE = 'Übungstest';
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
                    <XuongThuVien />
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

    return (
        <div className={HAI_COT}>
            <div className={COT_TRAI}>
                <KhoiDau
                    anh="lt-de"
                    ds={chinh.map((d): BaiThuVien => ({ id: d.id, ten: d.title, to: `/de-luyen/${d.id}`, level: d.level, khoa: d.locked === true, xong: xongDe(d), phu: '' }))}
                    nut={tiep >= 0 && chinh[tiep].doing ? t('deLuyen.lamTiep') : t('deLuyen.moDe')}
                    cap={cap}
                    cacCap={cacCap}
                    onSangCap={onSangCap}
                    tiep={tiep}
                    nhanTienDo={(x, n) => (coMoDun ? t('deLuyen.moDunDat', { x, n }) : t('deLuyen.tienDo', { x, n }))}
                />
            </div>
            <section aria-label={t('deLuyen.tieuDe')} className="grid min-w-0 gap-6">
                {[...ho].map(([ten, cac]) => (
                    <HoDe key={ten} ten={ten} ds={cac} tiep={chinh[tiep]} />
                ))}
                {(viet.length > 0 || khac.length > 0) && (
                    <div className="grid gap-1.5">
                        <KhoiGap ten={t('deLuyen.khoiViet')} ds={viet} mo={ho.size === 0} tiep={chinh[tiep]} />
                        <KhoiGap ten={t('deLuyen.khoiKhac')} ds={khac} mo={ho.size === 0} tiep={chinh[tiep]} />
                    </div>
                )}
            </section>
        </div>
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

/** Khối gấp (đợt 21): đề luyện viết theo chứng chỉ và đề khác; mở sẵn khi cấp đang xem không có đề thi thử. */
function KhoiGap({ ten, ds, mo, tiep }: { ten: string; ds: DeTomTat[]; mo: boolean; tiep?: DeTomTat }) {
    if (ds.length === 0) return null;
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
            <ul className="mt-1.5 grid gap-1.5 md:grid-cols-2">
                {ds.map((d, i) => (
                    <DongDe key={d.id} d={d} chu={i + 1} ten={d.title} langTen={d.certificate ? 'de' : undefined} tiep={tiep} />
                ))}
            </ul>
        </details>
    );
}

/** Một họ đề thi thử ("Goethe-Format A2"): đề đủ kỹ năng mỗi đề một dòng, đề theo mô-đun gom mỗi bộ một khối. */
function HoDe({ ten, ds, tiep }: { ten: string; ds: DeTomTat[]; tiep?: DeTomTat }) {
    const id = useId();
    const du = ds.filter((d) => !d.module);
    const bo = nhomTheo(
        ds.filter((d) => d.module),
        (d) => d.series ?? '',
    );
    const phut = du.length > 0 && bo.size === 0 && du.every((d) => d.minutes === du[0].minutes) ? du[0].minutes : null;
    return (
        <section aria-labelledby={id} className="min-w-0">
            <div className="flex min-h-8 items-baseline justify-between gap-3">
                <h2 id={id} lang="de" className="text-title leading-tight font-bold">
                    {ten}
                </h2>
                {phut !== null && <span className="shrink-0 text-label font-bold text-ink-2 tabular-nums">{t('deLuyen.soPhut', { n: phut })}</span>}
            </div>
            {du.length > 0 && (
                <ul className="mt-3 grid gap-1.5">
                    {du.map((d) => (
                        <DongDe key={d.id} d={d} chu={d.no ?? 0} ten={`${TEN_DE} ${d.no}`} langTen="de" tiep={tiep} />
                    ))}
                </ul>
            )}
            {bo.size > 0 && (
                <ul className="mt-3 grid gap-2.5 md:grid-cols-2">
                    {[...bo].map(([ma, cac]) => (
                        <li key={ma}>
                            <BoDe ds={cac} />
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

/** Một bộ có các mô-đun làm riêng: tên bộ, bốn ô mô-đun. Ô đạt có nền xanh và dấu tích, ô chưa làm ghi số phút. */
function BoDe({ ds }: { ds: DeTomTat[] }) {
    const dat = ds.filter((d) => d.best?.passed).length;
    return (
        <div className="rounded-md border border-line bg-sheet p-3">
            <div className="flex items-baseline justify-between gap-3 px-0.5">
                <h3 lang="de" className="font-display text-title leading-tight font-bold">
                    {`${TEN_DE} ${ds[0].no}`}
                </h3>
                {dat > 0 && (
                    <span className="text-label font-bold text-ink-2 tabular-nums">
                        <span aria-hidden="true">{t('thuVien.vong', { x: so(dat), n: so(ds.length) })}</span>
                        <span className="sr-only">{t('deLuyen.moDunDat', { x: dat, n: ds.length })}</span>
                    </span>
                )}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                {MO_DUN.map((m) => {
                    const d = ds.find((x) => x.module === m.ky);
                    return d && <OMoDun key={m.ky} d={d} ten={m.ten} Hinh={m.Hinh} />;
                })}
            </div>
        </div>
    );
}

function OMoDun({ d, ten, Hinh }: { d: DeTomTat; ten: string; Hinh: LucideIcon }) {
    const xong = xongDe(d);
    const tu = useDuongNay();
    const ketQua = d.best ? [t('thuVien.phanTram', { x: so(d.best.percent) }), d.best.passed === null ? null : d.best.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')].filter(Boolean).join(' · ') : null;
    return (
        <Link
            to={`/de-luyen/${d.id}`}
            state={{ tu }}
            className={`flex min-h-15 items-center gap-2.5 rounded-[10px] px-2.5 py-2 leading-tight transition-colors duration-200 ${d.doing ? 'bg-nhan text-on-nhan hover:bg-nhan-strong' : xong ? 'bg-gp-meo-nen hover:bg-tim-tint' : 'bg-sunken hover:bg-tim-tint'}`}
        >
            <Hinh size={20} aria-hidden="true" className={`shrink-0 max-[22rem]:hidden ${xong ? 'text-success-ink' : ''}`} />
            <span className="min-w-0 flex-1">
                <b lang="de" className="block font-bold">
                    {ten}
                </b>
                <span className={`mt-0.5 block text-label tabular-nums ${d.doing ? 'font-bold' : ketQua ? `font-bold ${xong ? 'text-success-ink' : 'text-danger-ink'}` : 'text-ink-2'}`}>
                    <span className="sr-only">, </span>
                    {d.doing ? t('deLuyen.dangLam') : (ketQua ?? t('deLuyen.soPhut', { n: d.minutes }))}
                </span>
                {d.locked && <span className="sr-only">, {t('goi.khoa')}</span>}
            </span>
            {d.locked ? (
                <Lock size={16} aria-hidden="true" className="shrink-0 text-ink-2" />
            ) : xong ? (
                <Check size={18} strokeWidth={3} aria-hidden="true" className="shrink-0 text-success-ink" />
            ) : (
                <ChevronRight size={16} aria-hidden="true" className={`shrink-0 ${d.doing ? '' : 'text-line-strong'}`} />
            )}
        </Link>
    );
}
