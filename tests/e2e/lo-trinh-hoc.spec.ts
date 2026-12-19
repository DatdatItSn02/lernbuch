import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { chupDu, dangNhap, emailHoc } from "./phien";

// Lộ trình học đợt 1 (docs/viec-lo-trinh-hoc-dot-1.md mục 5): người mới bấm Lộ trình trên thanh điều hướng, chọn trình độ, thấy
// bản đồ và Học tiếp, vào bài; đổi trình độ, tải lại vẫn giữ. Tài khoản 45 (NguoiHocThuSeeder: xoá tiến độ và trình độ mỗi lần chạy).
// Màn chọn trình độ và bản đồ đạt WCAG 2.2 AA hai nền, không tràn ngang (cả 360 px: thanh dưới 5 mục), không lỗi console.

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
    await chupDu(page, info, `lo-trinh-hoc-${ten}`);
}

test("chọn trình độ, bản đồ, Học tiếp, đổi trình độ", async ({
    page,
}, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 45));

    await page.goto("/app/hom-nay");
    await page
        .getByRole("navigation", { name: "Điều hướng chính" })
        .filter({ visible: true })
        .first()
        .getByRole("link", { name: "Lộ trình" })
        .click();
    await expect(
        page.getByRole("heading", { level: 1, name: "Lộ trình học" }),
    ).toBeVisible();
    const hoi = page.getByRole("group", { name: "Bạn đang ở trình độ nào?" });
    await expect(hoi).toBeVisible();
    await expect(page.getByRole("link", { name: /K01 · Hallo!/ })).toHaveCount(
        0,
    );
    await kiem(page, info, "chon");

    await hoi.getByRole("radio", { name: /A1/ }).check();
    await page.getByRole("button", { name: "Bắt đầu học" }).click();
    await expect(page.getByText("A1 · Người mới bắt đầu")).toBeVisible();
    // Lộ trình học đợt 1c: thanh chặng, thẻ "Bạn đang ở đây" (360 px: sáu nút chặng không tràn)
    await expect(
        page.getByRole("button", { name: "Chặng A1" }),
    ).toHaveAttribute("aria-current", "true");
    await expect(page.getByText("Bạn đang ở đây · chương 1")).toBeVisible();
    await kiem(page, info, "ban-do");
    const coCu = page.viewportSize();
    await page.setViewportSize({ width: 360, height: 800 });
    expect(
        await page.evaluate(
            () => document.documentElement.scrollWidth - window.innerWidth,
        ),
        "tràn ngang ở 360 px",
    ).toBeLessThanOrEqual(0);
    if (coCu) await page.setViewportSize(coCu);

    await page.getByRole("link", { name: "Học tiếp", exact: true }).click();
    // Lộ trình học đợt 2: Học tiếp vào trình học từng bước
    await expect(page).toHaveURL(/\/app\/khoa-hoc\/K01\/S\d{2}\/hoc$/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    await page.goto("/app/khoa-hoc");
    await page.getByRole("link", { name: "Xem chương" }).click();
    await expect(
        page.getByRole("heading", { level: 2, name: /Khởi động/ }),
    ).toBeVisible();
    await kiem(page, info, "chuong");

    await page.goto("/app/khoa-hoc");
    await page.getByRole("button", { name: "Đổi trình độ" }).click();
    await page.getByRole("radio", { name: /A1/ }).check();
    await page.getByRole("button", { name: "Lưu" }).click();
    await expect(page.getByText("A1 · Người mới bắt đầu")).toBeVisible();
    await page.reload();
    await expect(page.getByText("A1 · Người mới bắt đầu")).toBeVisible();
    await expect(
        page.getByRole("group", { name: "Bạn đang ở trình độ nào?" }),
    ).toHaveCount(0);

    expect(loi).toEqual([]);
});
