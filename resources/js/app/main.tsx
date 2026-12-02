import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { taiNgonNgu } from './i18n';
import { guiLaiKetQua } from './lib/baiTap';
import { batDauHangCho } from './lib/hangCho';
import { batDauOffline } from './lib/offline';
import { registerServiceWorker } from './registerServiceWorker';

const root = document.getElementById('app');

// Ngôn ngữ (cookie ngon_ngu do máy chủ ghi, rồi <html lang>) đặt xong mới vẽ để mọi chữ đúng ngôn ngữ ngay lần đầu
void taiNgonNgu().then(() => {
    if (root) {
        createRoot(root).render(
            <StrictMode>
                <App />
            </StrictMode>,
        );
    }
});

registerServiceWorker();
// Lượt chấm và kết quả bài tập còn nằm trên máy từ lần trước (mất mạng, đóng tab): gửi ngay; có mạng lại thì gửi tiếp
batDauOffline();
batDauHangCho();
void guiLaiKetQua();
window.addEventListener('online', () => void guiLaiKetQua());
