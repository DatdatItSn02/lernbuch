import { Layers, Plus } from 'lucide-react';
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { DongMuc } from '../components/chuDe/DongMuc';
import { MoiNangCap } from '../components/Goi';
import { KhungXuong, Xuong } from '../components/KhungXuong';
import { Phieu } from '../components/Phieu';
import { LoiTai } from '../components/TaiNoiDung';
import { DauThuVien } from '../components/thuVien/DauThuVien';
import { KHUNG_THU_VIEN } from '../components/thuVien/TrangThuVien';
import { LoiApi } from '../lib/api';
import { apiBo, GIOI_HAN, type Bo, type DanhSachBo } from '../lib/boThe';
import { useDuongNay } from '../lib/duongVe';
import { useCoMang } from '../lib/mang';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { so, t } from '../i18n';
import { useTaiKhoan } from '../state/taiKhoan';

/**
 * Bộ thẻ của tôi (G5 tuần 1; bày lại ở đợt 27i): mỗi bộ một dòng như một chủ đề, nút tạo bộ ở đầu trang mở phiếu. Chưa có bộ nào thì
 * form tạo bộ hiện sẵn. Thẻ thêm vào bộ ở trang của từng từ, hoặc tự viết trong bộ.
 */
export function BoThe() {
    useTitle(t('boThe.tieuDe'));
    const { toi, trangThai } = useTaiKhoan();
    const khach = toi?.guest === true;
    const navigate = useNavigate();
    const duongNay = useDuongNay();
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    // Chờ biết có phải khách không (đang tải tài khoản) rồi mới tải danh sách
    const { duLieu, loi, taiLai } = useApi<DanhSachBo>(khach || trangThai === 'dang-tai' ? null : '/bo-cua-toi');
    const ds = duLieu?.data ?? [];
    const sauKhiTao = (id: number) => navigate(`/bo-the/${id}`, { state: { tu: duongNay } });

    return (
        <div className={KHUNG_THU_VIEN}>
            <DauThuVien ten={t('boThe.tieuDe')} ve="/so-tay" tenVe={t('khung.soTay')}>
                {duLieu?.meta.can_create && ds.length > 0 && (
                    <button
                        ref={nut}
                        type="button"
                        aria-haspopup="dialog"
                        onClick={() => setMo(true)}
                        className="inline-flex min-h-11 items-center gap-1 rounded-md bg-nhan pr-3.5 pl-2.5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                    >
                        <Plus size={20} aria-hidden="true" />
                        {t('boThe.tao')}
                    </button>
                )}
            </DauThuVien>
            {khach ? (
                <KhoiTrong chu={t('boThe.khach')} />
            ) : !duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} />
                ) : (
                    <KhungXuong>
                        <div className="mt-3 grid gap-2 md:grid-cols-2">
                            {[0, 1, 2].map((i) => (
                                <Xuong key={i} className="h-[3.875rem]" />
                            ))}
                        </div>
                    </KhungXuong>
                )
            ) : (
                <>
                    <section aria-label={t('boThe.tieuDe')}>
                        {ds.length === 0 ? (
                            <KhoiTrong chu={t('boThe.trong')}>
                                {duLieu.meta.can_create && (
                                    <div className="mt-5 w-full text-left">
                                        <FormTaoBo sauKhiTao={sauKhiTao} />
                                    </div>
                                )}
                            </KhoiTrong>
                        ) : (
                            <ul className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                                {ds.map((bo) => (
                                    <DongBo key={bo.id} bo={bo} tu={duongNay} />
                                ))}
                            </ul>
                        )}
                    </section>
                    {!duLieu.meta.can_create && <p className="mt-4 text-ink-2">{t('boThe.duSo', { n: so(duLieu.meta.limit) })}</p>}
                </>
            )}
            {mo && (
                <Phieu tieuDe={t('boThe.tao')} onDong={() => setMo(false)} nut={nut}>
                    <FormTaoBo sauKhiTao={sauKhiTao} />
                </Phieu>
            )}
        </div>
    );
}

/** Một bộ: thanh và "đã học / tất cả" như một chủ đề; còn thẻ đến hạn thì ô đầu dòng có màu. Câu đủ ý dành cho trình đọc. */
function DongBo({ bo, tu }: { bo: Bo; tu: string }) {
    const moi = bo.new ?? 0;
    const denHan = bo.due ?? 0;
    const daHoc = Math.max(0, bo.count - moi);
    const xong = bo.count > 0 && moi === 0 && denHan === 0;
    return (
        <DongMuc
            chu={<Layers size={20} />}
            ten={bo.name}
            doc={t('boThe.docBo', { n: so(bo.count), denHan: so(denHan), moi: so(moi) })}
            to={`/bo-the/${bo.id}`}
            state={{ tu }}
            kieu={denHan > 0 ? 'dang' : xong ? 'xong' : 'thuong'}
            tienDo={bo.count > 0 ? daHoc / bo.count : 0}
            cuoi={xong ? undefined : `${so(daHoc)}/${so(bo.count)}`}
        />
    );
}

function KhoiTrong({ chu, children }: { chu: string; children?: ReactNode }) {
    return (
        <div className="mx-auto mt-3 grid max-w-[30rem] justify-items-center rounded-lg border border-line bg-sheet px-5 py-8 text-center md:px-8">
            <span aria-hidden="true" className="grid size-16 place-items-center rounded-lg bg-tim-tint">
                <Layers size={32} />
            </span>
            <p className="mt-4 max-w-[36ch]">{chu}</p>
            {children}
        </div>
    );
}

const O = 'mt-1 min-h-12 w-full rounded-md border border-line-strong bg-paper px-3.5';

/** Form tạo bộ: tên, mô tả (gon: chỉ ô tên, dùng ở Thêm vào bộ). Tạo xong gọi sauKhiTao. */
export function FormTaoBo({ sauKhiTao, gon = false }: { sauKhiTao: (id: number, ten: string) => void; gon?: boolean }) {
    const id = useId();
    const coMang = useCoMang();
    const [ten, setTen] = useState('');
    const [moTa, setMoTa] = useState('');
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<LoiApi | null>(null);

    const gui = async (e: FormEvent) => {
        e.preventDefault();
        setDang(true);
        setLoi(null);
        try {
            const { data } = await apiBo.tao(ten, moTa);
            setTen('');
            setMoTa('');
            sauKhiTao(data.id, data.name);
        } catch (x) {
            setLoi(x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang'));
        } finally {
            setDang(false);
        }
    };

    const loiTen = loi?.loiCua('name');
    return (
        <form onSubmit={(e) => void gui(e)} className="grid gap-3">
            <div>
                <label htmlFor={`${id}-ten`} className="block font-semibold">
                    {t('boThe.tenBo')}
                </label>
                <input
                    id={`${id}-ten`}
                    value={ten}
                    onChange={(e) => setTen(e.target.value)}
                    maxLength={GIOI_HAN.ten}
                    required
                    autoComplete="off"
                    aria-invalid={loiTen ? true : undefined}
                    aria-describedby={loiTen ? `${id}-loi-ten` : undefined}
                    className={O}
                />
                {loiTen && (
                    <p id={`${id}-loi-ten`} className="mt-1 text-label text-danger-ink">
                        {loiTen}
                    </p>
                )}
            </div>
            {!gon && (
                <div>
                    <label htmlFor={`${id}-mo-ta`} className="block font-semibold">
                        {t('boThe.moTaBo')}
                    </label>
                    <input id={`${id}-mo-ta`} value={moTa} onChange={(e) => setMoTa(e.target.value)} maxLength={GIOI_HAN.moTa} autoComplete="off" className={O} />
                </div>
            )}
            {loi && !loiTen && (
                <p role="alert" className="text-label text-danger-ink">
                    {loi.message}
                </p>
            )}
            {loi && !loiTen && <MoiNangCap loi={loi} />}
            {!coMang && <p className="text-label text-ink-2">{t('boThe.canMang')}</p>}
            <button
                type="submit"
                disabled={dang || !coMang || ten.trim() === ''}
                className={
                    gon
                        ? 'min-h-11 justify-self-start rounded-md border-[1.5px] border-line-strong px-4 font-bold transition-colors duration-200 hover:bg-sunken disabled:opacity-60'
                        : 'mt-1 min-h-12 rounded-md bg-nhan px-5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-60'
                }
            >
                {t('boThe.tao')}
            </button>
        </form>
    );
}
