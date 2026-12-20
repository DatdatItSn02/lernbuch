import { Check } from 'lucide-react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { DauKhoa } from './Goi';
import { BannerTrang, OAnh } from './OAnh';
import { TaiVeMay } from './TaiVeMay';
import { ThanhTienDoNho } from './ThanhTienDoNho';
import { LOP_HANG_TAB, LOP_TAB } from '../screens/luyenTap/chung';
import { biaChuDeVua, duongBia } from '../lib/bia';
import { duongHocChuDe } from '../lib/cheDoGanNhat';
import { tachTen, type CayChuDe, type ChuDeNho, type NhomChuDe } from '../lib/noiDung';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';

type MucChuDe = NhomChuDe['parents'][number];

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

/** Đợt 11: chủ đề vừa theo `?muc=` (kèm nhóm chứa nó); slug lạ thì null. */
export function timMuc(cay: CayChuDe, slug: string | null): { nhom: NhomChuDe; muc: MucChuDe } | null {
    if (!slug) return null;
    for (const nhom of cay.groups) {
        const muc = nhom.parents.find((p) => p.slug === slug);
        if (muc) return { nhom, muc };
    }
    return null;
}

const demMuc = (p: MucChuDe) => ({
    tong: p.topics.reduce((a, cd) => a + cd.card_count, 0),
    daHoc: p.topics.reduce((a, cd) => a + Math.min(cd.learned_count, cd.card_count), 0),
});

/**
 * Giao diện L, đợt 11: trang Chủ đề chỉ hiện một nhóm (A1..C2), chọn bằng hàng tab; nhóm nằm trên đường dẫn (?nhom=).
 * Dưới tab là ô "Học tiếp" rồi lưới ô ảnh, mỗi ô một chủ đề vừa (bìa chương). Bấm ô thì ?muc= mở màn của mục đó.
 */
export function CayChuDeView({ cay }: { cay: CayChuDe }) {
    const [params, setParams] = useSearchParams();
    const { pathname } = useLocation();
    const { toi } = useTaiKhoan();
    const mo = timMuc(cay, params.get('muc'));
    if (mo) return <ManMuc nhom={mo.nhom} muc={mo.muc} duong={pathname} />;

    const nhom = cay.groups.find((g) => g.slug === params.get('nhom')) ?? nhomMacDinh(cay.groups);
    if (!nhom) return null;
    const hocTiep = chuDeHocTiep(nhom);
    const mucTiep = hocTiep ? nhom.parents.find((p) => p.topics.some((cd) => cd.slug === hocTiep.slug)) : undefined;

    return (
        <>
            {cay.groups.length > 1 && (
                <div role="group" aria-label={t('chuDeL.nhom')} className={`-mx-5 px-5 md:mx-0 md:px-0 ${LOP_HANG_TAB}`}>
                    {cay.groups.map((g) => {
                        const on = g.slug === nhom.slug;
                        // Đợt 12: tab chỉ ghi phần trước " · " (tên dài thành title); tab đang chọn tự cuộn vào tầm nhìn
                        const [tenTab, sauTab] = tachTen(g.name, '·');
                        return (
                            <button
                                key={g.slug}
                                ref={on ? cuonVaoTam : undefined}
                                type="button"
                                aria-pressed={on}
                                title={sauTab ? g.name : undefined}
                                onClick={() => setParams({ nhom: g.slug }, { replace: true })}
                                className={LOP_TAB(on)}
                            >
                                {tenTab}
                            </button>
                        );
                    })}
                </div>
            )}

            {hocTiep && (
                <OHocTiep cd={hocTiep} bia={mucTiep ? biaChuDeVua(mucTiep.slug)?.ten : undefined} to={hocTiep.locked ? `/chu-de/${hocTiep.slug}` : duongHocChuDe(toi, hocTiep.slug)} />
            )}

            <ul className="mt-4 grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-3.5 lg:grid-cols-4">
                {nhom.parents.map((p, i) => {
                    const [ten, sau] = tachTen(p.name, '·');
                    const { tong, daHoc } = demMuc(p);
                    return (
                        <li key={p.slug}>
                            <OAnh
                                to={`${pathname}?nhom=${encodeURIComponent(nhom.slug)}&muc=${encodeURIComponent(p.slug)}`}
                                ten={ten}
                                title={sau ?? undefined}
                                lang={sau ? 'de' : undefined}
                                bia={biaChuDeVua(p.slug)}
                                tienDo={tong > 0 ? (daHoc / tong) * 100 : 0}
                                xong={tong > 0 && daHoc >= tong}
                                nhanDoc={t('chuDeL.oNhan', { ten, x: daHoc, n: tong })}
                                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                                uuTien={i < 6}
                            />
                        </li>
                    );
                })}
            </ul>
        </>
    );
}

/** Ô "Học tiếp": ảnh bìa của chương (nếu có), chữ nhỏ "Học tiếp", tên tiếng Đức, thanh tiến độ; cả ô là một link tới phiên học. */
function OHocTiep({ cd, to, bia }: { cd: ChuDeNho; to: string; bia?: string }) {
    const [ten, sau] = tachTen(cd.name, '—');
    const phanTram = cd.card_count > 0 ? Math.round((cd.learned_count / cd.card_count) * 100) : 0;
    return (
        <Link
            to={to}
            data-testid="o-hoc-tiep"
            className="mt-4 flex min-h-[92px] max-w-[520px] items-stretch overflow-hidden rounded-md bg-box text-on-box transition-colors duration-200 hover:bg-box/90"
        >
            {bia && <img src={duongBia(bia, 600)} alt="" className="w-28 shrink-0 object-cover" decoding="async" />}
            <span className="flex min-w-0 flex-1 flex-col justify-center px-4 py-3">
                <span className="text-label font-semibold opacity-80">{t('chuDe.hocTiep')}</span>
                <span lang={sau ? 'de' : undefined} className="mt-0.5 block font-display text-title font-bold break-words">
                    {ten}
                </span>
                {/* Tên cho trình đọc là chữ nhìn thấy cộng phần tiến độ (axe: label-content-name-mismatch) */}
                <span className="sr-only">{`, ${t('chuDeL.daHocSr', { x: cd.learned_count, n: cd.card_count })}`}</span>
                <span aria-hidden="true" className="mt-3 block h-[5px] overflow-hidden rounded-sm bg-on-box/25">
                    <span className="block h-full bg-nhan" style={{ width: `${phanTram}%` }} />
                </span>
            </span>
        </Link>
    );
}

/** Màn của một chủ đề vừa (?muc=): banner ảnh có nút về nhóm, danh sách chủ đề nhỏ, nút tải cả mục. */
function ManMuc({ nhom, muc, duong }: { nhom: NhomChuDe; muc: MucChuDe; duong: string }) {
    const [ten, sau] = tachTen(muc.name, '·');
    return (
        <>
            <BannerTrang
                bia={biaChuDeVua(muc.slug)}
                ten={ten}
                title={sau ?? undefined}
                lang={sau ? 'de' : undefined}
                ve={`${duong}?nhom=${encodeURIComponent(nhom.slug)}`}
                tenVe={nhom.name}
                cao="lon"
            />
            <ul className="mt-2 max-w-2xl">
                {muc.topics.map((cd) => (
                    <li key={cd.slug} className="border-b border-line">
                        <DongChuDe cd={cd} />
                    </li>
                ))}
            </ul>
            <div className="mt-1 max-w-2xl">
                <TaiVeMay slugs={muc.topics.map((cd) => cd.slug)} gon />
            </div>
        </>
    );
}

function DongChuDe({ cd }: { cd: ChuDeNho }) {
    const [ten, sau] = tachTen(cd.name, '—');
    const het = cd.card_count > 0 && cd.learned_count >= cd.card_count;
    return (
        <Link to={`/chu-de/${cd.slug}`} title={sau ?? undefined} className="group flex min-h-14 items-center gap-3 py-2">
            <span lang={sau ? 'de' : undefined} className={`min-w-0 flex-1 break-words group-hover:underline ${dangHocDo(cd) ? 'font-bold' : ''}`}>
                {ten}
            </span>
            {cd.locked ? (
                <DauKhoa />
            ) : het ? (
                <span role="img" aria-label={t('chuDeL.daHocHet')} data-thanh-nho="het" className="text-tim">
                    <Check size={20} strokeWidth={2.6} aria-hidden="true" />
                </span>
            ) : (
                <ThanhTienDoNho x={cd.learned_count} n={cd.card_count} nhan={t('chuDeL.vong', { x: cd.learned_count, n: cd.card_count })} />
            )}
        </Link>
    );
}

/** Tab đang chọn cuộn vào tầm nhìn khi gắn (hàng tab cuộn ngang trên điện thoại). */
function cuonVaoTam(el: HTMLElement | null) {
    el?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
}
