// Giao diện L, đợt 18a (docs/viec-giao-dien-l-dot-18.md mục 2b): cảnh mở đầu một màn luyện tập, nền box. Ảnh chỉ là dải trên
// cùng, tan vào nền; không chữ nào nằm trên ảnh (người dùng 22/12): khối chữ bắt đầu từ mép dưới của dải ảnh.
import { useState, type ReactNode, type Ref } from 'react';
import { bia as layBia } from '../lib/bia';
import { AnhPhu } from './OAnh';

/** Nút vuông 44px đặt trên ảnh (đóng, quay lại). */
export const NUT_TREN_CANH = 'flex size-11 shrink-0 items-center justify-center rounded-md bg-[color-mix(in_oklch,var(--color-box)_80%,transparent)] text-on-box transition-colors duration-200 hover:bg-box';

/** rong: cảnh rộng hết khối chứa nó (bài đọc, nghe hiểu nằm trong khung app), ảnh cao 150px. */
export function CanhBai({ ten, dau, children, khungRef, rong = false }: { ten: string; dau?: ReactNode; children?: ReactNode; khungRef?: Ref<HTMLDivElement>; rong?: boolean }) {
    const b = layBia(ten);
    const [loi, setLoi] = useState(false);
    return (
        <header data-canh className={`w-full overflow-hidden bg-box text-on-box md:rounded-lg ${rong ? '' : 'mx-auto max-w-[640px] md:mt-6'}`}>
            <div data-canh-anh className={`relative overflow-hidden ${rong ? 'h-[120px] md:h-[150px]' : 'h-[104px]'}`}>
                {b && !loi && (
                    <span aria-hidden="true" className="lb-anh absolute inset-0">
                        <AnhPhu b={b} sizes={rong ? '(min-width: 768px) 720px, 100vw' : '(min-width: 640px) 640px, 100vw'} uuTien onLoi={() => setLoi(true)} />
                    </span>
                )}
                <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-[linear-gradient(to_bottom,color-mix(in_oklch,var(--color-box)_62%,transparent),color-mix(in_oklch,var(--color-box)_10%,transparent)_48%,var(--color-box))]"
                />
                {dau && <div className="relative flex items-center gap-3 px-4 pt-3.5">{dau}</div>}
            </div>
            <div data-canh-chu ref={khungRef} className="px-5 pb-5">
                {children}
            </div>
        </header>
    );
}
