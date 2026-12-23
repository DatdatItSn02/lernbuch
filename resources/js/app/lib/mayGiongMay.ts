import { canSpeak, germanVoices, speakWith } from "./speech";
import type { TocDo } from "./tocDo";
import type { MayPhat, TrangThaiPhat } from "./youtube";

/** Khoảng ảo của một câu (ms), khớp BaiNghe::MOC_AO ở máy chủ. */
export const MOC_AO = 10000;

export type CauDoc = {
    start_ms?: number | null;
    speaker?: string | null;
    text: string;
};

/** Tốc độ đọc của giọng máy theo mốc người học chọn; mốc 1 như speak() của speech.ts. */
const TOC_DO: Record<TocDo, number> = {
    0.5: 0.5,
    0.75: 0.7,
    1: 0.95,
    1.25: 1.15,
    1.5: 1.35,
};

/**
 * Máy phát bài nghe giọng máy (Đức–Anh đợt 7b): đọc lần lượt từng câu bằng giọng tiếng Đức có sẵn của máy người học.
 * Câu i có mốc ảo [i * MOC_AO, i * MOC_AO + MOC_AO - 1] (API trả sẵn), nên các màn Nghe dùng như bài file có mốc.
 * Người nói thứ k (theo lần đầu xuất hiện trong bài) dùng giọng thứ k của máy, quay vòng khi hết giọng.
 */
export function mayGiongMay(
    cau: CauDoc[],
    bao: (s: TrangThaiPhat) => void,
    /** Đợt 18b: bắt đầu câu i (null), tới ký tự k của câu i khi trình duyệt báo từng chữ. */
    onDoc?: (i: number, kyTu: number | null) => void,
): MayPhat {
    const cuoi = cau.length - 1;
    const batDau = (i: number) => cau[i]?.start_ms ?? i * MOC_AO;
    const thuTuNguoi = new Map<string, number>();
    for (const c of cau) {
        const ten = c.speaker ?? "";
        if (!thuTuNguoi.has(ten)) thuTuNguoi.set(ten, thuTuNguoi.size);
    }

    let luot = 0;
    let dang: number | null = null;
    let denNay = cuoi;
    let dungTai = 0;
    let tocDo = TOC_DO[1];
    let daHuy = false;

    const chiSo = (ms: number) => {
        let k = 0;
        for (let i = 0; i <= cuoi; i++) if (batDau(i) <= ms) k = i;
        return k;
    };

    const giong = (i: number) => {
        const ds = germanVoices();
        if (ds.length === 0) return undefined;
        return ds[(thuTuNguoi.get(cau[i].speaker ?? "") ?? 0) % ds.length];
    };

    const chay = async (tu: number, den: number) => {
        const ma = ++luot;
        denNay = den;
        if (!canSpeak() || cuoi < 0) {
            bao("loi");
            return;
        }
        bao("dang-phat");
        for (let i = tu; i <= den; i++) {
            if (ma !== luot || daHuy) return;
            dang = i;
            const v = giong(i);
            if (!v) {
                dang = null;
                bao("loi");
                return;
            }
            onDoc?.(i, null);
            const kq = await speakWith(cau[i].text, {
                voice: v,
                rate: tocDo,
                onChu: (k) => {
                    if (ma === luot && !daHuy) onDoc?.(i, k);
                },
            });
            // Bị huỷ vì người học bấm câu khác, dừng, hay rời màn: lượt mới tự lo trạng thái
            if (ma !== luot || daHuy || kq === "interrupted") return;
            if (kq !== "ok") {
                dang = null;
                bao("loi");
                return;
            }
        }
        dungTai = den < cuoi ? den + 1 : tu;
        dang = null;
        bao("dung");
    };

    const huyDoc = () => {
        luot++;
        if (canSpeak()) window.speechSynthesis.cancel();
    };

    return {
        phat(tuMs, denMs) {
            const tu = chiSo(tuMs);
            void chay(tu, denMs === null ? cuoi : Math.max(tu, chiSo(denMs)));
        },
        dung() {
            dungTai = dang ?? dungTai;
            dang = null;
            huyDoc();
            bao("dung");
        },
        datTocDo(t) {
            if (TOC_DO[t] === tocDo) return;
            tocDo = TOC_DO[t];
            // Giọng máy không đổi tốc độ giữa câu: đọc lại câu đang đọc ở mốc mới, để bấm mốc nào nghe ngay mốc đó
            if (dang !== null) void chay(dang, denNay);
        },
        viTriMs() {
            return dang === null ? null : batDau(dang) + 1;
        },
        tiepTuc() {
            void chay(dungTai, cuoi);
        },
        huy() {
            daHuy = true;
            huyDoc();
        },
    };
}
