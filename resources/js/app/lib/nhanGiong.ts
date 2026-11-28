// Bản dự phòng của chấm phát âm: trình duyệt tự nhận giọng tiếng Đức (Web Speech API), máy chủ chỉ so chữ với câu mẫu.

type KetQuaNhan = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type MayNhan = {
    lang: string;
    interimResults: boolean;
    maxAlternatives: number;
    continuous: boolean;
    onresult: ((e: KetQuaNhan) => void) | null;
    onerror: ((e: { error: string }) => void) | null;
    onend: (() => void) | null;
    start(): void;
    stop(): void;
    abort(): void;
};
type LopNhan = new () => MayNhan;

export type KetQuaNhanGiong = { text: string } | { loi: 'khong-nghe' | 'tu-choi' | 'loi' };

function lop(): LopNhan | undefined {
    if (typeof window === 'undefined') return undefined;
    const w = window as unknown as { SpeechRecognition?: LopNhan; webkitSpeechRecognition?: LopNhan };
    return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export function coNhanGiong(): boolean {
    return lop() !== undefined;
}

/** Nghe một lượt (tối đa toiDaGiay giây). Trả { text } hoặc lỗi; dung() kết thúc sớm, huy() bỏ. */
export function nhanGiong({ toiDaGiay }: { toiDaGiay: number }): { ketQua: Promise<KetQuaNhanGiong>; dung(): void; huy(): void } {
    const L = lop();
    if (!L) return { ketQua: Promise.resolve({ loi: 'loi' }), dung: () => undefined, huy: () => undefined };

    const may = new L();
    may.lang = 'de-DE';
    may.interimResults = false;
    may.maxAlternatives = 1;
    may.continuous = true;
    let chu = '';
    let loi: KetQuaNhanGiong | null = null;
    let hen: ReturnType<typeof setTimeout> | undefined;

    const ketQua = new Promise<KetQuaNhanGiong>((xong) => {
        may.onresult = (e) => {
            chu = Array.from(e.results, (r) => r[0]?.transcript ?? '').join(' ').trim();
        };
        may.onerror = (e) => {
            loi = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? { loi: 'tu-choi' } : e.error === 'no-speech' ? { loi: 'khong-nghe' } : e.error === 'aborted' ? loi : { loi: 'loi' };
        };
        may.onend = () => {
            if (hen !== undefined) clearTimeout(hen);
            xong(loi ?? (chu === '' ? { loi: 'khong-nghe' } : { text: chu }));
        };
    });

    try {
        may.start();
        hen = setTimeout(() => may.stop(), toiDaGiay * 1000);
    } catch {
        return { ketQua: Promise.resolve({ loi: 'loi' }), dung: () => undefined, huy: () => undefined };
    }

    return {
        ketQua,
        dung: () => may.stop(),
        huy: () => {
            loi = { loi: 'loi' };
            may.abort();
        },
    };
}
