// Trang danh sách của một kỹ năng (đợt 27i): Đọc, Viết, Nói. Mở sẵn trình độ đang học, trên cùng là bài nên làm lúc này với nút chính
// của trang, dưới là mọi bài của trình độ đó.
import { ArrowRight } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cacCapCo, soCuaCap, useCapXem, type DangHoc } from '../../lib/capXem';
import { useDuongNay } from '../../lib/duongVe';
import type { KetQuaApi } from '../../lib/useApi';
import { so, t } from '../../i18n';
import { DongMuc } from '../chuDe/DongMuc';
import { KhungXuong, Xuong } from '../KhungXuong';
import { LoiTai } from '../TaiNoiDung';
import { ChonCapXem } from './ChonCapXem';
import { DauThuVien } from './DauThuVien';
import { KhoiTiep, ThanhTienDo } from './KhoiTiep';

/** Nhiều bài hơn chừng này thì dòng thấp lại, và có hai cột từ máy tính bảng. */
const NHIEU = 6;
/** Lề của trang, như trang Chủ đề: nền trang trống, nội dung nằm trong các khối. */
export const KHUNG_THU_VIEN = 'px-5 pt-2 pb-8 md:px-8 md:pt-0';
/** Hai cột từ máy tính: khối đầu bên trái, danh sách bên phải. */
export const HAI_COT = 'mt-2.5 grid gap-5 min-[56rem]:mt-4.5 min-[56rem]:grid-cols-[22.5rem_minmax(0,1fr)] min-[56rem]:items-start min-[56rem]:gap-9';
export const COT_TRAI = 'grid gap-3 min-[56rem]:sticky min-[56rem]:top-20';

/** Một bài trong danh sách. */
export type BaiThuVien = {
    id: number | string;
    ten: string;
    /** Tiếng của tên, mặc định là tiếng Đức. */
    lang?: string;
    to: string;
    level: string | null;
    /** Hình trong ô đầu dòng thay cho số thứ tự. */
    hinh?: ReactNode;
    /** 0 đến 1: có thì dòng có thanh tiến độ. */
    tienDo?: number;
    /** Tên nhóm (chứng chỉ của bộ đề): một nhóm thì là tiêu đề danh sách, nhiều nhóm thì chia theo nhóm. */
    nhom?: string;
    khoa: boolean;
    xong: boolean;
    /** Kết quả hiện cuối dòng ("16/20"). */
    ketQua?: string | null;
    /** Điểm theo tỉ lệ 0 đến 1; dưới 0,6 thì không có dấu tích xanh (ô kết quả của kiểu riêng). */
    tiLe?: number | null;
    /** Kết quả thành lời, cho trình đọc màn hình. */
    docKetQua?: string | null;
    /** Cấp, độ dài…: hiện khi rê chuột, và cho trình đọc màn hình. */
    phu: string;
};

/** Vẽ một bài theo kiểu riêng của kỹ năng (27/12): trả về phần trong <li>. doc: phần đọc thêm sau tên. */
export type VeBai = (b: BaiThuVien, o: { stt: number; tiep: boolean; doc?: string; tu: string }) => ReactNode;

/** Kiểu riêng của một kỹ năng: khối đầu chiếm cả bề ngang, danh sách nằm dưới; không đưa thì là khuôn chung hai cột. */
export type KieuRieng = { khoiDau: (p: { ds: BaiThuVien[]; i: number; hetBai: ReactNode; tu: string }) => ReactNode; ve: VeBai; luoi: string };

type Props = {
    ten: string;
    /** Tiêu đề của danh sách; mặc định "Tất cả bài". */
    tenDs?: string;
    ve?: string;
    tenVe?: string;
    /** Ảnh của kỹ năng (lib/bia.ts). */
    anh: string;
    tai: Pick<KetQuaApi<{ data: unknown[]; meta?: { current?: DangHoc | null } }>, 'duLieu' | 'loi' | 'taiLai'>;
    ds: BaiThuVien[];
    /** Chữ của nút chính. */
    nut: string;
    /** Câu báo khi chưa có bài nào, khi mất mạng, khi bộ lọc không còn bài nào. */
    trong: string;
    canMang: string;
    khongKhop?: string;
    /** Nút hay ô thêm dưới khối đầu. */
    them?: ReactNode;
    /** Hàng ô lọc trên danh sách, tính theo các bài của cấp đang xem (cấp không có gì để lọc thì trả null); hop: bài có khớp không. */
    loc?: (ds: BaiThuVien[]) => ReactNode;
    hop?: (id: BaiThuVien['id']) => boolean;
    rieng?: KieuRieng;
    /** Khung chờ đúng hình của kiểu riêng. */
    xuong?: ReactNode;
};

export function TrangThuVien({ ten, tenDs, ve, tenVe, anh, tai, ds, nut, trong, canMang, khongKhop, them, loc, hop, rieng, xuong }: Props) {
    const { duLieu, loi, taiLai } = tai;
    const dangHoc = duLieu?.meta?.current;
    const cacCap = cacCapCo(ds);
    const [cap, datCap] = useCapXem(cacCap, dangHoc);
    const cuaCap = ds.filter((b) => cap === '' || b.level === cap);

    return (
        <div className={KHUNG_THU_VIEN}>
            <DauThuVien ten={ten} ve={ve} tenVe={tenVe}>
                {cacCap.length > 1 && <ChonCapXem cac={cacCap} cap={cap} onChon={datCap} dangHoc={dangHoc?.level} dem={(c) => t('thuVien.soBai', { n: ds.filter((b) => b.level === c).length })} />}
            </DauThuVien>
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{canMang}</p>}
                    </LoiTai>
                ) : (
                    (xuong ?? <XuongThuVien />)
                )
            ) : ds.length === 0 ? (
                <p className="mt-6 text-ink-2">{trong}</p>
            ) : (
                <ThanThuVien ten={ten} tenDs={tenDs} anh={anh} ds={cuaCap} nut={nut} cap={cap} cacCap={cacCap} onSangCap={datCap} them={them} loc={loc} hop={hop} khongKhop={khongKhop ?? trong} rieng={rieng} />
            )}
        </div>
    );
}

type PropsThan = Pick<Props, 'ten' | 'tenDs' | 'anh' | 'ds' | 'nut' | 'them' | 'loc' | 'hop' | 'rieng'> & { cap: string; cacCap: string[]; onSangCap: (cap: string) => void; khongKhop: string };

/** Thân trang: khối đầu và các nút ở cột trái, danh sách ở cột phải (điện thoại: từ trên xuống). ds: bài của cấp đang xem. */
export function ThanThuVien({ ten, tenDs, anh, ds, nut, cap, cacCap, onSangCap, them, loc, hop, khongKhop, rieng }: PropsThan) {
    const tu = useDuongNay();
    if (rieng) {
        return (
            <>
                {rieng.khoiDau({ ds, i: baiTiep(ds), hetBai: <HetBai ds={ds} cap={cap} cacCap={cacCap} onSangCap={onSangCap} />, tu })}
                {them}
                <DanhSach ten={ten} tenDs={tenDs} ds={ds} theoCap={cap === '' && cacCap.length > 1} loc={loc} hop={hop} khongKhop={khongKhop} rieng={rieng} />
            </>
        );
    }
    return (
        <div className={HAI_COT}>
            <div className={COT_TRAI}>
                <KhoiDau anh={anh} ds={ds} nut={nut} cap={cap} cacCap={cacCap} onSangCap={onSangCap} />
                {them}
            </div>
            <DanhSach ten={ten} tenDs={tenDs} ds={ds} theoCap={cap === '' && cacCap.length > 1} loc={loc} hop={hop} khongKhop={khongKhop} />
        </div>
    );
}

/** Bài nên làm lúc này: bài đầu tiên chưa làm và mở được; -1 là không còn. */
export const baiTiep = (ds: BaiThuVien[]) => ds.findIndex((b) => !b.xong && !b.khoa);

type PropsKhoiDau = {
    anh: string;
    ds: BaiThuVien[];
    nut: string;
    cap: string;
    cacCap: string[];
    onSangCap: (cap: string) => void;
    /** Vị trí của bài nên làm lúc này khi trang tự chọn (đề đang làm dở trước đề chưa làm); -1 là không còn. */
    tiep?: number;
    /** Câu đọc của thanh tiến độ khi không gọi là "bài". */
    nhanTienDo?: (x: string, n: string) => string;
};

/** Khối đầu: bài đầu tiên chưa làm và mở được; hết bài thì mời sang cấp kế, hay báo phần còn lại thuộc Premium. */
export function KhoiDau({ anh, ds, nut, cap, cacCap, onSangCap, tiep: i = baiTiep(ds), nhanTienDo }: PropsKhoiDau) {
    // Bài mang theo đường của trang này (kèm ?cap=): nút quay lại của bài về đúng trình độ đang xem
    const tu = useDuongNay();
    const xong = ds.map((b) => b.xong);
    return (
        <KhoiTiep
            anh={anh}
            xong={xong}
            tiep={i >= 0 ? { i, ten: ds[i].ten, lang: ds[i].lang ?? 'de', to: ds[i].to, nut, state: { tu } } : null}
            nhanTienDo={(nhanTienDo ?? ((x, n) => t('thuVien.tienDo', { x, n })))(so(xong.filter(Boolean).length), so(ds.length))}
        >
            <HetBai ds={ds} cap={cap} cacCap={cacCap} onSangCap={onSangCap} />
        </KhoiTiep>
    );
}

/** Không còn bài nào làm được ở đây: mời sang cấp kế, hay báo phần còn lại thuộc Premium. */
export function HetBai({ ds, cap, cacCap, onSangCap }: Pick<PropsKhoiDau, 'ds' | 'cap' | 'cacCap' | 'onSangCap'>) {
    const capKe = cap ? cacCap.find((c) => soCuaCap(c) > soCuaCap(cap)) : undefined;
    const conKhoa = ds.some((b) => b.khoa && !b.xong);
    const lopNut = 'mt-3.5 flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-nhan px-4 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong';
    return (
        <>
            <p className="mt-3.5 font-display text-title leading-tight font-bold">{conKhoa ? t('thuVien.conKhoa') : cap ? t('thuVien.hetCap', { cap }) : t('thuVien.hetBai')}</p>
            {conKhoa ? (
                <Link to="/goi" className={lopNut}>
                    {t('goi.xemGoi')}
                </Link>
            ) : (
                capKe && (
                    <button type="button" onClick={() => onSangCap(capKe)} className={lopNut}>
                        {t('thuVien.sangCap', { cap: capKe })}
                        <ArrowRight size={20} aria-hidden="true" />
                    </button>
                )
            )}
        </>
    );
}

/** Phần đọc thêm sau tên bài cho trình đọc màn hình. */
const docCua = (b: BaiThuVien) => [b.phu, b.docKetQua, b.khoa ? t('goi.khoa') : null].filter(Boolean).join(', ') || undefined;

function DanhSach({ ten, tenDs, ds, theoCap, loc, hop, khongKhop, rieng }: { ten: string; tenDs?: string; ds: BaiThuVien[]; theoCap: boolean; loc?: Props['loc']; hop?: Props['hop']; khongKhop: string; rieng?: KieuRieng }) {
    const id = useId();
    const tu = useDuongNay();
    const daLam = ds.filter((b) => b.xong).length;
    const hangLoc = loc?.(ds);
    // Số thứ tự tính trong cả danh sách, lọc rồi vẫn giữ số cũ. Không có hàng lọc thì không lọc gì, kể cả khi cấp trước đang lọc
    const coSo = ds.map((b, i) => ({ b, stt: i + 1 })).filter(({ b }) => !hangLoc || !hop || hop(b.id));
    const nhieu = ds.length > NHIEU;
    const tiep = baiTiep(ds);
    const cacNhom = [...new Set(ds.map((b) => b.nhom ?? null))];
    const chia = theoCap || cacNhom.length > 1;
    const nhom = (theoCap
        ? [...cacCapCo(ds), null].map((cap) => ({ ten: cap, ds: coSo.filter(({ b }) => b.level === cap) }))
        : cacNhom.map((ten) => ({ ten, ds: coSo.filter(({ b }) => (b.nhom ?? null) === ten) }))
    ).filter((x) => x.ds.length > 0);
    return (
        <section aria-label={ten} className={`min-w-0 ${rieng ? 'mt-7 min-[56rem]:mt-9' : ''}`}>
            <div className={`flex min-h-8 justify-between gap-3 ${rieng ? 'items-center' : 'items-baseline'}`}>
                <h2 className="text-title leading-tight font-bold">{(!chia && cacNhom[0]) || (tenDs ?? t('thuVien.tatCa'))}</h2>
                {rieng && (
                    <div className="ml-1 max-w-72 min-w-0 flex-1">
                        <ThanhTienDo xong={ds.map((b) => b.xong)} chon={tiep >= 0 ? tiep : undefined} nhan={t('thuVien.tienDo', { x: so(daLam), n: so(ds.length) })} />
                    </div>
                )}
                <span aria-hidden="true" className={`shrink-0 text-label font-bold text-ink-2 tabular-nums ${rieng ? 'mr-auto' : ''}`}>
                    {t('thuVien.vong', { x: so(daLam), n: so(ds.length) })}
                </span>
            </div>
            {hangLoc}
            {coSo.length === 0 ? (
                <p role="status" className="mt-4 text-ink-2">
                    {khongKhop}
                </p>
            ) : (
                nhom.map((x) => (
                    <div key={x.ten ?? '-'}>
                        {chia && (
                            <h3 id={`${id}-${x.ds[0].b.id}`} className="mt-5 mb-2 font-bold">
                                {x.ten ?? t('thuVien.khac')}
                            </h3>
                        )}
                        <ul aria-labelledby={chia ? `${id}-${x.ds[0].b.id}` : undefined} className={`lb-doi grid ${chia ? '' : 'mt-3'} ${rieng ? rieng.luoi : `gap-1.5 ${nhieu ? 'md:grid-cols-2' : ''}`}`}>
                            {x.ds.map(({ b, stt }) => rieng ? (
                                <li key={b.id} className="min-w-0">
                                    {rieng.ve(b, { stt, tiep: b === ds[tiep], doc: docCua(b), tu })}
                                </li>
                            ) : (
                                <DongMuc
                                    khung
                                    key={b.id}
                                    chu={b.hinh ?? stt}
                                    ten={b.ten}
                                    langTen={b.lang ?? 'de'}
                                    title={b.phu || undefined}
                                    doc={docCua(b)}
                                    to={b.to}
                                    state={{ tu }}
                                    kieu={b.khoa ? 'khoa' : b.xong ? 'xong' : b === ds[tiep] ? 'dang' : 'thuong'}
                                    thap={nhieu && b.tienDo === undefined}
                                    tienDo={b.tienDo}
                                    cuoi={b.ketQua ? <span data-ket-qua={b.xong ? 'dat' : 'chua'}>{b.ketQua}</span> : undefined}
                                />
                            ))}
                        </ul>
                    </div>
                ))
            )}
        </section>
    );
}

/** Khung chờ đúng hình của trang. */
export function XuongThuVien() {
    return (
        <KhungXuong>
            <div className={HAI_COT}>
                <Xuong className="h-72 rounded-lg" />
                <div className="grid gap-1.5">
                    <Xuong className="mb-2 h-7 w-36" />
                    {[0, 1, 2, 3, 4].map((i) => (
                        <Xuong key={i} className="h-13" />
                    ))}
                </div>
            </div>
        </KhungXuong>
    );
}
