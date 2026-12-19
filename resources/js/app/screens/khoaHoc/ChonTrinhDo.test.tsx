// Lộ trình học đợt 1: thành phần chọn trình độ. Dữ liệu giả tự viết.
import { fireEvent, render as renderGoc, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { giaApi } from "../../../test/fakeApi";
import { ChonTrinhDo } from "./ChonTrinhDo";

// Lộ trình học đợt 4: ChonTrinhDo có link tới bài kiểm tra xếp trình độ nên cần router
const render = (ui: ReactElement) => renderGoc(<MemoryRouter>{ui}</MemoryRouter>);

describe("ChonTrinhDo", () => {
    it("đủ các cấp kèm mô tả, chọn sẵn trình độ đang có, nhãn Premium; gửi PUT rồi gọi onXong; nút Huỷ", async () => {
        const goi = giaApi({
            "PUT /api/v1/khoa-hoc/trinh-do": () => ({
                json: { data: { level: 6, next: null } },
            }),
        });
        const onXong = vi.fn();
        const onHuy = vi.fn();
        render(
            <ChonTrinhDo
                cac={[1, 2, 6]}
                dangChon={2}
                khoaCap={new Set([6])}
                onXong={onXong}
                onHuy={onHuy}
            />,
        );
        expect(screen.getAllByRole("radio")).toHaveLength(3);
        expect(
            (screen.getByRole("radio", { name: /A2/ }) as HTMLInputElement)
                .checked,
        ).toBe(true);
        expect(
            screen.getByText(
                "Hiểu gần như mọi thứ, muốn diễn đạt thật chính xác.",
            ),
        ).toBeTruthy();
        expect(screen.getAllByText("Cần gói Premium")).toHaveLength(1);

        fireEvent.click(screen.getByRole("radio", { name: /C2/ }));
        fireEvent.click(screen.getByRole("button", { name: "Lưu" }));
        await waitFor(() => expect(onXong).toHaveBeenCalledWith(6, null));
        expect(goi[0].body).toEqual({ level: 6 });

        fireEvent.click(screen.getByRole("button", { name: "Huỷ" }));
        expect(onHuy).toHaveBeenCalled();
    });

    it("chưa chọn: cấp nhỏ nhất được chọn sẵn, nút Bắt đầu học, không có Huỷ; tuFocus đưa focus vào ô đầu", () => {
        giaApi({});
        render(
            <ChonTrinhDo
                cac={[3, 1]}
                dangChon={null}
                khoaCap={new Set()}
                onXong={() => {}}
                tuFocus
            />,
        );
        expect(
            (screen.getByRole("radio", { name: /A1/ }) as HTMLInputElement)
                .checked,
        ).toBe(true);
        expect(
            screen.getByRole("button", { name: "Bắt đầu học" }),
        ).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Huỷ" })).toBeNull();
        expect(document.activeElement).toBe(screen.getAllByRole("radio")[0]);
    });

    it("máy chủ lỗi: báo lỗi, không gọi onXong", async () => {
        giaApi({
            "PUT /api/v1/khoa-hoc/trinh-do": () => ({
                status: 422,
                json: { message: "x", errors: { level: ["x"] } },
            }),
        });
        const onXong = vi.fn();
        render(
            <ChonTrinhDo
                cac={[1]}
                dangChon={null}
                khoaCap={new Set()}
                onXong={onXong}
            />,
        );
        fireEvent.click(screen.getByRole("button", { name: "Bắt đầu học" }));
        expect(await screen.findByRole("alert")).toBeTruthy();
        expect(onXong).not.toHaveBeenCalled();
    });

    it("có link tới bài kiểm tra xếp trình độ (lộ trình học đợt 4)", () => {
        render(<ChonTrinhDo cac={[1, 2]} dangChon={null} khoaCap={new Set()} onXong={vi.fn()} />);
        expect(
            screen
                .getByRole("link", { name: "Chưa chắc? Làm bài kiểm tra xếp trình độ" })
                .getAttribute("href"),
        ).toBe("/khoa-hoc/xep-trinh-do");
    });
});
