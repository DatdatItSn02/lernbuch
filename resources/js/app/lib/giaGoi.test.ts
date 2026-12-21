// Giao diện L, đợt 17a: giá mỗi tháng, tiết kiệm, kỳ chọn sẵn, năm điều.
import { describe, expect, it } from 'vitest';
import { QL_FREE, QL_PREMIUM } from '../../test/goiGia';
import { giaThang, giaThangThapNhat, kyMacDinh, namDieu, soThang, tietKiem } from './giaGoi';
import type { GoiBan } from './goi';

const g = (code: string, price: number, period_unit: string, period_count = 1): GoiBan => ({ code, name: code, price, compare_at_price: null, period_unit, period_count, trial_days: 0 });

describe('giaGoi', () => {
    it('số tháng và giá mỗi tháng; trọn đời không có', () => {
        expect([soThang(g('a', 1, 'month', 6)), soThang(g('b', 1, 'year')), soThang(g('c', 1, 'lifetime'))]).toEqual([6, 12, null]);
        expect(giaThang(g('a', 499000, 'month', 6))).toBe(83000);
        expect(giaThang(g('c', 2000000, 'lifetime'))).toBeNull();
    });

    it('tiết kiệm so với kỳ ngắn nhất; dưới 5% hay kỳ ngắn nhất thì null', () => {
        const ds = [g('p1', 99000, 'month'), g('p6', 499000, 'month', 6), g('p12', 899000, 'year'), g('p2', 196000, 'month', 2)];
        expect(ds.map((x) => tietKiem(x, ds))).toEqual([null, 16, 24, null]);
        expect(tietKiem(g('p1', 99000, 'month'), [g('p1', 99000, 'month')])).toBeNull();
    });

    it('kỳ chọn sẵn: ba kỳ thì kỳ giữa, hai kỳ thì kỳ rẻ hơn mỗi tháng, một kỳ thì kỳ đó; lỗi: không có kỳ nào thì null', () => {
        expect(kyMacDinh([g('p1', 99000, 'month'), g('p6', 499000, 'month', 6), g('p12', 899000, 'year')])).toBe('p6');
        expect(kyMacDinh([g('p1', 99000, 'month'), g('p12', 990000, 'year')])).toBe('p12');
        expect(kyMacDinh([g('life', 2000000, 'lifetime')])).toBe('life');
        expect(kyMacDinh([])).toBeNull();
    });

    it('giá tháng thấp nhất; lỗi: chỉ có trọn đời thì null', () => {
        expect(giaThangThapNhat([g('p1', 99000, 'month'), g('p12', 899000, 'year')])).toBe(75000);
        expect(giaThangThapNhat([g('life', 2000000, 'lifetime')])).toBeNull();
    });

    it('năm điều; mục hai gói bằng nhau thì bỏ', () => {
        expect(namDieu(QL_FREE, QL_PREMIUM).map((x) => x.loai)).toEqual(['noiDung', 'modes', 'offline', 'gioiHan', 'ai']);
        expect(namDieu(QL_PREMIUM, QL_PREMIUM)).toEqual([]);
    });
});
