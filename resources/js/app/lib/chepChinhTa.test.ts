import { describe, expect, it } from 'vitest';
import { cacTu, cham, demLoi, type LoaiManh } from './chepChinhTa';

/** Chỉ loại của từng mảnh, theo thứ tự. */
const loai = (dapAn: string, go: string): LoaiManh[] => cham(dapAn, go).manh.map((m) => m.loai);

describe('chấm một câu chép chính tả (bảng ca 1.7)', () => {
    it.each<[string, string, string, LoaiManh[], boolean, number]>([
        ['giống hệt', 'Ich hätte gern einen Kaffee.', 'Ich hätte gern einen Kaffee', ['dung', 'dung', 'dung', 'dung', 'dung'], true, 100],
        ['sai chữ hoa danh từ', 'Ich trinke Kaffee.', 'ich trinke kaffee', ['chinhTa', 'dung', 'chinhTa'], true, 100],
        ['Strasse cho Straße', 'Die Straße ist lang.', 'Die Strasse ist lang.', ['dung', 'chinhTa', 'dung', 'dung'], true, 100],
        ['schoen cho schön', 'Danke schön!', 'Danke schoen', ['dung', 'chinhTa'], true, 100],
        ['một lỗi gõ ở từ dài', 'Wir fahren morgen.', 'Wir faren morgen.', ['dung', 'saiGo', 'dung'], false, 67],
        ['lỗi gõ ở từ 3 chữ là sai', 'Das ist gut.', 'Das ist gud.', ['dung', 'dung', 'sai'], false, 67],
        ['thiếu một từ giữa câu', 'Ich hätte gern einen Kaffee.', 'Ich hätte einen Kaffee.', ['dung', 'dung', 'thieu', 'dung', 'dung'], false, 80],
        ['thừa một từ', 'Ich bin müde.', 'Ich bin so müde.', ['dung', 'dung', 'thua', 'dung'], false, 100],
        ['đổi chỗ hai từ', 'Heute gehe ich.', 'Heute ich gehe.', ['dung', 'thua', 'dung', 'thieu'], false, 67],
        ['bài gõ rỗng', 'Guten Morgen.', '   ', ['thieu', 'thieu'], false, 0],
        ['đáp án có dấu câu và số', 'Um 8 Uhr, bitte!', 'um 8 Uhr bitte', ['chinhTa', 'dung', 'dung', 'dung'], true, 100],
        ["geht's và E-Mail là một từ", "Wie geht's? Schreib eine E-Mail.", "Wie geht's Schreib eine E-Mail", ['dung', 'dung', 'dung', 'dung', 'dung'], true, 100],
    ])('%s', (_ten, dapAn, go, mong, dat, diem) => {
        const kq = cham(dapAn, go);
        expect(kq.manh.map((m) => m.loai)).toEqual(mong);
        expect(kq.dat).toBe(dat);
        expect(kq.diem).toBe(diem);
    });

    it('mảnh giữ cả từ đáp án và từ đã gõ: sai có cả hai, thiếu không có chữ gõ, thừa không có đáp án', () => {
        expect(cham('Wir fahren morgen.', 'Wir faren').manh).toEqual([
            { loai: 'dung', dapAn: 'Wir', go: 'Wir' },
            { loai: 'saiGo', dapAn: 'fahren', go: 'faren' },
            { loai: 'thieu', dapAn: 'morgen', go: null },
        ]);
        expect(cham('Ja.', 'Ja ja').manh).toEqual([{ loai: 'thua', dapAn: null, go: 'Ja' }, { loai: 'chinhTa', dapAn: 'Ja', go: 'ja' }]);
    });

    it('từ gõ "geht s" (tách lược) không khớp một từ geht\'s; đáp án không có từ nào thì điểm 100', () => {
        expect(loai("geht's", 'geht s')).toEqual(['sai', 'thua']);
        expect(cham('…', '')).toEqual({ manh: [], dat: true, diem: 100 });
    });

    it('chữ tổ hợp (NFD) tính như chữ dựng sẵn (NFC)', () => {
        expect(loai('schön', 'schön')).toEqual(['dung']);
        expect(cacTu('Grüß Gott, 2 Mal')).toEqual(['Grüß', 'Gott', '2', 'Mal']);
    });

    it('đếm lỗi cho dòng tóm tắt: saiGo tính chung với sai', () => {
        expect(demLoi(cham('Wir fahren heute nach Berlin.', 'wir faren nach Berlin Bonn').manh)).toEqual({ sai: 1, thieu: 1, thua: 1, chinhTa: 1 });
    });
});
