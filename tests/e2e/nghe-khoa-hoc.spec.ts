import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { chupDu, dangNhap, emailHoc } from "./phien";

// Đức–Anh đợt 7a, 7b (docs/viec-de-en-dot-7b.md mục 6): bài nghe dựng từ hội thoại, lời thoại của khoá học mẫu (nhập ở
// .github/scripts/web-checks.sh, kiểu giọng máy, không file), hai cỡ màn hình, tài khoản 44 (NguoiHocThuSeeder: Premium, xoá tiến độ
// mỗi lần chạy). Khối Dialog có nút nghe lời thoại và link chép chính tả; lời thoại có người nói và bản dịch; bộ câu hỏi Hören có
// nút nghe lời thoại.
// Đạt WCAG 2.2 AA hai nền, không tràn ngang, không lỗi console.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 150_000 });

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
    await page.evaluate(() => window.scrollTo(0, 0));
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
    await chupDu(page, info, `nghe-khoa-hoc-${ten}`);
}

test("khối Dialog có nút nghe lời thoại (giọng máy), chép chính tả, lời thoại có người nói; bộ câu hỏi Hören có nút nghe", async ({
    page,
}, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 44));

    await page.goto("/app/khoa-hoc/K01/S01");
    // Đức–Anh đợt 7b: bài nghe đọc bằng giọng có sẵn của máy (không file); không bấm phát vì Chromium headless không có giọng
    await expect(
        page.getByRole("button", { name: "Nghe lời thoại" }),
    ).toHaveCount(1);
    await expect(page.getByLabel("Nghe đoạn này")).toHaveCount(0);
    const chep = page.getByRole("link", {
        name: "Luyện chép chính tả bài này",
    });
    await kiem(page, info, "phan");

    const href = (await chep.getAttribute("href")) ?? "";
    const id = /\/nghe\/(\d+)\?/.exec(href)?.[1];
    expect(id).toBeTruthy();
    await chep.click();
    await expect(
        page.getByRole("heading", {
            level: 1,
            name: "K01A · Guten Tag! · Dialog",
        }),
    ).toBeVisible();

    // Đợt 27e: nút quay lại của bài nghe về đúng trang đang học
    const ve = page.getByRole("link", { name: "Về bài đang học" });
    await expect(ve).toBeVisible();
    await kiem(page, info, "chep");
    await ve.click();
    await expect(page).toHaveURL(/\/app\/khoa-hoc\/K01\/S01$/);

    await page.goto(`/app/nghe/${id}/loi-thoai`);
    const cau = page
        .getByRole("list", { name: "Các câu của bài" })
        .getByRole("listitem");
    await expect(cau).toHaveCount(1);
    await expect(cau.first().locator("strong")).toHaveText("Ana");
    await expect(cau.first().locator('[lang="en"]')).toHaveText("Hi!");
    await kiem(page, info, "loi-thoai");

    // Bộ câu hỏi Hören của phần kỹ năng
    await page.goto("/app/khoa-hoc/K01/S05");
    await page
        .locator('section[aria-labelledby="khoi-K01-S05-B01"]')
        .getByRole("link", { name: /^Làm bài/ })
        .click();
    await expect(
        page.getByRole("button", { name: "Nghe lời thoại" }),
    ).toBeVisible();
    await expect(page.getByLabel("Nghe bài nghe")).toHaveCount(0);
    await expect(
        page.getByText("Chưa có âm thanh cho bài nghe này."),
    ).toHaveCount(0);
    await kiem(page, info, "bo-nghe");

    expect(loi).toEqual([]);
});
