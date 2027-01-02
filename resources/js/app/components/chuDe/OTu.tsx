import { Eye, Volume2 } from 'lucide-react';
import { useId, useLayoutEffect, useRef } from 'react';
import { nghiaChinh } from '../../lib/luyen';
import type { TheTomTat } from '../../lib/noiDung';
import { useNghe } from '../../lib/useNghe';
import { useStore } from '../../state/store';
import { t } from '../../i18n';
import { DauMienPhi, moTaMienPhi } from '../ai/DauMienPhi';
import { AnhNho } from '../AnhTu';
import { TuDuc } from '../Article';
import { LinkThe } from '../LinkThe';

export type Che = 'none' | 'de' | 'vi';

export const LOP_TU = 'block font-display text-[calc(1.0625rem*var(--type-scale))] leading-tight font-bold break-words hyphens-auto';
export const LOP_NGHIA = 'mt-0.5 block text-label leading-snug break-words text-ink-2';
/** Phần bấm phủ hết ô, trừ nút nghe nằm trên. */
export const PHU_O = "after:absolute after:inset-0 after:content-['']";

/**
 * Mức thuộc của một từ (0 đến 5): một thanh liền, dài thêm sau mỗi lần nhớ đúng. Từ chưa học thì không vẽ gì (người dùng 29/12: "không hiển thị
 * chấm đứt"), chỉ trình đọc màn hình nghe "chưa học".
 */
export function VachThuoc({ muc }: { muc: number }) {
    const nhan = muc > 0 ? t('chuDeL.mucThuoc', { n: muc }) : t('tienDoThe.chuaHoc');
    if (muc <= 0) return <span data-muc={0} className="sr-only">{nhan}</span>;
    return (
        <span role="img" aria-label={nhan} data-muc={muc} className="mt-1.5 block h-1 w-20 overflow-hidden rounded-[2px] bg-line">
            <span className="block h-full rounded-[2px] bg-nhan-strong" style={{ width: `${Math.min(5, muc) * 20}%` }} />
        </span>
    );
}

/**
 * Một từ trong danh sách của chủ đề (đợt 27g): cả ô mở thẻ từ, nút nghe đứng riêng ở cuối. Đang che để tự kiểm thì chạm vào ô là hiện
 * phần bị che (ô không đổi chiều cao), chạm nữa mới mở thẻ; phần nào làm lộ đáp án (ảnh khi che nghĩa, nút nghe khi che tiếng Đức)
 * cũng ẩn theo.
 */
export function OTu({ the, che, moRa }: { the: TheTomTat; che: Che; moRa: () => void }) {
    const { settings } = useStore();
    const { dang, phat, loi } = useNghe();
    const uid = useId();
    const link = useRef<HTMLAnchorElement>(null);
    const vuaMo = useRef(false);
    const nghia = nghiaChinh(the, settings.langs);
    const tieng = (['vi', 'en', 'zh'] as const).find((l) => the.meanings[l] === nghia);
    const dangChe = che !== 'none';

    // Nút che vừa bấm đã nhường chỗ cho link của thẻ: đưa tiêu điểm sang để người dùng bàn phím không bị rơi mất chỗ
    useLayoutEffect(() => {
        if (dangChe || !vuaMo.current) return;
        vuaMo.current = false;
        link.current?.focus({ preventScroll: true });
    }, [dangChe]);

    const chuDuc = <TuDuc the={the} />;
    const chuNghia = (
        <span id={`${uid}-nghia`} lang={tieng} className={`${LOP_NGHIA} ${tieng === 'zh' ? 'font-zh' : ''}`}>
            {nghia}
        </span>
    );
    return (
        <li
            data-o-tu
            className="relative flex min-h-[4.25rem] items-center gap-2.5 rounded-md transition-colors duration-200 has-[[data-phu]:active]:bg-sunken"
        >
            <div className="min-w-0 flex-1 py-2">
                {dangChe ? (
                    <button
                        type="button"
                        data-phu
                        aria-label={che === 'vi' ? t('chuDeL.xemNghia', { tu: the.front }) : t('chuDe.xemTiengDuc', { nghia })}
                        onClick={() => {
                            vuaMo.current = true;
                            moRa();
                        }}
                        className={`lb-yen block w-full text-left ${PHU_O}`}
                    >
                        <span className={LOP_TU}>{che === 'de' ? <VachChe /> : chuDuc}</span>
                        {che === 'vi' ? (
                            <span className={LOP_NGHIA}>
                                <VachChe />
                            </span>
                        ) : (
                            chuNghia
                        )}
                    </button>
                ) : (
                    <>
                        <LinkThe ref={link} id={the.id} data-phu aria-describedby={moTaMienPhi(the, `${uid}-ai`, `${uid}-nghia`)} className={`lb-yen ${LOP_TU} ${PHU_O}`}>
                            {chuDuc}
                            <DauMienPhi the={the} id={`${uid}-ai`} />
                        </LinkThe>
                        {chuNghia}
                    </>
                )}
                <VachThuoc muc={the.box ?? 0} />
                {loi && (
                    <p role="status" className="mt-1 text-label text-danger-ink">
                        {loi}
                    </p>
                )}
            </div>
            {che !== 'vi' && <AnhNho the={the} className="rounded-sm" />}
            {che !== 'de' && (
                <button
                    type="button"
                    onClick={() => void phat(the.front, { url: the.audio })}
                    aria-busy={dang !== null}
                    aria-label={t('chuDeL.nghe', { tu: the.front })}
                    className="relative z-[1] grid size-11 shrink-0 place-items-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-sunken hover:text-ink"
                >
                    <Volume2 size={20} aria-hidden="true" className={dang !== null ? 'animate-pulse text-ink' : ''} />
                </button>
            )}
        </li>
    );
}

/** Chỗ chữ đang che: một vạch xám nằm gọn trong dòng chữ nó thay, nên lúc hiện ra ô không cao lên. */
function VachChe() {
    return (
        <span aria-hidden="true" data-che className="flex h-[1lh] items-center">
            <span className="flex h-[1.2em] w-32 items-center rounded-[5px] bg-sunken pl-1.5 text-ink-2">
                <Eye className="size-[1em]" />
            </span>
        </span>
    );
}
