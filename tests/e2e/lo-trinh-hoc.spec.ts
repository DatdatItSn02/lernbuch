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
    const hoi = page.getByRole("group", { name: "Bạn đang ở trình độ nào?" });
    await expect(hoi).toBeVisible();
    await expect(page.getByRole("link", { name: /K01 · Hallo!/ })).toHaveCount(
        0,
    );
    await kiem(page, info, "chon");

    await hoi.getByRole("radio", { name: /A1/ }).check();
    await page.getByRole("button", { name: "Bắt đầu học" }).click();
    // Giao diện L đợt 27: mở thẳng chặng đang học, chương đang học có nút Học tiếp ngay trên dòng của nó
    const tenChang = page.getByRole("heading", {
        level: 1,
        name: "A1 · Người mới bắt đầu",
    });
    await expect(tenChang).toBeVisible();
    await expect(
        page.getByRole("link", { name: /^Chương 1: Hallo!/ }),
    ).toBeVisible();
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
    await page.getByRole("link", { name: /^Chương 1: Hallo!/ }).click();
    await expect(
        page.getByRole("heading", { level: 2, name: /Khởi động/ }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Ngữ pháp" })).toBeVisible();
    await kiem(page, info, "chuong");

    await page.goto("/app/khoa-hoc");
    // Phiếu trình độ: menu ẩn sau nút Đổi (dữ liệu mẫu chỉ có A1)
    const doi = page.getByRole("button", { name: "Đổi chặng đang xem" });
    await doi.click();
    const phieu = page.getByRole("dialog", { name: "Xem chặng" });
    await expect(
        phieu.getByRole("button", { name: /^A1/ }),
    ).toHaveAttribute("aria-pressed", "true");
    await kiem(page, info, "phieu-chang");
    await phieu.getByRole("button", { name: /^A1/ }).click();
    await expect(phieu).toHaveCount(0);
    await expect(doi).toBeFocused();
    await page.reload();
    await expect(tenChang).toBeVisible();
    await expect(
        page.getByRole("group", { name: "Bạn đang ở trình độ nào?" }),
    ).toHaveCount(0);

    expect(loi).toEqual([]);
});
