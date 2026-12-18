// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 5.1): đề luyện theo chứng chỉ: thang điểm, quy đổi, không kết luận khi không có
// ngưỡng; dòng lượt không kết luận; dòng phụ danh sách.
import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { giaNoiDung } from "../../../test/noiDungGia";
import { renderApp } from "../../../test/render";
import { dongPhuDeLuyen } from "./DanhSachDe";

const PHAN = [
    { id: 1, skill: "write", title: "Anmeldung", points: 5, content_id: 7 },
    { id: 2, skill: "write", title: "Nachricht", points: 10, content_id: 8 },
];
const xong = (doi = {}) => ({
    id: 40,
    set_id: 3,
    no: 1,
    status: "done",
    started_at: 1000,
    deadline_at: 2200,
    finished_at: 1900,
    parts: PHAN.map((p) => ({
        ...p,
        done: true,
        score: p.points,
        detail: null,
    })),
    skills: [{ skill: "write", score: 15, max: 15, percent: 100 }],
    score: 15,
    max: 15,
    percent: 100,
    passed: null,
    scaled: { score: 25, max: 25, pass_points: null },
    ...doi,
});
const de = (doi = {}) => ({
    id: 3,
    title: "Goethe-Zertifikat A1 · Schreiben 01",
    intro: null,
    level: "A1",
    minutes: 20,
    pass_percent: 60,
    max: 15,
    parts: PHAN,
    doing: null,
    quota: { limit: -1, used: 0 },
    certificate: "Goethe-Zertifikat A1",
    scoring: { raw_max: 15, scaled_max: 25, pass_points: null },
    attempts: [
        { id: 40, no: 1, finished_at: 1900, percent: 100, passed: null },
    ],
    ...doi,
});

async function moLuot(d: object, l: object) {
    giaNoiDung({
        "GET /api/v1/de-luyen/3": () => ({ json: { data: d } }),
        "GET /api/v1/de-luyen/luot/40": () => ({ json: { data: l } }),
    });
    renderApp("/de-luyen/3");
    const ds = await screen.findByRole("region", { name: "Các lượt đã làm" });
    fireEvent.click(within(ds).getAllByRole("button")[0]);
    await screen.findByRole("heading", { name: "Kết quả lượt 1" });
}

describe("Đề luyện theo chứng chỉ", () => {
    it("A1: thang và không ngưỡng ở đầu đề; kết quả thô, quy đổi, dòng luyện tập, không có Đạt hay Chưa đạt; lượt không kết luận", async () => {
        await moLuot(de(), xong());
        expect(
            screen.getByText(
                "A1 · Thời gian: 20 phút · Thang điểm của kỳ thi: 25 điểm · phần này không có ngưỡng đạt riêng",
            ),
        ).toBeTruthy();
        expect(screen.getByText("Điểm thô 15/15 · quy đổi 25/25")).toBeTruthy();
        expect(
            screen.getByText(
                "Kết quả luyện tập, không phải điểm thi chính thức.",
            ),
        ).toBeTruthy();
        const kq = screen
            .getByRole("heading", { name: "Kết quả lượt 1" })
            .closest("section") as HTMLElement;
        expect(within(kq).queryByText("Đạt")).toBeNull();
        expect(within(kq).queryByText("Chưa đạt")).toBeNull();
        expect(
            screen.getByRole("button", { name: /^Lượt 1 · 100% · \S+$/ }),
        ).toBeTruthy();
    });

    it("B1: đạt từ 60/100; chưa đạt hiện kèm ngưỡng quy đổi", async () => {
        const b1 = de({
            level: "B1",
            scoring: { raw_max: 100, scaled_max: 100, pass_points: 60 },
            attempts: [
                {
                    id: 40,
                    no: 1,
                    finished_at: 1900,
                    percent: 55,
                    passed: false,
                },
            ],
        });
        await moLuot(
            b1,
            xong({
                score: 55,
                max: 100,
                percent: 55,
                passed: false,
                scaled: { score: 55, max: 100, pass_points: 60 },
            }),
        );
        expect(screen.getByText("Chưa đạt")).toBeTruthy();
        expect(
            screen.getAllByText(/đạt từ 60\/100/).length,
        ).toBeGreaterThanOrEqual(2);
    });

    it("đề cũ không có scoring: giữ câu cũ, không có dòng quy đổi", async () => {
        await moLuot(
            de({
                scoring: undefined,
                certificate: undefined,
                attempts: [
                    {
                        id: 40,
                        no: 1,
                        finished_at: 1900,
                        percent: 100,
                        passed: true,
                    },
                ],
            }),
            xong({ passed: true, scaled: undefined }),
        );
        expect(
            screen.getByText("A1 · Thời gian: 20 phút · Đạt từ 60%"),
        ).toBeTruthy();
        expect(screen.queryByText(/quy đổi/)).toBeNull();
        expect(screen.getByText("Đạt")).toBeTruthy();
    });

    it("dòng phụ danh sách: passed null thì không có kết luận", () => {
        const d = {
            level: "A1",
            minutes: 20,
            parts: 2,
            attempts: 1,
            doing: false,
        };
        expect(
            dongPhuDeLuyen({ ...d, best: { percent: 100, passed: null } }),
        ).toBe("A1 · 20 phút · 2 phần · 1 lượt · cao nhất 100%");
        expect(
            dongPhuDeLuyen({ ...d, best: { percent: 70, passed: true } }),
        ).toMatch(/· Đạt$/);
    });
});
