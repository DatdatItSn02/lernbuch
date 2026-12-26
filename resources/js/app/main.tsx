import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { RanhGioiLoi } from './components/RanhGioiLoi';
import { taiNgonNgu } from './i18n';
import { batDauNghe } from './lib/amThanh';
import { guiLaiKetQua } from './lib/baiTap';
import { batDauBaoLoiMay } from './lib/baoLoiMay';
import { batDauGhiSau } from './lib/ghiSau';
import { batDauHangCho } from './lib/hangCho';
import { batDauOffline } from './lib/offline';
import { batDauCamGiac } from './lib/rung';
import { registerServiceWorker } from './registerServiceWorker';

const root = document.getElementById('app');

// Ngôn ngữ (cookie ngon_ngu do máy chủ ghi, rồi <html lang>) đặt xong mới vẽ để mọi chữ đúng ngôn ngữ ngay lần đầu
void taiNgonNgu().then(() => {
    if (root) {
        createRoot(root).render(
            <StrictMode>
                <RanhGioiLoi>
                    <App />
                </RanhGioiLoi>
            </StrictMode>,
        );
    }
});

batDauBaoLoiMay();
registerServiceWorker();
// Đợt 27k: rung nhẹ khi chọn, trạng thái nhấn hiện ngay trên iPhone
batDauCamGiac();
batDauNghe();
// Lượt chấm, kết quả bài tập và thay đổi nhỏ còn nằm trên máy từ lần trước (mất mạng, đóng tab): gửi ngay; có mạng lại thì gửi tiếp
batDauOffline();
batDauHangCho();
batDauGhiSau();
void guiLaiKetQua();
window.addEventListener('online', () => void guiLaiKetQua());
