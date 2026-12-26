// @vitest-environment node
// Mục tự kiểm 19 (trình đọc màn hình): mọi màn có kết quả AI đều có vùng đọc lên cho kết quả và cho lỗi. Đọc mã nguồn, không
// vẽ màn: thêm một màn AI mới thì thêm tên file vào đây.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const GOC = fileURLToPath(new URL('../../resources/js/app/', import.meta.url));
const MAN_AI = [
    'screens/ai/Dich.tsx',
    'screens/ai/SuaNguPhap.tsx',
    'screens/ai/CuocTroChuyen.tsx',
    'screens/ai/BaiHocAi.tsx',
    'components/ai/GiaiThichAi.tsx',
    'components/ai/HoiNguPhap.tsx',
    'components/ai/KiemDapAn.tsx',
    'components/ai/TraTuAi.tsx',
    'components/ai/ChamPhatAm.tsx',
    'screens/luyenTap/VietCau.tsx',
];

const coVungKetQua = (ma: string) => /aria-live="polite"|role="status"|<TrangThaiHoi\b/.test(ma);
const coVungLoi = (ma: string) => /role="alert"|<TrangThaiHoi\b/.test(ma);

describe('vùng đọc lên ở các màn AI', () => {
    it('bộ dò nhận đúng mã có và không có vùng đọc', () => {
        expect(coVungKetQua('<div aria-live="polite">')).toBe(true);
        expect(coVungLoi('<TrangThaiHoi dangHoi={x} />')).toBe(true);
        expect(coVungKetQua('<div className="mt-2">')).toBe(false);
        expect(coVungLoi('<p role="status">')).toBe(false);
    });

    it.each(MAN_AI)('%s có vùng đọc cho kết quả và cho lỗi', (file) => {
        const ma = readFileSync(GOC + file, 'utf8');
        expect(coVungKetQua(ma), `${file}: thiếu aria-live="polite" hoặc role="status"`).toBe(true);
        expect(coVungLoi(ma), `${file}: thiếu role="alert" hoặc TrangThaiHoi`).toBe(true);
    });
});
