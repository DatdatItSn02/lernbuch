// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 5.4): bộ đề nói tự luyện: danh sách, khối đề và mẫu lồng nhau, đánh dấu đã
// luyện, lỗi mạng trả ô về như cũ.
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { giaApi, toiMau, type Tuyen } from "../../../test/fakeApi";
import { renderAppCoTaiKhoan } from "../../../test/render";

const BO = {
    code: "lw-sp-goe-b1-01",
    title: "Arbeit",
    certificate: "Goethe-Zertifikat B1",
    level: "B1",
    time: { prep: 15, exam: 15, mode: "pair" },
    parts: [
        {
            part: 1,
            type: "joint_planning",
            title: "Gemeinsam planen",
            instructions: "Planen Sie.",
            target_minutes: null,
            done: false,
            blocks: [{ k: "list", l: "cards", i: ["Wann?", "Wo?"] }],
            sample: [
                {
                    k: "dialogue",
                    l: "dialogue",
                    turns: [
                        { s: "A", t: "Wann feiern wir?" },
                        { s: "B", t: "Am Samstag." },
                    ],
                },
            ],
        },
        {
            part: 2,
            type: "presentation",
            title: "Präsentation",
            instructions: "Wählen Sie.",
            target_minutes: 4,
            done: true,
            blocks: [
                {
                    k: "group",
                    l: "option",
                    title: "Reisen",
                    b: [{ k: "list", l: "cards", i: ["Erfahrung"] }],
                },
            ],
            sample: [
                {
                    k: "group",
                    l: "option",
                    title: "Reisen",
                    b: [
                        { k: "text", l: "answer", t: "Ich reise gern." },
                        {
                            k: "qa",
                            l: "feedback",
                            i: [{ q: "Allein?", a: "Nein." }],
                        },
                    ],
                },
                { k: "text", l: "la_nhan", t: "Ohne Nhãn." },
            ],
        },
    ],
    tasks: [{ id: 44, title: "Mein Arbeitsplatz", level: "B1" }],
};

function mo(duong: string, doi: Record<string, Tuyen> = {}) {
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
                        parts: 2,
                        done: 1,
                    },
                ],
            },
        }),
        [`GET /api/v1/noi/bo-de/${BO.code}`]: () => ({ json: { data: BO } }),
        ...doi,
    });
    renderAppCoTaiKhoan(duong);
    return goi;
}

describe("Bộ đề nói", () => {
    it("danh sách: một chứng chỉ thì tên chứng chỉ là tiêu đề, nhiều thì chia nhóm; số phần đã luyện, điểm tự chấm; về Bài nói", async () => {
        const bo = (code: string, title: string, doi = {}) => ({ code, title, certificate: "Goethe-Zertifikat B1", level: "B1", parts: 3, done: 0, ...doi });
        const ds = [bo("a", "Arbeit", { done: 1 }), bo("b", "Reisen", { done: 3, score: { scaled: 82, max: 100 } }), bo("c", "Wohnen")];
        mo("/noi/bo-de", { "GET /api/v1/noi/bo-de": () => ({ json: { data: ds } }) });
        expect(await screen.findByRole("heading", { level: 2, name: "Goethe-Zertifikat B1" })).toBeTruthy();
        expect(screen.getByRole("link", { name: "Về Bài nói" }).getAttribute("href")).toBe("/noi");
        const l = screen.getByRole("link", { name: "Arbeit, Goethe-Zertifikat B1 · 3 phần, đã luyện 1/3" });
        expect(l.getAttribute("href")).toBe("/noi/bo-de/a");
        expect(l.closest("li")!.querySelector('[data-ket-qua="chua"]')?.textContent).toBe("1/3");
        const xong = screen.getByRole("link", { name: /^Reisen, .* tự chấm 82\/100$/ });
        expect(xong.closest("li")!.querySelector('[data-ket-qua="dat"]')?.textContent).toBe("82/100");
        expect(screen.getByRole("link", { name: "Luyện bộ này: Arbeit" })).toBeTruthy();
    });

    it("danh sách có hai chứng chỉ: chia theo chứng chỉ", async () => {
        const bo = (code: string, certificate: string) => ({ code, title: code, certificate, level: "B1", parts: 3, done: 0 });
        mo("/noi/bo-de", { "GET /api/v1/noi/bo-de": () => ({ json: { data: [bo("a", "Goethe B1"), bo("b", "telc B1")] } }) });
        await screen.findByRole("heading", { level: 2, name: "Tất cả bài" });
        expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual(["Goethe B1", "telc B1"]);
    });

    it("một bộ: thời gian, từng phần, khối lồng nhau, bài mẫu trong details, nhãn lạ không hiện, đề nói dài", async () => {
        mo(`/noi/bo-de/${BO.code}`);
        expect(
            await screen.findByRole("heading", { level: 1, name: "Arbeit" }),
        ).toBeTruthy();
        expect(["chuẩn bị 15 phút", "thi 15 phút", "thi theo cặp"].map((x) => screen.getByText(x).tagName)).toEqual(["LI", "LI", "LI"]);
        // 29/12: mỗi lúc một phần; chọn phần ở cột đề
        const chon = within(screen.getByRole("list", { name: "Các phần của bộ đề" })).getAllByRole("button");
        expect(chon.map((x) => x.getAttribute("aria-current"))).toEqual(["true", null]);
        expect(screen.queryByRole("region", { name: "Teil 2 · Präsentation" })).toBeNull();
        fireEvent.click(chon[1]);
        const p2 = screen.getByRole("region", {
            name: "Teil 2 · Präsentation",
        });
        expect(within(p2).getByText("Nên nói khoảng 4 phút.")).toBeTruthy();
        expect(within(p2).getAllByText("Reisen")).toHaveLength(2);
        expect(
            within(p2).getByText("Ich reise gern.").closest("details"),
        ).toBeTruthy();
        expect(within(p2).getByText("Allein?").tagName).toBe("DT");
        expect(within(p2).getByText("Ohne Nhãn.")).toBeTruthy();
        expect(
            (
                within(p2).getByRole("checkbox", {
                    name: "Đã luyện phần này",
                }) as HTMLInputElement
            ).checked,
        ).toBe(true);
        fireEvent.click(chon[0]);
        const p1 = screen.getByRole("region", {
            name: "Teil 1 · Gemeinsam planen",
        });
        expect(
            within(p1).getByText("Wann feiern wir?").closest("li")?.textContent,
        ).toBe("A: Wann feiern wir?");
        expect(
            screen
                .getByRole("link", { name: "Mein Arbeitsplatz" })
                .getAttribute("href"),
        ).toBe("/noi/44");
    });

    it("đánh dấu đã luyện: gửi PUT; lỗi mạng thì trả ô về và báo", async () => {
        const goi = mo(`/noi/bo-de/${BO.code}`, {
            [`PUT /api/v1/noi/bo-de/${BO.code}/phan/1/xong`]: () => ({
                json: { data: { done: true } },
            }),
            [`PUT /api/v1/noi/bo-de/${BO.code}/phan/2/xong`]: () => ({
                status: 500,
                json: {},
            }),
        });
        const p1 = await screen.findByRole("region", {
            name: "Teil 1 · Gemeinsam planen",
        });
        const o1 = within(p1).getByRole("checkbox", {
            name: "Đã luyện phần này",
        }) as HTMLInputElement;
        fireEvent.click(o1);
        await waitFor(() =>
            expect(
                goi.some(
                    (g) => g.method === "PUT" && g.url.endsWith("/phan/1/xong"),
                ),
            ).toBe(true),
        );
        expect(goi.find((g) => g.method === "PUT")?.body).toEqual({
            done: true,
        });
        expect(o1.checked).toBe(true);

        fireEvent.click(screen.getByRole("button", { name: "Präsentation" }));
        const p2 = screen.getByRole("region", {
            name: "Teil 2 · Präsentation",
        });
        const o2 = within(p2).getByRole("checkbox", {
            name: "Đã luyện phần này",
        }) as HTMLInputElement;
        fireEvent.click(o2);
        expect(await within(p2).findByRole("alert")).toBeTruthy();
        expect(o2.checked).toBe(true);
    });

    it("đợt 18e: máy ghi được thì bài mẫu ẩn tới khi nói xong hoặc bấm bỏ qua; thẻ gợi ý; ba bước", async () => {
        vi.stubGlobal("MediaRecorder", class {});
        Object.defineProperty(navigator, "mediaDevices", {
            value: { getUserMedia: () => Promise.reject(new Error("x")) },
            configurable: true,
        });
        mo(`/noi/bo-de/${BO.code}`);
        const p1 = await screen.findByRole("region", {
            name: "Teil 1 · Gemeinsam planen",
        });
        expect(within(p1).queryByText("Wann feiern wir?")).toBeNull();
        expect(within(p1).queryByText("Bài mẫu")).toBeNull();
        expect(
            within(within(p1).getByRole("list", { name: "Các bước" }))
                .getAllByRole("listitem")
                .map((x) => x.getAttribute("aria-current")),
        ).toEqual(["step", null]);
        expect(within(p1).getByText("Wann?").className).toContain("lb-the-goi");
        fireEvent.click(
            within(p1).getByRole("button", { name: "Bỏ qua, xem bài mẫu" }),
        );
        expect(within(p1).getByText("Wann feiern wir?")).toBeTruthy();
        expect(
            within(p1).getByRole("button", { name: "Nghe bài mẫu" }),
        ).toBeTruthy();
        // Phần kia vẫn ẩn
        expect(screen.queryByText("Ich reise gern.")).toBeNull();
        Reflect.deleteProperty(navigator, "mediaDevices");
        vi.unstubAllGlobals();
    });
});
