import { AudioLines, BookOpen, Check, Flag, Goal, Headphones, Layers, Menu, MessagesSquare, Mic, PencilLine, PenLine, Sparkles, Table2, X, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { ChuMd } from '../../../components/nguPhap/ChuMau';
import { useDongPhieu } from '../../../components/Phieu';
import { tenBuoc, type BuocHoc, type TrangHoc } from '../../../lib/hocBai';
import type { KieuMenu } from '../../../lib/menuBai';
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

/** Một dòng của danh sách bước; thu nhỏ thì kí hiệu trên, chữ nhỏ dưới. */
const lopDong = (cot: 'mo' | 'nho' | undefined, nhieu: boolean) =>
    cot === 'nho'
        ? 'flex min-h-13 flex-col items-center justify-center gap-1 px-1 py-1.5 text-center text-[0.75rem] leading-tight font-semibold transition-colors duration-200'
        : `flex ${!cot ? 'min-h-11' : nhieu ? 'min-h-8' : 'min-h-10'} items-center gap-3 text-label font-bold transition-colors duration-200`;

/**
 * Danh sách bước của bài (người dùng 29/12: "hạn chế link qua các phần khác"): đi tới, đi lui đều ở trong bài. Nằm sẵn bên trái trên máy tính
 * trong một phiếu trên điện thoại. Người dùng 30/12: chỉ kí hiệu và chữ, không ô màu; cột trái có ba kiểu như YouTube (mở, thu nhỏ, ẩn).
 */
export function CacBuocHoc({ ten, buoc, vi, xong, toiBuoc, trang, dangXem = [], cot, onChon }: Props & { /** Nằm ở cột trái máy tính; nho: chỉ kí hiệu với chữ nhỏ ở dưới. */ cot?: 'mo' | 'nho'; onChon?: () => void }) {
    // Cột trái máy tính: bài nhiều bước, nhiều điểm thì hàng thấp lại để cả danh sách nằm gọn trong màn
    const nho = cot === 'nho';
    const nhieu = buoc.length + (trang && trang.length > 1 ? trang.length : 0) > 9;
    return (
        <ol aria-label={t('hocBai.cacBuoc')} className="grid gap-1">
            {buoc.map((b, i) => {
                const nay = i === vi;
                const x = daXong(b, xong);
                const Hinh = HINH[b.kind] ?? BookOpen;
                return (
                    <li key={i}>
                        <Link
                            to={toiBuoc(i)}
                            onClick={onChon}
                            aria-current={nay ? 'step' : undefined}
                            className={`${lopDong(cot, nhieu)} ${nay ? 'text-pen' : 'text-ink-2 hover:text-ink'}`}
                        >
                            <span aria-hidden="true" className={`shrink-0 ${x ? (nay ? '' : 'text-success-ink') : ''}`}>
                                {x ? <Check size={20} strokeWidth={2.6} /> : <Hinh size={20} />}
                            </span>
                            <span className={nho ? 'line-clamp-2 max-w-full break-words' : 'min-w-0 flex-1 leading-tight'}>{b.loai === 'mo-dau' ? <span lang="de">{ten}</span> : tenCuaBuoc(b)}</span>
                            {x && <span className="sr-only">, {t('khoaHoc.daXong')}</span>}
                        </Link>
                        {!nho && nay && trang && trang.length > 1 && (
                            <ol className="mb-1.5 ml-8 grid gap-0.5">
                                {trang.map((p, k) => {
                                    const mo = dangXem.includes(k);
                                    return (
                                        <li key={k}>
                                            <Link
                                                to={toiBuoc(i, k)}
                                                replace
                                                onClick={onChon}
                                                aria-current={mo ? 'true' : undefined}
                                                className={`flex ${!cot ? 'min-h-11' : nhieu ? 'min-h-6.5' : 'min-h-8'} items-center py-0.5 text-label leading-tight font-semibold ${mo ? 'text-pen' : 'text-ink-2 hover:text-ink'}`}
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
                    className={`${lopDong(cot, nhieu)} ${vi === 'xong' ? 'text-pen' : 'text-ink-2 hover:text-ink'}`}
                >
                    <Flag size={20} aria-hidden="true" className="shrink-0" />
                    {t('hocBai.xongBai')}
                </Link>
            </li>
        </ol>
    );
}

const NUT_COT = 'grid size-11 shrink-0 place-items-center rounded-md bg-paper text-ink-2 transition-colors duration-200 hover:text-ink';

/**
 * Cột trái của trình học trên máy tính: nút menu, nút rời bài, tên bài, các bước. Nút menu đổi lần lượt mở, thu nhỏ, ẩn; máy nhớ kiểu đã
 * chọn (lib/menuBai.ts). Ẩn thì chỉ còn hai nút ở góc màn.
 */
export function CotBuoc({ chuong, kieu, onDoiKieu, ...con }: Props & { chuong: string; kieu: KieuMenu; onDoiKieu: () => void }) {
    const n = con.buoc.filter((b) => daXong(b, con.xong)).length;
    const nhan = t(kieu === 'mo' ? 'hocBai.menuNho' : kieu === 'nho' ? 'hocBai.menuAn' : 'hocBai.menuMo');
    // Cùng một nút ở cả ba kiểu, nên bấm nhiều lần bằng bàn phím không mất tiêu điểm
    return (
        <aside aria-label={t('hocBai.baiNay')} className={kieu === 'an' ? 'fixed top-2 left-2 z-20' : 'sticky top-0 flex h-dvh flex-col border-r border-line bg-paper'} data-cot-buoc={kieu}>
            <div className={`flex shrink-0 items-center gap-1 ${kieu === 'mo' ? 'px-2 pt-2' : kieu === 'nho' ? 'flex-col pt-2' : ''}`}>
                <button type="button" onClick={onDoiKieu} aria-label={nhan} title={nhan} className={NUT_COT}>
                    <Menu size={22} aria-hidden="true" />
                </button>
                <Link to={`/khoa-hoc/${chuong}`} aria-label={t('hocBai.thoat')} title={t('hocBai.thoat')} className={NUT_COT}>
                    <X size={22} aria-hidden="true" />
                </Link>
            </div>
            {kieu !== 'an' && (
                <div className={`min-h-0 flex-1 overflow-y-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${kieu === 'mo' ? 'px-5 pt-2' : 'px-0.5'}`}>
                    {kieu === 'mo' && (
                        <>
                            <p lang="de" className="leading-tight font-bold break-words">
                                {con.ten}
                            </p>
                            <div aria-hidden="true" className="mt-2.5 mb-2.5 h-1 overflow-hidden rounded-sm bg-line">
                                <span className="block h-full rounded-sm bg-nhan-strong transition-[width] duration-500" style={{ width: `${con.buoc.length > 0 ? (n / con.buoc.length) * 100 : 0}%` }} />
                            </div>
                        </>
                    )}
                    <CacBuocHoc {...con} cot={kieu} />
                </div>
            )}
        </aside>
    );
}

/** Danh sách bước trong phiếu trên điện thoại: chọn bước thì đóng phiếu. */
export function PhieuBuoc(p: Props) {
    const dong = useDongPhieu();
    return <CacBuocHoc {...p} onChon={dong} />;
}
