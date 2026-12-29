import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { AnhCuaNgay } from '../components/AnhNgay';
import { DaiBaoMoBan, DaiDieuKhoan } from '../components/HomNayChung';
import { KhungXuong, Xuong } from '../components/KhungXuong';
import { LoiTai } from '../components/TaiNoiDung';
import { LOP_KHUNG_NGANG, useAnhHomNay } from '../lib/anhNgay';
import { gioO, loiChao } from '../lib/gioHoc';
import { khiNhanLo } from '../lib/hangCho';
import { soOnHomNay, type HomNayData } from '../lib/hoc';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { useStore } from '../state/store';
import { laKhachChung, useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';
import { KhoiBaiMoi } from './homNay/KhoiBaiMoi';
import { KhoiOnThe } from './homNay/KhoiOnThe';
import { ID_TIEN_DO, KhoiTienDo } from './ThanhTich';

/** 29/12: rộng bằng khung của mọi màn khác và của thanh trên (--sheet-max), hai khối việc nằm trọn trong màn đầu của máy tính. */
const LE = 'mx-auto w-full px-5 md:px-0';
const HAI_KHOI = 'grid gap-3.5 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-5';

/** Tên để chào: tên quá dài thì chào không tên (điện thoại xuống ba dòng); khách không có tên. */
const tenChao = (ten: string | undefined, khach: boolean | undefined) => (!khach && ten && ten.trim() !== '' && ten.trim().length <= 18 ? `, ${ten.trim()}` : '');

/**
 * Hôm nay (giao diện L, đợt 27, người dùng 23/12): ảnh của ngày phủ hết bề ngang, lời chào, hai khối việc khác hẳn nhau để không
 * bấm nhầm (bài mới của lộ trình, ôn thẻ từ), rồi Tiến độ (id tien-do; /thanh-tich chuyển về /hom-nay#tien-do). Chuỗi ngày nằm ở
 * thanh trên (components/LuaChuoi.tsx).
 */
export function HomNayL() {
    const { settings } = useStore();
    const { toi, datChuoi } = useTaiKhoan();
    useTitle(t('khung.homNay'));
    const { duLieu, loi, taiLai } = useApi<{ data: HomNayData }>('/hom-nay');
    const taiAnh = useAnhHomNay();
    const anh = taiAnh.duLieu?.data ?? null;
    // Ảnh đang về thì giữ sẵn chỗ để hai khối việc không bị đẩy xuống
    const choAnh = taiAnh.duLieu === undefined && taiAnh.loi === null;
    const d = duLieu?.data;

    useEffect(() => khiNhanLo(() => taiLai()), [taiLai]);
    useEffect(() => {
        if (d) datChuoi(d.streak, d.reviewed_today > 0);
    }, [d, datChuoi]);

    // Đợt 16: /hom-nay#tien-do (từ /thanh-tich, mục Tiến độ của ô Tài khoản) cuộn tới khối Tiến độ
    const { hash, key } = useLocation();
    const coDuLieu = d !== undefined;
    useEffect(() => {
        if (hash !== `#${ID_TIEN_DO}` || !coDuLieu) return;
        document.getElementById(ID_TIEN_DO)?.scrollIntoView?.({ block: 'start' });
    }, [hash, key, coDuLieu]);

    const khungAnh = `${LOP_KHUNG_NGANG} rounded-none`;

    if (!d) {
        return (
            <div className="lb-bo-cu md:-mt-6">
                <h1 className="sr-only">{t('khung.homNay')}</h1>
                {loi ? (
                    <div className={`${LE} pt-6`}>
                        <LoiTai loi={loi} taiLai={taiLai} />
                    </div>
                ) : (
                    <KhungXuong>
                        <Xuong className={khungAnh} />
                        <div className={`${LE} pt-6 pb-10`}>
                            <Xuong className="h-8 w-56" />
                            <div className={`mt-4 ${HAI_KHOI}`}>
                                <Xuong className="h-60 rounded-lg" />
                                <Xuong className="h-60 rounded-lg" />
                            </div>
                        </div>
                    </KhungXuong>
                )}
            </div>
        );
    }

    const moi = settings.newPerSession === 'all' ? (d.new_topic?.new ?? 0) : Math.min(settings.newPerSession, d.new_available);
    // Khối bài mới: có bài học tiếp, hoặc chưa chọn trình độ (lời mời). Học hết hay cấp đang khoá: không có khối này
    const tiep = d.course?.next ?? null;
    const coBai = tiep !== null || d.course?.level === null;

    return (
        <div data-hom-nay-l className="lb-bo-cu md:-mt-6">
            <DaiDieuKhoan />
            <DaiBaoMoBan />
            {anh ? (
                <section aria-label={t('anhNgay.tieuDe')}>
                    <AnhCuaNgay anh={anh} kieu="ngang" />
                </section>
            ) : (
                choAnh && <Xuong className={khungAnh} />
            )}
            <div className={`${LE} pb-10 ${anh || choAnh ? 'pt-4 md:pt-5' : 'pt-6 md:pt-10'}`}>
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                    <h1 lang="de" className="text-headline font-bold md:text-[calc(2.1rem*var(--type-scale))]">
                        {`${loiChao(gioO(d.timezone))}${tenChao(toi?.name, laKhachChung(toi))}!`}
                    </h1>
                    {anh && anh.words.length > 0 && (
                        <Link to="/anh-hom-nay" className="inline-flex min-h-11 shrink-0 items-center text-label font-semibold underline underline-offset-3">
                            {t('anhNgay.nTu', { n: anh.words.length })}
                        </Link>
                    )}
                </div>
                <div className={`mt-3.5 md:mt-3 ${coBai ? HAI_KHOI : 'md:max-w-2xl'}`}>
                    {coBai && <KhoiBaiMoi tiep={tiep} />}
                    <KhoiOnThe on={soOnHomNay(d)} moi={moi} da={d.reviewed_today} can={d.goal} toi={toi} chinh={!coBai} />
                </div>
            </div>
            <KhoiTienDo />
        </div>
    );
}
