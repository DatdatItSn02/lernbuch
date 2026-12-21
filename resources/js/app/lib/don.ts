// G4 tuần 3: đơn mua gói bằng chuyển khoản (POST don, GET don/{id}); ảnh mã QR ở pay.qr.
import { api } from './api';

export type ThongTinChuyen = {
    bank: string;
    account_number: string;
    account_name: string;
    amount: number;
    memo: string;
    qr: string;
    /** Giao diện L, đợt 17b: logo ngang và biểu tượng tròn của ngân hàng; bản máy chủ cũ không có khoá này. */
    bank_logo?: { wide: string; round: string | null } | null;
};

export type Don = {
    id: string;
    code: string;
    status: 'pending' | 'paid' | 'expired' | 'canceled' | 'refunded' | 'partially_refunded';
    total: number;
    subtotal: number;
    discount: number;
    coupon: string | null;
    created_at: number | null;
    expires_at: number | null;
    paid_at: number | null;
    plan: { code: string; name: string; period_unit: string; period_count: number };
    pay: ThongTinChuyen | null;
    plan_ends_at: number | null;
    lifetime: boolean;
    /** Cổng mở bán: người bán khi quản trị đã điền; bản cũ không có khoá này. */
    seller?: { name: string; address: string; tax_id: string } | null;
};

/** Mã đơn ra ngoài là ULID. */
export const LA_MA_DON = /^[0-9A-HJKMNP-TV-Z]{26}$/i;

export const apiDon = {
    tao: (plan: string, coupon?: string) => api.gui<{ data: Don }>('/don', coupon ? { plan, coupon } : { plan }),
    dungThu: () => api.gui<{ data: { ends_at: number } }>('/goi/dung-thu', {}),
    xem: (id: string) => api.lay<{ data: Don }>(`/don/${id}`),
};

/** Còn chờ tiền và chưa quá hạn giữ. */
export function conCho(d: Don, bay = Date.now() / 1000): boolean {
    return d.status === 'pending' && (d.expires_at === null || d.expires_at > bay);
}
