import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { CanhBai } from "../../../components/CanhBai";
import { DangTai, LoiTai } from "../../../components/TaiNoiDung";
import type { CauBaiTap } from "../../../lib/baiTap";
import { CAU_MOT_LUOT } from "../../../lib/khoaHoc";
import { truyVan } from "../../../lib/noiDung";
import { useApi } from "../../../lib/useApi";
import { t } from "../../../i18n";
import { ChayBai, type KetQuaCau } from "../../luyenTap/ChayBai";
import { gui, tuCau } from "../../luyenTap/LamBai";

/** Ảnh cạnh câu hỏi theo kỹ năng của bộ. */
const ANH: Record<string, string> = { reading: "lt-doc", listening: "lt-nghe", writing: "lt-viet", speaking: "lt-noi" };

export type KetQuaNhung = { dung: number; tong: number; sai: number };

/**
 * Lộ trình học đợt 5: làm một bộ bài tập ngay trong trình học. Tải lượt như trang Làm bài (một bộ, theo thứ tự, tối đa 60
 * câu), chạy ChayBai ở chế độ nhúng, gửi kết quả (lượt set, chấm ngay) rồi gọi onXong.
 */
export function BuocBaiTap({
    slug,
    kieu = "exercises",
    items,
    ve,
    onXong,
    dau,
}: {
    slug: string;
    kieu?: string;
    items: number;
    ve: string;
    onXong: (kq: KetQuaNhung) => void;
    /** Đợt 18a: nút đóng, tiến độ, nút xem cả bài, đặt trên dải ảnh. */
    dau?: ReactNode;
}) {
    const n = Math.max(1, Math.min(CAU_MOT_LUOT, items));
    const { duLieu, loi, taiLai } = useApi<{ data: CauBaiTap[] }>(
        `/bai-tap/phien${truyVan({ bo: slug, n, thu_tu: 1 })}`,
    );
    const cau = useMemo(() => duLieu?.data.map(tuCau), [duLieu]);
    const batDau = useRef(0);
    useEffect(() => {
        batDau.current = Date.now();
    }, []);
    const guiKq = useCallback(
        (kq: KetQuaCau[]) =>
            gui({
                mode: "set",
                grading: "instant",
                set: slug,
                started_at_ms: batDau.current,
                items: kq.map((k) => ({
                    id: Number(k.khoa),
                    answer: k.traLoi,
                    ...(k.tuCham ? { self: true } : {}),
                })),
            }),
        [slug],
    );
    const canh = <CanhBai ten={ANH[kieu] ?? "lt-bai-tap"} dau={dau} />;

    if (!cau) {
        return (
            <>
                {canh}
                <div className="mx-auto w-full max-w-xl px-5 py-6">
                    {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}
                </div>
            </>
        );
    }
    if (cau.length === 0) {
        return (
            <>
                {canh}
                <p className="mx-auto w-full max-w-xl px-5 py-6">
                    {t("lamBai.khongCoCau")}
                </p>
            </>
        );
    }
    return (
        <ChayBai
            cau={cau}
            ve={ve}
            onXong={guiKq}
            onLamLai={() => {}}
            nhung={{ onXong, dau, anh: ANH[kieu] }}
        />
    );
}
