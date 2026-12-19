import { ArrowRight, Coins, Flame } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { CardBox } from '../components/CardBox';
import { Choice } from '../components/Choice';
import { ChonCheDo } from '../components/ChonCheDo';
import { DaiBaoMoBan, DaiDieuKhoan, dayLabel, DenHanTheoChuDe, MuoiBonNgay, ThemHomNay } from '../components/HomNayChung';
import { Sheet } from '../components/Shell';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { InkSprig, Margin } from '../components/Vo';
import { laGiaoDienL } from '../lib/giaoDien';
import { HIEN_XU } from '../lib/xu';
import { khiNhanLo } from '../lib/hangCho';
import { soOnHomNay, type HomNayData } from '../lib/hoc';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { NEW_COUNTS, useStore, type NewCount } from '../state/store';
import { so, t } from '../i18n';
import { tGhep } from '../i18n/ghep';
import { HomNayL } from './HomNayL';

/** Hôm nay: giao diện L (đợt 4) dùng HomNayL; giao diện cũ giữ nguyên HomNayCu. */
export function HomNay() {
    return laGiaoDienL() ? <HomNayL /> : <HomNayCu />;
}

function HomNayCu() {
    const { season, settings, dispatch } = useStore();
    useTitle(t('khung.homNay'));
    const { duLieu, loi, taiLai } = useApi<{ data: HomNayData }>('/hom-nay');

    // Máy chủ vừa nhận thêm lượt chấm (gửi từ hàng chờ): tải lại số liệu
    useEffect(() => khiNhanLo(() => taiLai()), [taiLai]);

    if (!duLieu) {
        return (
            <Sheet className="px-5 md:px-8">
                <h1 className="sr-only">{t('khung.homNay')}</h1>
                {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}
            </Sheet>
        );
    }

    const d = duLieu.data;
    const newNext = settings.newPerSession === 'all' ? (d.new_topic?.new ?? 0) : Math.min(settings.newPerSession, d.new_available);
    const on = soOnHomNay(d);

    return (
        <Sheet className="overflow-hidden">
            <DaiDieuKhoan />
            <DaiBaoMoBan />
            <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:divide-x md:divide-line">
                <div className="pt-5 pb-6 md:pt-8 md:pb-8">
                    <Margin aside={<InkSprig season={season} size={40} />} className="pr-5 md:pr-8">
                        <p className="text-label text-ink-2">
                            {dayLabel(d.date)}
                            {/* G3 tuần 7: chuỗi và xu mở trang Thành tích */}
                            <Link
                                to="/thanh-tich"
                                className="ml-3 inline-flex min-h-11 items-center gap-3 align-middle tabular-nums underline-offset-2 hover:text-ink hover:underline"
                            >
                                <span className="inline-flex items-center gap-1">
                                    <Flame size={15} aria-hidden="true" className="text-pen" />
                                    {t('homNay.chuoi', { n: d.streak })}
                                </span>
                                {HIEN_XU && (
                                    <span className="inline-flex items-center gap-1">
                                        <Coins size={15} aria-hidden="true" className="text-warning-ink" />
                                        {t('homNay.xu', { n: so(d.coins) })}
                                    </span>
                                )}
                                <span className="sr-only">{`, ${t('homNay.xemThanhTich')}`}</span>
                            </Link>
                        </p>
                        <h1 className="mt-2 text-headline font-bold">
                            {on === 0 && newNext === 0
                                ? t('homNay.daOnHet')
                                : tGhep('homNay.homNayCo', { on: <Mark>{t('homNay.theCanOn', { n: on })}</Mark>, moi: <Mark>{t('homNay.tuMoiN', { n: newNext })}</Mark> })}
                        </h1>
                    </Margin>

                    <div className="mt-5 px-5 md:px-8">
                        <CardBox counts={d.levels} due={d.due_by_level} fresh={newNext} />
                        <TodayPanel d={d} newNext={newNext} />
                        <Choice<NewCount>
                            className="mt-6"
                            legend={t('homNay.soTuMoi')}
                            name="so-tu-moi"
                            value={settings.newPerSession}
                            onChange={(n) => dispatch({ type: 'settings', patch: { newPerSession: n } })}
                            options={NEW_COUNTS.map((n) => ({ value: n, label: n === 'all' ? t('chung.tatCa') : String(n) }))}
                        />
                    </div>
                </div>

                <div className="border-t border-line py-6 md:border-t-0 md:py-8">
                    <MuoiBonNgay days={d.days} />

                    <DenHanTheoChuDe topics={d.due_topics} />

                    <section aria-labelledby="che-do" className="mt-8 px-5 md:px-8">
                        <h2 id="che-do" className="text-title font-bold">{t('homNay.cheDoHoc')}</h2>
                        <div className="mt-3">
                            <ChonCheDo nhan={t('homNay.cheDoHoc')} />
                        </div>
                    </section>
                </div>
            </div>
        </Sheet>
    );
}

/** Chữ được tô như bút dạ quang mực tím nhạt dưới chân chữ. */
function Mark({ children }: { children: string | (string | number)[] }) {
    return <span className="bg-[linear-gradient(transparent_60%,var(--color-tim-tint)_60%)] text-tim">{children}</span>;
}

function TodayPanel({ d, newNext }: { d: HomNayData; newNext: number }) {
    const pct = d.goal === 0 ? 100 : Math.min(100, Math.round((d.reviewed_today / d.goal) * 100));
    const on = soOnHomNay(d);
    const nothing = on === 0 && newNext === 0;
    return (
        <>
            {nothing ? (
                <p className="mt-4 text-ink-2">
                    {tGhep('homNay.chonThemO', {
                        chuDe: (
                            <Link to="/chu-de" className="font-semibold text-ink underline underline-offset-2">
                                {t('khung.chuDe')}
                            </Link>
                        ),
                    })}
                </p>
            ) : (
                <Link to="/hoc" className="mt-4 flex min-h-14 w-full items-center justify-between gap-4 rounded-md bg-tim px-5 py-3 text-on-tim transition-colors duration-200 hover:bg-tim-strong">
                    <span className="text-title font-bold">{t('homNay.hocNgay')}</span>
                    <span className="flex items-center gap-2 text-label tabular-nums">
                        {t('homNay.denHanVaMoi', { denHan: on, moi: newNext })}
                        <ArrowRight size={20} aria-hidden="true" />
                    </span>
                </Link>
            )}
            {d.new_topic && (
                <p className="mt-3 text-label text-ink-2">
                    {t('homNay.dangHoc')}{' '}
                    <Link to={`/chu-de/${d.new_topic.slug}`} className="font-semibold text-ink underline underline-offset-2">
                        {d.new_topic.name}
                    </Link>
                </p>
            )}

            <div className="mt-6">
                <div className="flex items-baseline justify-between text-label">
                    <span id="muc-tieu" className="font-semibold">{t('homNay.mucTieuNgay')}</span>
                    <span className="tabular-nums text-ink-2">
                        {t('homNay.mucTieuDem', { da: d.reviewed_today, can: d.goal })}
                        {d.reviewed_today >= d.goal && ` · ${t('homNay.datMucTieu')}`}
                    </span>
                </div>
                <div
                    role="progressbar"
                    aria-labelledby="muc-tieu"
                    aria-valuemin={0}
                    aria-valuemax={d.goal}
                    aria-valuenow={Math.min(d.reviewed_today, d.goal)}
                    className="mt-2 h-2 overflow-hidden rounded-sm bg-sunken"
                >
                    <div className="h-full bg-tim transition-[width] duration-300" style={{ width: `${pct}%` }} />
                </div>
            </div>
            <ThemHomNay d={d} />
        </>
    );
}
