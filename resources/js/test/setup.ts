import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { boTheChoTest } from '../app/lib/amThanh';
import { datThuMucGiong } from '../app/lib/giongDoc';
import { quenCoNghia } from '../app/lib/coNghia';
import { datLaiMangChoTest } from '../app/lib/mang';
import { quenDaTai } from '../app/lib/useApi';

// Máy CI chạy nhiều file test song song: lần render đầu của một file có thể chậm hơn 1 giây mặc định của findBy/waitFor
configure({ asyncUtilTimeout: 3000 });

// Test chạy trong Node (không có trình duyệt, vd tests/js) thì bỏ qua phần dọn trình duyệt
const coTrinhDuyet = typeof window !== 'undefined';

// jsdom chưa có cuộn trang: thay bằng hàm rỗng để khỏi báo "Not implemented"
if (coTrinhDuyet) Object.defineProperty(window, 'scrollTo', { value: () => {}, writable: true });
// jsdom chưa phát được âm thanh: coi như máy chủ không có file nào. Test cần file thì gọi fakeAudio()
if (coTrinhDuyet) {
    window.HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('không có file', 'NotSupportedError'));
    window.HTMLMediaElement.prototype.pause = () => {};
    window.HTMLMediaElement.prototype.load = () => {};
}

beforeEach(() => {
    // Bản nhớ dữ liệu đã tải của useApi nằm ở cấp module: xoá để test này không thấy dữ liệu của test trước
    quenDaTai();
    quenCoNghia();
    datLaiMangChoTest();
    if (coTrinhDuyet) window.localStorage.clear();
    // Trang của test chưa có bộ giọng: mọi chữ đọc bằng giọng của máy, trừ khi test đặt thư mục
    datThuMucGiong(null);
});

afterEach(() => {
    boTheChoTest();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    if (!coTrinhDuyet) return;
    cleanup();
    const html = document.documentElement;
    delete html.dataset.theme;
    delete html.dataset.fontSize;
    delete html.dataset.season;
    document.title = '';
});
