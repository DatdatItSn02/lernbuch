/** Lớp chuyển màn (đợt 27k, app.css): vào từ phải, từ trái, hay chỉ mờ dần; rỗng là không có chuyển động. */
export type LopVao = '' | 'lb-vao-phai' | 'lb-vao-trai' | 'lb-vao-mo';

/** Màn làm bài có khung đứng yên ở đáy (ngăn câu hỏi, thanh nhập): dịch cả màn sẽ kéo khung đó đi, nên chỉ mờ dần. */
const DUNG_YEN = /^\/(doc|nghe|viet|noi|de-luyen|hoi-ai)\/./;

/** Màn hai khung trên máy tính: Cài đặt có danh sách nhóm bên trái, nhóm đang chọn bên phải (đợt 27h). */
const HAI_KHUNG = /^\/cai-dat(\/|$)/;

/** Hai đường dẫn cùng một màn: đổi nhóm Cài đặt trên máy tính thì không chuyển động, không dựng lại, không dời tiêu điểm. */
export const cungMan = (tu: string, den: string, rong: boolean): boolean => tu === den || (rong && HAI_KHUNG.test(tu) && HAI_KHUNG.test(den));

const doSau = (duong: string) => duong.split('/').filter(Boolean).length;

/**
 * Màn mới vào từ phía nào: quay lại thì từ trái; đổi mục chính (viTri: thứ tự ở thanh dưới, -1 là không thuộc mục nào) thì từ
 * phía của mục đó; vào sâu hơn thì từ phải, ra ngoài thì từ trái; cùng cấp thì mờ dần. vao: link đã nói rõ phía (thẻ trước, thẻ sau
 * trong một chủ đề, đợt 27f); lùi bằng nút của máy thì không tính.
 */
export function lopVao(tu: string, den: string, quayLai: boolean, viTri: (duong: string) => number, vao?: 'phai' | 'trai'): LopVao {
    if (tu === den) return '';
    if (vao && !quayLai) return vao === 'phai' ? 'lb-vao-phai' : 'lb-vao-trai';
    if (DUNG_YEN.test(den)) return 'lb-vao-mo';
    if (quayLai) return 'lb-vao-trai';
    const a = viTri(tu);
    const b = viTri(den);
    if (a !== b && a >= 0 && b >= 0) return b > a ? 'lb-vao-phai' : 'lb-vao-trai';
    const sau = doSau(den) - doSau(tu);
    return sau > 0 ? 'lb-vao-phai' : sau < 0 ? 'lb-vao-trai' : 'lb-vao-mo';
}
