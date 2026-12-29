// Giao diện L, đợt 18b: lời thoại kiểu lời bài hát trên nền box (bản mẫu design/mau/luyen-tap.html màn 2). Câu đang đọc lớn, sáng,
// chữ đang đọc có nền mơ; bản dịch mở ngay dưới câu đó. Bấm một câu là nghe từ câu đó.
// 29/12: hội thoại hai người thành hai phía như đang nhắn tin: nhìn là biết ai nói, và dùng hết bề ngang màn máy tính.
import { useEffect, useRef, type ReactNode } from 'react';
import { chuTheoViTri } from '../../lib/docDong';
import { tiengDich } from '../../lib/soanMd';
import { so, t } from '../../i18n';
import { giamChuyenDong } from '../../state/store';

export type DongLoi = { id: number | string; ai?: string | null; chu: string; dich?: string | null; /** Cách vẽ lúc không đọc (chữ đậm của khoá học). */ hien?: ReactNode };

/** Người học vừa tự cuộn trong chừng này thì không giành lại. */
export const NHUONG_CUON_MS = 3000;

export function LoiBaiHat({
    ds,
    nay,
    kyTu,
    dang,
    khoa = false,
    onBam,
    cauNay,
}: {
    ds: DongLoi[];
    /** Câu đang chọn; null: chưa chọn câu nào (chưa phát, hay máy không đọc được). */
    nay: number | null;
    kyTu: number;
    dang: boolean;
    /** Chưa phát được (video chưa tải, máy phát lỗi). */
    khoa?: boolean;
    onBam: (i: number) => void;
    /** Nội dung câu đang chọn lúc dừng: bấm chữ thì tra, bấm chỗ trống cạnh chữ vẫn là nghe câu đó. */
    cauNay?: (d: DongLoi, i: number) => ReactNode;
}) {
    const dong = useRef<(HTMLLIElement | null)[]>([]);
    const tayCuon = useRef(0);
    const lanDau = useRef(true);
    const nguoi = [...new Set(ds.map((d) => d.ai ?? '').filter(Boolean))];

    useEffect(() => {
        const cuon = () => {
            tayCuon.current = Date.now();
        };
        window.addEventListener('wheel', cuon, { passive: true });
        window.addEventListener('touchmove', cuon, { passive: true });
        return () => {
            window.removeEventListener('wheel', cuon);
            window.removeEventListener('touchmove', cuon);
        };
    }, []);

    // Câu đang đọc luôn ở giữa màn; lúc mới mở thì đứng yên
    useEffect(() => {
        if (lanDau.current) {
            lanDau.current = false;
            return;
        }
        if (nay === null || Date.now() - tayCuon.current < NHUONG_CUON_MS) return;
        dong.current[nay]?.scrollIntoView?.({ block: 'center', behavior: giamChuyenDong() ? 'auto' : 'smooth' });
    }, [nay]);

    return (
        <ol aria-label={t('nghe.dsCau')} className={nguoi.length > 1 ? 'grid gap-2' : 'space-y-1'}>
            {ds.map((d, i) => {
                const la = i === nay;
                const o = la ? 'nay' : dang && nay !== null ? (i < nay ? 'da' : 'chua') : 'nghi';
                const phia = d.ai ? nguoi.indexOf(d.ai) : -1;
                const phai = phia === 1;
                const lienNguoi = i > 0 && ds[i - 1].ai === d.ai;
                const haiPhia = nguoi.length > 1 && phia >= 0;
                return (
                    <li
                        key={d.id}
                        ref={(el) => {
                            dong.current[i] = el;
                        }}
                        aria-current={la ? 'true' : undefined}
                        data-dong={o}
                        className={
                            haiPhia
                                ? `relative w-fit max-w-[88%] min-w-28 rounded-lg px-4 py-2.5 transition-colors duration-200 md:max-w-[78%] ${phai ? 'justify-self-end rounded-br-[5px]' : 'rounded-bl-[5px]'} ${
                                      la ? 'bg-on-box/16 shadow-[inset_0_0_0_2px_var(--color-nhan)]' : phai ? 'bg-on-box/12 hover:bg-on-box/18' : 'bg-on-box/6 hover:bg-on-box/12'
                                  } ${lienNguoi ? '' : 'mt-1 first:mt-0'}`
                                : 'relative rounded-md py-2.5 transition-colors duration-200 hover:bg-on-box/6'
                        }
                    >
                        <button
                            type="button"
                            disabled={khoa}
                            onClick={() => onBam(i)}
                            aria-label={t('nghe.ngheTuCau', { n: so(i + 1) })}
                            className="absolute inset-0 rounded-[inherit] disabled:cursor-default"
                        />
                        {d.ai && (
                            <p className={`pointer-events-none flex items-center gap-2 text-label text-on-box-2 ${lienNguoi && haiPhia ? 'sr-only' : ''}`}>
                                <span
                                    aria-hidden="true"
                                    className={`grid size-[22px] place-items-center rounded-[6px] font-bold ${phai ? 'bg-nhan text-on-nhan' : 'bg-on-box text-box'}`}
                                >
                                    {d.ai.slice(0, 1).toUpperCase()}
                                </span>
                                <strong>{d.ai}</strong>
                            </p>
                        )}
                        <div
                            lang="de"
                            className={`font-display leading-snug font-bold break-words transition-[font-size,opacity] duration-300 motion-reduce:transition-none ${
                                la ? (haiPhia ? 'text-[1.5rem]' : 'text-[1.75rem]') : `pointer-events-none ${haiPhia ? 'text-[1.125rem]' : 'text-[1.25rem]'}`
                            } ${o === 'da' ? 'opacity-70' : o === 'chua' ? 'opacity-55' : ''} ${d.ai && !(lienNguoi && haiPhia) ? 'mt-1' : ''}`}
                        >
                            {la && dang ? <ChuDangDoc chu={d.chu} kyTu={kyTu} /> : la && cauNay ? <div className="pointer-events-none relative [&_[data-o]]:pointer-events-auto [&_[data-o][aria-expanded=false]:hover]:bg-on-box/15! [&_[role=region]]:pointer-events-auto">{cauNay(d, i)}</div> : (d.hien ?? d.chu)}
                        </div>
                        {la && d.dich && (
                            <p lang={tiengDich(d.dich)} className="pointer-events-none mt-1 text-on-box-2 italic">
                                {d.dich}
                            </p>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}

function ChuDangDoc({ chu, kyTu }: { chu: string; kyTu: number }) {
    return (
        <p className="pointer-events-none">
            {chuTheoViTri(chu, kyTu).map((x, i) =>
                x.o === 'trang' ? (
                    x.chu
                ) : (
                    <span key={i} data-chu={x.o} className={x.o === 'nay' ? 'rounded-[6px] bg-nhan text-on-nhan shadow-[0_0_0_3px_var(--color-nhan)]' : x.o === 'chua' ? 'text-on-box-2' : ''}>
                        {x.chu}
                    </span>
                ),
            )}
        </p>
    );
}
