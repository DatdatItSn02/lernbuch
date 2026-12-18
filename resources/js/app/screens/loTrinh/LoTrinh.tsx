import { ArrowRight, ChevronLeft } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { DongThuVien } from '../../components/ThuVienL';
import { laGiaoDienL } from '../../lib/giaoDien';
import { apiLoTrinh, CAC_NHANH, type BanDo, type Nhanh } from '../../lib/loTrinh';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { tGhep } from '../../i18n/ghep';
import { useTaiKhoan } from '../../state/taiKhoan';
import { LOP_CHIP, LOP_NUT_CHINH } from '../luyenTap/chung';
import { langTen, ThanhTienDo } from './chung';

const LE = 'px-5 md:px-8';
const LINK = 'font-semibold text-ink underline underline-offset-2';

/** Lộ trình học (G5 tuần 9): chọn nhánh, các module theo cấp, mục tiếp theo, bảng theo kỹ năng. */
export function LoTrinh() {
    useTitle(t('loTrinh.tieuDe'));
    const { duLieu, loi, taiLai } = useApi<{ data: BanDo; meta?: { chapters?: boolean } }>('/lo-trinh');

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/hom-nay" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('loTrinh.veHomNay')}
                </Link>
                <h1 className="text-headline font-bold">{t('loTrinh.tieuDe')}</h1>
                <p className="mt-1 text-ink-2">{t('loTrinh.moTa')}</p>
                {/* Đức–Anh đợt 3: lối sang khoá học theo chương */}
                {duLieu?.meta?.chapters && (
                    <Link to="/khoa-hoc" className={`mt-2 inline-flex min-h-11 items-center ${LINK}`}>
                        {t('khoaHoc.batDau')}
                    </Link>
                )}
            </div>
            {duLieu ? (
                // Dữ liệu mới (sau khi đổi nhánh hay quay về) thì dựng lại từ đầu
                <BanDoCua key={JSON.stringify(duLieu.data.summary) + duLieu.data.track} goc={duLieu.data} />
            ) : loi ? (
                <LoiTai loi={loi} taiLai={taiLai} className={LE}>
                    {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('loTrinh.canMang')}</p>}
                </LoiTai>
            ) : (
                <DangTai className={LE} />
            )}
        </Sheet>
    );
}

function BanDoCua({ goc }: { goc: BanDo }) {
    const id = useId();
    const khach = useTaiKhoan().toi?.guest === true;
    const [d, setD] = useState(goc);
    const [dangGui, setDangGui] = useState(false);
    const [loi, setLoi] = useState(false);
    const tongModule = d.tracks.reduce((n, x) => n + x.modules, 0);
    const l = laGiaoDienL();
    const cacNhanh = CAC_NHANH.filter((n) => n === d.track || (d.tracks.find((x) => x.code === n)?.modules ?? 0) > 0);

    const doi = async (track: Nhanh) => {
        setDangGui(true);
        setLoi(false);
        try {
            setD((await apiLoTrinh.doiNhanh(track)).data);
        } catch {
            setLoi(true);
        } finally {
            setDangGui(false);
        }
    };

    if (tongModule === 0) return <p className={`border-t border-line ${LE} py-5 text-ink-2`}>{t('loTrinh.chuaCo')}</p>;

    return (
        <>
            {l ? (
                (cacNhanh.length > 1 || loi) && (
                    <div className={`border-t border-line ${LE} py-5`}>
                        {cacNhanh.length > 1 && (
                            <>
                                <p id={`${id}-nhanh`} className="text-label font-semibold">
                                    {t('loTrinh.nhanh')}
                                </p>
                                <div role="group" aria-labelledby={`${id}-nhanh`} className="mt-2 flex flex-wrap gap-1.5">
                                    {cacNhanh.map((n) => (
                                        <button
                                            key={n}
                                            type="button"
                                            aria-pressed={d.track === n}
                                            disabled={dangGui || khach}
                                            onClick={() => {
                                                if (d.track !== n) void doi(n);
                                            }}
                                            className={`${LOP_CHIP(d.track === n)} disabled:opacity-60`}
                                        >
                                            {t(`loTrinh.nhanhNgan.${n}`)}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}
                        {loi && (
                            <p role="alert" className="mt-2 text-danger-ink">
                                {t('loTrinh.doiLoi')}
                            </p>
                        )}
                    </div>
                )
            ) : (
                <div className={`border-t border-line ${LE} py-5`}>
                    <label htmlFor={`${id}-nhanh`} className="block text-label font-semibold">
                        {t('loTrinh.nhanh')}
                    </label>
                    <select
                        id={`${id}-nhanh`}
                        value={d.track}
                        disabled={dangGui || khach}
                        onChange={(e) => void doi(e.target.value as Nhanh)}
                        className="mt-1 min-h-11 max-w-full rounded-md border border-line-strong bg-paper px-3 disabled:opacity-60"
                    >
                        {CAC_NHANH.map((n) => (
                            <option key={n} value={n}>
                                {t('loTrinh.nhanhSo', { ten: t(`loTrinh.nhanhTen.${n}`), n: d.tracks.find((x) => x.code === n)?.modules ?? 0 })}
                            </option>
                        ))}
                    </select>
                    {loi && (
                        <p role="alert" className="mt-2 text-danger-ink">
                            {t('loTrinh.doiLoi')}
                        </p>
                    )}
                </div>
            )}
            {d.summary.modules === 0 ? (
                <p className={`border-t border-line ${LE} py-5 text-ink-2`}>{t('loTrinh.trong')}</p>
            ) : (
                <>
                    <div className={`border-t border-line ${LE} py-5`}>
                        <p id={`${id}-tong`} className="font-semibold tabular-nums">
                            {t('loTrinh.tong', { x: so(d.summary.done), n: so(d.summary.modules), p: so(d.summary.percent) })}
                        </p>
                        <ThanhTienDo p={d.summary.percent} nhan={t('loTrinh.tienDo', { p: so(d.summary.percent) })} />
                    </div>
                    {d.next && (
                        <section aria-labelledby={`${id}-tiep`} className={`border-t border-line ${LE} py-5`}>
                            {l ? (
                                <>
                                    <h2 id={`${id}-tiep`} className="text-label font-semibold text-ink-2">
                                        {t('loTrinh.tiepTheo')}
                                    </h2>
                                    <p id={`${id}-tiep-ten`} className="mt-1 text-title font-bold break-words">
                                        {tGhep('loTrinh.mucTiep', { loai: t(`loTrinh.loai.${d.next.kind}`), ten: <span lang={d.next.de ? 'de' : undefined}>{d.next.title}</span> })}
                                    </p>
                                    <p className="text-label text-ink-2">{d.next.module_title}</p>
                                    <Link to={d.next.to} aria-describedby={`${id}-tiep-ten`} className={`${LOP_NUT_CHINH} mt-3`}>
                                        {t('loTrinh.hocTiep')}
                                        <ArrowRight size={18} aria-hidden="true" />
                                    </Link>
                                </>
                            ) : (
                                <>
                                    <h2 id={`${id}-tiep`} className="text-title font-bold">
                                        {t('loTrinh.tiepTheo')}
                                    </h2>
                                    <p className="mt-1 text-label text-ink-2">{d.next.module_title}</p>
                                    <Link to={d.next.to} className={`mt-1 inline-flex min-h-11 items-center ${LINK}`}>
                                        <span>{tGhep('loTrinh.mucTiep', { loai: t(`loTrinh.loai.${d.next.kind}`), ten: <span lang={d.next.de ? 'de' : undefined}>{d.next.title}</span> })}</span>
                                    </Link>
                                </>
                            )}
                        </section>
                    )}
                    {d.levels.map((c) => (
                        <section key={c.level} aria-labelledby={`${id}-${c.level}`} className={`border-t border-line ${LE} py-5`}>
                            <h2 id={`${id}-${c.level}`} className="text-title font-bold tabular-nums">
                                {t('loTrinh.capModule', { cap: c.level, x: so(c.modules.filter((m) => m.done === m.items).length), n: so(c.modules.length) })}
                            </h2>
                            <ul className="mt-3 divide-y divide-line">
                                {c.modules.map((m) => (
                                    l ? (
                                        <li key={m.id}>
                                            <DongThuVien
                                                to={`/lo-trinh/${m.id}`}
                                                ten={m.title}
                                                duc={false}
                                                ngon={langTen(m.title_lang)}
                                                khoa={m.locked}
                                                phu={t('loTrinh.moduleTienDo', { x: so(m.done), n: so(m.items), p: so(m.percent) })}
                                                thanh={m.percent}
                                                ketQua={m.done === m.items ? t('loTrinh.xong') : null}
                                                dat
                                            />
                                        </li>
                                    ) : (
                                        <li key={m.id} className="py-3">
                                            <Link to={`/lo-trinh/${m.id}`} lang={langTen(m.title_lang)} className="font-bold break-words underline-offset-2 hover:underline">
                                                {m.title}
                                            </Link>
                                            {m.locked && <DauKhoa className="ml-1.5" />}
                                            <p className="text-label text-ink-2 tabular-nums">
                                                {t('loTrinh.moduleTienDo', { x: so(m.done), n: so(m.items), p: so(m.percent) })}
                                                {m.done === m.items && <strong className="text-ink"> · {t('loTrinh.xong')}</strong>}
                                            </p>
                                            <ThanhTienDo p={m.percent} nhan={`${m.title}: ${t('loTrinh.tienDo', { p: so(m.percent) })}`} />
                                        </li>
                                    )
                                ))}
                            </ul>
                        </section>
                    ))}
                    {d.skills.length > 0 && (
                        <section aria-labelledby={`${id}-kn`} className={`border-t border-line ${LE} py-5`}>
                            <h2 id={`${id}-kn`} className="text-title font-bold">
                                {t('loTrinh.theoKyNang')}
                            </h2>
                            <table aria-labelledby={`${id}-kn`} className="mt-3 w-full text-left tabular-nums">
                                <thead className="text-label text-ink-2">
                                    <tr>
                                        <th scope="col" className="py-2 pr-3 font-semibold">
                                            {t('loTrinh.cotKyNang')}
                                        </th>
                                        <th scope="col" className="py-2 pr-3 font-semibold">
                                            {t('loTrinh.cotCap')}
                                        </th>
                                        <th scope="col" className="py-2 font-semibold">
                                            {t('loTrinh.cotXong')}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-line border-t border-line">
                                    {d.skills.map((k) => (
                                        <tr key={k.skill}>
                                            <th scope="row" className="py-2 pr-3 font-semibold">
                                                {t(`loTrinh.kyNang.${k.skill}`)}
                                            </th>
                                            <td className="py-2 pr-3">{t('loTrinh.capNoiDung', { cap: k.level })}</td>
                                            <td className="py-2">{`${so(k.done)}/${so(k.total)}`}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            <p className="mt-3 text-label text-ink-2">{t('loTrinh.kyNangGhiChu')}</p>
                        </section>
                    )}
                </>
            )}
        </>
    );
}
