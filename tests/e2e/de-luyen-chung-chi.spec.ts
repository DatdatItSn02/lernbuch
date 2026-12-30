import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { chupDu, dangNhap, emailHoc } from "./phien";
import {
    batDauPhanThi,
    choThoiCuon,
    goXong,
    nopPhanThi,
    sangTeil,
    vaoPhongThi,
    xemKetQua,
} from "./thi";

// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 6): đề luyện Viết theo chứng chỉ (bộ đề A1 của mẫu tests/fixtures/lernweb/schreiben; từ đợt 26
// làm ở chế độ thi, docs/viec-de-thi-dot-26.md) và tự
// chấm bộ đề nói "Arbeit" theo bảng điểm thi (mẫu tests/fixtures/lernweb/sprechen), nhập ở .github/scripts/web-checks.sh. Hai cỡ màn hình,
// tài khoản 43 (NguoiHocThuSeeder: AI dùng được, Premium; xoá lượt đề, bài viết, tiến độ nói mỗi lần chạy). Đạt WCAG 2.2 AA hai nền,
// không tràn ngang, không lỗi console.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 180_000 });

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function ghiLoi(page: Page) {
    const loi: string[] = [];
    page.on("pageerror", (e) => loi.push(String(e)));
    page.on("console", (m) => {
        if (
            m.type() === "error" ||
            /Content Security Policy|Refused to/i.test(m.text())
        )
            loi.push(m.text());
    });
    return loi;
}

async function kiem(page: Page, info: TestInfo, ten: string) {
    await page.addStyleTag({
        content:
            "*, *::before, *::after { transition: none !important; animation: none !important; }",
    });
    // Xem lại bài làm cuộn mượt: chờ dừng hẳn rồi mới soát (target-size hỏng ngẫu nhiên trên main 26/12)
    await choThoiCuon(page);
    for (const theme of ["light", "dark"] as const) {
        await page.evaluate(
            (t) => (document.documentElement.dataset.theme = t),
            theme,
        );
        const { violations } = await new AxeBuilder({ page })
            .withTags(WCAG)
            .analyze();
        expect(
            violations.map(
                (v) =>
                    `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
            ),
            `${ten} (${theme})`,
        ).toEqual([]);
        expect(
            await page.evaluate(
                () => document.documentElement.scrollWidth - window.innerWidth,
            ),
            `tràn ngang ở ${ten} (${theme})`,
        ).toBeLessThanOrEqual(0);
    }
    await page.evaluate(
        () => (document.documentElement.dataset.theme = "light"),
    );
    await chupDu(page, info, `de-chung-chi-${ten}`);
}

test("đề luyện Viết A1 theo chứng chỉ ở chế độ thi: AI chấm bài viết, điểm quy đổi 25/25, không kết luận đạt", async ({
    page,
}, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 43));

    await page.goto("/app/de-luyen");
    // Đợt 21: cấp có đề thi thử thì khối luyện viết gấp lại
    await page
        .locator("summary")
        .filter({ hasText: "Luyện viết theo chứng chỉ" })
        .click();
    await page
        .getByRole("link", { name: /^Schreiben 1\s*, A1/ })
        .click();

    // Trang bìa (đợt 26): một phần thi nên không lặp "Cả đề … phút"; đề không có ngưỡng đạt riêng; không có phần Nghe
    await expect(
        page.getByRole("heading", { level: 1, name: "Goethe-Zertifikat A1" }),
    ).toBeVisible();
    await expect(
        page.locator("[data-phan-thi]").getByRole("listitem"),
    ).toHaveText(["SchreibenViết20 phút"]);
    await expect(page.getByText(/^Cả đề/)).toHaveCount(0);
    await expect(page.getByText(/^Đạt từ/)).toHaveCount(0);
    await expect(page.getByText("Hết giờ, bài sẽ tự động nộp.")).toBeVisible();
    await expect(
        page.getByText("Bài viết do AI chấm sau khi bạn nộp."),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Thử loa" })).toHaveCount(0);
    await expect(
        page.getByRole("button", { name: /^Bắt đầu thi/ }),
    ).toBeEnabled({ timeout: 20_000 });
    await kiem(page, info, "de");
    await vaoPhongThi(page);

    // Một phần thi Viết, đồng hồ 20 phút; Teil 1 là biểu mẫu, đúng cả năm ô
    await expect(page.getByText("Viết · 20 phút")).toBeVisible();
    await expect(page.getByText("khoảng 30 từ")).toBeVisible();
    await batDauPhanThi(page, "Schreiben", "Viết");
    await expect(page.getByRole("timer")).toHaveText(/^(20:00|19:5\d)$/);
    await expect(
        page.getByRole("heading", { level: 2, name: "Anmeldung Sprachkurs" }),
    ).toBeVisible();
    const o = {
        Vorname: "Peter",
        Familienname: "Lang",
        Geburtsdatum: "05.03.1990",
        Telefonnummer: "030 12345",
        Wohnort: "Bonn",
    };
    for (const [ten, chu] of Object.entries(o))
        await page.getByRole("textbox", { name: ten, exact: true }).fill(chu);
    await goXong(page);
    await kiem(page, info, "bieu-mau");

    // Teil 2: bài có "deshalb" (AI giả đủ điểm). Điểm không hiện trong lúc thi
    await sangTeil(page, "Nachricht an Tom");
    await page
        .getByLabel("Bài viết của bạn")
        .fill(
            "Hallo Tom, ich möchte am Samstag mit dir ins Kino gehen. Der neue Film mit Anna Berg läuft um acht Uhr, deshalb treffen wir uns um halb acht vor dem Kino am Markt. Bis Samstag, Peter",
        );
    await goXong(page);
    await nopPhanThi(page, "Viết", {
        nhac: "Bạn đã làm đủ. Nộp rồi thì bạn không quay lại phần này được nữa.",
    });

    // AI chấm xong thì ra kết quả: điểm thô 15/15, quy đổi 25/25, không có dấu đạt hay chưa đạt
    await xemKetQua(page, {
        diem: "25/25",
        dau: null,
        phan: { Schreiben: "15/15" },
    });
    await expect(
        page.getByText(
            "Bài viết do AI chấm, để tham khảo. Kết quả luyện tập, không phải điểm thi chính thức.",
        ),
    ).toBeVisible();
    const kq = page.locator("[data-to-kq]");
    await expect(kq.getByText(/Bestanden|Đạt|Chưa đạt/)).toHaveCount(0);
    await kiem(page, info, "ket-qua");

    // Xem lại: biểu mẫu đúng cả năm ô, bài viết có nhãn AI chấm
    await page.getByRole("button", { name: "Xem lại bài làm" }).click();
    const viet = page.locator('[data-xem-phan="write"]');
    await expect(viet.locator('[data-o="dung"]')).toHaveCount(5);
    await expect(viet.getByText("AI chấm")).toBeVisible();
    await expect(viet.locator("[data-xem-ai]")).toContainText(
        "deshalb treffen wir uns",
        { timeout: 20_000 },
    );
    await kiem(page, info, "xem-lai");

    expect(loi).toEqual([]);
});

test('bộ đề nói "Arbeit": tự chấm ba phần và cả bài ra quy đổi 75/100; danh sách hiện điểm tự chấm', async ({
    page,
}, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 43));

    await page.goto("/app/noi/bo-de?cap=B1");
    await page.getByRole("link", { name: /^Arbeit/ }).click();
    await expect(
        page.getByRole("heading", { level: 1, name: "Arbeit" }),
    ).toBeVisible();

    const phan = (n: number) =>
        page.getByRole("region", { name: new RegExp(`^Teil ${n} · `) });
    const cham = async (n: number, bac: Record<string, string>) => {
        // 29/12: mỗi lúc một phần, chọn ở cột đề
        await page.getByRole("list", { name: "Các phần của bộ đề" }).getByRole("button").nth(n - 1).click();
        const p = phan(n);
        await p.getByText("Tự chấm phần này").click();
        for (const [ten, gia] of Object.entries(bac))
            await p.getByLabel(ten, { exact: true }).selectOption(gia);
        await p.getByRole("button", { name: "Lưu điểm tự chấm" }).click();
        await expect(p.getByText(/^Đã lưu: /)).toBeVisible();
    };

    await cham(1, { Erfüllung: "1", Interaktion: "0" });
    await expect(phan(1).getByText("Đã lưu: 10/12 điểm")).toBeVisible();
    await expect(phan(1).getByRole("checkbox")).toBeChecked();
    await kiem(page, info, "tu-cham-phan");
    await cham(2, { Erfüllung: "0" });
    await cham(3, { Erfüllung: "1" });

    const kq = page.getByRole("region", { name: "Kết quả tự chấm" });
    await expect(
        kq.getByText("Chấm đủ mọi nhóm để có điểm quy đổi."),
    ).toBeVisible();
    await kq.getByLabel("Aussprache", { exact: true }).selectOption("2");
    await kq.getByRole("button", { name: "Lưu điểm tự chấm" }).click();
    await expect(
        kq.getByText("Điểm thô 37,5/50 · quy đổi 75/100"),
    ).toBeVisible();
    await kiem(page, info, "tu-cham-tong");

    await page.goto("/app/noi/bo-de?cap=B1");
    await expect(page.getByRole("link", { name: /^Arbeit/ })).toContainText(
        "tự chấm 75/100",
    );

    expect(loi).toEqual([]);
});
