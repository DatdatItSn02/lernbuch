import 'fake-indexeddb/auto';
// Lộ trình học đợt 2: trình học từng bước /khoa-hoc/:chuong/:phan/hoc. Dữ liệu giả tự viết.
import {
    act,
    fireEvent,
    screen,
    waitFor,
    within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cacLuot, datLaiChoTest } from "../../../lib/hangCho";
import type { TheHoc } from "../../../lib/hoc";
import type { KetQuaBo, PhanChiTiet } from "../../../lib/khoaHoc";
import type { CauBaiTap, KetQuaGui } from "../../../lib/baiTap";
import { giaApi, toiMau } from "../../../../test/fakeApi";
import { nhanKetQua } from "../../../../test/luyenTapGia";
import { fakeSpeech } from "../../../../test/fakeSpeech";
import { theHoc } from "../../../../test/noiDungGia";
import { renderAppCoTaiKhoan } from "../../../../test/render";
import { giaManRong } from "../../../../test/manRong";

afterEach(() => {
    vi.unstubAllGlobals();
});

const TU =
    "| Deutsch | English | Notiz |\n|---|---|---|\n| der Name, -n | name | *m.* |\n| die Stadt, ¨-e | city | |\n| Hallo! | hello | |";
const HOI =
    "*Im Kurs.*\n\n| Wer | Deutsch | English |\n|---|---|---|\n| Ana | Hallo! | Hi! |\n| Ben | Guten Tag. | Good day. |\n| Ana | Wie geht’s? | How are you? |";
const NP =
    "Drei Punkte.\n\n**1. Sie.** Erste Seite.\n\n**2. du.** Zweite Seite.\n\n**3. ihr.** Dritte Seite.";

const phan = (
    doi: Partial<PhanChiTiet["data"]> = {},
    done: string[] = [],
): PhanChiTiet => ({
    data: {
        chapter: {
            code: "K01",
            level: 1,
            title_de: "Hallo!",
            title_en: "Hello!",
        },
        code: "K01.S01",
        kind: "lesson",
        lesson_code: "K01A",
        title_de: "Guten Tag!",
        title_en: "Greeting",
        intro: null,
        blocks: [
            {
                code: "K01.S01.B00",
                kind: "goals",
                title_de: "Lernziele",
                title_en: "Goals",
                body: "Sie lernen **grüßen**.",
            },
            {
                code: "K01.S01.B01",
                kind: "vocab",
                title_de: "Wortschatz",
                title_en: null,
                body: TU,
                topic: { slug: "k01-wortschatz", name: "K01" },
            },
            {
                code: "K01.S01.B02",
                kind: "dialog",
                title_de: "Dialog",
                title_en: null,
                body: HOI,
                clip: {
                    id: 7,
                    audio_url: null,
                    tts: true,
                    lines: [{ speaker: "Ana", text: "Hallo!" }],
                },
            },
            {
                code: "K01.S01.B03",
                kind: "grammar",
                title_de: "Grammatik",
                title_en: null,
                body: NP,
            },
            {
                code: "K01.S01.B04",
                kind: "exercises",
                title_de: "Übungen 1",
                title_en: null,
                body: "Lesen Sie.",
                set: { slug: "bo-73", items: 73 },
            },
            {
                code: "K01.S01.B05",
                kind: "exercises",
                title_de: "Übungen 2",
                title_en: null,
                body: null,
                set: { slug: "bo-5", items: 5 },
            },
            {
                code: "K01.S01.B06",
                kind: "script",
                title_de: "Hörtext",
                title_en: null,
                body: "A: Hallo!",
                hidden: true,
            },
        ],
        prev: null,
        next: { section: "S02", title_de: "Woher?" },
        ...doi,
    },
    meta: { done },
});

function mo(p: PhanChiTiet, them: Parameters<typeof giaApi>[0] = {}) {
    return giaApi({
        "GET /api/v1/toi": () => ({ json: { data: toiMau() } }),
        "GET /api/v1/khoa-hoc/K01/S01": () => ({ json: p }),
        // Lộ trình học đợt 3b: chủ đề chưa có thẻ thì chế độ bảng như đợt 2
        "GET /api/v1/khoa-hoc/K01/S01/the": () => ({ json: { data: { cards: [] } } }),
        ...them,
    });
}

const duong = () => screen.getByTestId("duong-dan").textContent;
const h1 = () => screen.findByRole("heading", { level: 1 });

describe("Trình học: menu các bước trên máy tính (30/12)", () => {
    afterEach(() => vi.unstubAllGlobals());
    const cot = () => screen.getByRole("complementary", { name: "Bài này" });
    const kieu = () => document.querySelector("[data-cot-buoc]")?.getAttribute("data-cot-buoc");

    it("nút menu đổi lần lượt mở, thu nhỏ, ẩn rồi mở lại; kiểu nào cũng còn nút rời bài; mở lại trang thì nhớ kiểu", async () => {
        giaManRong();
        mo(phan({}, ["K01.S01.B00"]));
        const { unmount } = renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=4");
        await h1();
        expect(kieu()).toBe("mo");
        const buoc = () => screen.queryAllByRole("link", { current: "step" }).map((x) => x.textContent);
        expect(buoc()).toEqual(["Ngữ pháp"]);
        fireEvent.click(screen.getByRole("button", { name: "Thu nhỏ menu" }));
        expect(kieu()).toBe("nho");
        expect(buoc()).toEqual(["Ngữ pháp"]);
        fireEvent.click(screen.getByRole("button", { name: "Ẩn menu" }));
        expect(kieu()).toBe("an");
        expect(buoc()).toEqual([]);
        expect(screen.getByRole("link", { name: "Thoát bài, về trang chương" }).getAttribute("href")).toBe("/khoa-hoc/K01");
        unmount();
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=4");
        await h1();
        expect(kieu()).toBe("an");
        fireEvent.click(screen.getByRole("button", { name: "Mở menu" }));
        expect(kieu()).toBe("mo");
        expect(cot()).toBeTruthy();
    });

    it("dữ liệu lưu lạ, hay trình duyệt chặn lưu: menu mở, vẫn đổi được", async () => {
        giaManRong();
        window.localStorage.setItem("lernbuch-menu-bai", "xyz");
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new DOMException("x", "QuotaExceededError");
        });
        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=1");
        await h1();
        expect(kieu()).toBe("mo");
        fireEvent.click(screen.getByRole("button", { name: "Thu nhỏ menu" }));
        expect(kieu()).toBe("nho");
        vi.restoreAllMocks();
    });
});

describe("Trình học: khung", () => {
    it("không có ?b: vào bước chưa xong đầu tiên; thanh trên (mã bài, số bước chỉ còn trong tên đọc), nút xem cả bài", async () => {
        mo(phan({}, ["K01.S01.B00", "K01.S01.B01"]));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc");
        expect((await h1()).textContent).toBe("Hội thoại");
        expect(screen.getByRole("img", { name: "K01A. Bước 3/6" })).toBeTruthy();
        expect(screen.getByText("3/6")).toBeTruthy();
        // Giao diện L đợt 27: không còn dòng nhỏ "K01A · Bước 3 · Hội thoại" lặp lại tiêu đề và thanh bước
        expect(screen.queryByText(/K01A/)).toBeNull();
        // 29/12: không còn link rời bài; nút các bước mở phiếu trong bài, mỗi bước là một link của chính trình học
        expect(screen.queryByRole("link", { name: "Xem cả bài trên một trang" })).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Các bước của bài" }));
        const phieu = within(await screen.findByRole("dialog"));
        const cac = phieu.getAllByRole("link");
        expect(cac.map((a) => a.getAttribute("href"))).toEqual([1, 2, 3, 4, 5, 6, 7, "xong"].map((i) => `/khoa-hoc/K01/S01/hoc?b=${i}`));
        expect(cac[0].textContent).toContain("Đã xong");
        expect(cac[2].getAttribute("aria-current")).toBe("step");
        fireEvent.click(cac[3]);
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=4"));
        expect(screen.queryByRole("dialog")).toBeNull();
        expect(
            screen
                .getByRole("link", { name: "Thoát bài, về trang chương" })
                .getAttribute("href"),
        ).toBe("/khoa-hoc/K01");
        // Không có thanh điều hướng của app
        expect(
            screen.queryByRole("navigation", { name: /chính|Main/ }),
        ).toBeNull();
    });

    it("chưa xong khối nào: bước 1, tiêu đề theo tiếng giao diện, không có dòng dịch tên", async () => {
        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc");
        expect((await h1()).textContent).toBe("Mục tiêu");
        expect(screen.queryByRole("button", { name: "Bước trước" })).toBeNull();
    });

    it('"Tiếp" gửi PUT đúng khối rồi sang bước kế, đưa focus vào tiêu đề; khối đã xong thì không gửi', async () => {
        const goi = mo(phan(), {
            "PUT /api/v1/khoa-hoc/K01/S01/xong": () => ({
                json: { data: { done: ["K01.S01.B00"] } },
            }),
        });
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=1");
        await h1();
        fireEvent.click(screen.getByRole("button", { name: "Tiếp: Từ vựng" }));
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=2"));
        expect(
            goi.filter((g) => g.method === "PUT").map((g) => g.body),
        ).toEqual([{ done: true, block: "B00" }]);
        await waitFor(() => expect(document.activeElement?.tagName).toBe("H1"));
        expect(screen.getByRole("img", { name: "K01A. Bước 2/6" })).toBeTruthy();

        fireEvent.click(screen.getByRole("button", { name: "Bước trước" }));
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=1"));
        fireEvent.click(
            await screen.findByRole("button", { name: "Tiếp: Từ vựng" }),
        );
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=2"));
        expect(goi.filter((g) => g.method === "PUT")).toHaveLength(1);
    });

    it("PUT lỗi: báo lỗi, ở lại bước", async () => {
        mo(phan(), {
            "PUT /api/v1/khoa-hoc/K01/S01/xong": () => ({
                status: 500,
                json: { message: "" },
            }),
        });
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=1");
        await h1();
        fireEvent.click(screen.getByRole("button", { name: "Tiếp: Từ vựng" }));
        expect(await screen.findByRole("alert")).toBeTruthy();
        expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=1");
    });

    it("?b sai thì về bước mặc định; 404 và 403", async () => {
        mo(phan());
        const { unmount } = renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=99");
        expect((await h1()).textContent).toBe("Mục tiêu");
        unmount();

        giaApi({
            "GET /api/v1/toi": () => ({ json: { data: toiMau() } }),
            "GET /api/v1/khoa-hoc/K01/S09": () => ({
                status: 404,
                json: { message: "" },
            }),
        });
        const r2 = renderAppCoTaiKhoan("/khoa-hoc/K01/S09/hoc");
        expect(await screen.findByText(/Không tìm thấy/)).toBeTruthy();
        r2.unmount();

        giaApi({
            "GET /api/v1/toi": () => ({ json: { data: toiMau() } }),
            "GET /api/v1/khoa-hoc/K13/S01": () => ({
                status: 403,
                json: {
                    code: "can_goi",
                    kind: "chapter",
                    need: "premium",
                    message: "",
                },
            }),
        });
        const r3 = renderAppCoTaiKhoan("/khoa-hoc/K13/S01/hoc");
        expect(
            await screen.findByText("Chương này thuộc gói Premium."),
        ).toBeTruthy();
        r3.unmount();

        renderAppCoTaiKhoan("/khoa-hoc/X1/S01/hoc");
        expect(await screen.findByText(/Không tìm thấy/)).toBeTruthy();
    });

    it("phần chỉ có intro: bước mở đầu; phần rỗng: thẳng màn Xong bài", async () => {
        mo(phan({ intro: "Willkommen im **Kurs**.", blocks: [] }));
        const { unmount } = renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc");
        expect((await h1()).textContent).toBe("Guten Tag!");
        expect(screen.getByText("Kurs").tagName).toBe("STRONG");
        expect(screen.getByRole("button", { name: "Xong bài" })).toBeTruthy();
        unmount();

        mo(phan({ blocks: [] }));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc");
        await waitFor(async () => expect((await h1()).textContent).toBe("Xong bài"));
    });
});

describe("Trình học: từ vựng", () => {
    it("lật thẻ rồi tự sang thẻ; hết vòng thì học lại từ chưa nhớ; mạo từ có màu; mọi từ nằm trong phiếu", async () => {
        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        expect((await h1()).textContent).toBe("Từ vựng trong bài");
        expect(await screen.findByText("Thẻ 1/3")).toBeTruthy();
        const the = () => screen.getByRole("button", { pressed: false });
        expect(the().querySelector(".text-der")?.textContent).toBe("der ");
        expect(screen.queryByRole("button", { name: "Nhớ rồi" })).toBeNull();
        expect(screen.getByRole<HTMLButtonElement>("button", { name: "Thẻ trước" }).disabled).toBe(true);
        fireEvent.click(the());
        expect(screen.getByRole("button", { pressed: true }).textContent).toContain("name");
        fireEvent.click(screen.getByRole("button", { name: "Chưa nhớ" }));
        expect(screen.getByText("Thẻ 2/3")).toBeTruthy();
        expect(the().querySelector(".text-die")?.textContent).toBe("die ");
        for (let i = 0; i < 2; i++) {
            fireEvent.click(the());
            fireEvent.click(screen.getByRole("button", { name: "Nhớ rồi" }));
        }
        expect(screen.getByText("Đã nhớ 2")).toBeTruthy();
        expect(screen.getByText("Bạn đã xem hết 3 từ.")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Học lại 1 từ chưa nhớ" }));
        expect(screen.getByText("Thẻ 1/1")).toBeTruthy();
        fireEvent.click(the());
        fireEvent.click(screen.getByRole("button", { name: "Nhớ rồi" }));
        expect(screen.getByText("Đã nhớ 3")).toBeTruthy();
        expect(screen.queryByRole("button", { name: /Học lại/ })).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Xem lại từ đầu" }));
        expect(screen.getByText("Thẻ 1/3")).toBeTruthy();
        // 30/12: danh sách từ chỉ hiện khi mở phiếu; bấm một từ thì về đúng thẻ của nó
        expect(screen.queryByRole("list", { name: "Từ trong bài" })).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Xem cả bảng từ" }));
        const oTu = within(screen.getByRole("list", { name: "Từ trong bài" })).getAllByRole("button");
        expect(oTu).toHaveLength(3);
        fireEvent.click(oTu[2]);
        expect(screen.getByText("Thẻ 3/3")).toBeTruthy();
        expect(document.querySelector("button[aria-pressed=false]")?.textContent).toContain("Hallo!");
        expect(screen.queryByRole("link", { name: "Học từ vựng của bài" })).toBeNull();
    });

    it("phím (30/12): Space lật ra sau rồi lật lại phía trước; Enter không sang từ mới; mũi tên đổi thẻ; 1, 2 chỉ chấm khi đã lật", async () => {
        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByText("Thẻ 1/3");
        const go = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
        (document.activeElement as HTMLElement | null)?.blur();
        go(" ");
        expect(screen.getByRole("button", { pressed: true })).toBeTruthy();
        // Tiêu điểm nằm ở tấm thẻ: Enter hay Space của trình duyệt chỉ bấm chính tấm thẻ
        expect(document.activeElement).toBe(screen.getByRole("button", { pressed: true }));
        fireEvent.click(document.activeElement!);
        expect(screen.getByRole("button", { pressed: false })).toBeTruthy();
        go("Enter");
        go("2");
        expect(screen.getByText("Thẻ 1/3")).toBeTruthy();
        go("ArrowRight");
        expect(screen.getByText("Thẻ 2/3")).toBeTruthy();
        expect(document.activeElement).toBe(screen.getByRole("button", { pressed: false }));
        go("ArrowLeft");
        expect(screen.getByText("Thẻ 1/3")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { pressed: false }));
        go("2");
        expect(screen.getByText("Thẻ 2/3")).toBeTruthy();
    });

    it("khối từ vựng không có bảng: hiện markdown như bước thường", async () => {
        const p = phan();
        p.data.blocks[1] = { ...p.data.blocks[1], body: "Nur **Text**." };
        mo(p);
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        expect((await h1()).textContent).toBe("Từ vựng");
        expect(screen.getByText("Text").tagName).toBe("STRONG");
    });
});

describe("Trình học: hội thoại", () => {
    it("đợt 18b: các câu đúng thứ tự, bấm câu 2 thì đọc từ câu 2, dịch mở dưới câu đang đọc, chép chính tả", async () => {
        const synth = fakeSpeech();
        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=3");
        await h1();
        const luot = within(
            screen.getByRole("list", { name: "Các câu của bài" }),
        ).getAllByRole("listitem");
        expect(
            luot.map((l) => l.querySelector('[lang="de"]')?.textContent),
        ).toEqual(["Hallo!", "Guten Tag.", "Wie geht’s?"]);
        expect(screen.queryByText("Good day.")).toBeNull();
        // Máy đọc được dựng trong useEffect của useGiongMay: trên máy bận, test có thể bấm trước khi effect chạy và lần bấm đó
        // không đọc gì (CI 24/12). Người thật không bấm kịp trong khoảng đó; test bấm lại cho tới khi máy đọc.
        await waitFor(() => {
            fireEvent.click(
                screen.getByRole("button", { name: "Nghe từ câu 2" }),
            );
            expect(synth.spoken.map((u) => u.text)).toEqual(["Guten Tag."]);
        });
        expect(luot[1].getAttribute("aria-current")).toBe("true");
        expect(screen.getByText("Good day.")).toBeTruthy();
        await act(async () => synth.finish());
        expect(luot[2].getAttribute("aria-current")).toBe("true");
        fireEvent.click(screen.getByRole("button", { name: "Dừng" }));
        expect(screen.getByRole("button", { name: "Phát" })).toBeTruthy();
        // 29/12: trong bài không còn link sang phần Nghe
        expect(screen.queryByRole("link", { name: "Luyện chép chính tả bài này" })).toBeNull();
    });
});

describe("Trình học: ngữ pháp", () => {
    it("ba trang: Trang kế, lùi trang, trang cuối mới có Tiếp", async () => {
        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=4");
        await h1();
        expect(screen.getByText("Trang 1/3")).toBeTruthy();
        expect(screen.getByText(/Erste Seite/)).toBeTruthy();
        // Trang đầu còn phần dẫn: tiêu đề chung, điểm 1 là tiêu đề nhỏ trong bài
        expect((await h1()).textContent).toBe("Ngữ pháp");
        expect(screen.getByRole("heading", { level: 2, name: "Sie" })).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Trang sau" }));
        // Giao diện L đợt 27: trang bắt đầu bằng một điểm thì tên điểm là tiêu đề của màn, thân bài không lặp lại
        expect(screen.getByRole("heading", { level: 1, name: "du" })).toBeTruthy();
        expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
        expect(screen.getByText(/Zweite Seite/)).toBeTruthy();
        expect(screen.queryByText(/Erste Seite/)).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Trang trước" }));
        expect(screen.getByText(/Erste Seite/)).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Trang sau" }));
        fireEvent.click(screen.getByRole("button", { name: "Trang sau" }));
        expect(screen.getByText("Trang 3/3")).toBeTruthy();
        expect(
            screen.getByRole("button", { name: "Tiếp: Bài tập" }),
        ).toBeTruthy();
        // Đợt 27e: trang đang xem nằm trên địa chỉ, đi xem bài khác rồi về vẫn đúng trang này
        expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=4&t=3");
    });

    it("đợt 27e: mở thẳng một trang bằng ?t=; số trang sai thì về trang đầu", async () => {
        mo(phan());
        const { unmount } = renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=4&t=2");
        expect((await h1()).textContent).toBe("2du");
        expect(screen.getByText("Trang 2/3")).toBeTruthy();
        unmount();
        for (const t of ["4", "0", "xong", "-1"]) {
            const r = renderAppCoTaiKhoan(`/khoa-hoc/K01/S01/hoc?b=4&t=${t}`);
            expect(await screen.findByText("Trang 1/3")).toBeTruthy();
            r.unmount();
        }
    });
});

describe("Trình học: bài tập", () => {
    it("chưa làm: vào thẳng câu đầu; đang làm dở (có câu sai) thì là màn kết quả: câu 61–73, Bỏ qua sang bước kế không PUT", async () => {
        const goi = mo(voiSets(phan(), { "K01.S01.B04": kqBo("bo-73", { items: 73, scored: 70, answered: 20, correct: 10, wrong: 3 }) }), {
            "GET /api/v1/bai-tap/phien": () => ({ json: { data: [cauBo(11, "eins")] } }),
        });
        const { unmount } = renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=6");
        expect(await screen.findByText(/Satz 11/)).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Bỏ qua" })).toBeNull();
        unmount();

        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=5");
        // Hai bộ liền nhau: số thứ tự nằm trong tiêu đề
        expect((await h1()).textContent).toBe("Bài tập 1/2");
        // Lộ trình học đợt 5: Làm bài không rời trình học
        expect(screen.getByRole("link", { name: "Làm bài (60 câu)" }).getAttribute("href")).toBe("/khoa-hoc/K01/S01/hoc?b=5&lam=1");
        expect(new URL(screen.getByRole("link", { name: "Câu 61–73" }).getAttribute("href") ?? "", "http://x").searchParams.get("tu")).toBe("60");
        fireEvent.click(screen.getByRole("button", { name: "Bỏ qua" }));
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=6"));
        expect(goi.some((g) => g.method === "PUT")).toBe(false);
    });

    it('đã làm: "Đã làm xong", Làm lại, Tiếp', async () => {
        mo(phan({}, ["K01.S01.B05"]));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=6");
        await h1();
        expect(screen.getAllByText("Đã làm xong").length).toBeGreaterThan(0);
        expect(screen.getByRole("link", { name: "Làm lại" })).toBeTruthy();
        expect(
            screen.getByRole("button", { name: "Tiếp: Lời thoại" }),
        ).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Bỏ qua" })).toBeNull();
    });

    it("khối ẩn nằm trong details; bước cuối có nút Xong bài", async () => {
        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=7");
        await h1();
        expect(screen.getByText("A: Hallo!").closest("details")?.open).toBe(
            false,
        );
        expect(screen.getByRole("button", { name: "Xong bài" })).toBeTruthy();
    });
});

describe("Trình học: Xong bài", () => {
    it("ba ô số, còn bước chưa xong, link bài kế tới trình học", async () => {
        mo(phan({}, ["K01.S01.B00", "K01.S01.B01", "K01.S01.B04"]));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=xong");
        expect((await h1()).textContent).toBe("Xong bài");
        // Lộ trình học đợt 5: MungXong (phụ là tên bài) và ba ô số đọc được bằng chữ ẩn
        expect(screen.getByText("Guten Tag!").getAttribute("lang")).toBe("de");
        expect(document.querySelector("[data-mung]")?.getAttribute("data-mung")).toBe("thuong");
        expect(screen.getByText("3/7 bước")).toBeTruthy();
        expect(screen.getByText("3 từ mới")).toBeTruthy();
        expect(screen.getByText("1/2 bộ bài tập")).toBeTruthy();
        expect(screen.queryByRole("navigation", { name: "Điều hướng chính" })).toBeNull();
        expect(
            screen
                .getByRole("link", { name: "Thoát bài, về trang chương" })
                .getAttribute("href"),
        ).toBe("/khoa-hoc/K01");
        expect(screen.getByText("Còn 4 bước chưa xong.")).toBeTruthy();
        expect(
            screen
                .getByRole("link", { name: "Về bước chưa xong" })
                .getAttribute("href"),
        ).toBe("/khoa-hoc/K01/S01/hoc?b=3");
        expect(
            screen
                .getByRole("link", { name: "Bài tiếp theo: Woher?" })
                .getAttribute("href"),
        ).toBe("/khoa-hoc/K01/S02/hoc");
        expect(
            screen
                .getByRole("link", { name: "Về trang chương" })
                .getAttribute("href"),
        ).toBe("/khoa-hoc/K01");
    });

    it("phần cuối chương: Về trang chương là nút chính", async () => {
        const all = [
            "K01.S01.B00",
            "K01.S01.B01",
            "K01.S01.B02",
            "K01.S01.B03",
            "K01.S01.B04",
            "K01.S01.B05",
            "K01.S01.B06",
        ];
        mo(phan({ next: null }, all));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=xong");
        await h1();
        expect(screen.queryByText(/chưa xong/)).toBeNull();
        expect(
            screen.getByRole("link", { name: "Về trang chương" }).className,
        ).toContain("bg-nhan");
        // Xong mọi bước: bản lớn
        expect(document.querySelector("[data-mung]")?.getAttribute("data-mung")).toBe("lon");
    });
});

// Lộ trình học đợt 3: kết quả bộ (meta.sets), điểm đạt của bài tự kiểm, ôn câu sai
const voiSets = (p: PhanChiTiet, sets: NonNullable<PhanChiTiet["meta"]["sets"]>): PhanChiTiet => ({ ...p, meta: { ...p.meta, sets } });
const kqBo = (slug: string, doi: Partial<KetQuaBo> = {}): KetQuaBo => ({ slug, items: 5, scored: 5, answered: 0, correct: 0, wrong: 0, ...doi });
const tuKiem = (kq: Partial<KetQuaBo>, done: string[] = []) =>
    voiSets(
        phan(
            {
                kind: "selftest",
                lesson_code: null,
                title_de: "Selbsttest",
                blocks: [{ code: "K01.S01.B00", kind: "exercises", title_de: "Übungen", title_en: null, body: null, set: { slug: "lw-st", items: 1 } }],
                next: null,
            },
            done,
        ),
        { "K01.S01.B00": kqBo("lw-st", { items: 1, scored: 1, need: 1, passed: false, ...kq }) },
    );

describe("Trình học: kết quả bài tập (đợt 3)", () => {
    it("đã làm một phần: Đúng x trên n, đã làm a trên m, Ôn câu sai về đúng bước", async () => {
        mo(voiSets(phan(), { "K01.S01.B04": kqBo("bo-73", { items: 73, scored: 70, answered: 20, correct: 10, wrong: 3 }) }));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=5");
        await h1();
        expect(screen.getByLabelText("Đúng 10/70 câu").textContent).toBe("10/70");
        expect(screen.getByText("Đã làm 20/73")).toBeTruthy();
        const u = new URL(screen.getByRole("link", { name: "Ôn lại 3 câu sai" }).getAttribute("href") ?? "", "http://x");
        expect(u.pathname).toBe("/bai-tap/lam");
        expect(u.searchParams.get("bo")).toBe("bo-73");
        expect(u.searchParams.get("on")).toBe("1");
        expect(u.searchParams.get("ve")).toBe("/khoa-hoc/K01/S01/hoc?b=5");
        // Bài thường: không có nhãn đạt
        expect(screen.queryByText(/Cần đúng|Chưa đạt|^Đạt$/)).toBeNull();
    });

    it("tự kiểm chưa làm: Cần đúng, nút Làm bài", async () => {
        mo(tuKiem({}));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=1");
        await h1();
        expect(screen.getByText("Cần đúng 1/1 câu để đạt.")).toBeTruthy();
        expect(screen.getByRole("link", { name: "Làm bài (1 câu)" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Bỏ qua" })).toBeTruthy();
    });

    it("tự kiểm làm rồi chưa đạt: Chưa đạt, nút chính Làm lại, Ôn câu sai", async () => {
        mo(tuKiem({ answered: 1, wrong: 1 }));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=1");
        await h1();
        expect(screen.getByText("Chưa đạt: cần đúng 1 câu")).toBeTruthy();
        expect(screen.getByRole("link", { name: "Làm lại" }).className).toContain("bg-nhan");
        expect(screen.getByRole("link", { name: "Ôn lại 1 câu sai" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Bỏ qua" })).toBeTruthy();
    });

    it("tự kiểm đạt: Đạt, Đã làm xong, Tiếp", async () => {
        mo(tuKiem({ answered: 1, correct: 1, passed: true }, ["K01.S01.B00"]));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=1");
        await h1();
        expect(screen.getByText("Đạt")).toBeTruthy();
        expect(screen.getAllByText("Đã làm xong").length).toBeGreaterThan(0);
        expect(screen.getByRole("button", { name: "Xong bài" })).toBeTruthy();
    });

    it("Xong bài: ô câu đúng, ôn câu sai của bài (nhiều bộ), tự kiểm chưa đạt rồi đạt", async () => {
        mo(
            voiSets(phan(), {
                "K01.S01.B04": kqBo("bo-73", { items: 73, scored: 70, answered: 70, correct: 60, wrong: 4 }),
                "K01.S01.B05": kqBo("bo-5", { answered: 5, correct: 2, wrong: 3 }),
            }),
        );
        const { unmount } = renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=xong");
        await h1();
        expect(screen.getByText("câu đúng").parentElement?.textContent).toContain("62/75");
        const u = new URL(screen.getByRole("link", { name: "Ôn lại 7 câu sai của bài" }).getAttribute("href") ?? "", "http://x");
        expect(u.searchParams.get("bo")).toBe("bo-73,bo-5");
        expect(u.searchParams.get("ve")).toBe("/khoa-hoc/K01/S01/hoc?b=xong");
        expect(screen.queryByText(/Bài tự kiểm/)).toBeNull();
        unmount();

        mo(tuKiem({ answered: 1, wrong: 1 }));
        const r2 = renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=xong");
        await h1();
        expect(screen.getByText(/Bài tự kiểm tra chưa đạt: đúng 0\/1, cần 1\./)).toBeTruthy();
        expect(screen.getByRole("link", { name: "Làm lại" }).getAttribute("href")).toBe("/khoa-hoc/K01/S01/hoc?b=1");
        r2.unmount();

        mo(tuKiem({ answered: 1, correct: 1, passed: true }, ["K01.S01.B00"]));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=xong");
        await h1();
        expect(screen.getByText("Bạn đã đạt bài tự kiểm tra.")).toBeTruthy();
    });

    it("không có sets: như đợt 2", async () => {
        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=xong");
        await h1();
        expect(screen.queryByText("câu đúng")).toBeNull();
        expect(screen.queryByRole("link", { name: /câu sai/ })).toBeNull();
    });
});

// Lộ trình học đợt 3b: bước Từ vựng bằng thẻ thật của bài, chấm thẻ chưa học vào hàng chờ lượt chấm
describe("Trình học: thẻ thật của bài (đợt 3b)", () => {
    beforeEach(async () => {
        await datLaiChoTest();
    });
    afterEach(async () => {
        await datLaiChoTest();
    });
    const coThe = (cards: TheHoc[], them: Parameters<typeof giaApi>[0] = {}) =>
        mo(phan(), { "GET /api/v1/khoa-hoc/K01/S01/the": () => ({ json: { data: { cards } } }), ...them });
    const lat = () => fireEvent.click(screen.getByRole("button", { pressed: false }));

    it("Nhớ rồi ở thẻ chưa học ghi một lượt Tốt; Chưa nhớ ghi Quên, gặp lại không ghi nữa; mạo từ tô màu", async () => {
        coThe([theHoc(1), theHoc(2)]);
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByRole("button", { pressed: false });
        // 30/12: không còn dòng dặn dưới thẻ
        expect(screen.queryByText(/Chọn Nhớ rồi|danh sách ôn/)).toBeNull();
        expect(screen.getByRole("button", { pressed: false }).textContent).toContain("Brötchen");
        expect(screen.getByRole("button", { pressed: false }).querySelector("[lang=de] .text-das")?.textContent).toBe("das");
        lat();
        expect(screen.getByRole("button", { pressed: true }).textContent).toMatch(/bánh mì nhỏ|bread roll/);
        fireEvent.click(screen.getByRole("button", { name: "Nhớ rồi" }));
        await waitFor(async () => expect(await cacLuot()).toHaveLength(1));
        expect((await cacLuot())[0]).toMatchObject({ card_id: 1, rating: 2, mode: "flashcard", session_id: null });

        lat();
        fireEvent.click(screen.getByRole("button", { name: "Chưa nhớ" }));
        await waitFor(async () => expect(await cacLuot()).toHaveLength(2));
        expect((await cacLuot())[1]).toMatchObject({ card_id: 2, rating: 0 });
        // Học lại từ chưa nhớ: gặp lại thì đã trong hàng ôn, bấm không ghi
        fireEvent.click(screen.getByRole("button", { name: "Học lại 1 từ chưa nhớ" }));
        await screen.findByRole("button", { pressed: false });
        lat();
        fireEvent.click(screen.getByRole("button", { name: "Nhớ rồi" }));
        expect(await screen.findByText(/2 từ đã vào danh sách ôn/)).toBeTruthy();
        expect(await cacLuot()).toHaveLength(2);
    });

    // Hoàn thiện A1, A2 chặng 3: nghĩa Việt, câu ví dụ có bản dịch, mẹo giống từ
    it("mặt sau: nghĩa chính chữ lớn, tiếng khác nhỏ hơn; mẹo giống từ; câu ví dụ kèm bản dịch; mặt trước chưa lộ gì", async () => {
        coThe([{ ...theHoc(1), gender_tip: { kind: "ending", ending: "-chen" } }]);
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByRole("button", { pressed: false });
        expect(document.querySelector("[data-meo-giong]")).toBeNull();
        lat();
        const mat = screen.getByRole("button", { pressed: true });
        const nghia = [...mat.querySelectorAll("[lang=vi], [lang=en]")].slice(0, 2);
        expect(nghia.map((x) => [x.getAttribute("lang"), x.className.includes("text-title")])).toEqual([["vi", true], ["en", false]]);
        expect(mat.querySelector("[data-meo-giong]")?.textContent).toBe("Mẹo: Đuôi -chen: das.");
        expect(mat.textContent).toContain("Ich möchte zwei Brötchen, bitte.Cho tôi hai cái bánh mì nhỏ.");
    });

    // 30/12: cột ghi chú của bảng từ có khi là một câu ví dụ; thẻ đã có câu ví dụ thì không lặp lại
    it.each([
        ["*Das Brötchen ist frisch.*", false],
        ["only in the north", true],
    ])("ghi chú %s: hiện %s", async (ghi, co) => {
        const p = phan();
        const tu = p.data.blocks.find((b) => b.kind === "vocab")!;
        tu.body = `${tu.body}\n| das Brötchen | roll | ${ghi} |`;
        coThe([theHoc(1)], { "GET /api/v1/khoa-hoc/K01/S01": () => ({ json: p }) });
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByRole("button", { pressed: false });
        lat();
        expect(screen.getByRole("button", { pressed: true }).textContent?.includes(ghi.replace(/\*/g, ""))).toBe(co);
    });

    // 26/12: trước đó luôn lấy tiếng Anh dù giao diện tiếng Việt và thẻ đã có nghĩa Việt
    it("tắt hết các tiếng trong Cài đặt: hiện một nghĩa theo tiếng giao diện", async () => {
        const toi = toiMau();
        coThe([theHoc(1)], { "GET /api/v1/toi": () => ({ json: { data: { ...toi, settings: { ...toi.settings, meaning_langs: [] } } } }) });
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByRole("button", { pressed: false });
        lat();
        const mat = screen.getByRole("button", { pressed: true });
        expect(mat.textContent).toContain("bánh mì nhỏ (ổ tròn)");
        expect(mat.textContent).not.toContain("bread roll");
    });

    it("thẻ không có mẹo, câu ví dụ chưa có bản dịch: chỉ có câu tiếng Đức", async () => {
        coThe([{ ...theHoc(1), example: { sentence: "Das Brötchen ist frisch.", translations: {} } }]);
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByRole("button", { pressed: false });
        lat();
        const mat = screen.getByRole("button", { pressed: true });
        expect(mat.querySelector("[data-meo-giong]")).toBeNull();
        expect(mat.textContent?.endsWith("Das Brötchen ist frisch.")).toBe(true);
    });

    it("thẻ đã ở hàng ôn (box 2): chỉ xem, không ghi", async () => {
        coThe([theHoc(1, 2)]);
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByRole("button", { pressed: false });
        lat();
        fireEvent.click(screen.getByRole("button", { name: "Nhớ rồi" }));
        expect(await screen.findByText("Bạn đã xem hết 1 từ.")).toBeTruthy();
        expect(await cacLuot()).toHaveLength(0);
    });

    it("rời bước rồi quay lại: thẻ đã chấm không ghi lần hai", async () => {
        coThe([theHoc(1), theHoc(2)], { "PUT /api/v1/khoa-hoc/K01/S01/xong": () => ({ json: { data: { done: [] } } }) });
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByRole("button", { pressed: false });
        lat();
        fireEvent.click(screen.getByRole("button", { name: "Nhớ rồi" }));
        await waitFor(async () => expect(await cacLuot()).toHaveLength(1));
        fireEvent.click(screen.getByRole("button", { name: "Bước trước" }));
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=1"));
        fireEvent.click(await screen.findByRole("button", { name: "Tiếp: Từ vựng" }));
        await screen.findByRole("button", { pressed: false });
        lat();
        fireEvent.click(screen.getByRole("button", { name: "Nhớ rồi" }));
        expect(await cacLuot()).toHaveLength(1);
    });

    it("Xong bài: dòng số từ vào hàng ôn và link /hoc?on=1", async () => {
        // Hai bộ bài tập đã làm xong từ trước (bộ chưa làm thì mở thẳng câu đầu)
        giaApi({
            "GET /api/v1/toi": () => ({ json: { data: toiMau() } }),
            "GET /api/v1/khoa-hoc/K01/S01": () => ({ json: phan({}, ["K01.S01.B04", "K01.S01.B05"]) }),
            "GET /api/v1/khoa-hoc/K01/S01/the": () => ({ json: { data: { cards: [theHoc(1)] } } }),
            "PUT /api/v1/khoa-hoc/K01/S01/xong": () => ({ json: { data: { done: [] } } }),
        });
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByRole("button", { pressed: false });
        lat();
        fireEvent.click(screen.getByRole("button", { name: "Nhớ rồi" }));
        await waitFor(async () => expect(await cacLuot()).toHaveLength(1));
        // Sang màn Xong bài trong cùng trình học (giữ số đếm): bấm các nút Tiếp tới cuối. Lộ trình học đợt 5: chờ nút mở
        // (PUT đang gửi thì nút khoá) và chờ địa chỉ hay số trang đổi sau mỗi lần bấm, không đếm lượt bấm hụt
        const choDang = () => `${duong()}|${screen.queryByText(/^Trang \d\/\d$/)?.textContent ?? ""}`;
        for (let i = 0; i < 30 && screen.queryByRole("heading", { level: 1, name: "Xong bài" }) === null; i++) {
            const nut = await screen.findByRole("button", { name: /^Tiếp:|^Xong bài$|^Trang sau$|^Bỏ qua$/ }, { timeout: 3000 });
            if ((nut as HTMLButtonElement).disabled) {
                await new Promise((r) => setTimeout(r, 20));
                continue;
            }
            const truoc = choDang();
            fireEvent.click(nut);
            await waitFor(() => expect(choDang()).not.toBe(truoc), { timeout: 3000 });
        }
        expect(await screen.findByRole("heading", { level: 1, name: "Xong bài" }, { timeout: 3000 })).toBeTruthy();
        expect(screen.getByText(/1 từ đã vào danh sách ôn\. Khi đến hạn, chúng sẽ hiện ở Ôn hôm nay\./)).toBeTruthy();
        expect(screen.getByRole("link", { name: "Ôn thẻ hôm nay" }).getAttribute("href")).toBe("/hoc?on=1");
    });

    it("khách xem thử: không ghi, không có dòng gợi ý", async () => {
        giaApi({
            "GET /api/v1/toi": () => ({ json: { data: toiMau({ guest: true }) } }),
            "GET /api/v1/khoa-hoc/K01/S01": () => ({ json: phan() }),
            "GET /api/v1/khoa-hoc/K01/S01/the": () => ({ json: { data: { cards: [theHoc(1)] } } }),
        });
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        expect((await screen.findByRole("button", { pressed: false })).textContent).toContain("Brötchen");
        expect(screen.queryByText(/hàng ôn/)).toBeNull();
        lat();
        fireEvent.click(screen.getByRole("button", { name: "Nhớ rồi" }));
        expect(await cacLuot()).toHaveLength(0);
    });

    it("API thẻ lỗi: chế độ bảng", async () => {
        coThe([], { "GET /api/v1/khoa-hoc/K01/S01/the": () => ({ status: 500, json: { message: "" } }) });
        const { unmount } = renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        expect(await screen.findByText("Thẻ 1/3")).toBeTruthy();
        expect(screen.queryByText(/hàng ôn/)).toBeNull();
        unmount();
    });

    it("khối không có chủ đề: không gọi API thẻ", async () => {
        const p = phan();
        p.data.blocks[1] = { ...p.data.blocks[1], topic: undefined };
        const goi = mo(p);
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        expect(await screen.findByText("Thẻ 1/3")).toBeTruthy();
        expect(goi.some((g) => g.url === "/api/v1/khoa-hoc/K01/S01/the")).toBe(false);
    });
});

// Lộ trình học đợt 5: làm bộ bài tập ngay trong trình học (ChayBai nhúng)
const cauBo = (id: number, dap: string): CauBaiTap => ({
    id,
    kind: "fill",
    prompt: `Satz ${id} ___.`,
    answers: [dap],
    options: null,
    hint: null,
    explanation: null,
    label: null,
    instr: null,
    case_sensitive: false,
    bank: null,
    tokens: null,
    lead: null,
    frag: [],
    set: { slug: "bo-5", title: "Übungen 2", group: null, note: null },
    self: false,
    ctx: null,
    mode: null,
    example: false,
    grp: null,
});

describe("Trình học: bài tập ngay trong trình học (đợt 5)", () => {
    const moNhung = () => {
        let lanTai = 0;
        const goi = mo(phan(), {
            "GET /api/v1/khoa-hoc/K01/S01": () => {
                lanTai++;
                return {
                    json: lanTai === 1 ? phan() : voiSets(phan({}, ["K01.S01.B05"]), { "K01.S01.B05": kqBo("bo-5", { scored: 2, answered: 2, correct: 1, wrong: 1 }) }),
                };
            },
            "GET /api/v1/bai-tap/phien": () => ({ json: { data: [cauBo(11, "eins"), cauBo(12, "zwei")] } }),
            "POST /api/v1/bai-tap/ket-qua": () => nhanKetQua({ coins: 0, correct: 1, total: 2 }),
        });
        return goi;
    };
    const traLoi = async (chu: string) => {
        const o = await screen.findByRole("textbox", { name: "Câu trả lời" });
        fireEvent.change(o, { target: { value: chu } });
        fireEvent.keyDown(o, { key: "Enter" });
        fireEvent.keyDown(window, { key: "Enter" });
    };

    it("bộ chưa làm: câu hiện ngay trong trình học, không chân trang; làm hết thì gửi kết quả bộ, về bước, tải lại phần, dòng Vừa làm", async () => {
        const goi = moNhung();
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=6");
        // 29/12: bộ chưa làm thì vào thẳng câu đầu, không qua màn chỉ ghi số câu
        expect(await screen.findByText(/Satz 11/)).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Bỏ qua" })).toBeNull();
        expect(screen.getByRole("link", { name: "Thoát bài, về trang chương" })).toBeTruthy();
        const phien = new URL(goi.find((g) => g.url.startsWith("/api/v1/bai-tap/phien"))?.url ?? "", "http://x");
        expect(phien.searchParams.get("bo")).toBe("bo-5");
        expect(phien.searchParams.get("n")).toBe("5");
        expect(phien.searchParams.get("thu_tu")).toBe("1");

        await traLoi("eins");
        await screen.findByText(/Satz 12/);
        await traLoi("drei");
        // Câu sai quay lại một lần (chỉ để luyện): trả lời đúng để kết thúc
        await screen.findByText(/Satz 12/);
        await traLoi("zwei");

        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=6"), { timeout: 3000 });
        const gui = goi.filter((g) => g.method === "POST" && g.url === "/api/v1/bai-tap/ket-qua").map((g) => g.body as KetQuaGui);
        expect(gui).toHaveLength(1);
        expect(gui[0]).toMatchObject({ mode: "set", grading: "instant", set: "bo-5" });
        expect(gui[0].items).toEqual([{ id: 11, answer: "eins" }, { id: 12, answer: "drei" }]);
        expect(await screen.findByText("Vừa làm: đúng 1/2 câu.")).toBeTruthy();
        expect((await screen.findAllByText("Đã làm xong")).length).toBeGreaterThan(0);
        expect(goi.filter((g) => g.method === "GET" && g.url === "/api/v1/khoa-hoc/K01/S01")).toHaveLength(2);
        expect(screen.getByRole("link", { name: "Làm lại" }).getAttribute("href")).toBe("/khoa-hoc/K01/S01/hoc?b=6&lam=1");
    });

    it("Esc khi đang làm: về bước, không gửi gì; bước không có bộ thì lam=1 bị bỏ qua", async () => {
        const goi = moNhung();
        const { unmount } = renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=6&lam=1");
        await screen.findByText(/Satz 11/);
        fireEvent.keyDown(window, { key: "Escape" });
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=6"));
        // Bộ chưa làm thì bước chính là bài làm: vẫn ở câu đầu
        expect(await screen.findByText(/Satz 11/)).toBeTruthy();
        expect(goi.some((g) => g.method === "POST")).toBe(false);
        unmount();

        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=1&lam=1");
        expect((await h1()).textContent).toBe("Mục tiêu");
        expect(screen.getByRole("button", { name: "Tiếp: Từ vựng" })).toBeTruthy();
    });

    it("tải câu lỗi: báo lỗi, có nút thử lại", async () => {
        mo(phan(), { "GET /api/v1/bai-tap/phien": () => ({ status: 500, json: { code: "loi", message: "" } }) });
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=6&lam=1");
        expect(await screen.findByRole("button", { name: "Thử lại" })).toBeTruthy();
    });

    it("PUT trả done rỗng không làm mất bước đã xong trước đó", async () => {
        const goi = mo(phan({}, ["K01.S01.B00"]), { "PUT /api/v1/khoa-hoc/K01/S01/xong": () => ({ json: { data: { done: [] } } }) });
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        await screen.findByRole("button", { name: "Tiếp: Hội thoại" });
        fireEvent.click(screen.getByRole("button", { name: "Tiếp: Hội thoại" }));
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=3"));
        fireEvent.click(screen.getByRole("button", { name: "Bước trước" }));
        fireEvent.click(screen.getByRole("button", { name: "Bước trước" }));
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=1"));
        // Bước 1 (đã xong từ trước) vẫn không gửi PUT khi bấm Tiếp
        fireEvent.click(screen.getByRole("button", { name: "Tiếp: Từ vựng" }));
        await waitFor(() => expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=2"));
        expect(goi.filter((g) => g.method === "PUT")).toHaveLength(1);
    });
});

// 29/12: máy tính dùng cả bề ngang: các bước nằm sẵn ở cột trái, hai điểm ngữ pháp ngắn cạnh nhau, ô từ hiện sẵn
describe("Trình học trên máy tính (29/12)", () => {
    beforeEach(() => giaManRong());

    it("cột các bước luôn hiện, bước đang mở có các điểm; hai điểm ngắn cạnh nhau; sang điểm thứ ba", async () => {
        mo(phan({}, ["K01.S01.B00"]));
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=4");
        expect((await h1()).textContent).toBe("Ngữ pháp");
        const cot = within(screen.getByRole("complementary", { name: "Bài này" }));
        expect(cot.getByRole("link", { name: "Thoát bài, về trang chương" }).getAttribute("href")).toBe("/khoa-hoc/K01");
        expect(screen.queryByRole("button", { name: "Các bước của bài" })).toBeNull();
        // Điểm đầu còn câu dẫn đứng trước nên tên của nó nằm trong thân bài
        expect(screen.getAllByRole("heading").map((x) => x.textContent)).toEqual(["Ngữ pháp", "1Sie", "2du"]);
        expect(screen.getByText(/Zweite Seite/)).toBeTruthy();
        fireEvent.click(cot.getByRole("link", { name: "ihr" }));
        expect(await screen.findByText(/Dritte Seite/)).toBeTruthy();
        expect(duong()).toBe("/khoa-hoc/K01/S01/hoc?b=4&t=3");
        expect(screen.queryByText(/Zweite Seite/)).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Trang trước" }));
        expect(await screen.findByText(/Erste Seite/)).toBeTruthy();
    });

    it("bước từ vựng (30/12): cũng chỉ một thẻ, danh sách từ sau một nút", async () => {
        mo(phan());
        renderAppCoTaiKhoan("/khoa-hoc/K01/S01/hoc?b=2");
        expect(await screen.findByRole("button", { name: "Xem cả bảng từ" })).toBeTruthy();
        expect(screen.queryByRole("list", { name: "Từ trong bài" })).toBeNull();
    });
});
