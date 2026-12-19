// Lộ trình học đợt 2: hàm thuần của trình học từng bước. Dữ liệu giả tự viết.
import { describe, expect, it } from "vitest";
import {
    buocMacDinh,
    cacBuoc,
    chuDoc,
    docBuoc,
    maoTu,
    tachBang,
    tachHoiThoai,
    tachTrang,
    tachTuVung,
} from "./hocBai";
import type { KhoiKhoaHoc } from "./khoaHoc";

const khoi = (code: string, kind: string): KhoiKhoaHoc => ({
    code,
    kind,
    title_de: code,
    title_en: null,
    body: null,
});

describe("tachBang", () => {
    it("bảng thường, ô có markdown, dòng gạch có dấu hai chấm, chữ trước và sau", () => {
        const b = tachBang(
            "Vorher.\n\n| Deutsch | English |\n|:---|---:|\n| *der* Name | name |\n| Hallo | hi |\n\nNachher.",
        );
        expect(b).toEqual({
            dau: ["Deutsch", "English"],
            dong: [
                ["*der* Name", "name"],
                ["Hallo", "hi"],
            ],
            truoc: "Vorher.",
            sau: "Nachher.",
        });
    });
    it("không có bảng thì null; dòng | mà không có dòng gạch không phải bảng", () => {
        expect(tachBang("Nur Text.")).toBeNull();
        expect(tachBang("| a | b |\n| c | d |")).toBeNull();
    });
    it("hai bảng: chỉ lấy bảng đầu, bảng sau nằm trong phần sau", () => {
        const b = tachBang("| A |\n|---|\n| 1 |\n\n| B |\n|---|\n| 2 |");
        expect(b?.dau).toEqual(["A"]);
        expect(b?.dong).toEqual([["1"]]);
        expect(b?.sau).toBe("| B |\n|---|\n| 2 |");
    });
});

describe("tachTuVung, tachHoiThoai", () => {
    it("bảng từ: cột đầu Deutsch, cột ba là ghi chú, bỏ dòng rỗng", () => {
        const v = tachTuVung(
            "| Deutsch | English | Notiz |\n|---|---|---|\n| der Name, -n | name | *m.* |\n| | leer | |\n| Hallo | hi | |",
        );
        expect(v?.tu).toEqual([
            { de: "der Name, -n", nghia: "name", ghiChu: "*m.*" },
            { de: "Hallo", nghia: "hi", ghiChu: "" },
        ]);
    });
    it("đầu khác hay không có body thì null", () => {
        expect(
            tachTuVung("| Wort | English |\n|---|---|\n| a | b |"),
        ).toBeNull();
        expect(tachTuVung(null)).toBeNull();
        expect(
            tachHoiThoai("| Deutsch | English |\n|---|---|\n| a | b |"),
        ).toBeNull();
    });
    it("hội thoại: cảnh là chữ trước bảng, lượt không có bản dịch", () => {
        const h = tachHoiThoai(
            "*Im Café.*\n\n| Wer | Deutsch | English |\n|---|---|---|\n| Ana | Hallo! | Hi! |\n| Ben | Hi. |  |\n\nEnde.",
        );
        expect(h).toEqual({
            canh: "*Im Café.*",
            luot: [
                { ai: "Ana", de: "Hallo!", dich: "Hi!" },
                { ai: "Ben", de: "Hi.", dich: "" },
            ],
            sau: "Ende.",
        });
    });
});

describe("tachTrang", () => {
    it("không mốc hay một mốc: một trang", () => {
        expect(tachTrang("Text ohne Punkte.")).toEqual(["Text ohne Punkte."]);
        expect(tachTrang("Intro.\n\n**1. Eins.** a")).toEqual([
            "Intro.\n\n**1. Eins.** a",
        ]);
    });
    it("ba mốc: ba trang, chữ trước mốc đầu gộp vào trang 1", () => {
        expect(
            tachTrang(
                "Drei Punkte.\n\n**1. A.** a\n\n**2. B.** b\n**3. C.** c",
            ),
        ).toEqual([
            "Drei Punkte.\n\n**1. A.** a",
            "**2. B.** b",
            "**3. C.** c",
        ]);
    });
});

describe("maoTu, chuDoc", () => {
    it("mạo từ đứng đầu", () => {
        expect(maoTu("der Name")).toEqual({ mao: "der", con: "Name" });
        expect(maoTu("das Kind, -er")).toEqual({
            mao: "das",
            con: "Kind, -er",
        });
        expect(maoTu("Hallo!")).toEqual({ mao: null, con: "Hallo!" });
        expect(maoTu("dieser")).toEqual({ mao: null, con: "dieser" });
    });
    it("bỏ đuôi số nhiều, ngoặc, dấu *", () => {
        expect(chuDoc("der Name, -n")).toBe("der Name");
        expect(chuDoc("die Stadt, ¨-e")).toBe("die Stadt");
        expect(chuDoc("der Lehrer, -")).toBe("der Lehrer");
        expect(chuDoc("die Leute (Pl.)")).toBe("die Leute");
        expect(chuDoc("*Wie* geht’s?")).toBe("Wie geht’s?");
        expect(chuDoc("Ja, gern")).toBe("Ja, gern");
    });
});

describe("cacBuoc, buocMacDinh, docBuoc", () => {
    const blocks = [
        khoi("K.S.B0", "goals"),
        khoi("K.S.B1", "vocab"),
        khoi("K.S.B2", "exercises"),
        khoi("K.S.B3", "exercises"),
    ];
    it("không intro: mỗi khối một bước, gộp nhóm, vị trí trong nhóm", () => {
        const b = cacBuoc({ intro: null, blocks });
        expect(b.map((x) => [x.loai, x.nhom, x.soNhom, x.trongNhom])).toEqual([
            ["khoi", 1, 3, [1, 1]],
            ["khoi", 2, 3, [1, 1]],
            ["khoi", 3, 3, [1, 2]],
            ["khoi", 3, 3, [2, 2]],
        ]);
    });
    it("có intro: thêm bước mở đầu nhóm 0; intro trắng thì không", () => {
        expect(cacBuoc({ intro: "Willkommen", blocks })[0]).toMatchObject({
            loai: "mo-dau",
            nhom: 0,
            soNhom: 3,
        });
        expect(cacBuoc({ intro: "  ", blocks })).toHaveLength(4);
        expect(cacBuoc({ intro: "Nur Intro", blocks: [] })).toHaveLength(1);
    });
    it("bước mặc định", () => {
        const b = cacBuoc({ intro: "Willkommen", blocks });
        expect(buocMacDinh(b, new Set())).toBe(0);
        expect(buocMacDinh(b, new Set(["K.S.B0", "K.S.B1"]))).toBe(3);
        expect(
            buocMacDinh(b, new Set(["K.S.B0", "K.S.B1", "K.S.B2", "K.S.B3"])),
        ).toBe(0);
    });
    it("đọc ?b=", () => {
        expect(docBuoc(null, 4)).toBeNull();
        expect(docBuoc("xong", 4)).toBe("xong");
        expect(docBuoc("1", 4)).toBe(0);
        expect(docBuoc("4", 4)).toBe(3);
        expect(docBuoc("5", 4)).toBeNull();
        expect(docBuoc("0", 4)).toBeNull();
        expect(docBuoc("abc", 4)).toBeNull();
        expect(docBuoc("2.5", 4)).toBeNull();
    });
});
