import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeSpeech } from "../../../../test/fakeSpeech";
import type { KhoiKhoaHoc } from "../../../lib/khoaHoc";
import { BuocNoiDung } from "./BuocNoiDung";

afterEach(() => vi.unstubAllGlobals());

const khoi = (doi: Partial<KhoiKhoaHoc>) => ({ id: 1, kind: "text", title_de: null, body: "> Anna wohnt in Bonn. Sie arbeitet in einem Café.", set: null, clip: null, hidden: false, ...doi }) as unknown as KhoiKhoaHoc;
const ve = (k: KhoiKhoaHoc) =>
    render(
        <MemoryRouter>
            <BuocNoiDung kieu="lesson" khoi={k} intro={null} trang={null} xong={false} ve="/khoa-hoc" />
        </MemoryRouter>,
    );

describe("BuocNoiDung", () => {
    it("đoạn văn của khoá học có nút nghe, đọc từng câu; bấm lần nữa là tạm dừng", async () => {
        const giong = fakeSpeech();
        ve(khoi({}));
        fireEvent.click(screen.getByRole("button", { name: "Nghe đoạn văn" }));
        await waitFor(() => expect(giong.spoken[0]?.text).toBe("Anna wohnt in Bonn."));
        giong.finish();
        await waitFor(() => expect(giong.spoken.at(-1)?.text).toBe("Sie arbeitet in einem Café."));
        fireEvent.click(screen.getByRole("button", { name: "Tạm dừng" }));
        expect(await screen.findByRole("button", { name: "Nghe đoạn văn" })).toBeTruthy();
    });

    it("khối không phải đoạn văn, hay đoạn không có tiếng Đức để đọc, thì không có nút", () => {
        fakeSpeech();
        ve(khoi({ kind: "writing" }));
        ve(khoi({ body: "Read the text and answer." }));
        expect(screen.queryByRole("button", { name: "Nghe đoạn văn" })).toBeNull();
    });
});
