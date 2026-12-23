import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { NutVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { VanBanMd } from '../../components/VanBanMd';
import { PenTick } from '../../components/Vo';
import { CAU_MOT_LUOT, danhDauKhoi, duongLamBo, maCuoi, soChuong, type KetQuaBo, type KhoiKhoaHoc, type PhanChiTiet } from '../../lib/khoaHoc';
import { useDuongNay, useVe } from '../../lib/duongVe';
import { tenKhoi, trangThaiTuKiem } from '../../lib/hocBai';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { LOP_NUT_CHINH, LOP_NUT_PHU, NutLink } from '../luyenTap/chung';
import { KhongThay } from '../KhongThay';
import { MA_CHUONG } from './ChuongKhoaHoc';
import { LE } from './KhoaHoc';
import { DocLoiThoai } from '../../components/nghe/DocLoiThoai';
import { NgheFile } from '../../components/nghe/NgheFile';

const LINK = 'inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2';

/** Một phần của chương: mọi khối trên một trang, mỗi khối một nút "Xong", link làm bài, "Xong phần này". */
export function PhanKhoaHoc() {
    const { chuong = '', phan = '' } = useParams();
    if (!MA_CHUONG.test(chuong) || !/^S\d{2}$/.test(phan)) return <KhongThay />;
    return <TaiPhan key={`${chuong}/${phan}`} chuong={chuong} phan={phan} />;
}

function TaiPhan({ chuong, phan }: { chuong: string; phan: string }) {
    const navigate = useNavigate();
    const { duLieu, loi, taiLai } = useApi<PhanChiTiet>(`/khoa-hoc/${chuong}/${phan}`);
    const [xongMoi, datXong] = useState<string[] | null>(null);
    const [dangGui, datDangGui] = useState(false);
    const [loiGhi, datLoiGhi] = useState(false);
    const p = duLieu?.data;
    // Mở từ một bước của trình học (?ve=): nút quay lại và nút Học từng bước về đúng bước đó
    const ve = useVe();
    const duongNay = useDuongNay();
    useTitle(p ? p.title_de : t('khoaHoc.tieuDe'));

    if (!p || !duLieu) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return <Sheet className={`${LE} py-6`}>{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}</Sheet>;
    }

    const xong = new Set(xongMoi ?? duLieu.meta.done);
    const baiChu = /^K\d\d([A-Z])$/.exec(p.lesson_code ?? '')?.[1];
    const day = `/khoa-hoc/${chuong}/${phan}`;
    const sau = p.next ? `/khoa-hoc/${chuong}/${p.next.section}` : `/khoa-hoc/${chuong}`;

    const gui = async (done: boolean, block?: string) => {
        datDangGui(true);
        datLoiGhi(false);
        try {
            const r = await danhDauKhoi(chuong, phan, done, block);
            datXong(r.data.done);
            return true;
        } catch {
            datLoiGhi(true);
            return false;
        } finally {
            datDangGui(false);
        }
    };

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <NutVe macDinh={`/khoa-hoc/${chuong}`} nhan={t('khoaHoc.veChuong', { ma: chuong })} />
                <h1 lang="de" className="mt-1 text-headline leading-tight font-bold break-words">
                    {p.title_de}
                </h1>
                <ul className="mt-2.5 flex flex-wrap gap-1.5 text-label font-semibold">
                    {[t('khoaHoc.chuongSo', { n: so(soChuong(chuong)) }), baiChu ? t('nguPhap.baiMa', { ma: baiChu }) : t(`khoaHoc.loaiPhan.${p.kind}`)].map((x) => (
                        <li key={x} className="rounded-[6px] bg-sunken px-2 py-1">
                            {x}
                        </li>
                    ))}
                </ul>
                {p.intro && <VanBanMd chu={p.intro} lang="de" className="mt-4" />}
                {p.blocks.length > 0 && (
                    <NutLink chinh to={ve?.startsWith(`${day}/hoc`) ? ve : `${day}/hoc`} className="mt-4">
                        {t('hocBai.hocTungBuoc')}
                    </NutLink>
                )}
            </div>
            {p.blocks.map((k) => (
                <Khoi key={k.code} k={k} xong={xong.has(k.code)} ve={duongNay} khoa={dangGui} kq={duLieu.meta.sets?.[k.code]} onDoi={(d) => void gui(d, maCuoi(k.code))} />
            ))}
            <div className={`border-t border-line ${LE} py-5`}>
                {loiGhi && (
                    <p role="alert" className="mb-3 font-semibold">
                        {t('khoaHoc.khongLuuDuoc')}
                    </p>
                )}
                {p.blocks.length > 0 ? (
                    <button
                        type="button"
                        disabled={dangGui}
                        className={LOP_NUT_CHINH}
                        onClick={async () => {
                            if (await gui(true)) navigate(sau);
                        }}
                    >
                        {t('khoaHoc.xongPhan')}
                    </button>
                ) : (
                    p.next && (
                        <NutLink chinh to={sau}>
                            {t('khoaHoc.sangPhanKe')}
                        </NutLink>
                    )
                )}
                <nav aria-label={t('khoaHoc.cacPhan')} className="mt-4 flex flex-wrap justify-between gap-3">
                    {p.prev ? (
                        <Link to={`/khoa-hoc/${chuong}/${p.prev.section}`} className={LINK}>
                            {t('khoaHoc.phanTruoc')}
                        </Link>
                    ) : (
                        <span />
                    )}
                    {p.next && (
                        <Link to={sau} className={LINK}>
                            {t('khoaHoc.phanSau')}
                        </Link>
                    )}
                </nav>
            </div>
        </Sheet>
    );
}

function Khoi({
    k,
    xong,
    ve,
    khoa,
    kq,
    onDoi,
}: {
    k: KhoiKhoaHoc;
    xong: boolean;
    ve: string;
    khoa: boolean;
    kq?: KetQuaBo;
    onDoi: (done: boolean) => void;
}) {
    // Lộ trình học đợt 3: bài tự kiểm chưa đạt thì không đánh dấu tay, hiện điểm cần đạt
    const tt = trangThaiTuKiem(kq);
    const id = `khoi-${k.code.replaceAll('.', '-')}`;
    const ten = tenKhoi(k);
    return (
        <section aria-labelledby={id} className={`border-t border-line ${LE} py-5`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <h2 id={id} lang={ten.duc ? 'de' : undefined} className="min-w-0 pt-2 text-title font-bold break-words">
                    {ten.chu}
                </h2>
                {!xong && kq && (tt === 'chua-lam' || tt === 'chua-dat') ? (
                    <span className="text-label font-semibold">
                        {t(tt === 'chua-dat' ? 'hocBai.chuaDatNgan' : 'hocBai.canDatNgan', { x: so(kq.correct), n: so(kq.scored), need: so(kq.need ?? 0) })}
                    </span>
                ) : (
                <button
                    type="button"
                    aria-pressed={xong}
                    disabled={khoa}
                    onClick={() => onDoi(!xong)}
                    className={`${LOP_NUT_PHU} inline-flex items-center gap-1.5 ${xong ? 'font-semibold' : ''}`}
                >
                    {xong && <PenTick />}
                    {xong ? t('khoaHoc.xong') : t('khoaHoc.chuaXong')}
                </button>
                )}
            </div>
            {k.clip && (
                <div className="mt-3 space-y-2">
                    {k.clip.audio_url ? (
                        <NgheFile src={k.clip.audio_url} nhan={t('khoaHoc.ngheKhoi')} />
                    ) : (
                        <DocLoiThoai lines={k.clip.lines ?? []} />
                    )}
                    <NutLink to={`/nghe/${k.clip.id}`} ve={ve}>{t('khoaHoc.chepChinhTa')}</NutLink>
                </div>
            )}
            {k.body &&
                (k.hidden ? (
                    <details className="mt-3">
                        <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t('khoaHoc.loiThoai')}</summary>
                        <VanBanMd chu={k.body} lang="de" className="mt-2" />
                    </details>
                ) : k.kind === 'grammar' ? (
                    <VanBanMd chu={k.body} nguPhap className="mt-4" />
                ) : (
                    <VanBanMd chu={k.body} lang="de" className="mt-3" />
                ))}
            {(k.set || k.lesson || k.topic) && (
                <div className="mt-4 flex flex-wrap gap-2">
                    {k.set && (
                        <NutLink chinh to={duongLamBo(k.set.slug, k.set.items, ve)}>
                            {t('khoaHoc.lamBai', { n: so(Math.min(k.set.items, CAU_MOT_LUOT)) })}
                        </NutLink>
                    )}
                    {k.set && k.set.items > CAU_MOT_LUOT && (
                        <NutLink to={duongLamBo(k.set.slug, k.set.items, ve, CAU_MOT_LUOT)}>
                            {t('khoaHoc.cauTu', { a: so(CAU_MOT_LUOT + 1), b: so(k.set.items) })}
                        </NutLink>
                    )}
                    {k.lesson && <NutLink to={`/ngu-phap/${encodeURIComponent(k.lesson.slug)}`} ve={ve}>{t('khoaHoc.moBaiNguPhap')}</NutLink>}
                    {k.topic && <NutLink to={`/chu-de/${encodeURIComponent(k.topic.slug)}`} ve={ve}>{t('khoaHoc.hocTuCuaBai')}</NutLink>}
                </div>
            )}
        </section>
    );
}
