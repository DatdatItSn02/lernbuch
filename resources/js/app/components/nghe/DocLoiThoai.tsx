import { Pause, Play } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { MOC_AO, mayGiongMay, type CauDoc } from "../../lib/mayGiongMay";
import { useTocDo } from "../../lib/tocDo";
import type { MayPhat, TrangThaiPhat } from "../../lib/youtube";
import { t } from "../../i18n";
import { ChonTocDo } from "./ChonTocDo";

/** Nút nghe có chữ: màu mơ như nút phát của máy phát, để thấy ngay chỗ bấm nghe. */
export const NUT_NGHE =
    "inline-flex min-h-11 items-center gap-2 rounded-md bg-nhan px-4 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-50";

/**
 * Nút nghe cả lời thoại bằng giọng có sẵn của máy (Đức–Anh đợt 7b): dùng ở khối khoá học, bộ câu hỏi nghe, nghe hiểu
 * của bài giọng máy. Bấm lại để dừng. Máy không có giọng tiếng Đức thì báo. Đợt 27e: kèm dãy mốc tốc độ.
 */
export function DocLoiThoai({
    lines,
    label,
}: {
    lines: CauDoc[];
    label?: string;
}) {
    const may = useRef<MayPhat | null>(null);
    const [trangThai, setTrangThai] = useState<TrangThaiPhat>("san-sang");
    const [tocDo, datTocDo] = useTocDo();

    // Dựng lại máy chỉ khi lời thoại đổi thật (mảng mới cùng nội dung sau mỗi lần cha vẽ lại thì giữ máy, không ngắt giọng)
    const khoa = JSON.stringify(lines.map((c) => [c.speaker ?? "", c.text]));
    // useLayoutEffect: máy dựng xong trước khi nút hiện ra, cú bấm đầu không rơi vào khoảng trống (như useGiongMay)
    useLayoutEffect(() => {
        const ds = JSON.parse(khoa) as [string, string][];
        const m = mayGiongMay(
            ds.map(([speaker, text], i) => ({
                speaker,
                text,
                start_ms: i * MOC_AO,
            })),
            setTrangThai,
        );
        may.current = m;
        return () => {
            m.huy();
            may.current = null;
        };
    }, [khoa]);
    // Sau hiệu ứng dựng máy ở trên: máy mới cũng nhận mốc đang chọn
    useLayoutEffect(() => may.current?.datTocDo(tocDo), [tocDo, khoa]);

    const dang = trangThai === "dang-phat";
    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                <button
                    type="button"
                    aria-pressed={dang}
                    onClick={() =>
                        dang ? may.current?.dung() : may.current?.phat(0, null)
                    }
                    className={NUT_NGHE}
                >
                    {dang ? (
                        <Pause
                            size={18}
                            fill="currentColor"
                            aria-hidden="true"
                        />
                    ) : (
                        <Play
                            size={18}
                            fill="currentColor"
                            aria-hidden="true"
                        />
                    )}
                    {dang
                        ? t("nghe.dungDoc")
                        : (label ?? t("nghe.ngheLoiThoai"))}
                </button>
                <ChonTocDo
                    tocDo={tocDo}
                    onDoi={datTocDo}
                    className="max-w-[24rem] min-w-0 flex-1 basis-72"
                />
            </div>
            {trangThai === "loi" && (
                <p role="alert" className="text-label text-danger-ink">
                    {t("nghe.khongCoGiong")}
                </p>
            )}
        </div>
    );
}
