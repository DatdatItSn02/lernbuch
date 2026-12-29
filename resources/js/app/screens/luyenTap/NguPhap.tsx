// Bài ngữ pháp theo Lernbuch (viewDoc): mục lục, nội dung theo khối, nút luyện tập bài này, bài trước và bài sau. Danh sách bài ở
// DanhSachNguPhap.tsx (đợt 27i).
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useMemo, useState, type MouseEvent } from 'react';
import { Link, useParams } from 'react-router';
import { HoiNguPhap } from '../../components/ai/HoiNguPhap';
import { DongChiCoTiengViet } from '../../components/ChiCoTiengViet';
import { KhoiNguPhap, cacPhan, mauCuaBai } from '../../components/KhoiNguPhap';
import { KhungXuong, Xuong } from '../../components/KhungXuong';
import { ChuGiaiMau } from '../../components/nguPhap/ChuGiaiMau';
import { OSo } from '../../components/nguPhap/TieuDeSo';
import { KhungLam } from '../../components/KhungLam';
import { NutVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { LoiTai } from '../../components/TaiNoiDung';
import type { BaiNguPhap as BaiApi, Chuong } from '../../lib/baiTap';
import { kemVe, useDuongNay, useVe } from '../../lib/duongVe';
import { soChuong } from '../../lib/khoaHoc';
import { MAN_HOC, useKhopMan } from '../../lib/khopMan';
import { chuMucLuc, danhDauDaDoc, tenBai } from '../../lib/nguPhap';
import { tachTen, truyVan } from '../../lib/noiDung';
import { bia, biaChuong } from '../../lib/bia';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { giamChuyenDong, useStore } from '../../state/store';
import { useTaiKhoan } from '../../state/taiKhoan';
import { coTabAi } from '../../lib/ai';
import { so, t } from '../../i18n';
import { NutLink } from './chung';
import { NutBaoLoi } from '../../components/NutBaoLoi';

/** Bấm liên kết trong trang: cuộn mượt tới phần có id đó (giảm chuyển động thì nhảy thẳng). */
const nhayToi = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: giamChuyenDong() ? 'auto' : 'smooth', block: 'start' });
};

/** Tên chương như Lernbuch: "3. Động từ"; chương 9 (bổ trợ) chỉ có tên. */
const tenChuong = (c: Chuong) => (c.no === 9 || c.no === 0 ? c.name : t('nguPhap.chuong', { so: c.no, ten: c.name }));

/** Tên và nhãn đầu bài: bài của khoá học lấy tên bài học ("Guten Tag!") thay cho chuỗi mọi điểm ngữ pháp, vì dải mục lục đã liệt kê các điểm. */
function dauBai(bai: BaiApi): { ten: string; duc: boolean; phu: string | null; nhan: string[] } {
    if (bai.course) {
        const n = soChuong(bai.course.chapter);
        const ma = /^K\d\d([A-Z])$/.exec(bai.course.lesson ?? '')?.[1];
        return {
            ten: bai.course.title_de,
            duc: true,
            phu: null,
            nhan: [bai.level, n ? t('khoaHoc.chuongSo', { n: so(n) }) : null, ma ? t('nguPhap.baiMa', { ma }) : null].filter((x): x is string => !!x),
        };
    }
    const ten = tenBai(bai);
    return { ten: ten.chinh, duc: ten.duc, phu: ten.phu, nhan: [bai.level, bai.chapter ? tenChuong(bai.chapter) : null].filter((x): x is string => !!x) };
}

/** Một bài ngữ pháp (giao diện L đợt 27): đầu bài gọn (tên, nhãn, chú giải màu, mục lục có số), nội dung có màu, việc luyện tập ở cuối bài. */
export function BaiNguPhap() {
    const { slug = '' } = useParams();
    const { settings } = useStore();
    const { toi } = useTaiKhoan();
    const coAi = coTabAi(toi?.ai);
    // Xem bản gốc tiếng Việt thay cho bản dịch máy (chỉ có nghĩa khi giao diện khác tiếng Việt); đổi bài thì về bản dịch
    const [goc, setGoc] = useState<{ slug: string; bat: boolean }>({ slug, bat: false });
    const xemGoc = goc.slug === slug && goc.bat;
    const { duLieu, loi, taiLai } = useApi<{ data: BaiApi }>(`/ngu-phap/${encodeURIComponent(slug)}${xemGoc ? '?goc=1' : ''}`);
    const bai = duLieu?.data.slug === slug ? duLieu.data : undefined;
    useTitle(bai?.title ?? t('khung.nguPhap'));
    const phan = useMemo(() => (bai ? cacPhan(bai.blocks) : []), [bai]);
    const mau = useMemo(() => (bai ? mauCuaBai(bai.blocks) : []), [bai]);
    const dau = bai ? dauBai(bai) : null;
    const ve = useVe();
    const duongNay = useDuongNay();
    const rong = useKhopMan(MAN_HOC);
    const [manNay, setManNay] = useState({ slug, i: 0 });

    if (!bai || !dau) {
        return (
            <Sheet className="px-5 py-5 md:px-8 md:py-6">
                <NutVe macDinh="/ngu-phap" nhan={t('nguPhap.veDanhSach')} />
                {loi ? loi.trangThai === 404 ? <p className="mt-6 font-semibold">{t('nguPhap.khongCoBai')}</p> : <LoiTai loi={loi} taiLai={taiLai} /> : <XuongBai />}
            </Sheet>
        );
    }
    const nhom = tachPhan(bai.blocks);
    // Máy tính (29/12): mỗi lúc một điểm, hay hai điểm ngắn cạnh nhau, chọn ở mục lục bên trái; điện thoại vẫn đọc nối tiếp cả bài
    const man = ghepPhan(nhom);
    const iMan = Math.min(manNay.slug === slug ? manNay.i : 0, man.length - 1);
    const hien = rong ? man[iMan] : nhom.map((_, i) => i);
    const sangMan = (i: number) => {
        setManNay({ slug, i });
        window.scrollTo({ top: 0, behavior: giamChuyenDong() ? 'auto' : 'smooth' });
    };
    const dauTien = nhom.length > phan.length ? 1 : 0;
    return (
        <KhungLam
            anh={biaChuong(bai.course?.chapter ?? '') ?? bia('lt-ngu-phap')}
            ve={{ to: '/ngu-phap', nhan: t('nguPhap.veDanhSach') }}
            ten={dau.ten}
            langTen={dau.duc ? 'de' : undefined}
            nhan={dau.nhan}
            tran
            hep
            de={
                <>
                    {dau.phu && <p className="mt-1 text-on-box-2">{dau.phu}</p>}
                    {phan.length > 1 && (
                        <nav aria-label={t('nguPhap.mucLuc')} className="mt-3.5 max-lg:-mx-5 max-lg:overflow-x-auto max-lg:[scrollbar-width:none]">
                            <ul lang={xemGoc ? 'vi' : undefined} className="flex w-max gap-1.5 max-lg:px-5 lg:grid lg:w-auto">
                                {phan.map((p, i) => (
                                    <li key={p.id}>
                                        <a
                                            href={`#${p.id}`}
                                            lang={p.lang}
                                            aria-current={rong && hien.includes(i + dauTien) ? 'true' : undefined}
                                            onClick={(e) => {
                                                if (!rong) return nhayToi(p.id)(e);
                                                e.preventDefault();
                                                sangMan(man.findIndex((g) => g.includes(i + dauTien)));
                                            }}
                                            className={`inline-flex min-h-11 w-full items-center gap-2.5 rounded-md py-1.5 pr-3.5 pl-2.5 text-label leading-snug font-semibold transition-colors duration-200 max-lg:whitespace-nowrap ${rong && hien.includes(i + dauTien) ? 'bg-on-box text-box' : 'bg-on-box/10 hover:bg-on-box/18'}`}
                                        >
                                            <OSo so={i + 1} className="size-6 rounded-[7px] bg-nhan text-label text-on-nhan" />
                                            <span className="min-w-0">{chuMucLuc(p.chu)}</span>
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    )}
                    <LuyenBai bai={bai} />
                </>
            }
        >
            <div className="max-md:px-5 max-md:py-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <ChuGiaiMau mau={mau} />
                    <BanDichCuaBai translation={bai.translation ?? null} xemGoc={xemGoc} doi={() => setGoc({ slug, bat: !xemGoc })} />
                </div>
                {/* 29/12: mỗi điểm ngữ pháp một thẻ; máy tính xếp hai thẻ một hàng, điểm dài thì hết hàng */}
                <article lang={xemGoc ? 'vi' : undefined} key={rong ? iMan : undefined} className={`mt-3 grid gap-4 text-pretty ${rong ? 'lb-doi' : ''} ${hien.length > 1 ? 'lg:grid-cols-2' : ''}`}>
                    {coAi && phan.length === 0 && <HoiNguPhap slug={bai.slug} phan={0} ten="" />}
                    {hien.map((k) => [k, nhom[k]] as const).map(([k, g]) => (
                        <div key={k} className="min-w-0 rounded-lg border border-line bg-sheet p-4 md:p-6 lg:p-7">
                            <KhoiNguPhap
                                khoi={g.khoi}
                                tu={g.tu}
                                langs={settings.langs}
                                bocTieuDe={coAi ? (n, ten, tieuDe) => <HoiNguPhap slug={bai.slug} phan={n} ten={ten} tieuDe={tieuDe} /> : undefined}
                            />
                        </div>
                    ))}
                </article>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                    {!toi?.guest && <NutDaDoc key={bai.slug} slug={bai.slug} read={!!bai.read} />}
                    {bai.id !== undefined && <NutBaoLoi loai="grammar_lesson" ma={bai.id} />}
                    <nav aria-label={t('nguPhap.chuyenBai')} className="ml-auto flex gap-2">
                        {rong && iMan > 0 ? (
                            <button type="button" onClick={() => sangMan(iMan - 1)} aria-label={t('hocBai.trangTruoc')} className="grid size-12 place-items-center rounded-md border border-line-strong transition-colors duration-200 hover:bg-sunken">
                                <ArrowLeft size={18} aria-hidden="true" />
                            </button>
                        ) : bai.prev && (
                            <NutLink to={kemVe(`/ngu-phap/${bai.prev.slug}`, ve)}>
                                <ArrowLeft size={18} aria-hidden="true" />
                                {t('nguPhap.baiTruoc')}
                            </NutLink>
                        )}
                        {rong && iMan < man.length - 1 ? (
                            <button type="button" onClick={() => sangMan(iMan + 1)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-tim px-5 font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong">
                                {t('nguPhap.phanKe')}
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>
                        ) : bai.next && (
                            <NutLink to={kemVe(`/ngu-phap/${bai.next.slug}`, ve)}>
                                {t('nguPhap.baiSau')}
                                <ArrowRight size={18} aria-hidden="true" />
                            </NutLink>
                        )}
                    </nav>
                </div>
                {bai.topics && bai.topics.length > 0 && (!rong || iMan === man.length - 1) && (
                    <section aria-labelledby="tu-vung-lien-quan" className="mt-5">
                        <h2 id="tu-vung-lien-quan" className="font-bold">
                            {t('nguPhap.tuVungLienQuan')}
                        </h2>
                        <ul className="mt-2 flex flex-wrap gap-2">
                            {bai.topics.map((c) => (
                                <li key={c.slug}>
                                    <NutLink to={`/chu-de/${c.slug}`} tu={duongNay}>{tachTen(c.name, '—')[0]}</NutLink>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </KhungLam>
    );
}

/** Chia các khối của bài theo tiêu đề phần; phần dài (nhiều chữ hay bảng rộng) chiếm cả hàng. */
function tachPhan(khoi: BaiApi['blocks']): { khoi: BaiApi['blocks']; tu: number; dai: boolean }[] {
    const ra: { khoi: BaiApi['blocks']; tu: number; dai: boolean }[] = [];
    let so = 0;
    for (const k of khoi) {
        if (k.t === 'h2' || ra.length === 0) {
            ra.push({ khoi: [], tu: so, dai: false });
            if (k.t === 'h2') so++;
        }
        ra[ra.length - 1].khoi.push(k);
    }
    // Bảng từ bốn cột cũng cần hết bề ngang
    return ra.map((g) => {
        const chu = JSON.stringify(g.khoi);
        return { ...g, dai: chu.length > 1400 || /\\n\|(?:[^|\\]*\|){4,}/.test(chu) };
    });
}

/** Các màn trên máy tính: hai phần ngắn liền nhau đi cùng nhau, phần dài đứng riêng. */
function ghepPhan(ds: { dai: boolean }[]): number[][] {
    const ra: number[][] = [];
    for (let i = 0; i < ds.length; i++) {
        const cap = i + 1 < ds.length && !ds[i].dai && !ds[i + 1].dai;
        ra.push(cap ? [i, i + 1] : [i]);
        if (cap) i++;
    }
    return ra;
}

/** Việc chính của bài, nằm trong khối tối đầu bài (29/12: máy tính luôn thấy, không phải cuộn tới cuối): một bộ thì một nút, nhiều bộ thì mỗi bộ một dòng. Bài chưa có bộ (trừ bài tra cứu) thì một dòng báo. */
function LuyenBai({ bai }: { bai: BaiApi }) {
    const duongNay = useDuongNay();
    const den = (s: { slug: string }) => `/bai-tap/lam${truyVan({ bo: s.slug, n: 20, ve: duongNay })}`;
    if (bai.sets.length === 0) {
        return bai.role !== undefined && bai.role !== 'reference' ? <p className="mt-4 text-label text-on-box-2">{t('nguPhap.chuaCoLuyen')}</p> : null;
    }
    const mot = bai.sets.length === 1 ? bai.sets[0] : null;
    return (
        <section aria-labelledby="luyen-bai" className="mt-5">
            <div className="grid gap-2.5">
                <h2 id="luyen-bai" className="text-title font-bold">
                    {mot ? t('nguPhap.luyenNCau', { n: mot.count }) : t('nguPhap.luyenBaiNay')}
                </h2>
                {mot && (
                    <Link to={den(mot)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-5 font-bold text-on-nhan hover:bg-nhan-strong">
                        {t('nguPhap.lamBaiTap')}
                        <ArrowRight size={20} aria-hidden="true" />
                    </Link>
                )}
            </div>
            {!mot && (
                <ul className="mt-3 space-y-2">
                    {bai.sets.map((s) => (
                        <li key={s.slug}>
                            <Link to={den(s)} className="flex min-h-12 items-center justify-between gap-3 rounded-md bg-nhan px-4 py-2 font-bold text-on-nhan hover:bg-nhan-strong">
                                <span className="min-w-0 break-words">{t('nguPhap.boCau', { ten: s.title, n: so(s.count) })}</span>
                                <ArrowRight size={20} aria-hidden="true" className="shrink-0" />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

/** Đang tải: đúng hình của đầu bài, một tiêu đề, một bảng, một ô ghi chú. */
function XuongBai() {
    return (
        <KhungXuong className="mt-2">
            <Xuong className="h-8 w-2/3" />
            <Xuong className="mt-3 h-6 w-40" />
            <div className="mt-5 flex gap-1.5">
                <Xuong className="h-11 w-32" />
                <Xuong className="h-11 w-36" />
            </div>
            <Xuong className="mt-8 h-8 w-1/2" />
            <Xuong className="mt-4 h-52 rounded-[12px]" />
            <Xuong className="mt-4 h-20 rounded-[12px]" />
        </KhungXuong>
    );
}

/** Nút Đánh dấu đã đọc ở cuối bài (key theo slug: sang bài khác là nút mới): đổi ngay, lưu ở máy chủ; lưu hỏng thì trả về trạng thái cũ và báo. */
function NutDaDoc({ slug, read }: { slug: string; read: boolean }) {
    const [doc, setDoc] = useState(read);
    const [dangLuu, setDangLuu] = useState(false);
    const [loi, setLoi] = useState(false);

    const doi = async () => {
        const moi = !doc;
        setDoc(moi);
        setLoi(false);
        setDangLuu(true);
        try {
            const r = await danhDauDaDoc(slug, moi);
            // Mất mạng ('cho'): giữ trạng thái vừa bấm, hàng ghi sau gửi khi có mạng
            if (r !== 'cho') setDoc(r.data.read);
        } catch {
            setDoc(!moi);
            setLoi(true);
        } finally {
            setDangLuu(false);
        }
    };

    return (
        <div>
            <button
                type="button"
                aria-pressed={doc}
                disabled={dangLuu}
                onClick={() => void doi()}
                className="inline-flex min-h-12 items-center gap-2 rounded-md border border-line-strong px-5 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60"
            >
                {doc && <Check size={18} aria-hidden="true" />}
                {doc ? t('nguPhap.boDanhDau') : t('nguPhap.danhDauDaDoc')}
            </button>
            {loi && (
                <p role="alert" className="mt-2 text-label font-semibold text-danger">
                    {t('nguPhap.luuDocLoi')}
                </p>
            )}
        </div>
    );
}

/** Dòng báo bản dịch máy của bài (kèm nút xem bản gốc hay xem lại bản dịch) và dòng báo phần còn chỉ có tiếng Việt. */
function BanDichCuaBai({ translation, xemGoc, doi }: { translation: { machine: number; missing: number } | null; xemGoc: boolean; doi: () => void }) {
    const coMay = xemGoc || (translation?.machine ?? 0) > 0;
    const thieu = !xemGoc && (translation?.missing ?? 0) > 0;
    if (!coMay && !thieu) return null;
    return (
        <div className="mt-3">
            {coMay && (
                <p className="flex flex-wrap items-center gap-x-2 text-label text-ink-2">
                    <span>{t(xemGoc ? 'nguPhap.dangXemBanGoc' : 'chung.dichMay')}</span>
                    <button
                        type="button"
                        onClick={doi}
                        className="inline-flex min-h-11 items-center rounded-md px-2 font-semibold text-ink underline decoration-ink-3 underline-offset-4 transition-colors duration-200 hover:bg-sunken"
                    >
                        {t(xemGoc ? 'nguPhap.xemBanDich' : 'nguPhap.xemBanGoc')}
                    </button>
                </p>
            )}
            {thieu && <DongChiCoTiengViet />}
        </div>
    );
}
