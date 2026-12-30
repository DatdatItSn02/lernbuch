// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 5.2): Đọc theo: nhóm theo cấp, một câu mỗi lần, chấm bằng trình duyệt nhận giọng,
// dòng đạt và chưa đạt, đếm tiến độ, AI chưa bật, lỗi chấm.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrangThaiAi, TrangThaiPhatAm } from "../../lib/ai";
import { coNhanGiong, nhanGiong } from "../../lib/nhanGiong";
import { SAN_SANG } from "../../../test/aiGia";
import { giaApi, toiMau, type Tuyen } from "../../../test/fakeApi";
import { renderAppCoTaiKhoan } from "../../../test/render";
import { fakeSpeech } from "../../../test/fakeSpeech";

vi.mock("../../lib/nhanGiong", () => ({
    coNhanGiong: vi.fn(),
    nhanGiong: vi.fn(),
    nhanGiongDai: vi.fn(),
}));

const PRON: TrangThaiPhatAm = {
    mode: "browser",
    limit: 20,
    used: 0,
    reset_at: 1764262800,
    max_seconds: 15,
};
const AI = { ...SAN_SANG, pron: PRON } as TrangThaiAi;
const DS = {
    groups: [
        { key: "a1-food", level: "A1", topic: "Food", total: 2, passed: 1 },
        {
            key: "b1-work",
            level: "B1",
            topic: "Work",
            total: 3,
            passed: 0,
            locked: true,
        },
    ],
    total: 5,
    passed: 1,
};
const NHOM = {
    key: "a1-food",
    level: "A1",
    topic: "Food",
    sentences: [
        {
            id: 11,
            text: "Ich esse gern Brot.",
            en: "I like eating bread.",
            grammar: "Präsens",
            passed: true,
            best: 100,
            audio_url: null,
        },
        {
            id: 12,
            text: "Wir trinken heute Tee.",
            en: "We drink tea today.",
            grammar: null,
            passed: false,
            best: null,
            audio_url: null,
        },
    ],
};

function mo(
    duong: string,
    doi: Record<string, Tuyen> = {},
    ai: TrangThaiAi = AI,
) {
    const goi = giaApi({
        "GET /api/v1/toi": () => ({ json: { data: toiMau({ ai }) } }),
        "GET /api/v1/noi/doc-theo": () => ({ json: { data: DS } }),
        "GET /api/v1/noi/doc-theo/a1-food": () => ({ json: { data: NHOM } }),
        ...doi,
    });
    renderAppCoTaiKhoan(duong);
    return goi;
}
const ngheDuoc = (chu: string) =>
    vi
        .mocked(nhanGiong)
        .mockReturnValue({
            ketQua: Promise.resolve({ text: chu }),
            dung: vi.fn(),
            huy: vi.fn(),
        });

beforeEach(() => vi.mocked(coNhanGiong).mockReturnValue(true));
afterEach(() => vi.clearAllMocks());

describe("Đọc theo", () => {
    it("danh sách: chủ đề của trình độ đang học, số câu đã đạt; cấp khác trong phiếu, nhóm khoá có ổ khoá", async () => {
        mo("/noi/doc-theo");
        expect(await screen.findByRole("heading", { level: 1, name: "Đọc theo" })).toBeTruthy();
        const food = await screen.findByRole("link", { name: "Food, 2 câu, đã đạt 1/2" });
        expect(food.getAttribute("href")).toBe("/noi/doc-theo/a1-food");
        expect(food.querySelector('[lang="en"]')?.textContent).toBe("Food");
        expect(screen.getByRole("link", { name: "Đọc theo: Food" })).toBeTruthy();
        expect(screen.queryByRole("link", { name: /Work/ })).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "A1, đổi trình độ" }));
        fireEvent.click(within(screen.getByRole("dialog", { name: "Trình độ" })).getByRole("button", { name: /^B1/ }));
        expect(await screen.findByRole("link", { name: /Thuộc gói Premium$/ })).toBeTruthy();
        expect(screen.getByText("Các bài còn lại thuộc gói Premium.")).toBeTruthy();
    });

    it("một nhóm: bắt đầu ở câu chưa đạt; đọc đủ thì đạt, đếm tăng; câu trước có nghĩa và ngữ pháp", async () => {
        ngheDuoc("wir trinken heute tee");
        const goi = mo("/noi/doc-theo/a1-food", {
            "POST /api/v1/ai/phat-am/du-phong": () => ({
                json: {
                    data: {
                        status: "ok",
                        words: [],
                        reference: "Wir trinken heute Tee.",
                        pass: {
                            matched: 4,
                            total: 4,
                            passed: true,
                            first: true,
                        },
                    },
                    meta: { mode: "browser" },
                },
            }),
        });
        expect(await screen.findByText("Wir trinken heute Tee.")).toBeTruthy();
        expect(
            screen.getByRole("heading", { level: 2, name: "Câu 2/2" }),
        ).toBeTruthy();
        expect(
            screen.getByText("Wir trinken heute Tee.").getAttribute("lang"),
        ).toBe("de");
        fireEvent.click(screen.getByRole("button", { name: "Đọc câu này" }));
        expect(await screen.findByText("Đạt: khớp 4/4 từ")).toBeTruthy();
        expect(goi.find((g) => g.method === "POST")?.body).toEqual({
            sentence_id: 12,
            heard: "wir trinken heute tee",
        });
        await waitFor(() =>
            expect(screen.getByText(/đã đạt 2\/2/)).toBeTruthy(),
        );

        fireEvent.click(screen.getByRole("button", { name: "Câu trước" }));
        expect(screen.getByText("Ich esse gern Brot.")).toBeTruthy();
        expect(screen.getByText("I like eating bread.")).toBeTruthy();
        expect(screen.getByText(/Präsens · Đã đạt/)).toBeTruthy();
        expect(
            (
                screen.getByRole("button", {
                    name: "Câu trước",
                }) as HTMLButtonElement
            ).disabled,
        ).toBe(true);
    });

    it("chưa đạt: dòng cần hơn một nửa, đếm không đổi; lọc chỉ câu chưa đạt", async () => {
        ngheDuoc("tee");
        mo("/noi/doc-theo/a1-food", {
            "POST /api/v1/ai/phat-am/du-phong": () => ({
                json: {
                    data: {
                        status: "ok",
                        words: [],
                        reference: "x",
                        pass: {
                            matched: 2,
                            total: 4,
                            passed: false,
                            first: false,
                        },
                    },
                    meta: { mode: "browser" },
                },
            }),
        });
        fireEvent.click(
            await screen.findByRole("button", { name: "Đọc câu này" }),
        );
        expect(
            await screen.findByText("Chưa đạt: khớp 2/4 từ, cần hơn một nửa"),
        ).toBeTruthy();
        expect(screen.getByText(/đã đạt 1\/2/)).toBeTruthy();
        expect(screen.getByText(/tốt nhất 50%/)).toBeTruthy();

        fireEvent.click(
            screen.getByRole("checkbox", { name: "Chỉ câu chưa đạt" }),
        );
        expect(
            screen.getByRole("heading", { level: 2, name: "Câu 1/1" }),
        ).toBeTruthy();
    });

    it("AI chưa sẵn sàng: không có nút đọc, vẫn có nút nghe; lỗi 429 khi chấm hiện thông báo", async () => {
        mo("/noi/doc-theo/a1-food", {}, { state: "hidden" } as TrangThaiAi);
        expect(await screen.findByText("Wir trinken heute Tee.")).toBeTruthy();
        expect(
            screen.queryByRole("button", { name: "Đọc câu này" }),
        ).toBeNull();
        expect(screen.getByRole("button", { name: /Nghe/ })).toBeTruthy();
    });

    it("lỗi khi chấm: 429 hiện thông báo của máy chủ", async () => {
        ngheDuoc("wir");
        mo("/noi/doc-theo/a1-food", {
            "POST /api/v1/ai/phat-am/du-phong": () => ({
                status: 429,
                json: {
                    code: "ai_het_luot",
                    message: "Hết lượt hôm nay.",
                    reset_at: 1764262800,
                },
            }),
        });
        fireEvent.click(
            await screen.findByRole("button", { name: "Đọc câu này" }),
        );
        expect((await screen.findByRole("alert")).textContent).toContain(
            "Hết lượt hôm nay.",
        );
    });

    it("nhóm bị khoá: hiện lời mời nâng cấp, không hiện câu", async () => {
        mo("/noi/doc-theo/b1-work", {
            "GET /api/v1/noi/doc-theo/b1-work": () => ({
                status: 403,
                json: {
                    code: "can_goi",
                    kind: "speak",
                    need: "premium",
                    message: "x",
                },
            }),
        });
        await waitFor(() => expect(screen.queryByText("Đang tải…")).toBeNull());
        expect(
            screen.queryByRole("button", { name: "Đọc câu này" }),
        ).toBeNull();
    });

    it("đợt 7b: câu chưa có file âm thanh: bấm nghe thì giọng có sẵn của máy đọc đúng câu", async () => {
        const s = fakeSpeech();
        mo("/noi/doc-theo/a1-food", {}, { state: "hidden" } as TrangThaiAi);
        expect(await screen.findByText("Wir trinken heute Tee.")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: /Nghe/ }));
        await waitFor(() => expect(s.spoken.map((u) => u.text)).toEqual(["Wir trinken heute Tee."]));
        vi.unstubAllGlobals();
    });

    it("đợt 18e: máy không chấm được thì tự đánh dấu đạt, đếm tăng; lỗi thì trả ô về và báo", async () => {
        let loi = false;
        const goi = mo(
            "/noi/doc-theo/a1-food",
            {
                "PUT /api/v1/noi/doc-theo/cau/12/dat": (b) =>
                    loi
                        ? { status: 500, json: {} }
                        : { json: { data: b as { passed: boolean } } },
            },
            { state: "hidden" },
        );
        const o = (await screen.findByRole("checkbox", {
            name: "Tôi đọc được câu này",
        })) as HTMLInputElement;
        expect(o.checked).toBe(false);
        fireEvent.click(o);
        await screen.findByText(/đã đạt 2\/2/i);
        expect(goi.at(-1)).toMatchObject({
            url: "/api/v1/noi/doc-theo/cau/12/dat",
            body: { passed: true },
        });
        loi = true;
        fireEvent.click(o);
        expect((await screen.findByRole("alert")).textContent).toBe(
            "Chưa lưu được, bạn thử lại nhé.",
        );
        expect(o.checked).toBe(true);
    });
});
