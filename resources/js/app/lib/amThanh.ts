// Nghe từ tiếng Đức: đọc bằng giọng tiếng Đức của trình duyệt trước (cùng giọng với câu ví dụ, ưu tiên giọng nữ).
// File audio Piper tạo sẵn (máy chủ cho địa chỉ trong thẻ) là dự phòng: máy không có giọng Đức, giọng lỗi,
// hoặc mất mạng mà giọng sẽ dùng là giọng qua mạng. File nghe chậm phát ở tốc độ 0,65.
import { canSpeak, germanVoice, speak, type SpeakResult } from './speech';

/** Tốc độ nghe chậm khi phát file (giọng trình duyệt có tốc độ riêng trong speech.ts). */
export const TOC_DO_CHAM = 0.65;

let dangPhat: { audio: HTMLAudioElement; xong: (r: SpeakResult) => void } | null = null;

/** Dừng file đang phát (bấm nghe lại hay nghe từ khác): lần phát trước báo "interrupted", không phải lỗi. */
export function dungPhat(): void {
    if (!dangPhat) return;
    const { audio, xong } = dangPhat;
    dangPhat = null;
    audio.pause();
    xong('interrupted');
}

function phatFile(url: string, cham: boolean): Promise<SpeakResult> {
    dungPhat();
    if (typeof window === 'undefined' || typeof window.Audio !== 'function') return Promise.resolve('unsupported');
    if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.cancel();
    return new Promise((resolve) => {
        const audio = new window.Audio(url);
        let daXong = false;
        const xong = (r: SpeakResult) => {
            if (daXong) return;
            daXong = true;
            if (dangPhat?.audio === audio) dangPhat = null;
            resolve(r);
        };
        dangPhat = { audio, xong };
        audio.preload = 'auto';
        audio.playbackRate = cham ? TOC_DO_CHAM : 1;
        // Nghe chậm giữ cao độ giọng (mặc định của trình duyệt; đặt rõ cho chắc)
        audio.preservesPitch = true;
        audio.addEventListener('ended', () => xong('ok'));
        audio.addEventListener('error', () => xong('error'));
        try {
            const p = audio.play();
            if (p && typeof p.catch === 'function') p.catch((e: unknown) => xong(e instanceof DOMException && e.name === 'AbortError' ? 'interrupted' : 'error'));
        } catch {
            xong('error');
        }
    });
}

/** Giọng trình duyệt sẽ dùng là giọng qua mạng mà máy đang mất mạng: giọng đó có lúc im lặng không báo lỗi. */
function giongMangKhiMatMang(): boolean {
    if (typeof navigator === 'undefined' || navigator.onLine !== false) return false;
    return germanVoice()?.localService === false;
}

/**
 * Đọc một chữ: giọng trình duyệt trước, file (nếu có) là dự phòng khi giọng trình duyệt không đọc được.
 * Không có giọng trình duyệt, hoặc mất mạng với giọng qua mạng, thì phát file ngay.
 * 'interrupted' (bấm nghe lại, bấm nút khác) không rơi xuống file. File cũng không phát được thì trả kết quả
 * của giọng trình duyệt, để nút nghe hiện đúng lời nhắc (vd 'no-voice': cách thêm giọng Deutsch).
 */
export async function nghe(chu: string, { url = null, cham = false }: { url?: string | null; cham?: boolean } = {}): Promise<SpeakResult> {
    dungPhat();
    if (url && (!canSpeak() || giongMangKhiMatMang())) return phatFile(url, cham);
    const r = await speak(chu, cham);
    if (r === 'ok' || r === 'interrupted' || !url) return r;
    const f = await phatFile(url, cham);
    return f === 'ok' || f === 'interrupted' ? f : r;
}
