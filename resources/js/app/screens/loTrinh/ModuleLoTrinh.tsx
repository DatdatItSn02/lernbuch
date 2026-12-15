import { ChevronLeft } from 'lucide-react';
import { useId } from 'react';
import { Link, useParams } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { DongThuVien } from '../../components/ThuVienL';
import { laGiaoDienL } from '../../lib/giaoDien';
import type { ModuleChiTiet, MucModule } from '../../lib/loTrinh';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { KhongThay } from '../KhongThay';
import { langTen, ThanhTienDo } from './chung';

const LE = 'px-5 md:px-8';

/** Một module của lộ trình (G5 tuần 9): các mục nội dung, trạng thái từng mục, link tới màn đã có. */
export function ModuleLoTrinh() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiModule key={id} id={Number(id)} />;
}

function trangThai(m: MucModule): string {
    if (m.done) return t('loTrinh.xong');
    if (m.progress && m.progress.x > 0) {
        return m.kind === 'topic'
            ? t('loTrinh.tienDoTu', { x: so(m.progress.x), n: so(m.progress.n) })
            : t('loTrinh.tienDoCau', { x: so(m.progress.x), n: so(m.progress.n) });
    }
    return t('loTrinh.chuaLam');
}

/** Giao diện L: chữ tiến độ trong ô bên phải; chưa làm thì không có ô. */
function ketQuaL(m: MucModule): string | null {
    if (m.done || (m.progress && m.progress.x > 0)) return trangThai(m);
    return null;
}

function TaiModule({ id }: { id: number }) {
    const uid = useId();
    const { duLieu, loi, taiLai } = useApi<{ data: ModuleChiTiet }>(`/lo-trinh/${id}`);
    const m = duLieu?.data;
    useTitle(m?.title ?? t('loTrinh.tieuDe'));

    if (!m) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <Sheet className={LE}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('loTrinh.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </Sheet>
        );
    }

    const xong = m.done === m.items;
    const l = laGiaoDienL();
    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/lo-trinh" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('loTrinh.veLoTrinh')}
                </Link>
                <h1 lang={langTen(m.title_lang)} className="text-headline font-bold break-words">
                    {m.title}
                </h1>
                <p className="mt-1 text-label text-ink-2 tabular-nums">
                    {t('loTrinh.moduleDong', { cap: m.level, x: so(m.done), n: so(m.items), p: so(m.percent) })}
                </p>
                <ThanhTienDo p={m.percent} nhan={t('loTrinh.tienDo', { p: so(m.percent) })} />
                {m.summary && <p className="mt-3 text-ink-2">{m.summary}</p>}
                {xong && <p className="mt-3 font-semibold">{t('loTrinh.moduleXong')}</p>}
            </div>
            <section aria-labelledby={`${uid}-muc`} className={`border-t border-line ${LE} py-5`}>
                <h2 id={`${uid}-muc`} className="text-title font-bold">
                    {t('loTrinh.cacMuc')}
                </h2>
                <ol className="mt-3 divide-y divide-line">
                    {m.list.map((it) => (
                        l ? (
                            <li key={`${it.kind}-${it.id}`}>
                                <DongThuVien
                                    to={it.to}
                                    ten={it.title}
                                    duc={it.de}
                                    khoa={it.locked}
                                    phu={t(`loTrinh.loai.${it.kind}`)}
                                    ketQua={ketQuaL(it)}
                                    dat={it.done}
                                />
                            </li>
                        ) : (
                            <li key={`${it.kind}-${it.id}`} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
                                <span className="min-w-0">
                                    <span className="block text-label font-semibold text-ink-2">{t(`loTrinh.loai.${it.kind}`)}</span>
                                    <Link to={it.to} lang={it.de ? 'de' : undefined} className="font-semibold break-words text-ink underline underline-offset-2">
                                        {it.title}
                                    </Link>
                                    {it.locked && <DauKhoa className="ml-1.5" />}
                                </span>
                                <span className={`text-label tabular-nums ${it.done ? 'font-semibold text-ink' : 'text-ink-2'}`}>{trangThai(it)}</span>
                            </li>
                        )
                    ))}
                </ol>
            </section>
        </Sheet>
    );
}
