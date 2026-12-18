// Đức–Anh đợt 7b (docs/viec-de-en-dot-7b.md mục 5): nút nghe lời thoại bằng giọng có sẵn của máy (giọng giả của test).
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeSpeech } from "../../../test/fakeSpeech";
import { DocLoiThoai } from "./DocLoiThoai";

const DONG = [
    { speaker: "Ana", text: "Hallo!" },
    { speaker: "Ben", text: "Hi." },
];
const nghi = () => act(() => new Promise((r) => setTimeout(r, 0)));

afterEach(() => vi.unstubAllGlobals());

describe("DocLoiThoai", () => {
    it("bấm nghe đọc đủ các dòng, mỗi người một giọng; nút thành Dừng; đọc xong về như cũ", async () => {
        const s = fakeSpeech([
            { lang: "de-DE", name: "Anna" },
            { lang: "de-DE", name: "Markus" },
        ]);
        render(<DocLoiThoai lines={DONG} />);
        expect(
            screen.getByText("Đọc bằng giọng có sẵn của máy bạn."),
        ).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Nghe lời thoại" }));
        await nghi();
        expect(
            screen
                .getByRole("button", { name: "Dừng" })
                .getAttribute("aria-pressed"),
        ).toBe("true");
        await act(async () => s.finish());
        await nghi();
        await act(async () => s.finish());
        await nghi();
        expect(
            s.spoken.map((u) => [u.text, (u.voice as { name: string }).name]),
        ).toEqual([
            ["Hallo!", "Anna"],
            ["Hi.", "Markus"],
        ]);
        expect(
            screen
                .getByRole("button", { name: "Nghe lời thoại" })
                .getAttribute("aria-pressed"),
        ).toBe("false");
    });

    it("bấm Dừng thì ngắt giọng", async () => {
        const s = fakeSpeech();
        render(<DocLoiThoai lines={DONG} />);
        fireEvent.click(screen.getByRole("button", { name: "Nghe lời thoại" }));
        await nghi();
        fireEvent.click(screen.getByRole("button", { name: "Dừng" }));
        await nghi();
        expect(s.speaking).toBe(false);
        expect(
            screen.getByRole("button", { name: "Nghe lời thoại" }),
        ).toBeTruthy();
        expect(s.spoken).toHaveLength(1);
    });

    it("máy không có giọng tiếng Đức: báo", async () => {
        fakeSpeech([{ lang: "en-US", name: "Sam" }]);
        render(<DocLoiThoai lines={DONG} />);
        fireEvent.click(screen.getByRole("button", { name: "Nghe lời thoại" }));
        await nghi();
        expect(screen.getByRole("alert").textContent).toContain(
            "chưa có giọng tiếng Đức",
        );
    });
});
