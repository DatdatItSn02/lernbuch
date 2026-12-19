import { ChevronRight, Play } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { DauKhoa } from './Goi';
import { TaiVeMay } from './TaiVeMay';
import { VongTienDo } from './VongTienDo';
import { LOP_CHIP } from '../screens/luyenTap/chung';
import { duongHocChuDe } from '../lib/cheDoGanNhat';
import { tachTen, type CayChuDe, type ChuDeNho, type NhomChuDe } from '../lib/noiDung';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';

const cacChuDe = (g: NhomChuDe) => g.parents.flatMap((p) => p.topics);
/** Chủ đề đang học dở: đã học ít nhất một từ, chưa học hết. */
export const dangHocDo = (cd: ChuDeNho) => cd.learned_count > 0 && cd.learned_count < cd.card_count;

/**
 * Nhóm mở mặc định (khi `?nhom=` không có hoặc lạ): nhóm đầu có chủ đề đang học dở; không có thì nhóm đầu còn chủ đề
 * chưa học xong; không có thì nhóm đầu.
 */
export function nhomMacDinh(groups: NhomChuDe[]): NhomChuDe | undefined {
    return (
        groups.find((g) => cacChuDe(g).some(dangHocDo)) ?? groups.find((g) => cacChuDe(g).some((cd) => cd.learned_count < cd.card_count)) ?? groups[0]
    );
}

/** Chủ đề của ô "Học tiếp": chủ đề đầu đang học dở; không có thì chủ đề đầu chưa học từ nào; học hết cả nhóm thì không có. */
export function chuDeHocTiep(g: NhomChuDe): ChuDeNho | null {
    const ds = cacChuDe(g);
    return ds.find(dangHocDo) ?? ds.find((cd) => cd.learned_count === 0) ?? null;
}

/**
 * Giao diện L, đợt 10: trang Chủ đề chỉ hiện một nhóm (A1..C2 với dữ liệu thật), chọn bằng dãy ô; nhóm nằm trên
 * đường dẫn (?nhom=). Dưới dãy ô là ô "Học tiếp" rồi danh sách chủ đề vừa gập mở từng mục, mỗi dòng một vòng tiến độ.
 */
export function CayChuDeView({ cay }: { cay: CayChuDe }) {
    const [params, setParams] = useSearchParams();
    const { toi } = useTaiKhoan();
    const nhom = cay.groups.find((g) => g.slug === params.get('nhom')) ?? nhomMacDinh(cay.groups);
    if (!nhom) return null;
    const hocTiep = chuDeHocTiep(nhom);
    const mucDau = (hocTiep && nhom.parents.find((p) => p.topics.some((cd) => cd.slug === hocTiep.slug))) || nhom.parents[0];

    return (
        <>
            {cay.groups.length > 1 && (
                <div role="group" aria-label={t('chuDeL.nhom')} className="-mx-5 mt-1 flex gap-1.5 overflow-x-auto px-5 py-1 md:mx-0 md:px-0">
                    {cay.groups.map((g) => {
                        const on = g.slug === nhom.slug;
                        return (
                            <button
                                key={g.slug}
                                type="button"
                                aria-pressed={on}
                                onClick={() => setParams({ nhom: g.slug }, { replace: true })}
                                className={`${LOP_CHIP(on)} shrink-0 whitespace-nowrap`}
                            >
                                {g.name}
                            </button>
                        );
                    })}
                </div>
            )}

            {hocTiep && <OHocTiep cd={hocTiep} to={hocTiep.locked ? `/chu-de/${hocTiep.slug}` : duongHocChuDe(toi, hocTiep.slug)} />}

            <DanhSachMuc key={nhom.slug} nhom={nhom} moDau={mucDau?.slug ?? null} />
        </>
    );
}

/** Ô "Học tiếp": tên tiếng Đức của chủ đề, thanh tiến độ, nút chạy; cả ô là một link tới phiên học. */
function OHocTiep({ cd, to }: { cd: ChuDeNho; to: string }) {
    const [ten, sau] = tachTen(cd.name, '—');
    const phanTram = cd.card_count > 0 ? Math.round((cd.learned_count / cd.card_count) * 100) : 0;
    return (
        <Link
            to={to}
            aria-label={t('chuDeL.hocTiepNhan', { ten, x: cd.learned_count, n: cd.card_count })}
            data-testid="o-hoc-tiep"
            className="mt-4 flex max-w-2xl items-center gap-4 rounded-lg bg-tim p-4 text-on-tim transition-colors duration-200 hover:bg-tim-strong"
        >
            <span className="min-w-0 flex-1">
                <span lang={sau ? 'de' : undefined} className="block text-title font-bold break-words">
                    {ten}
                </span>
                <span aria-hidden="true" className="mt-3 block h-1.5 overflow-hidden rounded-pill bg-on-tim/25">
                    <span className="block h-full rounded-pill bg-nhan" style={{ width: `${phanTram}%` }} />
                </span>
            </span>
            <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-full bg-nhan text-on-nhan">
                <Play size={20} fill="currentColor" className="ml-0.5" />
            </span>
        </Link>
    );
}

/** Danh sách chủ đề vừa của một nhóm; mỗi mục là một nút gập mở. Mặc định mở một mục; bấm mục khác thì mở thêm. */
function DanhSachMuc({ nhom, moDau }: { nhom: NhomChuDe; moDau: string | null }) {
    const [mo, setMo] = useState<Set<string>>(() => new Set(moDau ? [moDau] : []));
    const uid = useId();
    const bat = (slug: string) =>
        setMo((cu) => {
            const moi = new Set(cu);
            if (moi.has(slug)) moi.delete(slug);
            else moi.add(slug);
            return moi;
        });

    return (
        <ol className="mt-5 max-w-2xl border-t border-line">
            {nhom.parents.map((p, i) => {
                const [ten, sau] = tachTen(p.name, '·');
                const tong = p.topics.reduce((a, cd) => a + cd.card_count, 0);
                const daHoc = p.topics.reduce((a, cd) => a + Math.min(cd.learned_count, cd.card_count), 0);
                const dangMo = mo.has(p.slug);
                const vung = `${uid}-${i}`;
                return (
                    <li key={p.slug} className="border-b border-line">
                        <h2>
                            <button
                                type="button"
                                aria-expanded={dangMo}
                                aria-controls={vung}
                                onClick={() => bat(p.slug)}
                                title={sau ?? undefined}
                                className="group flex min-h-14 w-full items-center gap-3 py-2 text-left"
                            >
                                <span className="w-6 shrink-0 text-label text-ink-3 tabular-nums">{i + 1}</span>
                                <span className="min-w-0 flex-1 font-bold break-words group-hover:underline">{ten}</span>
                                <VongTienDo daHoc={daHoc} tong={tong} />
                                <ChevronRight size={20} aria-hidden="true" className={`shrink-0 text-ink-3 transition-transform duration-200 ${dangMo ? 'rotate-90' : ''}`} />
                            </button>
                        </h2>
                        <div id={vung} hidden={!dangMo}>
                            {dangMo && (
                                <div className="pb-2 pl-9">
                                    <ul>
                                        {p.topics.map((cd) => (
                                            <li key={cd.slug}>
                                                <DongChuDe cd={cd} dam={dangHocDo(cd)} />
                                            </li>
                                        ))}
                                    </ul>
                                    <TaiVeMay slugs={p.topics.map((cd) => cd.slug)} gon />
                                </div>
                            )}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}

function DongChuDe({ cd, dam }: { cd: ChuDeNho; dam: boolean }) {
    const [ten, sau] = tachTen(cd.name, '—');
    return (
        <Link to={`/chu-de/${cd.slug}`} title={sau ?? undefined} className="group flex min-h-12 items-center gap-3 py-1.5">
            <span lang={sau ? 'de' : undefined} className={`min-w-0 flex-1 break-words group-hover:underline ${dam ? 'font-bold' : ''}`}>
                {ten}
            </span>
            {cd.locked ? <DauKhoa /> : <VongTienDo daHoc={cd.learned_count} tong={cd.card_count} />}
        </Link>
    );
}
