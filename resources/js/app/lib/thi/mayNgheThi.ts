// Chế độ thi (đề thi thử đợt 26): máy nghe của phần Hören. Bài nghe tự phát từng đoạn đúng số lần của kỳ thi, không dừng, không
// tua, không nghe lại, tốc độ cố định. Đọc bằng giọng tiếng Đức có sẵn của máy (người dùng 18/12: chưa tạo file giọng đọc).
import { canSpeak, germanVoices, speakWith, type SpeakResult } from '../speech';
import type { DoanNghe } from './deThi';
import type { NgheTT } from './trangThai';

/** Nghỉ giữa hai lần phát của một đoạn, và trước khi sang đoạn sau (ms). */
export const NGHI_GIUA_LAN = 1500;
export const NGHI_GIUA_DOAN = 4000;
/** Tốc độ đọc của giọng máy trong đề: như mốc 1× của các màn nghe, không theo mốc người học đã lưu. */
const TOC_DO_THI = 0.95;

/** Nơi đọc: giọng của máy ở app thật, bản giả trong test. */
export type NguonDoc = {
    /** Đọc một câu bằng giọng của người nói thứ k. */
    doc(chu: string, nguoi: number): Promise<SpeakResult>;
    /** Chờ ms mili giây; trả false nếu bị huỷ giữa chừng. */
    nghi(ms: number): Promise<boolean>;
    huy(): void;
};

/** Diễn biến của máy nghe: nghi là đang ở quãng lặng giữa hai lần phát. */
export type BaoNghe = (tt: NgheTT & { nghi: boolean; loi?: Exclude<SpeakResult, 'ok' | 'interrupted'> | 'ngat' }) => void;

/** Chờ danh sách giọng của máy (Chrome nạp sau một nhịp); tối đa 1,5 giây. */
function choGiong(): Promise<void> {
    if (!canSpeak() || window.speechSynthesis.getVoices().length > 0) return Promise.resolve();
    return new Promise((xong) => {
        const hen = window.setTimeout(xong, 1500);
        window.speechSynthesis.addEventListener(
            'voiceschanged',
            () => {
                window.clearTimeout(hen);
                xong();
            },
            { once: true },
        );
    });
}

/** Giọng của máy: người nói thứ k dùng giọng thứ k, quay vòng khi hết giọng (như máy phát bài nghe giọng máy). */
export function nguonGiongMay(): NguonDoc {
    const hen = new Set<{ id: number; xong: (v: boolean) => void }>();
    let daHuy = false;
    return {
        async doc(chu, nguoi) {
            if (!canSpeak()) return 'unsupported';
            await choGiong();
            if (daHuy) return 'interrupted';
            const ds = germanVoices();
            if (ds.length === 0) return 'no-voice';
            return speakWith(chu, { voice: ds[nguoi % ds.length], rate: TOC_DO_THI });
        },
        nghi(ms) {
            return new Promise((xong) => {
                const o = { id: 0, xong };
                o.id = window.setTimeout(() => {
                    hen.delete(o);
                    xong(true);
                }, ms);
                hen.add(o);
            });
        },
        huy() {
            daHuy = true;
            for (const o of hen) {
                window.clearTimeout(o.id);
                o.xong(false);
            }
            hen.clear();
            if (canSpeak()) window.speechSynthesis.cancel();
        },
    };
}

/**
 * Phát bài nghe của một Teil từ chỗ đang dở (tu.i: đoạn, tu.l: lần phát). Mỗi đoạn phát lan lần liền nhau, lần đầu có đọc dòng
 * Ansage. Giọng đọc lỗi hay bị ngắt (khoá màn, chuyển tab): dừng ở đầu lần phát đó và báo tt cho kèm loi; lần phát bị lỗi không
 * tính là đã nghe. Trả hàm dừng (rời Teil, rời phòng thi): không báo gì thêm.
 */
export function phatTeil(doan: DoanNghe[], lan: number, tu: Pick<NgheTT, 'i' | 'l'>, nguon: NguonDoc, bao: BaoNghe): () => void {
    let dung = false;
    const chay = async () => {
        for (let i = Math.max(0, tu.i); i < doan.length; i++) {
            for (let l = i === tu.i ? Math.min(Math.max(1, tu.l), lan) : 1; l <= lan; l++) {
                if (dung) return;
                bao({ tt: 'dang', i, l, nghi: false });
                const cau = [...(l === 1 && doan[i].ansage ? [{ chu: doan[i].ansage as string, nguoi: 0 }] : []), ...doan[i].loi];
                for (const c of cau) {
                    const kq = await nguon.doc(c.chu, c.nguoi);
                    if (dung) return;
                    if (kq !== 'ok') return bao({ tt: 'cho', i, l, nghi: false, loi: kq === 'interrupted' ? 'ngat' : kq });
                }
                const cuoi = i === doan.length - 1 && l === lan;
                if (cuoi) break;
                bao({ tt: 'dang', i, l, nghi: true });
                if (!(await nguon.nghi(l < lan ? NGHI_GIUA_LAN : NGHI_GIUA_DOAN)) || dung) return;
            }
        }
        if (!dung) bao({ tt: 'xong', i: doan.length, l: 1, nghi: false });
    };
    void chay();
    return () => {
        dung = true;
        nguon.huy();
    };
}
