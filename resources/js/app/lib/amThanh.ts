// Nghe chữ tiếng Đức. Thứ tự: file tạo sẵn bằng giọng của Lernbuch (giongDoc.ts), rồi giọng tiếng Đức có sẵn của máy.
// File không có (thẻ người học tự viết, lời của AI), không tải được hay tải quá chậm thì đọc bằng giọng của máy. Web chưa bật bộ
// giọng thì như trước: giọng của máy trước, file Piper của thẻ (nếu có) là dự phòng.
// Mọi lần phát file dùng chung một thẻ <audio>: iPhone chỉ cho phát tiếng ngoài cú bấm ở thẻ đã từng phát trong một cú bấm, nên các
// câu sau của một bài hội thoại vẫn phát được.
import { coBoGiong, diaChiGiong, ghiThieu } from './giongDoc';
import { canSpeak, germanVoice, speak, type SpeakResult } from './speech';

/** Tốc độ nghe chậm khi phát file (giọng trình duyệt có tốc độ riêng trong speech.ts). File đọc thong thả sẵn nên không cần chậm hơn. */
export const TOC_DO_CHAM = 0.75;
/** Bấm nghe mà chừng này mili giây file chưa phát ra tiếng (mạng yếu) thì đọc bằng giọng của máy. */
export const CHO_FILE_MS = 5000;

/** Kết quả phát một file: 'khong-co' là máy chủ không có file đó, 'chan' là trình duyệt không cho phát, 'cham' là chờ quá lâu. */
type KetQuaFile = 'ok' | 'interrupted' | 'khong-co' | 'chan' | 'cham';

let the: HTMLAudioElement | null = null;
let dangPhat: { xong: (r: KetQuaFile) => void } | null = null;

const theChung = () => (the ??= new window.Audio());
/** Mỗi test một thẻ <audio> riêng (test/setup.ts gọi sau mỗi test). */
export function boTheChoTest(): void {
    dungPhat();
    the = null;
}
const coThe = () => typeof window !== 'undefined' && typeof window.Audio === 'function';

/**
 * Mở thẻ <audio> chung ở cú chạm đầu tiên vào trang, để màn tự đọc khi vừa mở (Nghe, lời thoại) phát được trên iPhone. load() trong cú
 * chạm là đủ để Safari gỡ chặn cho thẻ này, không phát ra tiếng nên không ngắt nhạc người học đang nghe.
 */
export function batDauNghe(): void {
    if (!coBoGiong() || !coThe()) return;
    const mo = () => {
        if (!dangPhat) theChung().load();
    };
    window.addEventListener('click', mo, { once: true, capture: true });
}

/** Dừng file đang phát (bấm nghe lại hay nghe từ khác): lần phát trước báo "interrupted", không phải lỗi. */
export function dungPhat(): void {
    if (!dangPhat) return;
    const { xong } = dangPhat;
    dangPhat = null;
    the?.pause();
    xong('interrupted');
}

/** Đổi tốc độ của file đang phát, không phải phát lại từ đầu. */
export function datTocDoFile(tocDo: number): void {
    if (the && dangPhat) the.playbackRate = tocDo;
}

/** File đang phát đã đi được bao nhiêu phần, từ 0 tới 1 (chưa tải xong thì 0); null là không phát file nào. */
export function phanDaPhat(): number | null {
    if (!the || !dangPhat) return null;
    return Number.isFinite(the.duration) && the.duration > 0 ? Math.min(1, the.currentTime / the.duration) : 0;
}

function phat(url: string, tocDo: number): Promise<KetQuaFile> {
    dungPhat();
    if (!coThe()) return Promise.resolve('chan');
    if (canSpeak()) window.speechSynthesis.cancel();
    const audio = theChung();
    return new Promise((resolve) => {
        const xong = (r: KetQuaFile) => {
            window.clearTimeout(hen);
            audio.removeEventListener('ended', het);
            audio.removeEventListener('error', hong);
            audio.removeEventListener('playing', coTieng);
            if (dangPhat === lan) dangPhat = null;
            resolve(r);
        };
        const het = () => xong('ok');
        const hong = () => xong('khong-co');
        const coTieng = () => window.clearTimeout(hen);
        const hen = window.setTimeout(() => {
            audio.pause();
            xong('cham');
        }, CHO_FILE_MS);
        const lan = { xong };
        dangPhat = lan;
        audio.addEventListener('ended', het);
        audio.addEventListener('error', hong);
        audio.addEventListener('playing', coTieng);
        audio.preload = 'auto';
        audio.src = url;
        // Đổi src thì trình duyệt trả tốc độ về defaultPlaybackRate: đặt cả hai
        audio.defaultPlaybackRate = tocDo;
        audio.playbackRate = tocDo;
        // Nghe chậm giữ cao độ giọng (mặc định của trình duyệt; đặt rõ cho chắc)
        audio.preservesPitch = true;
        const loi = (e: unknown) => {
            const ten = e instanceof DOMException ? e.name : '';
            xong(ten === 'AbortError' ? 'interrupted' : ten === 'NotAllowedError' ? 'chan' : 'khong-co');
        };
        try {
            void audio.play()?.catch(loi);
        } catch (e) {
            loi(e);
        }
    });
}

const matMang = () => typeof navigator !== 'undefined' && navigator.onLine === false;

/**
 * Phát file của một chữ. Trả null khi không phát được: nơi gọi đọc bằng giọng của máy. Có mạng mà máy chủ không có file thì lần sau không
 * hỏi lại; mất mạng, mạng chậm, trình duyệt chặn thì lần sau vẫn thử.
 */
export async function phatGiong(url: string, tocDo = 1): Promise<'ok' | 'interrupted' | null> {
    const r = await phat(url, tocDo);
    if (r === 'ok' || r === 'interrupted') return r;
    if (r === 'khong-co' && !matMang()) ghiThieu(url);
    return null;
}

/** Tải trước file của câu sắp đọc, để hội thoại không ngắt quãng giữa hai câu. Lỗi thì thôi: lúc phát sẽ biết. */
export function taiTruocGiong(url: string | null): void {
    if (!url || typeof fetch !== 'function') return;
    void fetch(url, { credentials: 'same-origin' }).then(
        (r) => {
            if (r.status === 404) ghiThieu(url);
        },
        () => undefined,
    );
}

/** Giọng của máy là giọng qua mạng mà máy đang mất mạng: giọng đó có lúc im lặng không báo lỗi. */
const giongMangKhiMatMang = () => matMang() && germanVoice()?.localService === false;

/**
 * Đọc một chữ: file của giọng Lernbuch trước (địa chỉ tính từ chữ), rồi giọng của máy. Web chưa bật bộ giọng thì giọng của máy trước,
 * `url` (file Piper của thẻ) là dự phòng.
 * 'interrupted' (bấm nghe lại, bấm nút khác) không rơi xuống giọng của máy. Cả hai đều không được thì trả kết quả của giọng máy,
 * để nút nghe hiện đúng lời nhắc (vd 'no-voice': cách thêm giọng Deutsch).
 */
export async function nghe(chu: string, { url = null, cham = false }: { url?: string | null; cham?: boolean } = {}): Promise<SpeakResult> {
    dungPhat();
    const tocDo = cham ? TOC_DO_CHAM : 1;
    if (!coBoGiong()) {
        // Gọi giọng của máy ngay trong lượt bấm, không chờ sang nhịp sau; biết trước là không đọc được thì phát file luôn
        const r = !url || (canSpeak() && !giongMangKhiMatMang()) ? await speak(chu, cham) : null;
        if (r === 'ok' || r === 'interrupted' || !url) return r ?? 'error';
        return (await phatGiong(url, tocDo)) ?? r ?? speak(chu, cham);
    }
    // Không dùng url: dữ liệu thẻ đã lưu trên máy người học có thể còn trỏ tới file của giọng cũ
    const tep = diaChiGiong(chu);
    const f = tep ? await phatGiong(tep, tocDo) : null;
    return f ?? speak(chu, cham);
}
