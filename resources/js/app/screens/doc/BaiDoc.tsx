import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { CauBamDuoc } from '../../components/CauBamDuoc';
import { BiaLon } from '../../components/chuDe/BiaLon';
import { CauHoiCaTrang } from '../../components/CauHoiCaTrang';
import { CauHoiTungCau } from '../../components/CauHoiTungCau';
import { NutVe, LinkVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { LoiApi } from '../../lib/api';
import { bia, biaBaiDoc } from '../../lib/bia';
import { apiDoc, type BaiDocChiTiet, type MucTuDoc } from '../../lib/doc';
import { MAN_HOC, useKhopMan } from '../../lib/khopMan';
import { tiengDich } from '../../lib/soanMd';
import { useNghe } from '../../lib/useNghe';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { giamChuyenDong } from '../../state/store';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';
import { CauHoiMo } from './CauHoiMo';
import { dongPhu } from './DanhSachDoc';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';

const la404 = (x: unknown) => x instanceof LoiApi && x.trangThai === 404;

/** Một bài đọc (G5 tuần 5): thân bài bấm chữ để tra, đánh dấu đã đọc, câu hỏi đọc hiểu chấm ở máy chủ. */
export function BaiDoc() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiBai key={id} id={Number(id)} />;
}

function TaiBai({ id }: { id: number }) {
    const { duLieu, loi, taiLai } = useApi<{ data: BaiDocChiTiet }>(`/doc/${id}`);
    const bai = duLieu?.data;
    useTitle(bai?.title ?? t('doc.tieuDe'));

    if (!bai) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <Sheet className={LE}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('doc.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </Sheet>
        );
    }
    return <DocBai bai={bai} />;
}

function DocBai({ bai }: { bai: BaiDocChiTiet }) {
    const khach = useTaiKhoan().toi?.guest === true;
    const [daDoc, setDaDoc] = useState(bai.read);
    const [dangGhi, setDangGhi] = useState(false);
    // Bài vừa bị gỡ (da-doc hay tra-loi trả 404): thay cả thân bằng câu báo
    const [daGo, setDaGo] = useState(false);
    // Đức–Anh đợt 4: câu chứng minh đang tô sáng (đoạn, vị trí đầu, cuối)
    const [sang, setSang] = useState<{ doan: number; tu: number; den: number } | null>(null);
    const than = useRef<HTMLDivElement>(null);
    const rong = useKhopMan(MAN_HOC);
    const cauDong = bai.questions.filter((q) => q.type !== 'open');
    const cauMo = bai.questions.filter((q) => q.type === 'open');

    const xemDanChung = (cau: string) => {
        for (const [i, d] of bai.paragraphs.entries()) {
            const goc = laTieuDePhu(d) ? d.slice(3) : d;
            const vt = goc.indexOf(cau);
            if (vt < 0) continue;
            setSang({ doan: i, tu: vt, den: vt + cau.length });
            return;
        }
    };

    // Đưa câu chứng minh lên nửa trên của màn: nửa dưới là ngăn kéo câu hỏi (điện thoại)
    useEffect(() => {
        if (sang) than.current?.querySelector('[data-sang]')?.scrollIntoView?.({ block: 'start', behavior: giamChuyenDong() ? 'auto' : 'smooth' });
    }, [sang]);

    const doiDaDoc = async () => {
        const moi = !daDoc;
        setDangGhi(true);
        setDaDoc(moi);
        try {
            const r = await apiDoc.daDoc(bai.id, moi);
            setDaDoc(r.data.read);
        } catch (x) {
            setDaDoc(!moi);
            if (la404(x)) setDaGo(true);
        } finally {
            setDangGhi(false);
        }
    };

    const canh = (
        <DauBai ma={bai.code}>
            <p className="text-label text-on-box/80 tabular-nums">{dongPhu(bai)}</p>
            <h1 lang="de" className="mt-1 text-headline leading-tight font-bold break-words hyphens-auto">
                {bai.title}
            </h1>
            {bai.objective && (
                <p className="mt-1.5 text-label leading-snug text-on-box/80">
                    {t('doc.mucTieu')} <span lang={tiengDich(bai.objective)}>{bai.objective}</span>
                </p>
            )}
            {bai.intro && !daGo && <p className="mt-2 text-on-box/80">{bai.intro}</p>}
        </DauBai>
    );

    if (daGo) {
        return (
            <Sheet>
                {canh}
                <div role="alert" className={`${LE} py-5`}>
                    <p>{t('doc.daGo')}</p>
                    <LinkVe macDinh="/doc" nhan={t('doc.veDanhSach')} className={`${NUT_VIEN} mt-3`} />
                </div>
            </Sheet>
        );
    }

    // Máy tính (28/12, người dùng: trang bị tràn): hai khung cao đúng phần còn lại của màn hình. Bài đọc cuộn trong khung của nó nên câu
    // hỏi luôn ở trước mắt, không phải kéo cả trang.
    const haiKhung = cauDong.length > 0;
    const KhungHoi = rong ? CauHoiCaTrang : CauHoiTungCau;
    return (
        <div data-hai-khung={haiKhung || undefined} className={haiKhung ? 'md:-mb-6 md:grid md:h-[max(27rem,calc(100dvh-7rem))] md:grid-cols-[minmax(0,1.55fr)_minmax(19rem,1fr)] lg:grid-cols-[minmax(0,1.45fr)_minmax(24rem,1fr)] md:gap-5 lg:gap-6' : ''}>
            {/* Điện thoại: chừa chỗ cho ngăn kéo câu hỏi đang thu gọn */}
            <div className={`min-w-0 bg-sheet md:rounded-lg md:border md:border-line ${haiKhung ? 'lb-chua-ngan md:flex md:min-h-0 md:flex-col md:overflow-hidden' : ''}`}>
                {canh}
                <article lang="de" tabIndex={haiKhung ? 0 : undefined} aria-label={haiKhung ? bai.title : undefined} className={`${LE} py-5 ${haiKhung ? 'md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain md:focus-visible:-outline-offset-3' : ''}`}>
                    {bai.glossary && bai.glossary.length > 0 && <TuTruocKhiDoc ds={bai.glossary} />}
                    <p className="mb-3 text-label text-ink-2">{t('doc.bamDeTra')}</p>
                    <div ref={than} className="mx-auto max-w-[70ch] space-y-4 leading-relaxed lg:text-[1.125rem] lg:leading-[1.75]">
                        {bai.paragraphs.map((d, i) =>
                            laTieuDePhu(d) ? (
                                <h2 key={i} data-doan={i} className="pt-2 text-title font-bold">
                                    {d.slice(3)}
                                </h2>
                            ) : (
                                <div key={i} data-doan={i}>
                                    <CauBamDuoc cau={d} className="block" chuDauLon={i === 0} sang={sang?.doan === i ? [sang.tu, sang.den] : undefined} />
                                </div>
                            ),
                        )}
                    </div>
                    {!khach && (
                        <button type="button" aria-pressed={daDoc} disabled={dangGhi} onClick={() => void doiDaDoc()} className={`${NUT_VIEN} mt-5`} lang="vi">
                            {daDoc ? t('doc.boDanhDau') : t('doc.danhDau')}
                        </button>
                    )}
                    <Nguon bai={bai} />
                </article>
                {cauDong.length === 0 && <CauHoiMo cauHoi={cauMo} />}
            </div>
            {haiKhung && (
                <KhungHoi
                    {...(rong ? {} : { kin: true })}
                    cauHoi={cauDong}
                    khiXemDanChung={xemDanChung}
                    khiLamLai={() => setSang(null)}
                    lanTruoc={bai.quiz}
                    kiem={(tl) => apiDoc.kiemCau(bai.id, tl)}
                    nop={async (answers) => (await apiDoc.traLoi(bai.id, answers)).data}
                    khiGo={() => setDaGo(true)}
                    khiNop={() => setDaDoc(true)}
                    sauKetQua={
                        <>
                            <LinkVe macDinh="/doc" nhan={t('doc.baiKhac')} className={`${NUT_VIEN} mt-5 ml-2`} />
                            {cauMo.length > 0 && (
                                <div className="-mx-5 mt-5 md:-mx-6">
                                    <CauHoiMo cauHoi={cauMo} />
                                </div>
                            )}
                        </>
                    }
                />
            )}
        </div>
    );
}

/**
 * Đầu bài đọc (28/12): ảnh riêng của bài cạnh tên bài trên một dải thấp, để thân bài vào ngay màn đầu. Điện thoại: ảnh là dải ngang
 * trên cùng. Chữ không nằm trên ảnh.
 */
function DauBai({ ma, children }: { ma: string | null | undefined; children: ReactNode }) {
    return (
        <header data-canh className="shrink-0 overflow-hidden bg-box text-on-box md:grid md:grid-cols-[minmax(9rem,14rem)_minmax(0,1fr)] md:rounded-t-lg">
            <div data-canh-anh className="relative h-32 overflow-hidden md:h-auto md:min-h-34">
                <BiaLon b={biaBaiDoc(ma) ?? bia('lt-doc')} nhan="" sizes="(min-width: 768px) 14rem, 100vw" uuTien />
                <div className="relative p-3">
                    <NutVe tren="canh" macDinh="/doc" nhan={t('doc.veDanhSach')} />
                </div>
            </div>
            <div data-canh-chu className="self-center px-5 py-4">
                {children}
            </div>
        </header>
    );
}

/** Đoạn tiêu đề phụ của bài nhập (bắt đầu bằng "## "). */
const laTieuDePhu = (d: string) => d.startsWith('## ');

/** Số từ hiện sẵn trước bài đọc; còn lại sau một nút. */
const TU_SAN = 6;

/**
 * Từ của bài, xem trước khi đọc (người dùng 29/12: "phần từ vựng để cuối bài hoặc đầu bài trước khi đọc"). Từ trọng tâm đứng trước; mỗi từ một
 * ô, bấm là nghe. Định nghĩa tiếng Đức chỉ hiện khi mở hết.
 */
function TuTruocKhiDoc({ ds }: { ds: MucTuDoc[] }) {
    const [het, setHet] = useState(false);
    const { dang, phat, loi } = useNghe();
    const xep = [...ds.filter((m) => m.focus), ...ds.filter((m) => !m.focus)];
    const con = xep.length - TU_SAN;
    return (
        <section aria-label={t('doc.tuCuaBai', { n: so(ds.length) })} data-tu-truoc className="mb-5 rounded-lg bg-tim-tint p-3.5 lg:p-4">
            <div className="flex items-center justify-between gap-3">
                <h2 className="font-display font-bold">{t('doc.tuCanBiet')}</h2>
                {con > 0 && (
                    <button type="button" aria-expanded={het} onClick={() => setHet((x) => !x)} className="min-h-11 rounded-md px-2 text-label font-bold underline underline-offset-2">
                        {het ? t('doc.thuTu') : t('doc.hienHetTu', { n: so(ds.length) })}
                    </button>
                )}
            </div>
            <ul className="mt-1.5 grid grid-cols-2 gap-1.5 md:grid-cols-3">
                {(het ? xep : xep.slice(0, TU_SAN)).map((m) => (
                    <li key={m.de}>
                        <button
                            type="button"
                            onClick={() => void phat(m.de)}
                            className={`h-full min-h-12 w-full rounded-md px-3 py-1.5 text-left leading-tight transition-colors duration-200 ${dang === m.de ? 'bg-nhan text-on-nhan' : 'bg-sheet hover:bg-nhan hover:text-on-nhan'}`}
                        >
                            <span className="sr-only">{t('nguPhap.ngheCau', { cau: '' })}</span>
                            <span lang="de" className="block font-bold break-words">
                                {m.de}
                            </span>{' '}
                            <span lang={tiengDich(m.en)} className="mt-0.5 block text-label break-words opacity-80">
                                {m.en}
                            </span>
                            {het && m.def && (
                                <span lang="de" className="mt-1 block text-label leading-snug break-words opacity-80">
                                    {m.def}
                                </span>
                            )}
                        </button>
                    </li>
                ))}
            </ul>
            {loi && (
                <p role="status" className="mt-2 text-label text-danger-ink">
                    {loi}
                </p>
            )}
        </section>
    );
}

/**
 * Chân bài. Dòng "Nguồn: tên · giấy phép" đã bỏ (người dùng 25/12): bài tự soạn không cần, tên nguồn vẫn có ở trang Nguồn công khai.
 * Chỉ còn hai thứ buộc phải có: lời ghi công của nguồn mà giấy phép đòi ghi công (bài tự soạn không có), và link bài gốc của bài
 * tin viết lại. Không có cả hai thì không có chân bài.
 */
function Nguon({ bai }: { bai: BaiDocChiTiet }) {
    const ghiCong = bai.source?.attribution?.trim() || null;
    const baiGoc = bai.kind === 'news' ? bai.source_url : null;
    if (!ghiCong && !baiGoc) return null;
    return (
        <footer lang="vi" className="mt-6 border-t border-line pt-3 text-label text-ink-2">
            {ghiCong && <p>{ghiCong}</p>}
            {baiGoc && (
                <p className={ghiCong ? 'mt-1' : undefined}>
                    <a href={baiGoc} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-tim underline underline-offset-2">
                        {t('doc.baiGoc')}
                    </a>
                </p>
            )}
        </footer>
    );
}
