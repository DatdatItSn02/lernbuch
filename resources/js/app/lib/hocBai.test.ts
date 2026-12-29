// Lộ trình học đợt 2: hàm thuần của trình học từng bước. Dữ liệu giả tự viết.
import { describe, expect, it } from "vitest";
import {
    buocMacDinh,
    cacBuoc,
    cacTrang,
    coBangCap,
    gomTrang,
    tachTongQuan,
    chuDoc,
    docBuoc,
    maoTu,
    tachBang,
    tachHoiThoai,
    tachTrang,
    tachTuVung,
    duongOnSai,
    tongKetQua,
    trangThaiTuKiem,
} from "./hocBai";
import type { KetQuaBo, KhoiKhoaHoc } from "./khoaHoc";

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
    const DAI = "Willkommen im Kurs. ".repeat(12);
    it("có intro dài: thêm bước mở đầu nhóm 0; intro trắng hay chỉ một câu ngắn thì không (29/12), trừ khi phần không có khối nào", () => {
        expect(cacBuoc({ intro: "Willkommen", blocks })).toHaveLength(4);
        expect(cacBuoc({ intro: DAI, blocks })[0]).toMatchObject({
            loai: "mo-dau",
            nhom: 0,
            soNhom: 3,
        });
        expect(cacBuoc({ intro: "  ", blocks })).toHaveLength(4);
        expect(cacBuoc({ intro: "Nur Intro", blocks: [] })).toHaveLength(1);
    });
    it("lời thoại đứng sau bài nghe có câu hỏi thì đi kèm bước nghe, không là bước riêng", () => {
        const nghe = { ...khoi("K.S.B0", "listening"), set: { slug: "s", items: 3 } };
        const b = cacBuoc({ intro: null, blocks: [nghe, khoi("K.S.B1", "script"), khoi("K.S.B2", "script")] });
        expect(b.map((x) => [x.kind, x.kem?.code])).toEqual([["listening", "K.S.B1"], ["script", undefined]]);
        // Bài nghe không có câu hỏi: lời thoại vẫn là một bước
        expect(cacBuoc({ intro: null, blocks: [khoi("K.S.B0", "listening"), khoi("K.S.B1", "script")] })).toHaveLength(2);
    });
    it("bước mặc định", () => {
        const b = cacBuoc({ intro: DAI, blocks });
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

// Lộ trình học đợt 3
describe("duongOnSai, tongKetQua, trangThaiTuKiem", () => {
    const bo = (doi: Partial<KetQuaBo>): KetQuaBo => ({ slug: "b", items: 5, scored: 5, answered: 5, correct: 3, wrong: 2, ...doi });
    it("đường ôn câu sai: nhiều bộ, mã hoá", () => {
        const u = new URL(duongOnSai(["lw-a", "lw b"], "/khoa-hoc/K01/S01/hoc?b=xong"), "http://x");
        expect(u.pathname).toBe("/bai-tap/lam");
        expect(u.searchParams.get("bo")).toBe("lw-a,lw b");
        expect(u.searchParams.get("on")).toBe("1");
        expect(u.searchParams.get("ve")).toBe("/khoa-hoc/K01/S01/hoc?b=xong");
    });
    it("tổng: bỏ bộ chưa làm, lọc theo mã, slug sai không trùng", () => {
        const sets = {
            A: bo({ slug: "s1" }),
            B: bo({ slug: "s1", correct: 1, wrong: 1 }),
            C: bo({ slug: "s3", answered: 0, correct: 0, wrong: 0 }),
            D: bo({ slug: "s4", wrong: 0, correct: 5 }),
        };
        expect(tongKetQua(sets)).toEqual({ correct: 9, scored: 15, wrong: 3, slugSai: ["s1"] });
        expect(tongKetQua(sets, ["D"])).toEqual({ correct: 5, scored: 5, wrong: 0, slugSai: [] });
        expect(tongKetQua(undefined)).toEqual({ correct: 0, scored: 0, wrong: 0, slugSai: [] });
    });
    it("trạng thái tự kiểm bốn nhánh", () => {
        expect(trangThaiTuKiem(undefined)).toBe("khong");
        expect(trangThaiTuKiem(bo({}))).toBe("khong");
        expect(trangThaiTuKiem(bo({ need: 4, passed: false, answered: 0 }))).toBe("chua-lam");
        expect(trangThaiTuKiem(bo({ need: 4, passed: false }))).toBe("chua-dat");
        expect(trangThaiTuKiem(bo({ need: 3, passed: true }))).toBe("dat");
    });
});

// 29/12: các điểm của một bước đọc, xếp cạnh nhau trên máy tính; bài Überblick; bảng xếp cặp
describe("cacTrang, gomTrang, coBangCap, tachTongQuan", () => {
    it("ngữ pháp: số và tên của từng điểm, giữ dòng tên trong thân bài", () => {
        const d = cacTrang("grammar", "**1. Sie.** a\n\n**2. du.** b");
        expect(d.map((x) => [x.so, x.ten])).toEqual([[1, "Sie"], [2, "du"]]);
        expect(d[0].body).toBe("**1. Sie.** a");
    });
    it("Landeskunde: mỗi tên in đậm đầu đoạn mở một mục; dưới hai mục, hay chữ đậm giữa đoạn, thì một trang", () => {
        const d = cacTrang("culture", "Einleitung.\n\n**Opening hours.** Many shops close.\nMore.\n\n**Bread.** Good.");
        expect(d).toEqual([
            { so: null, ten: null, body: "Einleitung." },
            { so: null, ten: "Opening hours", body: "Many shops close.\nMore." },
            { so: null, ten: "Bread", body: "Good." },
        ]);
        expect(cacTrang("culture", "**Nur eins.** Text.")).toEqual([{ so: null, ten: null, body: "**Nur eins.** Text." }]);
        expect(cacTrang("culture", "Das ist **fett.** und **noch.** hier")).toHaveLength(1);
    });
    it("xếp cặp: chỉ trên màn rộng, chỉ khi cả hai vừa một cột; điểm lẻ và điểm dài đứng một mình", () => {
        const ngan = { so: 1, ten: "a", body: "Kurz." };
        const dai = { so: 2, ten: "b", body: "Lang. ".repeat(400) };
        expect(gomTrang([ngan, ngan, ngan], true)).toEqual([[0, 1], [2]]);
        expect(gomTrang([ngan, ngan], false)).toEqual([[0], [1]]);
        expect(gomTrang([ngan, dai, ngan, ngan], true)).toEqual([[0], [1], [2, 3]]);
        expect(gomTrang([], true)).toEqual([]);
    });
    it("bảng lặp cặp cột là bảng cặp; bảng thường, bảng có đầu trống thì không", () => {
        expect(coBangCap("| Letter | Name | Letter | Name |\n|---|---|---|---|\n| A | ah | B | beh |")).toBe(true);
        expect(coBangCap("| Letter | Name |\n|---|---|\n| A | ah |")).toBe(false);
        expect(coBangCap("|  | der |  | der |\n|---|---|---|---|\n| a | b | c | d |")).toBe(false);
        expect(coBangCap("Nur Text")).toBe(false);
    });
    it("Überblick: lời dẫn, việc làm được, câu hỏi và câu đáp; khác khuôn thì null", () => {
        const body = "Nach diesem Kapitel.\n\n| | |\n|---|---|\n| **Sie können** | grüßen · fragen |\n| Zeit | 6 Stunden |\n\n- Wie heißen Sie? — Ich heiße Ana.\n- Guten Tag!\n\n*Tóm tắt: Chào và hỏi tên.*";
        expect(tachTongQuan(body)).toEqual({
            dau: "Nach diesem Kapitel.",
            tomTat: "Chào và hỏi tên.",
            lam: ["grüßen", "fragen"],
            cau: [{ chu: "Wie heißen Sie?", dap: false }, { chu: "Ich heiße Ana.", dap: true }, { chu: "Guten Tag!", dap: false }],
        });
        expect(tachTongQuan("Nur Text.")).toBeNull();
        expect(tachTongQuan("Vorher.\n\n| Wer | Was |\n|---|---|\n| a | b · c |\n\n- x\n- y")).toBeNull();
    });
});
