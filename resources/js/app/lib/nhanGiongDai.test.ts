// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 5.3): nhận giọng bài nói dài tự mở phiên mới khi máy ngắt, cộng dồn chữ,
// dừng khi người dùng bấm, từ chối micro thì báo, không có lớp nhận giọng thì lỗi.
import { afterEach, describe, expect, it, vi } from "vitest";
import { nhanGiongDai } from "./nhanGiong";

type KetQua = { results: { 0: { transcript: string }; length: number }[] };
class MayGia {
    static cacMay: MayGia[] = [];
    lang = "";
    interimResults = false;
    maxAlternatives = 1;
    continuous = false;
    onresult: ((e: KetQua) => void) | null = null;
    onerror: ((e: { error: string }) => void) | null = null;
    onend: (() => void) | null = null;
    start = vi.fn();
    stop = vi.fn(() => this.onend?.());
    abort = vi.fn(() => this.onend?.());
    constructor() {
        MayGia.cacMay.push(this);
    }
    noi(chu: string) {
        this.onresult?.({
            results: [{ 0: { transcript: chu }, length: 1 }],
        } as unknown as KetQua);
    }
}

afterEach(() => {
    MayGia.cacMay = [];
    vi.unstubAllGlobals();
});

describe("nhanGiongDai", () => {
    it("máy tự ngắt thì mở phiên mới, cộng dồn chữ; bấm dừng thì trả chữ và số giây", async () => {
        vi.stubGlobal("webkitSpeechRecognition", MayGia);
        const chu: string[] = [];
        const n = nhanGiongDai({ toiDaGiay: 600, onChu: (c) => chu.push(c) });
        MayGia.cacMay[0].noi("Ich stehe auf.");
        MayGia.cacMay[0].onerror?.({ error: "no-speech" });
        MayGia.cacMay[0].onend?.();
        expect(MayGia.cacMay).toHaveLength(2);
        MayGia.cacMay[1].noi("Dann frühstücke ich.");
        n.dung();
        const kq = await n.ketQua;
        expect(kq).toEqual({
            text: "Ich stehe auf. Dann frühstücke ich.",
            giay: 1,
        });
        expect(chu.at(-1)).toBe("Ich stehe auf. Dann frühstücke ich.");
        expect(MayGia.cacMay[0].lang).toBe("de-DE");
    });

    it("từ chối micro: dừng hẳn, báo tu-choi; không nghe gì: khong-nghe; huỷ: loi", async () => {
        vi.stubGlobal("webkitSpeechRecognition", MayGia);
        const a = nhanGiongDai({ toiDaGiay: 600 });
        MayGia.cacMay[0].onerror?.({ error: "not-allowed" });
        MayGia.cacMay[0].onend?.();
        expect(await a.ketQua).toEqual({ loi: "tu-choi" });
        expect(MayGia.cacMay).toHaveLength(1);

        const b = nhanGiongDai({ toiDaGiay: 600 });
        b.dung();
        expect(await b.ketQua).toEqual({ loi: "khong-nghe" });

        const c = nhanGiongDai({ toiDaGiay: 600 });
        MayGia.cacMay.at(-1)?.noi("Hallo");
        c.huy();
        expect(await c.ketQua).toEqual({ loi: "loi" });
    });

    it("không có lớp nhận giọng thì lỗi ngay", async () => {
        expect(await nhanGiongDai({ toiDaGiay: 10 }).ketQua).toEqual({
            loi: "loi",
        });
    });
});
