// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 5.3): đề nói dài: trình duyệt chép lời (giả), bản chép, số từ tối thiểu, nộp
// bản chép và số giây, kết quả theo bảng tiêu chí, không có nhận giọng.
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrangThaiAi } from "../../lib/ai";
import { coNhanGiong, nhanGiongDai } from "../../lib/nhanGiong";
import { META, SAN_SANG } from "../../../test/aiGia";
import { giaApi, toiMau, type Tuyen } from "../../../test/fakeApi";
import { renderAppCoTaiKhoan } from "../../../test/render";

vi.mock("../../lib/nhanGiong", () => ({
    coNhanGiong: vi.fn(),
    nhanGiong: vi.fn(),
    nhanGiongDai: vi.fn(),
}));

const DE = {
    id: 9,
    title: "Mein Morgen",
    level: "A1",
    prompt: "Sprechen Sie über Ihren Morgen.",
    note: null,
    points: ["Aufstehen", "Frühstück"],
    max_seconds: 30,
    submissions: [],
    latest: null,
    quota: { limit: 10, used: 0, reset_at: 0 },
    mode: "browser",
    kind: "long",
    min_seconds: 20,
    long_seconds: 45,
    min_words: 12,
    sample: "Ich stehe um sechs Uhr auf.",
    set: { code: "lw-sp-goe-a1-01", title: "Alltag" },
    criteria: [
        {
            code: "task",
            name: "Task fulfilment",
            max: 35,
            desc: "Cover the cues.",
        },
        { code: "grammar", name: "Grammar", max: 65, desc: "" },
    ],
};
const CHEP =
    "Ich stehe um sieben Uhr auf und trinke Kaffee dann fahre ich mit dem Bus zur Arbeit";
const LUOT = {
    id: 31,
    attempt: 1,
    created_at: 1765000000,
    provider: "browser",
    transcript: CHEP,
    scores: { overall: 92, pron: null, fluency: null, vocab: 90, grammar: 90 },
    words: [],
    vocab_comment: "",
    grammar_comment: "",
    content: "",
    errors: [],
    corrected: "Ich stehe um sieben Uhr auf.",
    versions: {},
    tips: ["Mehr Details."],
    kind: "long",
    summary: "Gute Antwort.",
    cut: false,
    seconds: 30,
    word_count: 17,
    criteria: [
        {
            code: "task",
            name: "Task fulfilment",
            max: 35,
            score: 32,
            comment: "Gut.",
        },
        {
            code: "grammar",
            name: "Grammar",
            max: 65,
            score: 60,
            comment: "Ok.",
        },
    ],
};

function mo(
    doi: Record<string, Tuyen> = {},
    de: Record<string, unknown> = {},
    ai: TrangThaiAi = SAN_SANG,
) {
    const goi = giaApi({
        "GET /api/v1/toi": () => ({ json: { data: toiMau({ ai }) } }),
        "GET /api/v1/noi/9": () => ({ json: { data: { ...DE, ...de } } }),
        ...doi,
    });
    renderAppCoTaiKhoan("/noi/9");
    return goi;
}
const chepDuoc = (text: string, giay = 30) =>
    vi.mocked(nhanGiongDai).mockImplementation(({ onChu }) => {
        onChu?.(text);
        return {
            ketQua: Promise.resolve({ text, giay }),
            dung: vi.fn(),
            huy: vi.fn(),
        };
    });

beforeEach(() => vi.mocked(coNhanGiong).mockReturnValue(true));
afterEach(() => vi.clearAllMocks());

describe("Nói dài", () => {
    it("đề, thời lượng gợi ý, tiêu chí và bài mẫu trong details, liên kết bộ đề", async () => {
        mo();
        expect(
            await screen.findByRole("heading", {
                level: 1,
                name: "Mein Morgen",
            }),
        ).toBeTruthy();
        expect(screen.getByText("A1 · Nói dài · 20–45 giây")).toBeTruthy();
        expect(
            screen.getByText("Nên nói 20–45 giây, ít nhất 12 từ."),
        ).toBeTruthy();
        expect(
            screen.getByText("Ich stehe um sechs Uhr auf.").closest("details"),
        ).toBeTruthy();
        expect(
            screen
                .getByRole("link", { name: "Luyện cả bộ đề: Alltag" })
                .getAttribute("href"),
        ).toBe("/noi/bo-de/lw-sp-goe-a1-01");
    });

    it("nói, dừng, xem bản chép, nộp: gửi bản chép và số giây, hiện 92/100, dòng ước lượng, bảng tiêu chí", async () => {
        chepDuoc(CHEP);
        const goi = mo({
            "POST /api/v1/noi/9/nop/dai": () => ({
                status: 201,
                json: {
                    data: LUOT,
                    meta: META,
                    quota: { limit: 10, used: 1, reset_at: 0 },
                },
            }),
        });
        fireEvent.click(
            await screen.findByRole("button", { name: "Bắt đầu nói" }),
        );
        expect(await screen.findByText(CHEP)).toBeTruthy();
        expect(screen.getByText("17 từ · 0:30")).toBeTruthy();
        fireEvent.click(
            screen.getByRole("button", { name: "Nộp cho AI chấm" }),
        );

        const h = await screen.findByRole("heading", { name: "Kết quả lần 1" });
        await waitFor(() => expect(document.activeElement).toBe(h));
        expect(goi.find((g) => g.method === "POST")?.body).toEqual({
            transcript: CHEP,
            seconds: 30,
        });
        expect(screen.getByText("Điểm tổng: 92/100")).toBeTruthy();
        expect(screen.getByText(/không phải điểm thi chính thức/)).toBeTruthy();
        expect(screen.getByText("32/35")).toBeTruthy();
        expect(screen.getByText("Gute Antwort.")).toBeTruthy();
        expect(screen.queryByText(/chỉ chấm phần đầu/)).toBeNull();
    });

    it("bản chép ngắn: nút nộp tắt, có dòng giải thích; Nói lại về trạng thái đầu", async () => {
        chepDuoc("Ich stehe auf");
        mo();
        fireEvent.click(
            await screen.findByRole("button", { name: "Bắt đầu nói" }),
        );
        expect(
            await screen.findByText(
                "Cần ít nhất 12 từ mới chấm được. Hãy nói thêm.",
            ),
        ).toBeTruthy();
        expect(
            (
                screen.getByRole("button", {
                    name: "Nộp cho AI chấm",
                }) as HTMLButtonElement
            ).disabled,
        ).toBe(true);
        fireEvent.click(screen.getByRole("button", { name: "Nói lại" }));
        expect(
            screen.getByRole("button", { name: "Bắt đầu nói" }),
        ).toBeTruthy();
    });

    it("lượt bị cắt hiện dòng chỉ chấm phần đầu; lỗi 422 của máy chủ hiện thông báo", async () => {
        chepDuoc(CHEP);
        mo(
            {
                "POST /api/v1/noi/9/nop/dai": () => ({
                    status: 422,
                    json: {
                        code: "noi_ngan",
                        message: "Bản chép lời cần ít nhất 12 từ.",
                    },
                }),
            },
            {
                latest: { ...LUOT, cut: true },
                submissions: [
                    { id: 31, attempt: 1, created_at: 1765000000, overall: 92 },
                ],
            },
        );
        expect(await screen.findByText(/chỉ chấm phần đầu/)).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Nói lại" }));
        fireEvent.click(
            await screen.findByRole("button", { name: "Nộp cho AI chấm" }),
        );
        expect(
            await screen.findByText(/Bản chép lời cần ít nhất 12 từ\./),
        ).toBeTruthy();
    });

    it("không nhận giọng được: giải thích, đồng hồ bấm tay, không có nút nói; micro bị từ chối báo lỗi", async () => {
        vi.mocked(coNhanGiong).mockReturnValue(false);
        mo();
        expect(await screen.findByText(/không chép được lời nói/)).toBeTruthy();
        expect(
            screen.queryByRole("button", { name: "Bắt đầu nói" }),
        ).toBeNull();
        fireEvent.click(
            screen.getByRole("button", { name: "Bắt đầu đồng hồ" }),
        );
        expect(screen.getByRole("timer").textContent).toBe("0:00");
    });

    it("micro bị từ chối: báo lỗi", async () => {
        vi.mocked(nhanGiongDai).mockReturnValue({
            ketQua: Promise.resolve({ loi: "tu-choi" }),
            dung: vi.fn(),
            huy: vi.fn(),
        });
        mo();
        fireEvent.click(
            await screen.findByRole("button", { name: "Bắt đầu nói" }),
        );
        expect(await screen.findByRole("alert")).toBeTruthy();
    });

    it("đợt 26: đường cũ còn mang tham số của đề (?de=…) mở như một bài luyện thường: bài mẫu xem được ngay, không có nút tự chấm", async () => {
        giaApi({
            "GET /api/v1/toi": () => ({ json: { data: toiMau({ ai: { state: "hidden" } }) } }),
            "GET /api/v1/noi/9": () => ({ json: { data: DE } }),
        });
        renderAppCoTaiKhoan("/noi/9?de=3&luot=40&phan=11");
        expect(
            (await screen.findAllByText("Ich stehe um sechs Uhr auf.")).length,
        ).toBeGreaterThan(0);
        expect(screen.queryByText(/Bạn đang làm một đề luyện/)).toBeNull();
        expect(screen.queryByRole("button", { name: /tự chấm/i })).toBeNull();
    });
});
