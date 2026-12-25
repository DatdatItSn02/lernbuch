// Chữ app nghe được trong lúc ghi âm (đề thi thử đợt 26, mục 4b): gửi lần lượt từng đoạn tiếng nói lên máy chủ nhận chữ, ghép
// chữ theo thứ tự. Trên điện thoại trình duyệt không cho vừa ghi âm vừa tự nhận giọng, nên chữ lấy từ máy chủ. Máy chủ từ chối
// hay lỗi thì thôi gửi tới hết lượt ghi này; lượt chấm không phụ thuộc vào các đoạn này.
import { api } from './api';
import { sangBase64 } from './wav';

export type NgheTam = {
    /** Nhận một đoạn WAV 16 kHz một kênh; thuTu tăng dần từ 0. */
    nhan(wav: Uint8Array, thuTu: number): void;
    /**
     * Hết lượt ghi: chờ các đoạn còn lại, trả chữ đã nghe được, có đủ mọi đoạn không (không lỗi, không bỏ đoạn nào) và số đoạn
     * có tiếng đã nhận (0: bộ cắt đoạn không chạy được trên máy này, hoặc người nói im lặng suốt).
     */
    ket(): Promise<{ chu: string; du: boolean; soDoan: number }>;
    /** Bỏ lượt này (rời màn, ghi lại): không gửi gì nữa, không báo gì nữa. */
    huy(): void;
};

/** Số đoạn tối đa của một lượt ghi mà máy chủ nhận (thứ tự 0 … 239). */
export const DOAN_TOI_DA = 240;

/**
 * deId: mã đề nói. onChu: chữ đã nghe được tới lúc này (các đoạn theo thứ tự). onLoi: chữ tạm không hiện được nữa.
 * giuHet: bài nói dài dùng chữ này làm lời chép nên không bỏ đoạn nào; mặc định hàng chờ quá ba đoạn thì bỏ đoạn cũ nhất chưa gửi
 * (chữ chỉ để người nói thấy app đang nghe).
 */
export function taoNgheTam(deId: number, { onChu, onLoi, giuHet = false }: { onChu: (chu: string) => void; onLoi: () => void; giuHet?: boolean }): NgheTam {
    const cho: { wav: Uint8Array; thuTu: number }[] = [];
    const chu = new Map<number, string>();
    let dangGui = false;
    let hong = false;
    let thieu = false;
    let daHuy = false;
    let soDoan = 0;
    let xong: (() => void) | null = null;

    const ghep = () =>
        [...chu.entries()]
            .sort((a, b) => a[0] - b[0])
            .map(([, c]) => c)
            .filter(Boolean)
            .join(' ');

    const chay = async () => {
        if (dangGui) return;
        dangGui = true;
        while (cho.length > 0 && !hong && !daHuy) {
            const d = cho.shift() as { wav: Uint8Array; thuTu: number };
            try {
                const r = await api.gui<{ data: { seq: number; text: string } }>(`/noi/${deId}/nghe-tam`, { audio: sangBase64(d.wav), seq: d.thuTu });
                if (daHuy) break;
                chu.set(d.thuTu, r.data.text.trim());
                onChu(ghep());
            } catch {
                if (daHuy) break;
                hong = true;
                cho.length = 0;
                onLoi();
            }
        }
        dangGui = false;
        xong?.();
    };

    return {
        nhan(wav, thuTu) {
            if (daHuy) return;
            soDoan++;
            if (hong) return;
            if (thuTu >= DOAN_TOI_DA) {
                thieu = true;
                return;
            }
            if (!giuHet && cho.length >= 3) {
                cho.shift();
                thieu = true;
            }
            cho.push({ wav, thuTu });
            void chay();
        },
        ket() {
            return new Promise((tra) => {
                const bao = () => tra({ chu: ghep(), du: !hong && !thieu, soDoan });
                if (!dangGui || daHuy) return bao();
                xong = bao;
            });
        },
        huy() {
            daHuy = true;
            cho.length = 0;
            xong?.();
        },
    };
}
