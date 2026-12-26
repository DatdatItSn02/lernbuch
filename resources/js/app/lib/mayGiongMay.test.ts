// Đức–Anh đợt 7b (docs/viec-de-en-dot-7b.md mục 5): máy phát bài nghe bằng giọng có sẵn của máy (giọng giả của test).
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeAudio } from "../../test/fakeAudio";
import { fakeSpeech } from "../../test/fakeSpeech";
import { nghe } from "./amThanh";
import { datThuMucGiong, diaChiGiong } from "./giongDoc";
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

// Giọng đọc tạo sẵn (docs/viec-giong-lernbuch.md)
describe("mayGiongMay với bộ giọng Lernbuch", () => {
    function moiFile(thieu?: (url: string) => boolean) {
        const s = fakeSpeech();
        const am = fakeAudio({ thieu });
        datThuMucGiong("/audio");
        const tai = vi.fn(async () => ({ status: 200 }));
        vi.stubGlobal("fetch", tai);
        const trangThai: string[] = [];
        const doc: [number, number | null][] = [];
        const may = mayGiongMay(CAU, (t) => trangThai.push(t), (i, k) => doc.push([i, k]));
        const xong = async () => {
            am.xong();
            await nghi();
        };
        return { s, am, tai, trangThai, doc, may, xong };
    }
    const url = (i: number, giong: "st3-f4" | "st3-m4" | "st3-m1") => diaChiGiong(CAU[i].text, giong);

    it("mỗi câu một file, mỗi người nói một giọng; tải trước câu kế; đọc hết thì dừng", async () => {
        const { s, am, tai, trangThai, doc, may, xong } = moiFile();
        may.phat(0, null);
        // Câu đầu phát ngay trong lượt bấm
        expect(am.cacLan).toHaveLength(1);
        expect(tai.mock.calls.map((c) => (c as unknown[])[0])).toEqual([url(1, "st3-m4")]);
        for (let i = 0; i < 4; i++) await xong();
        // Ana là nữ, Ben là nam; Cem không có trong danh sách tên: lấy bên đang ít người hơn, hoà thì nữ
        expect(am.cacLan.map((x) => x.url)).toEqual([url(0, "st3-f4"), url(1, "st3-m4"), diaChiGiong(CAU[2].text, "st3-f1"), url(3, "st3-f4")]);
        expect(doc).toEqual([[0, null], [1, null], [2, null], [3, null]]);
        expect(trangThai).toEqual(["dang-phat", "dung"]);
        expect(s.spoken).toHaveLength(0);
    });

    it("đổi tốc độ giữa câu: file đang phát đổi ngay, không đọc lại câu; câu sau theo mốc mới", async () => {
        const { am, may, xong } = moiFile();
        may.phat(0, null);
        may.datTocDo(1.5);
        expect(am.the?.playbackRate).toBe(1.5);
        expect(am.cacLan).toHaveLength(1);
        await xong();
        expect(am.cacLan.map((x) => x.tocDo)).toEqual([1, 1.5]);
    });

    it("một câu thiếu file: câu đó đọc bằng giọng của máy, các câu khác vẫn là file", async () => {
        const thieu = new Set<string | null>();
        const { s, am, may, xong } = moiFile((u) => thieu.has(u));
        thieu.add(url(1, "st3-m4"));
        may.phat(0, null);
        await xong();
        await nghi();
        expect(s.spoken.map((u) => u.text)).toEqual(["Hi Ana."]);
        s.finish();
        await nghi();
        expect(am.cacLan).toHaveLength(3);
    });

    it("dừng rồi nghe tiếp: đọc lại từ đầu câu đang dở; huỷ thì im", async () => {
        const { am, may, trangThai, xong } = moiFile();
        may.phat(0, null);
        await xong();
        may.dung();
        expect(am.the?.paused).toBe(true);
        may.tiepTuc();
        expect(am.cacLan.map((x) => x.url).slice(-2)).toEqual([url(1, "st3-m4"), url(1, "st3-m4")]);
        may.huy();
        await nghi();
        expect(trangThai).toEqual(["dang-phat", "dung", "dang-phat"]);
    });

    it("bấm nghe một từ ở chỗ khác khi đang đọc lời thoại: lời thoại dừng lại và nút trở về nghe tiếp", async () => {
        const { am, may, trangThai } = moiFile();
        may.phat(0, null);
        const tu = nghe("die Tür");
        await nghi();
        expect(trangThai).toEqual(["dang-phat", "dung"]);
        am.xong();
        expect(await tu).toBe("ok");
        may.tiepTuc();
        expect(am.cacLan.at(-1)?.url).toBe(url(0, "st3-f4"));
    });

    it("không có file nào và máy không có giọng Đức: báo lỗi", async () => {
        const { may, trangThai } = moiFile(() => true);
        fakeSpeech([{ lang: "en-US", name: "Sam" }]);
        may.phat(0, null);
        await nghi();
        expect(trangThai).toEqual(["dang-phat", "loi"]);
    });
});
