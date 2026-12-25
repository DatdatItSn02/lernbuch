// Chữ tiếng Đức in trên tờ đề của chế độ thi (đề thi thử đợt 26): tên phần thi, câu lệnh, nhãn trên phiếu. Đây là nội dung của
// tờ đề, giống nhau ở mọi ngôn ngữ giao diện, nên không nằm trong từ điển. Câu lệnh do Lernbuch tự viết theo lối đề thi.
import type { KyNang } from '../deLuyen';

export const TEN_PHAN_THI: Record<KyNang, string> = { listen: 'Hören', read: 'Lesen', write: 'Schreiben', speak: 'Sprechen' };

export const DAT = 'Bestanden';
export const CHUA_DAT = 'Nicht bestanden';
export const TEN_BIEU_MAU = 'Formular';
/** Câu lệnh của Teil viết lại câu khi đề không có câu lệnh riêng. */
export const LENH_VIET_LAI = 'Formulieren Sie die Sätze um. Die Bedeutung bleibt gleich. Verwenden Sie das vorgegebene Wort unverändert.';
/** Câu thử loa ở trang bìa. */
export const CAU_THU_LOA = 'Dies ist ein Tontest. Hören Sie mich gut?';

export const tenCau = (so: number) => `Aufgabe ${so}`;
export const tenCacCau = (dau: number, cuoi: number) => (dau === cuoi ? `Aufgabe ${dau}` : `Aufgaben ${dau}–${cuoi}`);
export const tenDoan = (so: number) => `Nummer ${so}`;

/** Kiểu lựa chọn của một Teil: đúng sai, có mã chữ cái (Anzeige A …), còn lại. */
export type KieuLuaChon = 'rf' | 'ma' | 'abc';

/** Câu lệnh đầu một Teil Nghe. */
export function lenhNghe(kieu: KieuLuaChon, soLuaChon: number, lan: number): string {
    const viec = kieu === 'rf' ? 'Richtig oder falsch? Kreuzen Sie an.' : soLuaChon === 3 ? 'Was ist richtig? Kreuzen Sie an: a, b oder c.' : 'Kreuzen Sie die richtige Lösung an.';
    return `${viec} Sie hören jeden Text ${lan === 1 ? 'einmal' : 'zweimal'}.`;
}

/** Câu lệnh đầu một Teil Đọc. */
export function lenhDoc(kieu: KieuLuaChon, soLuaChon: number): string {
    if (kieu === 'rf') return 'Lesen Sie die Texte und die Aufgaben. Kreuzen Sie an: richtig oder falsch.';
    if (kieu === 'ma') return 'Lesen Sie die Aufgaben und die Anzeigen. Welche Anzeige passt? Kreuzen Sie an.';
    return soLuaChon === 3
        ? 'Lesen Sie die Texte und die Aufgaben. Kreuzen Sie an: a, b oder c.'
        : 'Lesen Sie die Texte und die Aufgaben. Kreuzen Sie die richtige Lösung an.';
}
