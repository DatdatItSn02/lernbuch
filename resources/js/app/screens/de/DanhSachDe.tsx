import { ChevronDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { BannerTrang } from '../../components/OAnh';
import { Sheet } from '../../components/Shell';
import { bia } from '../../lib/bia';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import type { DeTomTat, KyNang } from '../../lib/deLuyen';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

const LE = 'px-5 md:px-8';
const TEN_DE = 'Übungstest';
const MO_DUN: { ky: KyNang; ten: string }[] = [
    { ky: 'read', ten: 'Lesen' },
    { ky: 'listen', ten: 'Hören' },
    { ky: 'write', ten: 'Schreiben' },
    { ky: 'speak', ten: 'Sprechen' },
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

/** Đề luyện (G5 tuần 8): danh sách đề theo cấp. */
export function DanhSachDe() {
    useTitle(t('deLuyen.tieuDe'));
    const { duLieu, loi, taiLai } = useApi<{ data: DeTomTat[] }>('/de-luyen');

    return (
        <Sheet>
            <div className={`${LE} pt-5 pb-4`}>
                <BannerTrang bia={bia('lt-de')} ten={t('deLuyen.tieuDe')} ve="/bai-tap" tenVe={t('khung.luyenTap')} />
            </div>
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} className={LE}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('deLuyen.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai className={LE} />
                )
            ) : duLieu.data.length === 0 ? (
                <p className={`border-t border-line ${LE} py-5 text-ink-2`}>{t('deLuyen.trong')}</p>
            ) : (
                <ThuVien ds={duLieu.data} />
            )}
        </Sheet>
    );
}

function ThuVien({ ds }: { ds: DeTomTat[] }) {
    const [cap, setCap] = useState('');
    const cacCap = useMemo(() => [...new Set(ds.map((d) => d.level).filter((c): c is string => c !== null))], [ds]);
    const hien = ds.filter((d) => cap === '' || d.level === cap);
    const ho = nhomTheo(
        hien.filter((d) => d.mock),
        (d) => d.family ?? '',
    );
    const viet = hien.filter((d) => !d.mock && d.certificate);
    const khac = hien.filter((d) => !d.mock && !d.certificate);

    return (
        <section aria-label={t('deLuyen.tieuDe')} className={`border-t border-line ${LE} py-5`}>
            {cacCap.length > 1 && (
                    <LocChip nhan={t('doc.locCap')} tatCa={t('doc.tatCaCap')} cac={cacCap.map((c) => ({ gia: c, ten: c }))} gia={cap} onDoi={setCap} dang="tab" />
            )}
            {[...ho].map(([ten, cac]) => (
                <HoDe key={ten} ten={ten} ds={cac} />
            ))}
            <KhoiGap ten={t('deLuyen.khoiViet')} ds={viet} mo={ho.size === 0} />
            <KhoiGap ten={t('deLuyen.khoiKhac')} ds={khac} mo={ho.size === 0} />
        </section>
    );
}

function DongDe({ d }: { d: DeTomTat }) {
    return (
        <DongThuVien
            to={`/de-luyen/${d.id}`}
            ten={d.title}
            duc={false}
            khoa={d.locked}
            phu={[d.level, t('deLuyen.soPhut', { n: d.minutes }), t('deLuyen.soPhan', { n: d.parts })].filter(Boolean).join(' · ')}
            ketQua={d.doing ? t('deLuyen.dangLam') : d.best ? t('thuVien.phanTram', { x: so(d.best.percent) }) : null}
            dat={!d.doing && d.best?.passed === true}
        />
    );
}

/** Khối gấp (đợt 21): đề luyện viết theo chứng chỉ và đề khác; mở sẵn khi cấp đang xem không có đề thi thử. */
function KhoiGap({ ten, ds, mo }: { ten: string; ds: DeTomTat[]; mo: boolean }) {
    if (ds.length === 0) return null;
    return (
        <details key={String(mo)} open={mo} className="group/gap mt-5">
            <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 rounded-md bg-sunken px-3.5 py-2 font-semibold [&::-webkit-details-marker]:hidden">
                <span>
                    {ten} <span className="font-normal text-ink-2">· {t('deLuyen.soDe', { n: ds.length })}</span>
                </span>
                <ChevronDown size={20} aria-hidden="true" className="shrink-0 transition-transform duration-200 group-open/gap:rotate-180 motion-reduce:transition-none" />
            </summary>
            <ul className="mt-1 divide-y divide-line">
                {ds.map((d) => (
                    <li key={d.id}>
                        <DongDe d={d} />
                    </li>
                ))}
            </ul>
        </details>
    );
}

/** Một họ đề thi thử ("Goethe-Format A2"): đề đủ kỹ năng mỗi đề một thẻ, đề theo mô-đun gom mỗi bộ một khối. */
function HoDe({ ten, ds }: { ten: string; ds: DeTomTat[] }) {
    const du = ds.filter((d) => !d.module);
    const bo = nhomTheo(
        ds.filter((d) => d.module),
        (d) => d.series ?? '',
    );
    const cung = du.length > 0 && bo.size === 0 && du.every((d) => d.minutes === du[0].minutes && d.parts === du[0].parts);
    const phu = cung ? `${t('deLuyen.hoPhu', { p: so(du[0].minutes), n: so(du[0].parts) })} · ${t('deLuyen.hoDat')}` : du.length === 0 ? t('deLuyen.hoMoDun') : null;
    return (
        <section aria-label={ten} className="mt-6">
            <h2 lang="de" className="text-title font-extrabold">
                {ten}
            </h2>
            {phu && <p className="text-label text-ink-2 tabular-nums">{phu}</p>}
            {du.length > 0 && (
                <ul className="mt-2.5 grid gap-2.5 lg:grid-cols-2">
                    {du.map((d) => (
                        <li key={d.id}>
                            <TheDe d={d} />
                        </li>
                    ))}
                </ul>
            )}
            {bo.size > 0 && (
                <ul className="mt-3 grid gap-3 lg:grid-cols-2">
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

function TheDe({ d }: { d: DeTomTat }) {
    return (
        <Link
            to={`/de-luyen/${d.id}`}
            className="grid min-h-18 grid-cols-[2.75rem_1fr_auto] items-center gap-2.5 sm:grid-cols-[3.25rem_1fr_auto] rounded-md border border-line bg-sheet py-3 pr-3.5 pl-2 transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-raised motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
            <span aria-hidden="true" className="text-center font-display text-[2.4rem] leading-none font-extrabold">
                {d.no}
            </span>
            <span className="min-w-0">
                <b lang="de" className="font-bold">
                    {`${TEN_DE} ${d.no}`}
                </b>
                {d.locked && <DauKhoa />}
                {d.attempts > 0 && <small className="block text-label text-ink-2">{t('deLuyen.daLamLan', { n: d.attempts })}</small>}
            </span>
            {d.doing ? (
                <span className="rounded-sm bg-nhan px-2 py-1 text-label font-bold text-on-nhan">{t('deLuyen.dangLam')}</span>
            ) : d.best ? (
                <span className={`text-right text-label font-bold tabular-nums ${d.best.passed ? 'text-success-ink' : d.best.passed === false ? 'text-danger-ink' : ''}`}>
                    {t('thuVien.phanTram', { x: so(d.best.percent) })}
                    {d.best.passed !== null && <span className="block font-semibold">{d.best.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')}</span>}
                </span>
            ) : (
                <span className="text-label text-ink-2">{t('deLuyen.chuaLam')}</span>
            )}
        </Link>
    );
}

function BoDe({ ds }: { ds: DeTomTat[] }) {
    const dat = ds.filter((d) => d.best?.passed).length;
    const daDung = ds.some((d) => d.best || d.doing);
    return (
        <div className="rounded-md border border-line bg-sheet p-3.5">
            <div className="flex items-baseline justify-between gap-3">
                <h3 lang="de" className="font-display text-[1.15rem] font-extrabold">
                    {`${TEN_DE} ${ds[0].no}`}
                </h3>
                <span className="text-label text-ink-2 tabular-nums">{daDung ? t('deLuyen.moDunDat', { x: dat, n: ds.length }) : t('deLuyen.chuaLam')}</span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
                {MO_DUN.map((m) => {
                    const d = ds.find((x) => x.module === m.ky);
                    if (!d) return null;
                    return (
                        <Link key={m.ky} to={`/de-luyen/${d.id}`} className="block min-h-16 rounded-sm bg-sunken px-3 py-2 transition-colors duration-200 hover:bg-tim-tint">
                            <b lang="de" className="font-display font-extrabold">
                                {m.ten}
                            </b>
                            {d.locked && <DauKhoa />}{' '}
                            <small className={`block text-label tabular-nums ${d.doing ? 'font-bold' : d.best?.passed ? 'font-bold text-success-ink' : d.best?.passed === false ? 'font-bold text-danger-ink' : 'text-ink-2'}`}>
                                {d.doing
                                    ? t('deLuyen.dangLam')
                                    : d.best
                                      ? [t('thuVien.phanTram', { x: so(d.best.percent) }), d.best.passed === null ? null : d.best.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')].filter(Boolean).join(' · ')
                                      : t('deLuyen.soPhut', { n: d.minutes })}
                            </small>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
