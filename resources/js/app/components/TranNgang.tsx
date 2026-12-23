import type { ComponentProps } from 'react';

/**
 * Dải phủ hết bề ngang màn hình, sát thanh trên, nằm trong khung nội dung có lề (đợt 27): khối tối đầu màn Lộ trình, trang chương.
 * className là nền và màu chữ; nội dung bên trong thẳng lề với phần còn lại của màn.
 */
export function TranNgang({ children, className = '', ...thuoc }: ComponentProps<'section'>) {
    return (
        <section {...thuoc} className={`relative left-1/2 w-screen -translate-x-1/2 md:-mt-6 ${className}`}>
            <div className="mx-auto w-full max-w-[var(--sheet-max)] px-5 md:px-14">{children}</div>
        </section>
    );
}
