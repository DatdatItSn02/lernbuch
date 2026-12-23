import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { chupDu, dangNhap, emailHoc } from "./phien";

// Đức–Anh đợt 8 (docs/viec-de-en-dot-8.md mục 6): đề luyện Viết theo chứng chỉ (bộ đề A1 của mẫu tests/fixtures/lernweb/schreiben) và tự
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

async function veDe(page: Page, soPhanDaNop: number) {
    await expect(page.getByText("Đã ghi kết quả phần này vào đề.")).toBeVisible(
        { timeout: 15_000 },
    );
    await page.getByRole("link", { name: "Quay lại đề" }).click();
    await expect(page.getByRole("timer")).toBeVisible();
    await expect(page.getByText(/^Đã nộp · /)).toHaveCount(soPhanDaNop);
}

test("đề luyện Viết A1 theo chứng chỉ: điểm thô, quy đổi, không kết luận đạt", async ({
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
        .getByRole("link", { name: /^Goethe-Zertifikat A1 · Schreiben 01/ })
        .click();
    await expect(
        page.getByText(
            "A1 · Thời gian: 20 phút · Thang điểm của kỳ thi: 25 điểm · phần này không có ngưỡng đạt riêng",
        ),
    ).toBeVisible();
    await kiem(page, info, "de");
    await page.getByRole("button", { name: "Bắt đầu làm" }).click();
    await expect(page.getByRole("timer")).toBeVisible();

    // Phần 1 mở ngay sau khi bắt đầu: biểu mẫu, đúng cả năm ô
    await page.getByRole("textbox", { name: "Vorname" }).fill("Peter");
    await page.getByRole("textbox", { name: "Familienname" }).fill("Lang");
    await page
        .getByRole("textbox", { name: "Geburtsdatum" })
        .fill("05.03.1990");
    await page
        .getByRole("textbox", { name: "Telefonnummer" })
        .fill("030 12345");
    await page.getByRole("textbox", { name: "Wohnort" }).fill("Bonn");
    await page.getByRole("button", { name: "Nộp biểu mẫu" }).click();
    await expect(
        page.getByRole("heading", { name: "Tổng điểm: 5/5" }),
    ).toBeVisible();
    await expect(
        page.getByText("Đã ghi kết quả phần này vào đề."),
    ).toBeVisible({ timeout: 15_000 });

    // Phần 2, sang bằng nút Phần tiếp: bài có "deshalb" (AI giả đủ điểm)
    await page.getByRole("link", { name: /^Phần tiếp: / }).click();
    await page
        .getByLabel("Bài viết của bạn")
        .fill(
            "Hallo Tom, ich möchte am Samstag mit dir ins Kino gehen. Der neue Film mit Anna Berg läuft um acht Uhr, deshalb treffen wir uns um halb acht vor dem Kino am Markt. Bis Samstag, Peter",
        );
    await page.getByRole("button", { name: "Nộp cho AI chấm" }).click();
    await expect(page.getByText("Tổng điểm: 10/10")).toBeVisible({
        timeout: 15_000,
    });
    await veDe(page, 2);

    await page.getByRole("button", { name: "Nộp đề" }).click();
    await page
        .getByRole("group")
        .getByRole("button", { name: "Nộp đề" })
        .click();
    await expect(
        page.getByRole("heading", { name: "Kết quả lượt 1" }),
    ).toBeVisible();
    await expect(
        page.getByText("Điểm thô 15/15 · quy đổi 25/25"),
    ).toBeVisible();
    await expect(
        page.getByText("Kết quả luyện tập, không phải điểm thi chính thức."),
    ).toBeVisible();
    const kq = page.getByRole("region", { name: "Kết quả lượt 1" });
    await expect(kq.getByText("Đạt", { exact: true })).toHaveCount(0);
    await expect(kq.getByText("Chưa đạt", { exact: true })).toHaveCount(0);
    await kiem(page, info, "ket-qua");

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
