// Xem theo chương, mỗi lúc một chương (đợt 27g cho Chủ đề, đợt 27i dùng chung cho Nghe và Ngữ pháp; bản mẫu
// design/mau/dot-27/chu-de.html). Điện thoại vuốt dải ảnh bìa, máy tính có danh sách chương ở cột trái; chương đang xem nằm trên địa chỉ.
import { ChevronLeft, ChevronRight, ListChecks } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { xongMuc, type MucXem } from '../../lib/cayChuDe';
import { truyVan } from '../../lib/noiDung';
import { rung } from '../../lib/rung';
import { so, t } from '../../i18n';
import { KhungXuong, Xuong } from '../KhungXuong';
import { Phieu, useDongPhieu } from '../Phieu';
import { ThanhDoan } from '../ThanhDoan';
import { BiaLon } from './BiaLon';
import { DaiChuong } from './DaiChuong';
import { DanhSachChuong } from './DanhSachChuong';

/** Ngừng đổi chương chừng này thì mới ghi lên địa chỉ (Safari giới hạn số lần đổi địa chỉ, mà vuốt nhanh thì qua nhiều chương). */
export const CHO_GHI_DUONG_MS = 250;

const HAI_COT = 'min-[56rem]:mt-4.5 min-[56rem]:grid min-[56rem]:grid-cols-[22.5rem_minmax(0,1fr)] min-[56rem]:items-start min-[56rem]:gap-9';
const NUT_QUA = 'grid size-11 shrink-0 place-items-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-sunken hover:text-ink disabled:pointer-events-none disabled:opacity-30 min-[56rem]:hidden';

type Props = {
    ds: MucXem[];
    /** Mục theo địa chỉ, không có thì mục mở sẵn. */
    viTri: number;
    /** Chương của lộ trình hay mục gom theo chủ đề: chữ trên các nút. */
    laChuong: boolean;
    /** Tham số trên địa chỉ của một mục. */
    thamSo: (ma: string) => Record<string, string>;
    /** Số cạnh tên ("28/126 từ") và câu cho trình đọc màn hình. */
    dem: (m: MucXem) => { chu: string; doc: string };
    /** Mục có nhiều dòng: trên máy tính dùng hết bề ngang cột phải. */
    rong?: (k: number) => boolean;
    /** Nội dung của mục đang chọn; tu là đường quay lại đúng mục này. */
    children: (k: number, tu: string) => ReactNode;
    /** Nút thêm ở cuối hàng dưới (tải về máy). */
    cuoi?: (k: number) => ReactNode;
};

export function XemChuong({ ds, viTri, laChuong, thamSo, dem, rong, children, cuoi }: Props) {
    const [, setParams] = useSearchParams();
    const { pathname, state } = useLocation();
    const [k, setK] = useState(viTri);
    const [doc, setDoc] = useState('');
    const [moDs, setMoDs] = useState(false);
    const nutDs = useRef<HTMLButtonElement>(null);
    // Địa chỉ đổi từ ngoài (nút lùi, bấm lại mục trên thanh menu) thì theo địa chỉ; do chính trang này ghi thì thôi
    const [duong, setDuong] = useState({ viTri, ghi: viTri });
    if (duong.viTri !== viTri) {
        setDuong({ viTri, ghi: viTri });
        if (duong.ghi !== viTri) setK(viTri);
    }
    const n = ds.length;
    const muc = ds[k] ?? ds[0];
    const tu = pathname + truyVan(thamSo(muc.ma));

    const ghiDuong = () => {
        if (k === viTri) return;
        setDuong((cu) => ({ ...cu, ghi: k }));
        setParams(thamSo(muc.ma), { replace: true, state });
    };
    const ghi = useRef(ghiDuong);
    useEffect(() => {
        ghi.current = ghiDuong;
    });
    useEffect(() => {
        const hen = setTimeout(() => ghi.current(), CHO_GHI_DUONG_MS);
        return () => clearTimeout(hen);
    }, [k]);

    const chon = (i: number) => {
        if (i === k || i < 0 || i >= n) return;
        rung('cham');
        setK(i);
        setDoc(ds[i].ten);
    };

    const het = rong?.(k) ?? false;
    const so_ = dem(muc);
    const doc_ = (m: MucXem) => dem(m).doc;

    return (
        <div className={HAI_COT}>
            {n > 1 && (
                <aside
                    aria-label={t(laChuong ? 'chuDeL.tatCa' : 'chuDeL.tatCaMuc')}
                    data-cuon
                    className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-lg border border-line bg-sheet p-2 shadow-sheet min-[56rem]:block"
                >
                    <DanhSachChuong ds={ds} k={k} onChon={chon} doc={doc_} />
                </aside>
            )}
            {/* Mở một dòng khi địa chỉ chưa kịp ghi chương vừa vuốt tới: ghi ngay, để nút lùi về đúng chương này */}
            <section className={`min-w-0 ${n > 1 ? '' : 'min-[56rem]:col-span-2'}`} onClickCapture={(e) => (e.target as Element).closest('a') && ghiDuong()}>
                {n > 1 && <DaiChuong ds={ds} k={k} onChon={chon} />}
                <div
                    key={`bia-${muc.ma}`}
                    className={`lb-doi relative aspect-video overflow-hidden rounded-lg shadow-sheet min-[56rem]:aspect-[11/5] min-[56rem]:max-w-[35rem] ${n > 1 ? 'max-[56rem]:hidden' : 'max-[56rem]:mx-auto max-[56rem]:mt-3 max-[56rem]:w-[60vw]'}`}
                >
                    <BiaLon b={muc.bia} nhan={muc.nhan} sizes="(min-width: 56rem) 35rem, 100vw" uuTien />
                </div>
                {n > 1 && (
                    <ThanhDoan
                        xong={ds.map(xongMuc)}
                        chon={k}
                        cao="h-[5px]"
                        nhan={t(laChuong ? 'chuDeL.chuongTren' : 'chuDeL.mucTren', { i: so(k + 1), n: so(n) })}
                        className="mt-2 min-[56rem]:mt-4 min-[56rem]:max-w-[35rem]"
                    />
                )}
                <p aria-live="polite" className="sr-only">
                    {doc}
                </p>
                <div key={muc.ma} className={het ? '' : 'min-[56rem]:max-w-[35rem]'}>
                    <div className="lb-doi mt-3.5 flex items-baseline justify-between gap-3">
                        <h2 lang={muc.duc ? 'de' : undefined} title={muc.phu ?? undefined} className="min-w-0 text-headline leading-tight font-bold break-words min-[56rem]:text-[calc(2rem*var(--type-scale))]">
                            {muc.ten}
                        </h2>
                        <span aria-hidden="true" className="shrink-0 text-label font-bold text-ink-2 tabular-nums">
                            {so_.chu}
                        </span>
                        <span className="sr-only">{so_.doc}</span>
                    </div>
                    <div className="lb-doi mt-3 [animation-delay:40ms]">{children(k, tu)}</div>
                    <div className="lb-doi mt-2 flex flex-wrap items-center justify-end gap-1 [animation-delay:80ms]">
                        {n > 1 && (
                            <>
                                <button
                                    ref={nutDs}
                                    type="button"
                                    aria-haspopup="dialog"
                                    onClick={() => setMoDs(true)}
                                    className="-ml-2 mr-auto inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-label font-bold transition-colors duration-200 hover:bg-sunken min-[56rem]:hidden"
                                >
                                    <ListChecks size={20} aria-hidden="true" />
                                    {t(laChuong ? 'chuDeL.tatCa' : 'chuDeL.tatCaMuc')}
                                </button>
                                <button type="button" disabled={k === 0} onClick={() => chon(k - 1)} aria-label={t(laChuong ? 'chuDeL.truoc' : 'chuDeL.mucTruoc')} className={NUT_QUA}>
                                    <ChevronLeft size={22} aria-hidden="true" />
                                </button>
                                <button type="button" disabled={k === n - 1} onClick={() => chon(k + 1)} aria-label={t(laChuong ? 'chuDeL.sau' : 'chuDeL.mucSau')} className={NUT_QUA}>
                                    <ChevronRight size={22} aria-hidden="true" />
                                </button>
                            </>
                        )}
                        {cuoi?.(k)}
                    </div>
                </div>
            </section>
            {moDs && (
                <Phieu tieuDe={t(laChuong ? 'chuDeL.tatCa' : 'chuDeL.tatCaMuc')} onDong={() => setMoDs(false)} nut={nutDs}>
                    <TrongPhieu ds={ds} k={k} onChon={chon} doc={doc_} />
                </Phieu>
            )}
        </div>
    );
}

function TrongPhieu({ onChon, ...con }: { ds: MucXem[]; k: number; onChon: (k: number) => void; doc: (m: MucXem) => string }) {
    const dong = useDongPhieu();
    return (
        <div className="-mx-3">
            <DanhSachChuong
                {...con}
                onChon={(i) => {
                    onChon(i);
                    dong();
                }}
            />
        </div>
    );
}

/** Khung chờ đúng hình của phần xem theo chương. */
export function XuongXemChuong() {
    return (
        <KhungXuong>
            <div className={HAI_COT}>
                <div className="hidden min-[56rem]:block">
                    <Xuong className="h-[30rem] rounded-lg" />
                </div>
                <div>
                    <Xuong className="mx-auto mt-3.5 aspect-video w-[60vw] max-w-[23rem] rounded-[16px] min-[56rem]:mx-0 min-[56rem]:mt-0 min-[56rem]:aspect-[11/5] min-[56rem]:w-full min-[56rem]:max-w-[35rem]" />
                    <Xuong className="mt-4 h-1.5 max-w-[35rem]" />
                    <Xuong className="mt-4 h-8 w-48" />
                    {[0, 1, 2].map((i) => (
                        <Xuong key={i} className="mt-2 h-[3.875rem] max-w-[35rem]" />
                    ))}
                </div>
            </div>
        </KhungXuong>
    );
}
