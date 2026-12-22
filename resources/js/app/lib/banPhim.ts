// Giao diện L, đợt 18a (docs/viec-giao-dien-l-dot-18.md mục 3): bàn phím ảo và ô gõ tiếng Đức.
import { useEffect, useLayoutEffect, useState } from 'react';

/** Chiều cao phần bị bàn phím ảo che (px); 0 khi không có. Ghi vào --day-ban-phim trên <html>. */
export function useBanPhim(): number {
    const [cao, setCao] = useState(0);
    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return;
        const goc = document.documentElement;
        const tinh = () => {
            // Đang phóng to bằng hai ngón thì khung nhìn cũng nhỏ lại, không phải bàn phím
            const c = vv.scale > 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
            goc.style.setProperty('--day-ban-phim', `${c}px`);
            setCao(c);
        };
        vv.addEventListener('resize', tinh);
        vv.addEventListener('scroll', tinh);
        tinh();
        return () => {
            vv.removeEventListener('resize', tinh);
            vv.removeEventListener('scroll', tinh);
            goc.style.removeProperty('--day-ban-phim');
        };
    }, []);
    return cao;
}

/** Chữ có dấu tiếng Việt (gõ Telex biến ee, aa, w, dd): không kể ä ö ü của tiếng Đức và é của Café. */
export function coDauTiengViet(chu: string): boolean {
    const conLai = chu.normalize('NFD').replace(/[aou]\u0308|e\u0301(?![\u0300-\u036f])/gi, '');
    return /đ|[\u0300-\u0304\u0306\u0309\u031B\u0323]/i.test(conLai);
}

/** Máy chạm: con trỏ chính là ngón tay (điện thoại, iPad). */
export const mayCham = () => typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

/** Màn có thanh riêng ở đáy (ngăn kéo câu hỏi, máy phát): thanh điều hướng của điện thoại nhường chỗ (resources/css/app.css). */
export function useAnDieuHuong(kieu: 'thu' | 'mo'): void {
    useLayoutEffect(() => {
        const goc = document.documentElement;
        goc.dataset.lamBai = kieu;
        return () => {
            delete goc.dataset.lamBai;
        };
    }, [kieu]);
}

export type OGo = HTMLInputElement | HTMLTextAreaElement;

/** Thuộc tính của mọi ô gõ tiếng Đức; data-go-duc là dấu để thanh nhập (components/ThanhNhap.tsx) nhận ra ô. */
export const O_GO_DUC = {
    lang: 'de',
    autoComplete: 'off',
    autoCapitalize: 'off',
    autoCorrect: 'off',
    spellCheck: false,
    'data-go-duc': '',
} as const;

/** Chèn chữ tại con trỏ như người dùng gõ (React nhận qua sự kiện input); ô khoá hay đầy thì thôi. */
export function chenVaoO(o: OGo | null, chu: string): void {
    if (!o || o.readOnly || o.disabled) return;
    const a = o.selectionStart ?? o.value.length;
    const b = o.selectionEnd ?? a;
    if (o.maxLength >= 0 && o.value.length - (b - a) + chu.length > o.maxLength) return;
    o.focus();
    o.setRangeText(chu, a, b, 'end');
    o.dispatchEvent(new Event('input', { bubbles: true }));
    o.setSelectionRange(a + chu.length, a + chu.length);
}

export type NutNhap = { nhan: string; onClick: () => void; disabled?: boolean };

let nutNay: NutNhap | null = null;
const nghe = new Set<() => void>();
const dat = (n: NutNhap | null) => {
    nutNay = n;
    nghe.forEach((f) => f());
};
export const khoNut = {
    xem: () => nutNay,
    theo: (f: () => void) => {
        nghe.add(f);
        return () => {
            nghe.delete(f);
        };
    },
};

/** Màn đang mở khai nút chính của thanh nhập (Kiểm tra, Câu tiếp); null thì thanh tự dùng "Ô tiếp" hay "Xong". */
export function useNutNhap(n: NutNhap | null): void {
    // Layout effect: nút phải đổi cùng lúc với ô bị khoá, trước khi thanh nhập xét ô còn dùng được không
    useLayoutEffect(() => {
        if (!n) return;
        dat(n);
        return () => {
            if (nutNay === n) dat(null);
        };
    }, [n]);
}
