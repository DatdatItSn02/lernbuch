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

/**
 * Nghe một lượt (tối đa toiDaGiay giây). Trả { text } hoặc lỗi; dung() kết thúc sớm, huy() bỏ. onChu (đợt 26): nhận chữ đang
 * nghe được sau mỗi kết quả, kể cả kết quả tạm, để hiện cho người nói thấy.
 */
export function nhanGiong({ toiDaGiay, onChu }: { toiDaGiay: number; onChu?: (chu: string) => void }): { ketQua: Promise<KetQuaNhanGiong>; dung(): void; huy(): void } {
    const L = lop();
    if (!L) return { ketQua: Promise.resolve({ loi: 'loi' }), dung: () => undefined, huy: () => undefined };

    const may = new L();
    may.lang = 'de-DE';
    may.interimResults = onChu !== undefined;
    may.maxAlternatives = 1;
    may.continuous = true;
    let chu = '';
    let loi: KetQuaNhanGiong | null = null;
    let hen: ReturnType<typeof setTimeout> | undefined;

    const ketQua = new Promise<KetQuaNhanGiong>((xong) => {
        may.onresult = (e) => {
            chu = Array.from(e.results, (r) => r[0]?.transcript ?? '').join(' ').trim();
            onChu?.(chu);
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

export type KetQuaNhanDai = { text: string; giay: number } | { loi: 'khong-nghe' | 'tu-choi' | 'loi' };

/** Số phiên nhận giọng tối đa cho một bài nói dài (máy tự ngắt thì mở phiên mới). */
export const PHIEN_TOI_DA = 200;

/**
 * Đức–Anh đợt 6: nghe một bài nói dài. Máy nhận giọng hay tự ngắt (im lặng, hết thời lượng của dịch vụ): khi người dùng chưa
 * bấm dừng và chưa hết giờ thì mở phiên mới, cộng dồn chữ. onChu nhận chữ đã có sau mỗi kết quả. Không gửi âm thanh đi đâu
 * ngoài dịch vụ nhận giọng của trình duyệt.
 */
export function nhanGiongDai({ toiDaGiay, onChu }: { toiDaGiay: number; onChu?: (chu: string) => void }): {
    ketQua: Promise<KetQuaNhanDai>;
    dung(): void;
    huy(): void;
} {
    const L = lop();
    if (!L) return { ketQua: Promise.resolve({ loi: 'loi' }), dung: () => undefined, huy: () => undefined };

    const batDau = Date.now();
    const xongPhien: string[] = [];
    let dangCo = '';
    let may: MayNhan | null = null;
    let dungRoi = false;
    let huyRoi = false;
    let soPhien = 0;
    let loiCuoi: 'tu-choi' | 'loi' | null = null;
    let hen: ReturnType<typeof setTimeout> | undefined;
    let ketThuc: (kq: KetQuaNhanDai) => void = () => undefined;
    const ketQua = new Promise<KetQuaNhanDai>((xong) => (ketThuc = xong));
    const chu = () => [...xongPhien, dangCo].filter((x) => x !== '').join(' ').trim();

    const xong = () => {
        if (hen !== undefined) clearTimeout(hen);
        const giay = Math.max(1, Math.round((Date.now() - batDau) / 1000));
        const c = chu();
        if (huyRoi) return ketThuc({ loi: 'loi' });
        if (loiCuoi === 'tu-choi') return ketThuc({ loi: 'tu-choi' });
        if (c !== '') return ketThuc({ text: c, giay });
        ketThuc({ loi: loiCuoi ?? 'khong-nghe' });
    };

    const moPhien = () => {
        soPhien++;
        const m = new L();
        may = m;
        m.lang = 'de-DE';
        m.interimResults = true;
        m.maxAlternatives = 1;
        m.continuous = true;
        dangCo = '';
        m.onresult = (e) => {
            dangCo = Array.from(e.results, (r) => r[0]?.transcript ?? '').join(' ').trim();
            onChu?.(chu());
        };
        m.onerror = (e) => {
            if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
                loiCuoi = 'tu-choi';
                dungRoi = true;
            } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
                loiCuoi = 'loi';
                if (chu() === '') dungRoi = true;
            }
        };
        m.onend = () => {
            if (dangCo !== '') xongPhien.push(dangCo);
            dangCo = '';
            const hetGio = Date.now() - batDau >= toiDaGiay * 1000;
            if (dungRoi || huyRoi || hetGio || soPhien >= PHIEN_TOI_DA) return xong();
            try {
                moPhien();
            } catch {
                xong();
            }
        };
        m.start();
    };

    try {
        moPhien();
        hen = setTimeout(() => {
            dungRoi = true;
            may?.stop();
        }, toiDaGiay * 1000);
    } catch {
        return { ketQua: Promise.resolve({ loi: 'loi' }), dung: () => undefined, huy: () => undefined };
    }

    return {
        ketQua,
        dung: () => {
            dungRoi = true;
            may?.stop();
        },
        huy: () => {
            huyRoi = true;
            may?.abort();
        },
    };
}
