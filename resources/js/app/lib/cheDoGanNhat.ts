import { coCheDo, type CoGoi } from './goi';
import { laCheDo, type CheDo } from './hoc';

/** Chế độ học dùng lần trước (giao diện L, đợt 4): nút Bắt đầu học ở Hôm nay mở thẳng chế độ này. Chỉ lưu trên trình duyệt. */
const KHOA = 'lernbuch.cheDoGanNhat';

export function docCheDo(): CheDo {
    try {
        const m = localStorage.getItem(KHOA);
        return laCheDo(m) ? m : 'flashcard';
    } catch {
        return 'flashcard';
    }
}

export function ghiCheDo(m: CheDo): void {
    try {
        localStorage.setItem(KHOA, m);
    } catch {
        // Trình duyệt chặn lưu: lần sau mở Flashcard
    }
}

/** Đường mở phiên học bằng chế độ gần nhất; chế độ ngoài gói thì Flashcard. */
export function duongBatDau(toi: CoGoi): string {
    const m = docCheDo();
    return m === 'flashcard' || !coCheDo(toi, m) ? '/hoc' : `/hoc?che-do=${m}`;
}

/** Chế độ mà nút Bắt đầu học sẽ mở. */
export function cheDoBatDau(toi: CoGoi): CheDo {
    const m = docCheDo();
    return coCheDo(toi, m) ? m : 'flashcard';
}

/** Đường học một chủ đề (hay bộ thẻ) bằng chế độ gần nhất; chế độ ngoài gói thì Flashcard (giao diện L, đợt 5b). */
export function duongHocChuDe(toi: CoGoi, slug: string): string {
    const m = cheDoBatDau(toi);
    return m === 'flashcard' ? `/hoc?chu-de=${slug}` : `/hoc?chu-de=${slug}&che-do=${m}`;
}
