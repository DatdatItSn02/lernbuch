import { datTocDoFile, dungPhat, phatGiong, taiTruocGiong } from "./amThanh";
import { diaChiGiong, giongTungCau } from "./giongDoc";
import { canSpeak, germanVoices, speakWith, type SpeakResult } from "./speech";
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
 * Máy phát lời thoại theo câu (Đức–Anh đợt 7b): mỗi câu một file giọng Lernbuch, mỗi người nói một giọng (giongDoc.ts); câu không có
 * file thì đọc bằng giọng tiếng Đức có sẵn của máy người học. Câu i có mốc ảo [i * MOC_AO, i * MOC_AO + MOC_AO - 1] (API trả sẵn),
 * nên các màn Nghe dùng như bài file có mốc. Với giọng của máy, người nói thứ k (theo lần đầu xuất hiện trong bài) dùng giọng thứ k,
 * quay vòng khi hết giọng.
 */
export function mayGiongMay(
    cau: CauDoc[],
    bao: (s: TrangThaiPhat) => void,
    /** Đợt 18b: bắt đầu câu i (null), tới ký tự k của câu i khi trình duyệt báo từng chữ (chỉ giọng của máy). */
    onDoc?: (i: number, kyTu: number | null) => void,
): MayPhat {
    const cuoi = cau.length - 1;
    const batDau = (i: number) => cau[i]?.start_ms ?? i * MOC_AO;
    const thuTuNguoi = new Map<string, number>();
    for (const c of cau) {
        const ten = c.speaker ?? "";
        if (!thuTuNguoi.has(ten)) thuTuNguoi.set(ten, thuTuNguoi.size);
    }
    const giongCua = giongTungCau(cau);
    const tep = (i: number) => (i <= cuoi ? diaChiGiong(cau[i].text, giongCua[i]) : null);

    let luot = 0;
    let dang: number | null = null;
    let denNay = cuoi;
    let dungTai = 0;
    let tocDo: TocDo = 1;
    let bangFile = false;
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

    /** Đọc câu i: file trước, không có file thì giọng của máy; null là máy không có giọng tiếng Đức. */
    const docCau = async (i: number, conNay: () => boolean): Promise<SpeakResult | null> => {
        const url = tep(i);
        if (url) {
            bangFile = true;
            taiTruocGiong(tep(i + 1));
            // Tốc độ của file đúng bằng mốc người học chọn: file đã đọc thong thả sẵn
            const kq = await phatGiong(url, tocDo);
            if (kq || !conNay()) return kq ?? "interrupted";
        }
        bangFile = false;
        const v = canSpeak() ? giong(i) : undefined;
        if (!v) return null;
        return speakWith(cau[i].text, {
            voice: v,
            rate: TOC_DO[tocDo],
            onChu: (k) => {
                if (conNay()) onDoc?.(i, k);
            },
        });
    };

    const chay = async (tu: number, den: number) => {
        const ma = ++luot;
        const conNay = () => ma === luot && !daHuy;
        denNay = den;
        if (cuoi < 0) {
            bao("loi");
            return;
        }
        bao("dang-phat");
        for (let i = tu; i <= den; i++) {
            if (!conNay()) return;
            dang = i;
            onDoc?.(i, null);
            const kq = await docCau(i, conNay);
            // Bị huỷ vì người học bấm câu khác, dừng, hay rời màn: lượt mới tự lo trạng thái
            if (!conNay()) return;
            // Bị ngắt từ ngoài (bấm nghe một từ ở chỗ khác, khoá màn hình): dừng ở câu này, nghe tiếp thì đọc lại từ đầu câu
            if (kq === "interrupted") {
                dungTai = i;
                dang = null;
                bao("dung");
                return;
            }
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
        dungPhat();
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
            if (t === tocDo) return;
            tocDo = t;
            if (dang === null) return;
            // File đổi tốc độ ngay giữa câu; giọng của máy thì không, nên đọc lại câu đang đọc ở mốc mới
            if (bangFile) datTocDoFile(t);
            else void chay(dang, denNay);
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
