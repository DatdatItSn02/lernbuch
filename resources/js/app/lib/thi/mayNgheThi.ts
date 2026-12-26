// Chế độ thi (đề thi thử đợt 26): máy nghe của phần Hören. Bài nghe tự phát từng đoạn đúng số lần của kỳ thi, không dừng, không
// tua, không nghe lại, tốc độ cố định. Đọc bằng giọng Lernbuch, mỗi người nói một giọng (giongDoc.ts); câu chưa có file thì đọc bằng
// giọng tiếng Đức có sẵn của máy.
import { dungPhat, phatGiong, taiTruocGiong } from '../amThanh';
import { diaChiGiong } from '../giongDoc';
import { canSpeak, germanVoices, speakWith, type SpeakResult } from '../speech';
import type { CauThoai, DoanNghe } from './deThi';
import type { NgheTT } from './trangThai';

/** Nghỉ giữa hai lần phát của một đoạn, và trước khi sang đoạn sau (ms). */
export const NGHI_GIUA_LAN = 1500;
export const NGHI_GIUA_DOAN = 4000;
/** Tốc độ của giọng máy trong đề: như mốc 1× của các màn nghe, không theo mốc người học đã lưu. */
const TOC_DO_THI = 0.95;

/** Nơi đọc: file giọng Lernbuch rồi giọng của máy ở app thật, bản giả trong test. */
export type NguonDoc = {
    /** Đọc một câu bằng giọng của người nói câu đó. */
    doc(cau: CauThoai): Promise<SpeakResult>;
    /** Tải trước các câu sắp đọc, để giữa hai câu không phải chờ mạng. */
    taiTruoc?(cau: readonly CauThoai[]): void;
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

const tep = (c: CauThoai) => diaChiGiong(c.chu, c.giong);

/**
 * File giọng Lernbuch; câu không có file thì giọng của máy: người nói thứ k dùng giọng thứ k, quay vòng khi hết giọng (như máy phát lời
 * thoại theo câu, mayGiongMay.ts).
 */
export function nguonGiong(): NguonDoc {
    const hen = new Set<{ id: number; xong: (v: boolean) => void }>();
    let daHuy = false;
    return {
        async doc(c) {
            const url = tep(c);
            const f = url ? await phatGiong(url) : null;
            if (f || daHuy) return f ?? 'interrupted';
            if (!canSpeak()) return 'unsupported';
            await choGiong();
            if (daHuy) return 'interrupted';
            const ds = germanVoices();
            if (ds.length === 0) return 'no-voice';
            return speakWith(c.chu, { voice: ds[c.nguoi % ds.length], rate: TOC_DO_THI });
        },
        taiTruoc(cau) {
            for (const c of cau) taiTruocGiong(tep(c));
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
            dungPhat();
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
            const lDau = i === tu.i ? Math.min(Math.max(1, tu.l), lan) : 1;
            for (let l = lDau; l <= lan; l++) {
                if (dung) return;
                bao({ tt: 'dang', i, l, nghi: false });
                const mo = l === 1 ? doan[i].ansage : null;
                const cau = mo ? [mo, ...doan[i].loi] : doan[i].loi;
                const sau = doan[i + 1];
                if (l === lDau) nguon.taiTruoc?.([...cau.slice(1), ...(sau ? [sau.ansage ?? sau.loi[0]] : [])]);
                for (const c of cau) {
                    const kq = await nguon.doc(c);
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
