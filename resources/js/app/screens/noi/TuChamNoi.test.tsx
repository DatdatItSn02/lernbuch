// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 5.2): tự chấm bộ đề nói theo bảng điểm thi: chọn mức, lưu theo nhóm, tổng
// quy đổi, nhóm "cả bài" gửi part 0, lỗi mạng; danh sách hiện điểm tự chấm. Dữ liệu tự viết.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { giaApi, toiMau, type Tuyen } from "../../../test/fakeApi";
import { renderAppCoTaiKhoan } from "../../../test/render";

const MUC = (a: number[]) => a.map((p, i) => ({ band: "ABCDE"[i], points: p }));
const BANG = {
    code: "LW-B1-TEST-v1",
    guide: "Use the bands.",
    pass_rule: "Pass with 60 points.",
    raw_max: 20,
    scaled_max: 100,
    groups: [
        {
            part: 1,
            criteria: [
                { code: "p1_1", name: "Erfüllung", levels: MUC([4, 2, 0]) },
                { code: "p1_2", name: "Interaktion", levels: MUC([6, 3, 0]) },
            ],
        },
        {
            part: null,
            criteria: [
                { code: "all_1", name: "Aussprache", levels: MUC([10, 5, 0]) },
            ],
        },
    ],
};
const TONG = (doi = {}) => ({
    all: null,
    raw: 0,
    raw_max: 20,
    scaled: 0,
    scaled_max: 100,
    rated: 0,
    groups: 2,
    complete: false,
    ...doi,
});
const BO = {
    code: "lw-sp-goe-b1-01",
    title: "Arbeit",
    certificate: "Goethe-Zertifikat B1",
    level: "B1",
    time: { prep: null, exam: null, mode: null },
    parts: [
        {
            part: 1,
            type: "x",
            title: "Planen",
            instructions: "Planen Sie.",
            target_minutes: null,
            done: false,
            blocks: [],
            sample: [],
            rating: null,
            self_score: null,
        },
    ],
    tasks: [],
    rubric: BANG,
    self: TONG(),
};

function mo(duong: string, doi: Record<string, Tuyen> = {}, bo: object = BO) {
    const goi = giaApi({
        "GET /api/v1/toi": () => ({ json: { data: toiMau() } }),
        "GET /api/v1/noi/bo-de": () => ({
            json: {
                data: [
                    {
                        code: BO.code,
                        title: "Arbeit",
                        certificate: BO.certificate,
                        level: "B1",
                        parts: 1,
                        done: 1,
                        score: { scaled: 75, max: 100 },
                    },
                ],
            },
        }),
        [`GET /api/v1/noi/bo-de/${BO.code}`]: () => ({ json: { data: bo } }),
        ...doi,
    });
    renderAppCoTaiKhoan(duong);
    return goi;
}

describe("Tự chấm bộ đề nói", () => {
    it("danh sách hiện điểm tự chấm khi đã chấm đủ", async () => {
        mo("/noi/bo-de");
        const l = await screen.findByRole("link", { name: /Arbeit/ });
        expect(l.textContent).toContain("tự chấm 75/100");
    });

    it("chấm một phần: nút lưu chỉ bấm được khi chọn đủ; lưu xong đánh dấu đã luyện, tổng cập nhật; rồi chấm cả bài đủ nhóm", async () => {
        const goi = mo("/noi/bo-de/" + BO.code, {
            [`PUT /api/v1/noi/bo-de/${BO.code}/tu-cham`]: (than0) => {
                const than = than0 as { part: number };
                return than.part === 1
                    ? {
                          json: {
                              data: {
                                  part: 1,
                                  rating: { p1_1: 0, p1_2: 1 },
                                  score: 7,
                                  self: TONG({ raw: 7, rated: 1 }),
                              },
                          },
                      }
                    : {
                          json: {
                              data: {
                                  part: 0,
                                  rating: { all_1: 1 },
                                  score: 5,
                                  self: TONG({
                                      all: { rating: { all_1: 1 }, score: 5 },
                                      raw: 12,
                                      scaled: 60,
                                      rated: 2,
                                      complete: true,
                                  }),
                              },
                          },
                      };
            },
        });
        fireEvent.click(await screen.findByText("Tự chấm phần này"));
        const luu = screen.getAllByRole("button", {
            name: "Lưu điểm tự chấm",
        })[0];
        fireEvent.change(screen.getAllByLabelText("Erfüllung")[0], {
            target: { value: "0" },
        });
        expect((luu as HTMLButtonElement).disabled).toBe(true);
        fireEvent.change(screen.getByLabelText("Interaktion"), {
            target: { value: "1" },
        });
        expect(
            within(screen.getByLabelText("Interaktion")).getByRole("option", {
                name: "Mức B · 3 điểm",
            }),
        ).toBeTruthy();
        fireEvent.click(luu);
        expect(await screen.findByText("Đã lưu: 7/10 điểm")).toBeTruthy();
        expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(
            true,
        );
        expect(screen.getByText("Đã chấm 1/2 nhóm tiêu chí")).toBeTruthy();
        expect(
            screen.getByText("Chấm đủ mọi nhóm để có điểm quy đổi."),
        ).toBeTruthy();
        expect(goi.find((g) => g.method === "PUT")?.body).toEqual({
            part: 1,
            ratings: { p1_1: 0, p1_2: 1 },
        });

        const kq = screen.getByRole("region", { name: "Kết quả tự chấm" });
        expect(
            within(kq).getByText("Use the bands.").getAttribute("lang"),
        ).toBe("en");
        fireEvent.change(within(kq).getByLabelText("Aussprache"), {
            target: { value: "1" },
        });
        fireEvent.click(
            within(kq).getByRole("button", { name: "Lưu điểm tự chấm" }),
        );
        expect(
            await screen.findByText("Điểm thô 12/20 · quy đổi 60/100"),
        ).toBeTruthy();
        expect(goi.filter((g) => g.method === "PUT")[1]?.body).toEqual({
            part: 0,
            ratings: { all_1: 1 },
        });
        expect(within(kq).getByText("Pass with 60 points.")).toBeTruthy();
    });

    it("lỗi mạng: báo lỗi, không đánh dấu đã luyện", async () => {
        mo("/noi/bo-de/" + BO.code, {
            [`PUT /api/v1/noi/bo-de/${BO.code}/tu-cham`]: () => ({
                status: 500,
                json: {},
            }),
        });
        fireEvent.click(await screen.findByText("Tự chấm phần này"));
        fireEvent.change(screen.getByLabelText("Erfüllung"), {
            target: { value: "0" },
        });
        fireEvent.change(screen.getByLabelText("Interaktion"), {
            target: { value: "0" },
        });
        fireEvent.click(
            screen.getAllByRole("button", { name: "Lưu điểm tự chấm" })[0],
        );
        expect((await screen.findByRole("alert")).textContent).toBe(
            "Chưa lưu được điểm tự chấm. Thử lại sau.",
        );
        expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(
            false,
        );
    });

    it("bộ đề không có bảng điểm: không có phần tự chấm; có điểm cũ thì hiện sẵn", async () => {
        mo(
            "/noi/bo-de/" + BO.code,
            {},
            { ...BO, rubric: undefined, self: undefined },
        );
        expect(
            await screen.findByRole("heading", { level: 1, name: "Arbeit" }),
        ).toBeTruthy();
        expect(screen.queryByText("Tự chấm phần này")).toBeNull();
        expect(
            screen.queryByRole("region", { name: "Kết quả tự chấm" }),
        ).toBeNull();
    });

    it("điểm đã lưu từ trước hiện sẵn mức đã chọn", async () => {
        mo(
            "/noi/bo-de/" + BO.code,
            {},
            {
                ...BO,
                parts: [
                    {
                        ...BO.parts[0],
                        rating: { p1_1: 1, p1_2: 0 },
                        self_score: 8,
                    },
                ],
            },
        );
        fireEvent.click(await screen.findByText("Tự chấm phần này"));
        expect(
            (screen.getByLabelText("Erfüllung") as HTMLSelectElement).value,
        ).toBe("1");
        expect(screen.getByText("Đã lưu: 8/10 điểm")).toBeTruthy();
        await waitFor(() =>
            expect(
                (
                    screen.getAllByRole("button", {
                        name: "Lưu điểm tự chấm",
                    })[0] as HTMLButtonElement
                ).disabled,
            ).toBe(false),
        );
    });
});
