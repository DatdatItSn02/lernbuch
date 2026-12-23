// Lộ trình học đợt 1c: hàm thuần chia giai đoạn, trạng thái phần, gộp bước. Dữ liệu giả tự viết.
import { describe, expect, it } from "vitest";
import {
    chiaGiaiDoan,
    gomBuoc,
    nhomPhan,
    NHOM_PHAN,
    trangThaiPhan,
    type ChuongTomTat,
} from "./khoaHoc";

const ch = (
    code: string,
    sublevel: string | null,
    hours: number | null,
): ChuongTomTat =>
    ({
        code,
        level: 1,
        sublevel,
        title_de: code,
        title_en: null,
        title_vi: null,
        hours,
        theme: null,
        routes: [],
        locked: false,
        blocks: 1,
    }) as ChuongTomTat;

describe("chiaGiaiDoan", () => {
    it("gom theo nửa cấp, giữ thứ tự, cộng giờ bỏ null", () => {
        const g = chiaGiaiDoan([
            ch("K01", "A1.1", 8),
            ch("K02", "A1.1", null),
            ch("K07", "A1.2", 11),
        ]);
        expect(g.map((x) => [x.ten, x.ds.map((c) => c.code), x.gio])).toEqual([
            ["A1.1", ["K01", "K02"], 8],
            ["A1.2", ["K07"], 11],
        ]);
    });
    it("sublevel null gom chung một giai đoạn", () => {
        expect(
            chiaGiaiDoan([ch("K01", null, 1), ch("K02", null, 2)]),
        ).toHaveLength(1);
    });
});

describe("trangThaiPhan", () => {
    const ds = [
        { code: "K01.S00", blocks: [] },
        { code: "K01.S01", blocks: [{ code: "a" }, { code: "b" }] },
        { code: "K01.S02", blocks: [{ code: "c" }] },
        { code: "K01.S03", blocks: [] },
    ];
    it("phần không khối trước phần đang học là xong, sau là chưa", () => {
        expect(trangThaiPhan(ds, new Set(["a"]))).toEqual({
            "K01.S00": "xong",
            "K01.S01": "dang",
            "K01.S02": "chua",
            "K01.S03": "chua",
        });
    });
    it("chưa học gì: phần có khối đầu tiên là đang học, phần không khối đứng trước chưa tính là xong", () => {
        expect(trangThaiPhan(ds, new Set())["K01.S01"]).toBe("dang");
        expect(trangThaiPhan(ds, new Set())["K01.S00"]).toBe("chua");
    });
    it("học hết: mọi phần xong", () => {
        expect(
            Object.values(trangThaiPhan(ds, new Set(["a", "b", "c"]))),
        ).toEqual(["xong", "xong", "xong", "xong"]);
    });
});

describe("gomBuoc", () => {
    const k = (code: string, kind: string) => ({ code, kind });
    const khoi = [
        k("1", "goals"),
        k("2", "vocab"),
        k("3", "exercises"),
        k("4", "exercises"),
        k("5", "exercises"),
        k("6", "exercises"),
    ];
    it("gộp các khối liền nhau cùng loại; bước đang học là bước đầu chưa xong", () => {
        expect(gomBuoc(khoi, new Set(["1", "3"]))).toEqual([
            { kind: "goals", tt: "xong" },
            { kind: "vocab", tt: "dang" },
            { kind: "exercises", tt: "chua" },
        ]);
    });
    it("mọi bước xong thì không còn bước đang học", () => {
        expect(
            gomBuoc(khoi, new Set(["1", "2", "3", "4", "5", "6"])).every(
                (b) => b.tt === "xong",
            ),
        ).toBe(true);
    });
});

it("NHOM_PHAN: bốn giai đoạn của chương; loại lạ vào luyện thêm", () => {
    expect([
        NHOM_PHAN.overview,
        NHOM_PHAN.lesson,
        NHOM_PHAN.culture,
        NHOM_PHAN.selftest,
    ]).toEqual([1, 2, 3, 4]);
    expect(nhomPhan("la")).toBe(3);
});
