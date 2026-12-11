import { CardBox } from './CardBox';
import { DenHanTheoChuDe, MuoiBonNgay, ThemHomNay } from './HomNayChung';
import { LoiTai } from './TaiNoiDung';
import type { HomNayData } from '../lib/hoc';
import { useApi } from '../lib/useApi';
import { useStore } from '../state/store';
import { t } from '../i18n';

/**
 * Phần đầu màn Tiến độ (giao diện L, đợt 4; /thanh-tich): những gì Hôm nay cũ có mà Hôm nay L bỏ đi. Lịch 14 ngày, sáu mức
 * thẻ, đến hạn theo chủ đề, các dòng nhắc (câu sai, thẻ tạm ngưng, lộ trình, kỹ năng, mục tiêu cấp). Dữ liệu từ /hom-nay.
 */
export function TienDoHoc() {
    const { settings } = useStore();
    const { duLieu, loi, taiLai } = useApi<{ data: HomNayData }>('/hom-nay');

    if (!duLieu) {
        // Khung chờ cao gần bằng nội dung thật để trang không nhảy khi dữ liệu về
        return loi ? <LoiTai loi={loi} taiLai={taiLai} className="mt-6" /> : <div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-lg bg-sunken motion-reduce:animate-none" />;
    }

    const d = duLieu.data;
    const newNext = settings.newPerSession === 'all' ? (d.new_topic?.new ?? 0) : Math.min(settings.newPerSession, d.new_available);

    return (
        <div data-tien-do className="-mx-5 md:-mx-8">
            <div className="mt-6">
                <MuoiBonNgay days={d.days} />
            </div>
            <section aria-labelledby="td-sau-muc" className="mt-8 px-5 md:px-8">
                <h2 id="td-sau-muc" className="text-title font-bold">
                    {t('tienDo.sauMuc')}
                </h2>
                <div className="mt-3">
                    <CardBox counts={d.levels} due={d.due_by_level} fresh={newNext} />
                </div>
                <ThemHomNay d={d} />
            </section>
            <DenHanTheoChuDe topics={d.due_topics} />
        </div>
    );
}
