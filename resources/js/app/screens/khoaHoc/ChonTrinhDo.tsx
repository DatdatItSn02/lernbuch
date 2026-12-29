// Lộ trình học đợt 1 (docs/viec-lo-trinh-hoc-dot-1.md mục 4.2): người học mới chọn trình độ A1–C2 cho lộ trình.
// Giao diện L đợt 27: chỉ hiện một lần cho người mới; đổi về sau bằng phiếu trình độ ở Lộ trình.
import { ArrowRight, Lock } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { datTrinhDo, type HocTiep } from '../../lib/khoaHoc';
import { TEN_CAP } from '../../lib/noiDung';
import { t, type Khoa } from '../../i18n';

const ANH_CHANG: Record<number, string> = {
    1: '/img/chang/0-800.jpg',
    2: '/img/chang/1-800.jpg',
    3: '/img/chang/2-800.jpg',
    4: '/img/chang/3-800.jpg',
    5: '/img/chang/4-800.jpg',
    6: '/anh/bia/dinh-nui-600.jpg',
};

export function ChonTrinhDo({ cac, khoaCap, onXong }: { cac: number[]; khoaCap: Set<number>; onXong: (level: number | null, next: HocTiep | null) => void }) {
    const uid = useId();
    const [chon, datChon] = useState<number | null>(cac.length > 0 ? Math.min(...cac) : null);
    const [dangGui, datDangGui] = useState(false);
    const [loi, datLoi] = useState(false);

    const gui = async (e: FormEvent) => {
        e.preventDefault();
        if (chon === null) return;
        datDangGui(true);
        datLoi(false);
        try {
            const r = await datTrinhDo(chon);
            onXong(r.data.level, r.data.next);
        } catch {
            datLoi(true);
        } finally {
            datDangGui(false);
        }
    };

    return (
        <form onSubmit={(e) => void gui(e)}>
            <fieldset>
                <legend className="font-display text-headline font-bold">{t('khoaHoc.chonTrinhDo')}</legend>
                <div className="mt-4 grid gap-2.5 md:grid-cols-2 md:gap-3.5 lg:mt-5 lg:grid-cols-3 lg:gap-5">
                    {cac.map((cap) => (
                        <label
                            key={cap}
                            className={`flex min-h-19 cursor-pointer flex-wrap items-center gap-x-3.5 overflow-hidden rounded-lg border-[1.5px] px-4 py-3 transition-shadow duration-200 lg:pt-0 lg:pb-4 ${chon === cap ? 'border-ink bg-tim-tint shadow-raised' : 'border-line bg-sheet hover:border-line-strong hover:shadow-sheet'}`}
                        >
                            {/* 29/12: sáu chặng là sáu ảnh từ thung lũng lên đỉnh, như lộ trình ở trang giới thiệu; điện thoại chỉ có chữ cho gọn */}
                            <span aria-hidden="true" className="-mx-4 mb-4 hidden h-[clamp(7rem,19dvh,12rem)] basis-[calc(100%+2rem)] bg-sunken bg-cover bg-center lg:block" style={{ backgroundImage: `url(${ANH_CHANG[cap] ?? ANH_CHANG[1]})` }} />
                            <input type="radio" name={`${uid}-cap`} value={cap} checked={chon === cap} onChange={() => datChon(cap)} className="size-5 shrink-0 accent-ink" />
                            <b className="w-10 shrink-0 font-display text-headline leading-none font-bold">{TEN_CAP[cap] ?? cap}</b>
                            <span className="min-w-0 flex-1 text-label leading-snug">
                                {t(`khoaHoc.capMoTa.${cap}` as Khoa)}
                                {khoaCap.has(cap) && (
                                    <span className="mt-1 flex items-center gap-1 font-semibold text-ink-2">
                                        <Lock size={14} aria-hidden="true" />
                                        {t('khoaHoc.capCanGoi')}
                                    </span>
                                )}
                            </span>
                        </label>
                    ))}
                </div>
            </fieldset>
            {loi && (
                <p role="alert" className="mt-3 font-semibold text-danger">
                    {t('khoaHoc.khongLuuDuoc')}
                </p>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1">
                <button
                    type="submit"
                    disabled={dangGui || chon === null}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-6 font-bold text-on-nhan hover:bg-nhan-strong disabled:opacity-60 max-sm:w-full"
                >
                    {t('khoaHoc.batDauHoc')}
                    <ArrowRight size={20} aria-hidden="true" />
                </button>
                {/* Lộ trình học đợt 4: chưa chắc thì làm bài kiểm tra xếp trình độ */}
                <Link to="/khoa-hoc/xep-trinh-do" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-3">
                    {t('xepTrinhDo.loiVao')}
                </Link>
            </div>
        </form>
    );
}
