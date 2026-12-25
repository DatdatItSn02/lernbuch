// Ghi âm bằng micro của trình duyệt (getUserMedia + MediaRecorder), rồi đổi sang WAV 16 kHz một kênh để gửi máy chủ chấm.
// Micro luôn được tắt khi xong, khi huỷ và khi lỗi. Ghi âm chỉ ở trong bộ nhớ, không lưu ở máy hay máy chủ.
import { BoCatDoan } from './catDoan';
import { maHoaWav, TAN_SO } from './wav';

export type LoiMicro = 'tu-choi' | 'khong-co' | 'loi';

export class LoiGhiAm extends Error {
    constructor(public readonly loai: LoiMicro) {
        super(loai);
        this.name = 'LoiGhiAm';
    }
}

export type PhienGhi = { dung(): Promise<Blob>; huy(): void };

export function coMicro(): boolean {
    return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
}

function loaiLoi(e: unknown): LoiMicro {
    const ten = (e as { name?: string } | null)?.name;
    if (ten === 'NotAllowedError' || ten === 'SecurityError') return 'tu-choi';
    if (ten === 'NotFoundError' || ten === 'OverconstrainedError') return 'khong-co';
    return 'loi';
}

/**
 * Đo mức âm của luồng micro (bao) và, nếu có onDoan, cắt tiếng thành từng đoạn WAV 16 kHz trong lúc ghi (đề thi thử đợt 26: chữ
 * app nghe được). Trình duyệt không có AudioContext thì thôi (chỉ mất dải sóng và chữ tạm). Trả hàm dừng; dừng thì phần tiếng
 * còn lại thành đoạn cuối.
 */
function doMuc(luong: MediaStream, bao: ((muc: number) => void) | undefined, onDoan?: (wav: Uint8Array, thuTu: number) => void): () => void {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return () => undefined;
    try {
        const ctx = new Ctx();
        const nguon = ctx.createMediaStreamSource(luong);
        // Safari có thể tạo ra ở trạng thái tạm dừng
        void ctx.resume?.();
        let h: ReturnType<typeof setInterval> | undefined;
        if (bao) {
            const nghe = ctx.createAnalyser();
            // Gần trọn một nhịp đo (100 ms), để không lọt tiếng ngắn
            nghe.fftSize = 4096;
            nguon.connect(nghe);
            const dem = new Uint8Array(nghe.fftSize);
            h = setInterval(() => {
                // Trình duyệt còn giữ AudioContext tạm dừng thì số đo toàn 0: không báo, để nơi dùng không tưởng micro im lặng
                if (ctx.state === 'suspended') return;
                nghe.getByteTimeDomainData(dem);
                let tong = 0;
                for (const x of dem) tong += ((x - 128) / 128) ** 2;
                // Giọng nói thường có RMS dưới 0,3: kéo lên cho dễ thấy
                bao(Math.min(1, Math.sqrt(tong / dem.length) * 3.5));
            }, 100);
        }
        let catDoan: BoCatDoan | null = null;
        if (onDoan && typeof ctx.createScriptProcessor === 'function') {
            catDoan = new BoCatDoan(ctx.sampleRate, (mau, thuTu) => onDoan(maHoaWav(mau), thuTu));
            // ScriptProcessorNode: cũ nhưng trình duyệt nào cũng có và không cần tải thêm file (AudioWorklet phải nạp một file riêng).
            // Nối qua một nút âm lượng 0 tới loa để trình duyệt chịu chạy, mà không phát lại tiếng micro.
            const doc = ctx.createScriptProcessor(4096, 1, 1);
            const cam = ctx.createGain();
            cam.gain.value = 0;
            doc.onaudioprocess = (e) => catDoan?.nhan(e.inputBuffer.getChannelData(0));
            nguon.connect(doc);
            doc.connect(cam);
            cam.connect(ctx.destination);
        }
        return () => {
            if (h !== undefined) clearInterval(h);
            catDoan?.ket();
            catDoan = null;
            void ctx.close?.();
        };
    } catch {
        return () => undefined;
    }
}

/** Bắt đầu ghi; tự dừng sau toiDaGiay giây (onGiay báo số giây đã ghi, onTuDung khi tự dừng). Lỗi micro ném LoiGhiAm. */
export async function batDauGhi({
    toiDaGiay,
    onGiay,
    onTuDung,
    onMuc,
    onDoan,
}: {
    toiDaGiay: number;
    onGiay?: (giay: number) => void;
    onTuDung?: () => void;
    /** Mức âm 0 đến 1, mười lần mỗi giây (đợt 18e: dải sóng). */
    onMuc?: (muc: number) => void;
    /** Đợt 26: từng đoạn tiếng nói (WAV 16 kHz một kênh) trong lúc ghi, cắt ở quãng lặng; đoạn cuối tới khi dừng ghi. */
    onDoan?: (wav: Uint8Array, thuTu: number) => void;
}): Promise<PhienGhi> {
    if (!coMicro()) throw new LoiGhiAm('khong-co');

    let luong: MediaStream;
    try {
        luong = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
        throw new LoiGhiAm(loaiLoi(e));
    }

    const thoiDo = onMuc || onDoan ? doMuc(luong, onMuc, onDoan) : () => undefined;
    const tat = () => {
        thoiDo();
        luong.getTracks().forEach((t) => t.stop());
    };
    let may: MediaRecorder;
    try {
        may = new MediaRecorder(luong);
    } catch {
        tat();
        throw new LoiGhiAm('loi');
    }

    const manh: Blob[] = [];
    let giay = 0;
    let xong = false;
    let hen: ReturnType<typeof setInterval> | undefined;
    let traVe: ((b: Blob) => void) | undefined;
    let tuChoi: ((e: unknown) => void) | undefined;
    const ketQua = new Promise<Blob>((ok, loi) => {
        traVe = ok;
        tuChoi = loi;
    });
    ketQua.catch(() => undefined);

    const ketThuc = () => {
        if (hen !== undefined) clearInterval(hen);
        hen = undefined;
        tat();
    };

    may.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) manh.push(e.data);
    };
    may.onstop = () => {
        ketThuc();
        traVe?.(new Blob(manh, { type: may.mimeType || 'audio/webm' }));
    };
    may.onerror = () => {
        ketThuc();
        tuChoi?.(new LoiGhiAm('loi'));
    };

    const dung = () => {
        if (!xong) {
            xong = true;
            if (may.state !== 'inactive') may.stop();
            else ketThuc();
        }
        return ketQua;
    };

    may.start();
    hen = setInterval(() => {
        giay += 1;
        onGiay?.(giay);
        if (giay >= toiDaGiay) {
            onTuDung?.();
            void dung();
        }
    }, 1000);

    return {
        dung,
        huy: () => {
            xong = true;
            may.ondataavailable = null;
            may.onstop = null;
            ketThuc();
            if (may.state !== 'inactive') {
                try {
                    may.stop();
                } catch {
                    /* đã dừng */
                }
            }
            tuChoi?.(new LoiGhiAm('loi'));
        },
    };
}

/** Bản ghi (webm, ogg, mp4…) → WAV 16 kHz một kênh: giải mã, rồi OfflineAudioContext để đổi tần số và trộn về một kênh. */
export async function sangWav16k(blob: Blob): Promise<Uint8Array> {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx || typeof OfflineAudioContext === 'undefined') throw new LoiGhiAm('loi');
    const ctx = new Ctx();
    try {
        const goc = await ctx.decodeAudioData(await blob.arrayBuffer());
        const n = Math.max(1, Math.ceil(goc.duration * TAN_SO));
        const off = new OfflineAudioContext(1, n, TAN_SO);
        const nguon = off.createBufferSource();
        nguon.buffer = goc;
        nguon.connect(off.destination);
        nguon.start();
        const ra = await off.startRendering();
        return maHoaWav(ra.getChannelData(0));
    } finally {
        void ctx.close?.();
    }
}
