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
        <div data-tien-do className="-mx-5 md:-mx-8">
            <div className="mt-4 space-y-2 px-5 md:px-8">
                {(tongQuan?.moved_up_today ?? 0) > 0 && <p className="font-semibold">{t('tienDo.lenHomNay', { n: tongQuan!.moved_up_today })}</p>}
                <p className="text-label text-ink-2">{t('tienDo.moc', { con: moc - dinh, moc })}</p>
                <div
                    role="progressbar"
                    aria-label={t('tienDo.mocNhan')}
                    aria-valuemin={truoc}
                    aria-valuemax={moc}
                    aria-valuenow={dinh}
                    className="h-1.5 max-w-sm overflow-hidden rounded-pill bg-sunken"
                >
                    <div className="h-full origin-left bg-tim transition-transform duration-500" style={{ transform: `scaleX(${(dinh - truoc) / Math.max(1, moc - truoc)})` }} />
                </div>
            </div>
            <div className="mt-6">
                <MuoiBonNgay days={d.days} />
            </div>
            <DuongLenNui levels={d.levels} due={d.due_by_level} fresh={newNext} />
            <div className="px-5 md:px-8">
                {/* Đợt 16: khối này nằm cuối Hôm nay, nơi đã có thẻ Lộ trình học và link khoá học */}
                <ThemHomNay d={d} coKhoaHoc={false} />
            </div>
            <DenHanTheoChuDe topics={d.due_topics} />
        </div>
    );
}
