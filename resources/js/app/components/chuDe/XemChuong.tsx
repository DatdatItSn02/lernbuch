// Xem theo chương, mỗi lúc một chương (đợt 27g cho Chủ đề, đợt 27i dùng chung cho Nghe và Ngữ pháp; bản mẫu
// design/mau/dot-27/chu-de.html). Điện thoại vuốt dải ảnh bìa; chương đang xem nằm trên địa chỉ.
// Máy tính (làm lại 26/12, người dùng: "trang chủ đề ở giao diện pc xấu quá"): chương đang xem nằm trên một khung rộng, ảnh bìa lớn
// bên trái, tên và các phần bên phải; mọi chương là kệ ảnh ở dưới (KeChuong). Không còn cột danh sách có thanh cuộn riêng.
import { ChevronLeft, ChevronRight, ListChecks } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { xongMuc, type MucXem } from '../../lib/cayChuDe';
import { giamChuyenDong } from '../../lib/chang';
import { MAN_RONG, useKhopMan } from '../../lib/khopMan';
import { truyVan } from '../../lib/noiDung';
import { rung } from '../../lib/rung';
import { so, t } from '../../i18n';
import { KhungXuong, Xuong } from '../KhungXuong';
import { Phieu, useDongPhieu } from '../Phieu';
import { ThanhDoan } from '../ThanhDoan';
import { BiaLon } from './BiaLon';
import { DaiChuong } from './DaiChuong';
import { DanhSachChuong } from './DanhSachChuong';
import { KeChuong } from './KeChuong';

/** Ngừng đổi chương chừng này thì mới ghi lên địa chỉ (Safari giới hạn số lần đổi địa chỉ, mà vuốt nhanh thì qua nhiều chương). */
export const CHO_GHI_DUONG_MS = 250;

/** Khung xem trên máy tính: ảnh bìa bên trái, tên và các phần bên phải. Mục nhiều dòng (xếp hai cột) thì nhường chỗ cho cột phải. */
const KHUNG = 'min-[56rem]:mt-6 min-[56rem]:grid min-[56rem]:items-start min-[56rem]:gap-x-10';
const COT = { thuong: 'min-[56rem]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]', het: 'min-[56rem]:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]', mot: 'min-[56rem]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]', day: 'min-[56rem]:!mt-4 min-[56rem]:grid-cols-[9rem_minmax(0,1fr)] min-[56rem]:gap-x-6' };
const NUT_QUA = 'grid size-11 shrink-0 place-items-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-sunken hover:text-ink disabled:pointer-events-none disabled:opacity-30';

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
    /** Mục có rất nhiều dòng (28/12): trên máy tính ảnh thu nhỏ cạnh tên, các dòng xếp hết bề ngang trang để vừa một màn hình. */
    day?: (k: number) => boolean;
    /** Nội dung của mục đang chọn; tu là đường quay lại đúng mục này. */
    children: (k: number, tu: string) => ReactNode;
    /** Nút thêm ở cuối hàng dưới (tải về máy). */
    cuoi?: (k: number) => ReactNode;
};

export function XemChuong({ ds, viTri, laChuong, thamSo, dem, rong, day, children, cuoi }: Props) {
    const [, setParams] = useSearchParams();
    const { pathname, state } = useLocation();
    const [k, setK] = useState(viTri);
    const [doc, setDoc] = useState('');
    const [moDs, setMoDs] = useState(false);
    const nutDs = useRef<HTMLButtonElement>(null);
    // Máy tính: hai nút sang chương nằm hai đầu thanh đoạn dưới ảnh, nút tải nằm cạnh tên; điện thoại: cả ba ở hàng dưới cùng
    const manRong = useKhopMan(MAN_RONG);
    const khung = useRef<HTMLElement>(null);
    const tieuDe = useRef<HTMLHeadingElement>(null);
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
    const kin = manRong && (day?.(k) ?? false);
    const so_ = dem(muc);
    const doc_ = (m: MucXem) => dem(m).doc;
    const tenKe = t(laChuong ? 'chuDeL.tatCa' : 'chuDeL.tatCaMuc');

    /**
     * Chọn ở kệ (nằm dưới khung xem): đưa khung xem về tầm nhìn và đặt tiêu điểm vào tên chương, phím Tab kế tiếp tới các phần của nó.
     * Bấm ô của chương đang xem cũng vậy (người bấm muốn xem chương đó).
     */
    const chonOKe = (i: number) => {
        khung.current?.scrollIntoView?.({ block: 'start', behavior: giamChuyenDong() ? 'instant' : 'smooth' });
        if (i === k) return tieuDe.current?.focus({ preventScroll: true });
        tieuDeSau.current = true;
        chon(i);
    };
    const tieuDeSau = useRef(false);
    useEffect(() => {
        if (!tieuDeSau.current) return;
        tieuDeSau.current = false;
        tieuDe.current?.focus({ preventScroll: true });
    }, [k]);

    const truoc = (
        <button type="button" disabled={k === 0} onClick={() => chon(k - 1)} aria-label={t(laChuong ? 'chuDeL.truoc' : 'chuDeL.mucTruoc')} className={NUT_QUA}>
            <ChevronLeft size={22} aria-hidden="true" />
        </button>
    );
    const sau = (
        <button type="button" disabled={k === n - 1} onClick={() => chon(k + 1)} aria-label={t(laChuong ? 'chuDeL.sau' : 'chuDeL.mucSau')} className={NUT_QUA}>
            <ChevronRight size={22} aria-hidden="true" />
        </button>
    );

    const thanh = n > 1 && (
        <div className={`flex items-center gap-1.5 ${kin ? '' : 'mt-2 min-[56rem]:mt-2.5'}`}>
            {manRong && truoc}
            <ThanhDoan
                xong={ds.map(xongMuc)}
                chon={k}
                cao="h-[5px]"
                nhan={t(laChuong ? 'chuDeL.chuongTren' : 'chuDeL.mucTren', { i: so(k + 1), n: so(n) })}
                className="min-w-0 flex-1"
            />
            {manRong && sau}
        </div>
    );

    return (
        <>
            {/* Mở một dòng khi địa chỉ chưa kịp ghi chương vừa vuốt tới: ghi ngay, để nút lùi về đúng chương này */}
            <section
                ref={khung}
                className={`min-w-0 scroll-mt-44 ${KHUNG} ${kin ? COT.day : n === 1 ? COT.mot : het ? COT.het : COT.thuong}`}
                onClickCapture={(e) => (e.target as Element).closest('a') && ghiDuong()}
            >
                <div className={`min-w-0 ${kin ? '' : 'min-[56rem]:sticky min-[56rem]:top-24'}`}>
                    {n > 1 && <DaiChuong ds={ds} k={k} onChon={chon} />}
                    <div
                        key={`bia-${muc.ma}`}
                        className={`lb-doi relative aspect-video overflow-hidden rounded-lg shadow-sheet min-[56rem]:aspect-[16/10] ${n > 1 ? 'max-[56rem]:hidden' : 'max-[56rem]:mx-auto max-[56rem]:mt-3 max-[56rem]:w-[60vw]'}`}
                    >
                        <BiaLon b={muc.bia} nhan={muc.nhan} sizes="(min-width: 56rem) 30rem, 100vw" uuTien />
                        {muc.bia && n > 1 && !kin && (
                            <span
                                aria-hidden="true"
                                className={`absolute top-3.5 left-3.5 grid h-9 min-w-9 place-items-center rounded-[10px] px-2 font-display text-title font-extrabold tabular-nums shadow-[0_1px_5px_rgb(15_18_28/0.3)] max-[56rem]:hidden ${
                                    xongMuc(muc) ? 'bg-gp-meo-nen text-success-ink' : 'bg-paper text-ink'
                                }`}
                            >
                                {muc.nhan}
                            </span>
                        )}
                    </div>
                    {!kin && thanh}
                    <p aria-live="polite" className="sr-only">
                        {doc}
                    </p>
                </div>
                <div key={muc.ma} className={kin ? 'contents' : 'min-w-0'}>
                    <div className={`lb-doi mt-3.5 flex flex-wrap items-baseline justify-between gap-x-3 min-[56rem]:mt-0 min-[56rem]:items-center ${kin ? 'min-w-0 self-center' : ''}`}>
                        <h2
                            ref={tieuDe}
                            tabIndex={-1}
                            lang={muc.duc ? 'de' : undefined}
                            title={muc.phu ?? undefined}
                            className="min-w-0 flex-1 text-headline leading-tight font-bold break-words outline-none min-[56rem]:text-[calc(2rem*var(--type-scale))]"
                        >
                            {muc.ten}
                        </h2>
                        <span aria-hidden="true" className="shrink-0 text-label font-bold text-ink-2 tabular-nums">
                            {so_.chu}
                        </span>
                        <span className="sr-only">{so_.doc}</span>
                        {manRong && cuoi?.(k)}
                        {kin && <div className="-ml-2.5 w-full"><div className="max-w-sm">{thanh}</div></div>}
                    </div>
                    <div className={`lb-doi mt-3 [animation-delay:40ms] min-[56rem]:mt-4 ${kin ? 'col-span-2' : ''}`}>{children(k, tu)}</div>
                    {!manRong && (
                        <div className="lb-doi mt-2 flex flex-wrap items-center justify-end gap-1 [animation-delay:80ms]">
                            {n > 1 && (
                                <>
                                    <button
                                        ref={nutDs}
                                        type="button"
                                        aria-haspopup="dialog"
                                        onClick={() => setMoDs(true)}
                                        className="-ml-2 mr-auto inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-label font-bold transition-colors duration-200 hover:bg-sunken"
                                    >
                                        <ListChecks size={20} aria-hidden="true" />
                                        {tenKe}
                                    </button>
                                    {truoc}
                                    {sau}
                                </>
                            )}
                            {cuoi?.(k)}
                        </div>
                    )}
                </div>
            </section>
            {n > 1 && (
                <aside aria-label={tenKe} className="mt-10 hidden border-t border-line pt-8 min-[56rem]:block">
                    <p aria-hidden="true" className="mb-5 font-display text-title font-bold">
                        {tenKe}
                    </p>
                    <KeChuong ds={ds} k={k} onChon={chonOKe} doc={doc_} />
                </aside>
            )}
            {moDs && (
                <Phieu tieuDe={t(laChuong ? 'chuDeL.tatCa' : 'chuDeL.tatCaMuc')} onDong={() => setMoDs(false)} nut={nutDs}>
                    <TrongPhieu ds={ds} k={k} onChon={chon} doc={doc_} />
                </Phieu>
            )}
        </>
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
            <div className={`${KHUNG} ${COT.thuong}`}>
                <div>
                    <Xuong className="mx-auto mt-3.5 aspect-video w-[60vw] max-w-[23rem] rounded-[16px] min-[56rem]:mx-0 min-[56rem]:mt-0 min-[56rem]:aspect-[16/10] min-[56rem]:w-full min-[56rem]:max-w-none min-[56rem]:rounded-lg" />
                    <Xuong className="mt-4 h-1.5" />
                </div>
                <div>
                    <Xuong className="mt-4 h-8 w-48 min-[56rem]:mt-1 min-[56rem]:h-9 min-[56rem]:w-64" />
                    {[0, 1, 2].map((i) => (
                        <Xuong key={i} className={`h-[3.875rem] ${i === 0 ? 'mt-2 min-[56rem]:mt-5' : 'mt-2'}`} />
                    ))}
                </div>
            </div>
        </KhungXuong>
    );
}
