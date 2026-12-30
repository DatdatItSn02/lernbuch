import { AudioLines, BookOpen, Check, Flag, Goal, Headphones, Layers, MessagesSquare, Mic, PencilLine, PenLine, Sparkles, Table2, X, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { BiaLon } from '../../../components/chuDe/BiaLon';
import { ChuMd } from '../../../components/nguPhap/ChuMau';
import { useDongPhieu } from '../../../components/Phieu';
import { biaChuong } from '../../../lib/bia';
import { soChuong } from '../../../lib/khoaHoc';
import { tenBuoc, type BuocHoc, type TrangHoc } from '../../../lib/hocBai';
import { tiengCua } from '../../../lib/soanMd';
import { so, t } from '../../../i18n';

const HINH: Record<string, LucideIcon> = {
    'mo-dau': Sparkles,
    goals: Goal,
    vocab: Layers,
    dialog: MessagesSquare,
    grammar: Table2,
    exercises: PencilLine,
    text: BookOpen,
    reading: BookOpen,
    listening: Headphones,
    script: AudioLines,
    writing: PenLine,
    speaking: Mic,
};

type Props = {
    /** Tên bài (tiếng Đức), cũng là tên của bước mở đầu. */
    ten: string;
    buoc: BuocHoc[];
    /** Bước đang mở; "xong": màn Xong bài. */
    vi: number | 'xong';
    xong: ReadonlySet<string>;
    toiBuoc: (i: number | 'xong', trang?: number) => string;
    /** Các điểm của bước đang mở (ngữ pháp, phát âm, Landeskunde): mỗi điểm một dòng nhỏ dưới tên bước. */
    trang?: TrangHoc[];
    /** Các điểm đang hiện trên màn. */
    dangXem?: number[];
};

const daXong = (b: BuocHoc, xong: ReadonlySet<string>) => !!b.khoi && xong.has(b.khoi.code);
const tenCuaBuoc = (b: BuocHoc) =>
    b.trongNhom[1] > 1 ? t('hocBai.tenDem', { ten: tenBuoc(b.kind), i: so(b.trongNhom[0]), m: so(b.trongNhom[1]) }) : tenBuoc(b.kind);

/**
 * Danh sách bước của bài (người dùng 29/12: "hạn chế link qua các phần khác"): đi tới, đi lui đều ở trong bài. Nằm sẵn bên trái trên máy tính
 * (nền tối), trong một phiếu trên điện thoại (nền sáng).
 */
export function CacBuocHoc({ ten, buoc, vi, xong, toiBuoc, trang, dangXem = [], toi = false, onChon }: Props & { toi?: boolean; onChon?: () => void }) {
    // Cột trái máy tính: bài nhiều bước, nhiều điểm thì hàng thấp lại để cả danh sách nằm gọn trong màn
    const nhieu = buoc.length + (trang && trang.length > 1 ? trang.length : 0) > 9;
    return (
        <ol aria-label={t('hocBai.cacBuoc')} className="grid gap-1">
            {buoc.map((b, i) => {
                const nay = i === vi;
                const x = daXong(b, xong);
                const Hinh = HINH[b.kind] ?? BookOpen;
                const o = x ? 'bg-gp-meo-nen text-success-ink' : nay ? 'bg-nhan text-on-nhan' : toi ? 'bg-on-box/10 text-on-box' : 'bg-sunken text-ink';
                return (
                    <li key={i}>
                        <Link
                            to={toiBuoc(i)}
                            onClick={onChon}
                            aria-current={nay ? 'step' : undefined}
                            className={`lb-hang flex ${!toi ? 'min-h-11' : nhieu ? 'min-h-8' : 'min-h-9.5'} items-center gap-2.5 rounded-md px-2 text-label font-bold transition-colors duration-200 ${
                                toi ? (nay ? 'bg-on-box/10 text-on-box' : 'text-on-box-2 hover:bg-on-box/6 hover:text-on-box') : nay ? 'bg-tim-tint' : 'hover:bg-sunken'
                            }`}
                        >
                            <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-sm ${o}`}>
                                {x ? <Check size={16} strokeWidth={3} /> : <Hinh size={16} />}
                            </span>
                            <span className="min-w-0 flex-1 leading-tight">{b.loai === 'mo-dau' ? <span lang="de">{ten}</span> : tenCuaBuoc(b)}</span>
                            {x && <span className="sr-only">, {t('khoaHoc.daXong')}</span>}
                        </Link>
                        {nay && trang && trang.length > 1 && (
                            <ol className={`mt-1 mb-1.5 ml-6 grid gap-0.5 border-l-2 pl-3 ${toi ? 'border-on-box/15' : 'border-line'}`}>
                                {trang.map((p, k) => {
                                    const mo = dangXem.includes(k);
                                    return (
                                        <li key={k}>
                                            <Link
                                                to={toiBuoc(i, k)}
                                                replace
                                                onClick={onChon}
                                                aria-current={mo ? 'true' : undefined}
                                                className={`flex ${!toi ? 'min-h-11' : nhieu ? 'min-h-6.5' : 'min-h-8'} items-center gap-2 rounded-sm px-2 py-0.5 text-label leading-tight font-semibold ${
                                                    mo ? (toi ? 'text-nhan' : 'text-ink') : toi ? 'text-on-box-2 hover:text-on-box' : 'text-ink-2 hover:text-ink'
                                                }`}
                                            >
                                                <span lang={p.ten ? tiengCua(p.ten) : undefined} className="min-w-0">
                                                    {p.ten ? <ChuMd chu={p.ten} /> : t('hocBai.moDau')}
                                                </span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </li>
                );
            })}
            {/* Bộ bài tập chưa làm mở thẳng câu đầu, nên đường bỏ qua để kết thúc bài nằm ở đây */}
            <li>
                <Link
                    to={toiBuoc('xong')}
                    onClick={onChon}
                    aria-current={vi === 'xong' ? 'step' : undefined}
                    className={`lb-hang flex ${!toi ? 'min-h-11' : nhieu ? 'min-h-8' : 'min-h-9.5'} items-center gap-2.5 rounded-md px-2 text-label font-bold transition-colors duration-200 ${toi ? (vi === 'xong' ? 'bg-on-box/10 text-on-box' : 'text-on-box-2 hover:bg-on-box/6 hover:text-on-box') : vi === 'xong' ? 'bg-tim-tint' : 'hover:bg-sunken'}`}
                >
                    <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-sm ${vi === 'xong' ? 'bg-nhan text-on-nhan' : toi ? 'bg-on-box/10 text-on-box' : 'bg-sunken text-ink'}`}>
                        <Flag size={16} />
                    </span>
                    {t('hocBai.xongBai')}
                </Link>
            </li>
        </ol>
    );
}

/** Cột trái của trình học trên máy tính: ảnh chương, nút rời bài, tên bài, các bước. */
export function CotBuoc({ chuong, ...con }: Props & { chuong: string }) {
    const n = con.buoc.filter((b) => daXong(b, con.xong)).length;
    return (
        <aside aria-label={t('hocBai.baiNay')} className="sticky top-0 flex h-dvh flex-col overflow-hidden bg-box text-on-box" data-cot-buoc>
            <div className="relative h-[min(7rem,12dvh)] shrink-0">
                <BiaLon b={biaChuong(chuong)} nhan={so(soChuong(chuong))} sizes="16rem" uuTien />
                <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_45%,var(--color-box))]" />
                <Link
                    to={`/khoa-hoc/${chuong}`}
                    aria-label={t('hocBai.thoat')}
                    className="absolute top-3.5 left-3.5 grid size-11 place-items-center rounded-md bg-[color-mix(in_oklch,var(--color-box)_80%,transparent)] text-on-box transition-colors duration-200 hover:bg-box"
                >
                    <X size={22} aria-hidden="true" />
                </Link>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <p lang="de" className="px-2 font-display text-title leading-tight font-extrabold break-words">
                    {con.ten}
                </p>
                <div aria-hidden="true" className="mx-2 mt-2.5 mb-3 h-1.5 overflow-hidden rounded-sm bg-on-box/15">
                    <span className="block h-full rounded-sm bg-nhan transition-[width] duration-500" style={{ width: `${con.buoc.length > 0 ? (n / con.buoc.length) * 100 : 0}%` }} />
                </div>
                <CacBuocHoc {...con} toi />
            </div>
        </aside>
    );
}

/** Danh sách bước trong phiếu trên điện thoại: chọn bước thì đóng phiếu. */
export function PhieuBuoc(p: Props) {
    const dong = useDongPhieu();
    return <CacBuocHoc {...p} onChon={dong} />;
}
