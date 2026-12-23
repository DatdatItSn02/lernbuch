// Đức–Anh đợt 7b (docs/viec-de-en-dot-7b.md mục 5): máy phát bài nghe bằng giọng có sẵn của máy (giọng giả của test).
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeSpeech } from "../../test/fakeSpeech";
import { MOC_AO, mayGiongMay } from "./mayGiongMay";

const CAU = [
    { start_ms: 0, speaker: "Ana", text: "Hallo!" },
    { start_ms: MOC_AO, speaker: "Ben", text: "Hi Ana." },
    { start_ms: 2 * MOC_AO, speaker: "Cem", text: "Guten Tag." },
    { start_ms: 3 * MOC_AO, speaker: "Ana", text: "Tschüss." },
];
const nghi = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => vi.unstubAllGlobals());

function moi(
    giong = [
        { lang: "de-DE", name: "Anna" },
        { lang: "de-DE", name: "Markus" },
    ],
) {
    const s = fakeSpeech(giong);
    const trangThai: string[] = [];
    const may = mayGiongMay(CAU, (t) => trangThai.push(t));
    const xong = async () => {
        s.finish();
        await nghi();
    };
    return {
        s,
        may,
        trangThai,
        xong,
        doc: () =>
            s.spoken.map((u) => [u.text, (u.voice as { name: string }).name]),
    };
}

describe("mayGiongMay", () => {
    it("phát từ đầu đọc hết theo thứ tự; người nói thứ hai giọng thứ hai, người nói thứ ba quay lại giọng đầu", async () => {
        const { may, trangThai, xong, doc } = moi();
        may.phat(0, null);
        await nghi();
        expect(may.viTriMs()).toBe(1);
        for (let i = 0; i < 4; i++) await xong();
        expect(doc()).toEqual([
            ["Hallo!", "Anna"],
            ["Hi Ana.", "Markus"],
            ["Guten Tag.", "Anna"],
            ["Tschüss.", "Anna"],
        ]);
        expect(trangThai).toEqual(["dang-phat", "dung"]);
        expect(may.viTriMs()).toBeNull();
    });

    it("phát một câu theo mốc ảo; nghe chậm đổi tốc độ câu kế", async () => {
        const { s, may, xong, doc } = moi();
        may.datTocDo(0.75);
        may.phat(MOC_AO, 2 * MOC_AO - 1);
        await nghi();
        await xong();
        expect(doc()).toEqual([["Hi Ana.", "Markus"]]);
        expect(s.spoken[0].rate).toBe(0.7);
        may.datTocDo(1);
        may.phat(2 * MOC_AO, 3 * MOC_AO - 1);
        await nghi();
        expect(s.spoken[1].rate).toBe(0.95);
    });

    it("đợt 27e: năm mốc tốc độ tăng dần; đổi mốc giữa câu thì đọc lại câu đó, vẫn dừng đúng mốc cuối; cùng mốc thì không ngắt", async () => {
        const { s, may, xong, doc, trangThai } = moi();
        for (const t of [0.5, 0.75, 1, 1.25, 1.5] as const) {
            may.datTocDo(t);
            may.phat(0, 0);
            await nghi();
            await xong();
        }
        const toc = s.spoken.map((u) => u.rate);
        expect(toc).toEqual([...toc].sort((a, b) => a - b));
        expect(new Set(toc).size).toBe(5);

        s.spoken.length = 0;
        may.datTocDo(1);
        may.phat(MOC_AO, 3 * MOC_AO - 1);
        await nghi();
        may.datTocDo(1);
        await nghi();
        expect(s.spoken).toHaveLength(1);
        may.datTocDo(0.5);
        await nghi();
        expect(s.spoken.map((u) => u.rate)).toEqual([0.95, 0.5]);
        await xong();
        await xong();
        expect(doc().map((d) => d[0])).toEqual(["Hi Ana.", "Hi Ana.", "Guten Tag."]);
        expect(trangThai.at(-1)).toBe("dung");
        // Đang dừng thì đổi mốc không tự đọc
        may.datTocDo(1.5);
        await nghi();
        expect(s.spoken).toHaveLength(3);
    });

    it("dừng rồi đọc tiếp đúng câu đang dừng; bấm câu khác khi đang đọc thì huỷ lượt cũ", async () => {
        const { s, may, trangThai, xong, doc } = moi();
        may.phat(0, null);
        await nghi();
        await xong();
        may.dung();
        expect(trangThai.at(-1)).toBe("dung");
        may.tiepTuc();
        await nghi();
        expect(doc().map((d) => d[0])).toEqual([
            "Hallo!",
            "Hi Ana.",
            "Hi Ana.",
        ]);

        may.phat(3 * MOC_AO, null);
        await nghi();
        await xong();
        expect(doc().at(-1)?.[0]).toBe("Tschüss.");
        expect(s.spoken).toHaveLength(4);
        expect(trangThai.at(-1)).toBe("dung");
    });

    it("máy không có giọng tiếng Đức: báo lỗi, không đọc; huỷ thì thôi báo", async () => {
        const { s, may, trangThai } = moi([{ lang: "en-US", name: "Sam" }]);
        may.phat(0, null);
        await nghi();
        expect(trangThai).toEqual(["dang-phat", "loi"]);
        expect(s.spoken).toHaveLength(0);

        const b = moi();
        b.may.phat(0, null);
        await nghi();
        b.may.huy();
        await nghi();
        expect(b.trangThai).toEqual(["dang-phat"]);
    });
});
