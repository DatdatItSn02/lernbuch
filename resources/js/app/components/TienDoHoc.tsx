import { DuongLenNui } from './DuongLenNui';
import { DenHanTheoChuDe, MuoiBonNgay, ThemHomNay } from './HomNayChung';
import { LoiTai } from './TaiNoiDung';
import { mocKe } from '../lib/chang';
import type { HomNayData } from '../lib/hoc';
import { useApi } from '../lib/useApi';
import { useStore } from '../state/store';
import { t } from '../i18n';

/**
 * Phần đầu khối Tiến độ (giao diện L, đợt 4, 5c; từ đợt 16 nằm cuối màn Hôm nay): dòng tóm tắt (lên chặng hôm nay, mốc kế tiếp), lịch 14 ngày
 * dạng cột, đường lên đỉnh (sáu chặng), các dòng nhắc, đến hạn theo chủ đề. Dữ liệu từ /hom-nay và /tien-do.
 */
export function TienDoHoc() {
    const { settings } = useStore();
    const { duLieu, loi, taiLai } = useApi<{ data: HomNayData }>('/hom-nay');
    const tongQuan = useApi<{ data: { moved_up_today: number } }>('/tien-do').duLieu?.data;

    if (!duLieu) {
        // Khung chờ cao gần bằng nội dung thật để trang không nhảy khi dữ liệu về
        return loi ? <LoiTai loi={loi} taiLai={taiLai} className="mt-6" /> : <div aria-hidden="true" className="mt-6 h-96 animate-pulse rounded-lg bg-sunken motion-reduce:animate-none" />;
    }

    const d = duLieu.data;
    const newNext = settings.newPerSession === 'all' ? (d.new_topic?.new ?? 0) : Math.min(settings.newPerSession, d.new_available);
    const dinh = d.levels[5] ?? 0;
    const moc = mocKe(dinh);
    const truoc = [0, 10, 25, 50, 100, 250, 500, 1000].filter((m) => m < moc).pop() ?? 0;

    return (
        <div data-tien-do>
            <div className="mt-2 space-y-2">
                {(tongQuan?.moved_up_today ?? 0) > 0 && <p className="font-semibold">{t('tienDo.lenHomNay', { n: tongQuan!.moved_up_today })}</p>}
                <p className="text-label text-ink-2">{t('tienDo.moc', { con: moc - dinh, moc })}</p>
                <div
                    role="progressbar"
                    aria-label={t('tienDo.mocNhan')}
                    aria-valuemin={truoc}
                    aria-valuemax={moc}
                    aria-valuenow={dinh}
                    className="h-1.5 max-w-sm overflow-hidden rounded-pill bg-line"
                >
                    <div className="h-full origin-left bg-nhan-strong transition-transform duration-500" style={{ transform: `scaleX(${(dinh - truoc) / Math.max(1, moc - truoc)})` }} />
                </div>
            </div>
            {/* Đợt 27: máy tính hai cột thẳng hàng với hai khối việc ở trên; điện thoại giữ thứ tự 14 ngày, đường lên đỉnh, đến hạn */}
            <div className="mt-5 grid gap-x-5 gap-y-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-rows-[auto_1fr]">
                <MuoiBonNgay days={d.days} className="rounded-lg border border-line bg-sheet px-3 py-4.5 min-[22.5rem]:px-4.5 md:p-6" />
                <DuongLenNui levels={d.levels} due={d.due_by_level} fresh={newNext} className="lg:col-start-2 lg:row-span-2 lg:row-start-1" />
                <div className="space-y-6 lg:col-start-1 lg:row-start-2">
                    {/* Đợt 16: khối này nằm cuối Hôm nay, nơi đã có khối bài mới của lộ trình */}
                    <ThemHomNay d={d} coKhoaHoc={false} className="" />
                    <DenHanTheoChuDe topics={d.due_topics} className="" />
                </div>
            </div>
        </div>
    );
}
