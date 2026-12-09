import type { Don } from '../app/lib/don';

export const MA_DON = '01JF0000000000000000000ABC';

const GOC: Don = {
    id: MA_DON,
    code: 'LB2612090042',
    status: 'pending',
    total: 99000,
    subtotal: 99000,
    discount: 0,
    coupon: null,
    created_at: 1796785200,
    expires_at: 4102444800,
    paid_at: null,
    plan: { code: 'premium_1m', name: 'Premium 1 tháng', period_unit: 'month', period_count: 1 },
    pay: { bank: 'MBBank', account_number: '0123456789', account_name: 'LERNBUCH THU', amount: 99000, memo: 'LB2612090042', qr: `/api/v1/don/${MA_DON}/qr` },
    plan_ends_at: null,
    lifetime: false,
};

export const donCho = (doi: Partial<Don> = {}): Don => ({ ...GOC, ...doi });
export const donXong = (doi: Partial<Don> = {}): Don => ({ ...GOC, status: 'paid', pay: null, paid_at: 1796785800, plan_ends_at: 1799464200, ...doi });
export const donHet = (doi: Partial<Don> = {}): Don => ({ ...GOC, status: 'expired', pay: null, expires_at: 1796871600, ...doi });
