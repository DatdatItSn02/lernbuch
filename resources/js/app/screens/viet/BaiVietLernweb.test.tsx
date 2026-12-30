// Đức–Anh đợt 5: đề viết theo bảng tiêu chí (mức, điểm lẻ, luật 0 điểm), đề biểu mẫu, đề viết lại câu; dữ liệu tự viết.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { kiemOGoDuc } from "../../../test/goDuc";
import { afterEach, describe, expect, it, vi } from "vitest";
import { META, SAN_SANG } from "../../../test/aiGia";
import { giaApi, toiMau, type Tuyen } from "../../../test/fakeApi";
import { fakeSpeech } from "../../../test/fakeSpeech";
import { renderAppCoTaiKhoan } from "../../../test/render";

afterEach(() => vi.unstubAllGlobals());

const QUOTA = { limit: 10, used: 0, reset_at: 0 };
const CHUNG = {
    level: "B1",
    note: null,
    points: [],
    sample: null,
    submissions: [],
    latest: null,
    quota: QUOTA,
    min_words: 60,
    max: 20,
};

function mo(de: Record<string, unknown>, doi: Record<string, Tuyen> = {}) {
    const goi = giaApi({
        "GET /api/v1/toi": () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }),
        "GET /api/v1/viet/7": () => ({
            json: {
                data: {
                    id: 7,
                    title: "Thử đề",
                    prompt: "Schreiben Sie.",
                    criteria: [],
                    ...CHUNG,
                    ...de,
                },
            },
        }),
        ...doi,
    });
    renderAppCoTaiKhoan("/viet/7");
    return goi;
}

const baiTuDo = (doi: Record<string, unknown> = {}) => ({
    id: 31,
    attempt: 1,
    created_at: 1765000000,
    words: 70,
    score: 7.5,
    max: 10,
    text: "Hallo deshalb.",
    criteria: [
        {
            code: "fulfillment",
            name: "Erfüllung",
            max: 10,
            score: 7.5,
            band: "B",
            comment: "Gut.",
        },
    ],
    errors: [],
    corrected: "Hallo.",
    summary: "Ổn.",
    tips: [],
    ...doi,
});

describe("Đề theo bảng tiêu chí", () => {
    it("khoảng số từ, chứng chỉ; kết quả có mức, điểm lẻ, dòng ước lượng; luật 0 điểm hiện dòng riêng", async () => {
        const tl = {
            status: 201,
            json: { data: baiTuDo(), meta: META, quota: { ...QUOTA, used: 1 } },
        };
        const goi = mo(
            {
                max_words: 80,
                kind: "free",
                rubric: {
                    code: "G-B1-P1",
                    certificate: "Goethe-Zertifikat B1",
                    part: 1,
                },
            },
            { "POST /api/v1/viet/7/nop": () => tl },
        );
        expect(await screen.findByText("B1")).toBeTruthy();
        expect(screen.getByText("0/60 từ")).toBeTruthy();
        expect(screen.getByText("Goethe-Zertifikat B1 · Teil 1")).toBeTruthy();
        fireEvent.change(await screen.findByLabelText("Bài viết của bạn"), {
            target: { value: "Hallo deshalb." },
        });
        fireEvent.click(
            screen.getByRole("button", { name: "Nộp cho AI chấm" }),
        );
        expect(await screen.findByLabelText("Tổng điểm: 7,5/10")).toBeTruthy();
        expect(
            within(
                screen.getByRole("table", { name: "Điểm từng tiêu chí" }),
            ).getByText("B · 7,5/10"),
        ).toBeTruthy();
        expect(screen.getByText(/không phải điểm thi chính thức/)).toBeTruthy();
        expect(screen.queryByText(/được 0 điểm/)).toBeNull();
        expect(goi.find((g) => g.method === "POST")?.body).toEqual({
            text: "Hallo deshalb.",
        });
    });

    it("30/12 bài mẫu nghe được từng câu; đề không có bài mẫu thì không có nút", async () => {
        const giong = fakeSpeech();
        mo({ kind: "free", sample: "Liebe Anna, danke für deine Mail. Ich komme gern." });
        fireEvent.click(await screen.findByText(/^Xem bài mẫu/));
        fireEvent.click(screen.getByRole("button", { name: "Nghe bài mẫu" }));
        await waitFor(() => expect(giong.spoken[0]?.text).toBe("Liebe Anna, danke für deine Mail."));
        giong.finish();
        await waitFor(() => expect(giong.spoken.at(-1)?.text).toBe("Ich komme gern."));
    });

    it("bài bị luật 0 điểm", async () => {
        mo({
            kind: "free",
            rubric: { code: "X", certificate: "Telc B1", part: null },
            latest: baiTuDo({ score: 0, zero: true }),
            submissions: [
                {
                    id: 31,
                    attempt: 1,
                    created_at: 1765000000,
                    words: 5,
                    score: 0,
                    max: 10,
                },
            ],
        });
        fireEvent.click(await screen.findByRole("button", { name: /^Kết quả \d/ }));
        expect(
            await screen.findByText(/Theo quy định của kỳ thi, bài này được 0 điểm/),
        ).toBeTruthy();
        expect(screen.getByText("Telc B1")).toBeTruthy();
    });

    it("đợt 8: có thang mức thì hiện mức theo điểm; không có thang thì không hiện", async () => {
        mo({
            kind: "free",
            rubric: {
                code: "DTZ",
                certificate: "DTZ",
                part: null,
                thresholds: [
                    { label: "B1", min: 15, max: 20 },
                    { label: "A2", min: 7.5, max: 14.5 },
                ],
            },
            max: 20,
            latest: baiTuDo({ score: 16, max: 20 }),
            submissions: [{ id: 31, attempt: 1, created_at: 1765000000, words: 70, score: 16, max: 20 }],
        });
        fireEvent.click(await screen.findByRole("button", { name: /^Kết quả \d/ }));
        expect(await screen.findByText("Theo thang điểm của kỳ thi: B1 (15–20 điểm)")).toBeTruthy();
    });

    it("đợt 8: điểm ngoài mọi mức của thang thì không hiện dòng mức", async () => {
        mo({
            kind: "free",
            rubric: { code: "DTZ", certificate: "DTZ", part: null, thresholds: [{ label: "B1", min: 15, max: 20 }] },
            latest: baiTuDo(),
            submissions: [{ id: 31, attempt: 1, created_at: 1765000000, words: 70, score: 7.5, max: 10 }],
        });
        fireEvent.click(await screen.findByRole("button", { name: /^Kết quả \d/ }));
        expect(await screen.findByLabelText("Tổng điểm: 7,5/10")).toBeTruthy();
        expect(screen.queryByText(/Theo thang của kỳ thi/)).toBeNull();
    });
});

const FORM = {
    kind: "form",
    min_words: 10,
    items: [
        { id: "1", label: "Vorname" },
        { id: "2", label: "Geburtsdatum" },
    ],
};

describe("Đề biểu mẫu", () => {
    it("chưa đủ ô thì báo, không gọi API; nộp đủ: đúng sai từng ô, đáp án ô sai, không dùng lượt AI; làm lại", async () => {
        const kq = {
            id: 40,
            attempt: 1,
            created_at: 1765000000,
            words: 4,
            score: 1,
            max: 2,
            text: "",
            criteria: [],
            errors: [],
            corrected: "",
            summary: "",
            tips: [],
            fields: [
                {
                    id: "1",
                    label: "Vorname",
                    value: "Peter",
                    correct: true,
                    key: "Peter",
                },
                {
                    id: "2",
                    label: "Geburtsdatum",
                    value: "1.1.1990",
                    correct: false,
                    key: "5.3.1990",
                },
            ],
        };
        const goi = mo(FORM, {
            "POST /api/v1/viet/7/nop": () => ({
                status: 201,
                json: { data: kq, meta: {}, quota: QUOTA },
            }),
        });
        expect(await screen.findByText("Điền biểu mẫu")).toBeTruthy();
        expect(screen.queryByLabelText("Bài viết của bạn")).toBeNull();
        kiemOGoDuc(screen.getByLabelText("Vorname"));
        fireEvent.change(screen.getByLabelText("Vorname"), {
            target: { value: "Peter" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Nộp biểu mẫu" }));
        expect((await screen.findByRole("alert")).textContent).toBe(
            "Bạn điền đủ các ô rồi hãy nộp.",
        );
        expect(goi.some((g) => g.method === "POST")).toBe(false);

        fireEvent.change(screen.getByLabelText("Geburtsdatum"), {
            target: { value: "1.1.1990" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Nộp biểu mẫu" }));
        const h = await screen.findByRole("heading", {
            name: "Tổng điểm: 1/2",
        });
        await waitFor(() => expect(document.activeElement).toBe(h));
        expect(goi.find((g) => g.method === "POST")?.body).toEqual({
            fields: { "1": "Peter", "2": "1.1.1990" },
        });
        expect(screen.getByText("Đáp án: 5.3.1990")).toBeTruthy();
        expect(screen.queryByText("Đáp án: Peter")).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Làm lại" }));
        expect(
            screen.getByRole("button", { name: "Nộp biểu mẫu" }),
        ).toBeTruthy();
    });

    it("máy chủ trả 422 thì hiện lỗi của ô", async () => {
        mo(FORM, {
            "POST /api/v1/viet/7/nop": () => ({
                status: 422,
                json: { message: "x", errors: { fields: ["Thiếu ô."] } },
            }),
        });
        fireEvent.change(await screen.findByLabelText("Vorname"), {
            target: { value: "A" },
        });
        fireEvent.change(screen.getByLabelText("Geburtsdatum"), {
            target: { value: "B" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Nộp biểu mẫu" }));
        expect((await screen.findByRole("alert")).textContent).toBe("Thiếu ô.");
    });
});

const VL = {
    kind: "rewrite",
    min_words: 0,
    items: [
        {
            id: "1",
            sentence: "Der Zug kam spät.",
            keyword: "Verspätung",
            sample: "Der Zug hatte Verspätung.",
            checks: [
                { id: "meaning", desc: "Same meaning" },
                { id: "form", desc: "Correct form" },
            ],
        },
        {
            id: "2",
            sentence: "Hilf mir!",
            keyword: "Hilfe",
            sample: "Ich brauche Hilfe.",
            checks: [{ id: "meaning", desc: "Same meaning" }],
        },
    ],
};

describe("Đề viết lại câu", () => {
    it("viết đủ mới xem mẫu; tự kiểm rồi lưu; kết quả điểm từng câu, báo thiếu từ bắt buộc", async () => {
        const kq = {
            id: 41,
            attempt: 1,
            created_at: 1765000000,
            words: 8,
            score: 1,
            max: 3,
            text: "",
            criteria: [],
            errors: [],
            corrected: "",
            summary: "",
            tips: [],
            items: [
                {
                    id: "1",
                    answer: "Der Zug hatte Verspätung.",
                    keyword_ok: true,
                    score: 1,
                    max: 2,
                    sample: "Der Zug hatte Verspätung.",
                },
                {
                    id: "2",
                    answer: "Hilf mir bitte.",
                    keyword_ok: false,
                    score: 0,
                    max: 1,
                    sample: "Ich brauche Hilfe.",
                },
            ],
        };
        const goi = mo(VL, {
            "POST /api/v1/viet/7/nop": () => ({
                status: 201,
                json: { data: kq, meta: {}, quota: QUOTA },
            }),
        });
        const giong = fakeSpeech();
        expect(await screen.findByText("Viết lại câu")).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Nghe câu đúng" })).toBeNull();
        expect(screen.getByText("Verspätung").getAttribute("lang")).toBe("de");
        kiemOGoDuc(screen.getByLabelText("Câu viết lại 1"));
        fireEvent.change(screen.getByLabelText("Câu viết lại 1"), {
            target: { value: "Der Zug hatte Verspätung." },
        });
        fireEvent.click(
            screen.getByRole("button", { name: "Xem mẫu và tự chấm" }),
        );
        expect((await screen.findByRole("alert")).textContent).toBe(
            "Bạn điền đủ các ô rồi hãy nộp.",
        );
        expect(
            screen.queryByText(/Der Zug hatte Verspätung\.$/, {
                selector: "span",
            }),
        ).toBeNull();

        fireEvent.change(screen.getByLabelText("Câu viết lại 2"), {
            target: { value: "Hilf mir bitte." },
        });
        fireEvent.click(
            screen.getByRole("button", { name: "Xem mẫu và tự chấm" }),
        );
        expect(screen.getByText("Ich brauche Hilfe.")).toBeTruthy();
        // 30/12: câu mẫu nghe được; trước khi xem mẫu thì không có nút nào
        fireEvent.click(screen.getAllByRole("button", { name: "Nghe câu đúng" })[1]);
        await waitFor(() => expect(giong.spoken.map((u) => u.text)).toEqual(["Ich brauche Hilfe."]));
        expect(
            (screen.getByLabelText("Câu viết lại 1") as HTMLTextAreaElement)
                .readOnly,
        ).toBe(true);
        fireEvent.click(screen.getAllByLabelText("Same meaning")[0]);
        fireEvent.click(screen.getByRole("button", { name: "Lưu kết quả" }));

        expect(
            await screen.findByRole("heading", { name: "Tổng điểm: 1/3" }),
        ).toBeTruthy();
        expect(goi.find((g) => g.method === "POST")?.body).toEqual({
            items: [
                {
                    id: "1",
                    answer: "Der Zug hatte Verspätung.",
                    checks: ["meaning"],
                },
                { id: "2", answer: "Hilf mir bitte.", checks: [] },
            ],
        });
        expect(screen.getByText("Câu viết lại 2 · 0/1 điểm")).toBeTruthy();
        expect(screen.getAllByText(/chưa có từ bắt buộc/)).toHaveLength(1);
        fireEvent.click(screen.getByRole("button", { name: "Làm lại" }));
        expect(
            (screen.getByLabelText("Câu viết lại 1") as HTMLTextAreaElement)
                .value,
        ).toBe("");
    });

    it("lỗi mạng khi lưu thì báo và giữ bài", async () => {
        mo(VL, {
            "POST /api/v1/viet/7/nop": () => ({ status: 500, json: {} }),
        });
        fireEvent.change(await screen.findByLabelText("Câu viết lại 1"), {
            target: { value: "a" },
        });
        fireEvent.change(screen.getByLabelText("Câu viết lại 2"), {
            target: { value: "b" },
        });
        fireEvent.click(
            screen.getByRole("button", { name: "Xem mẫu và tự chấm" }),
        );
        fireEvent.click(screen.getByRole("button", { name: "Lưu kết quả" }));
        expect((await screen.findByRole("alert")).textContent).toBe(
            "Chưa nộp được, bạn thử lại nhé.",
        );
        expect(
            (screen.getByLabelText("Câu viết lại 1") as HTMLTextAreaElement)
                .value,
        ).toBe("a");
    });
});
