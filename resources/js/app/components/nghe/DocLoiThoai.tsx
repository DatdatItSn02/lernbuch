import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MOC_AO, mayGiongMay, type CauDoc } from "../../lib/mayGiongMay";
import type { MayPhat, TrangThaiPhat } from "../../lib/youtube";
import { t } from "../../i18n";

/**
 * Nút nghe cả lời thoại bằng giọng có sẵn của máy (Đức–Anh đợt 7b): dùng ở khối khoá học, bộ câu hỏi nghe, nghe hiểu
 * của bài giọng máy. Bấm lại để dừng. Máy không có giọng tiếng Đức thì báo.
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

    // Dựng lại máy chỉ khi lời thoại đổi thật (mảng mới cùng nội dung sau mỗi lần cha vẽ lại thì giữ máy, không ngắt giọng)
    const khoa = JSON.stringify(lines.map((c) => [c.speaker ?? "", c.text]));
    useEffect(() => {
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

    const dang = trangThai === "dang-phat";
    return (
        <div className="space-y-1">
            <button
                type="button"
                aria-pressed={dang}
                onClick={() =>
                    dang ? may.current?.dung() : may.current?.phat(0, null)
                }
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken"
            >
                {dang ? (
                    <Pause size={18} aria-hidden="true" />
                ) : (
                    <Play size={18} aria-hidden="true" />
                )}
                {dang ? t("nghe.dungDoc") : (label ?? t("nghe.ngheLoiThoai"))}
            </button>
            {trangThai === "loi" ? (
                <p role="alert" className="text-label text-danger-ink">
                    {t("nghe.khongCoGiong")}
                </p>
            ) : (
                <p className="text-label text-ink-2">{t("nghe.giongMay")}</p>
            )}
        </div>
    );
}
