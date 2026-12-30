import { ArrowRight, Route } from 'lucide-react';
import { Link } from 'react-router';
import { OBieuTuong } from './OBieuTuong';
import { ThanhDoan } from '../../components/ThanhDoan';
import { bia, biaChuong, duongBia, type Bia } from '../../lib/bia';
import type { BaiHocTiep } from '../../lib/hoc';
import { soChuong } from '../../lib/khoaHoc';
import { t } from '../../i18n';

/**
 * Việc thứ nhất của Hôm nay (đợt 27): bài mới của lộ trình. Khối tối, có ảnh chương, nút màu mơ là nút chính duy nhất của màn.
 * tiep null: chưa chọn trình độ, khối thành lời mời chọn.
 */
export function KhoiBaiMoi({ tiep }: { tiep: BaiHocTiep | null }) {
    const bai = tiep?.lessons ?? [];
    const so = tiep ? soChuong(tiep.chapter) : null;
    return (
        <section
            aria-labelledby="v-bai"
            data-khoi-bai-moi
            className="grid grid-cols-[minmax(0,1fr)_4rem] gap-x-3.5 rounded-lg bg-box p-4.5 text-on-box shadow-raised min-[22.5rem]:grid-cols-[minmax(0,1fr)_5.5rem] md:content-between md:p-6 lg:min-h-60 lg:grid-cols-[13.75rem_minmax(0,1fr)] lg:content-normal lg:gap-x-6 dark:bg-tim-tint"
        >
            <AnhKhoi b={tiep ? biaChuong(tiep.chapter) : bia('ch-01')} chu={so} />
            <div className="col-start-1 row-start-1 lg:col-start-2 lg:self-end">
                <h2 id="v-bai" className="flex items-center gap-2.5 text-title font-bold">
                    <OBieuTuong icon={Route} className="bg-nhan text-on-nhan" />
                    {t('homNayL.baiMoi')}
                </h2>
                {tiep ? (
                    <>
                        <p lang="de" className="mt-3 text-headline leading-tight font-bold text-balance">
                            {tiep.title_de}
                        </p>
                        <p className="mt-0.5 text-label text-on-box-2 tabular-nums">
                            {tiep.no && bai.length > 0 ? t('homNayL.chuongBai', { chuong: so ?? '', bai: tiep.no, tong: bai.length }) : t('homNayL.chuongSo', { chuong: so ?? '' })}
                        </p>
                    </>
                ) : (
                    <p className="mt-3 text-headline leading-tight font-bold">{t('homNayL.batDauTuDau')}</p>
                )}
            </div>
            <div className="col-span-2 row-start-2 lg:col-span-1 lg:col-start-2 lg:self-start">
                {tiep && bai.length > 0 && (
                    <ThanhDoan
                        ngat
                        xong={bai}
                        dang={(tiep.no ?? 0) - 1}
                        nen="toi"
                        nhan={t('homNayL.doanBai', { xong: bai.filter(Boolean).length, tong: bai.length })}
                        className="mt-3.5 lg:max-w-90"
                    />
                )}
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <Link
                        to={tiep ? `/khoa-hoc/${tiep.chapter}/${tiep.section}/hoc` : '/khoa-hoc'}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-5 font-bold whitespace-nowrap text-on-nhan hover:bg-nhan-strong"
                    >
                        {t(tiep ? 'homNayL.vaoBai' : 'homNayL.chonTrinhDo')}
                        <ArrowRight size={20} aria-hidden="true" />
                    </Link>
                    {tiep && (
                        <Link to="/khoa-hoc" className="inline-flex min-h-11 items-center text-label font-semibold text-on-box underline underline-offset-3">
                            {t('homNayL.xemLoTrinh')}
                        </Link>
                    )}
                </div>
            </div>
        </section>
    );
}

/** Ảnh bìa chương; chương chưa có ảnh thì ô số chương. Chỉ để trang trí nên không có chữ thay ảnh. */
function AnhKhoi({ b, chu }: { b: Bia | null; chu: number | null }) {
    return (
        <div aria-hidden="true" className="relative col-start-2 row-start-1 size-16 overflow-hidden rounded-md bg-tim-tint min-[22.5rem]:size-22 lg:col-start-1 lg:row-span-2 lg:size-auto" style={b ? { backgroundColor: b.mau } : undefined}>
            {b ? (
                <img
                    src={duongBia(b.ten, 600)}
                    alt=""
                    decoding="async"
                    className="absolute inset-0 size-full object-cover"
                    style={{ objectPosition: `${b.focus[0]}% ${b.focus[1]}%` }}
                />
            ) : (
                <span className="absolute inset-0 grid place-items-center text-headline font-bold text-pen tabular-nums lg:text-display">{chu}</span>
            )}
        </div>
    );
}
