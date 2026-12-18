import { useId, useState } from "react";
import { apiNoi, type KetQuaTuCham, type TieuChiThi } from "../../lib/noi";
import { so, t } from "../../i18n";

/**
 * Đức–Anh đợt 8: tự chấm một nhóm tiêu chí của bảng điểm thi nói (một phần, hoặc part 0 là "cả bài").
 * Mỗi tiêu chí chọn một mức; nút lưu chỉ bấm được khi đã chọn đủ.
 */
export function TuChamNhom({
    ma,
    part,
    criteria,
    rating,
    score,
    daLuu,
}: {
    ma: string;
    part: number;
    criteria: TieuChiThi[];
    rating: Record<string, number> | null | undefined;
    score: number | null | undefined;
    daLuu: (kq: KetQuaTuCham) => void;
}) {
    const id = useId();
    const [chon, setChon] = useState<Record<string, number>>(rating ?? {});
    const [diem, setDiem] = useState<number | null>(score ?? null);
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    const du = criteria.every((c) => chon[c.code] !== undefined);
    const toiDa = criteria.reduce(
        (s, c) => s + Math.max(...c.levels.map((m) => m.points)),
        0,
    );

    const luu = async () => {
        setDang(true);
        setLoi(null);
        try {
            const kq = (await apiNoi.tuCham(ma, part, chon)).data;
            setDiem(kq.score);
            daLuu(kq);
        } catch {
            setLoi(t("boDeNoi.loiTuCham"));
        } finally {
            setDang(false);
        }
    };

    return (
        <div className="space-y-3">
            {criteria.map((c) => (
                <div key={c.code}>
                    <label
                        htmlFor={`${id}-${c.code}`}
                        lang="de"
                        className="block font-semibold"
                    >
                        {c.name}
                    </label>
                    <select
                        id={`${id}-${c.code}`}
                        className="mt-1.5 block min-h-11 w-full max-w-sm rounded-md border border-line-strong bg-paper px-3 text-body"
                        value={chon[c.code] ?? ""}
                        onChange={(e) => {
                            const v = e.target.value;
                            setChon((cu) => {
                                const moi = { ...cu };
                                if (v === "") delete moi[c.code];
                                else moi[c.code] = Number(v);
                                return moi;
                            });
                        }}
                    >
                        <option value="">{t("boDeNoi.chonMuc")}</option>
                        {c.levels.map((m, i) => (
                            <option key={m.band} value={i}>
                                {t("boDeNoi.muc", {
                                    b: m.band,
                                    x: so(m.points),
                                })}
                            </option>
                        ))}
                    </select>
                </div>
            ))}
            <div className="flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    disabled={!du || dang}
                    onClick={() => void luu()}
                    className="inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60"
                >
                    {t("boDeNoi.luuTuCham")}
                </button>
                {diem !== null && (
                    <span role="status" className="tabular-nums">
                        {t("boDeNoi.diemNhom", { x: so(diem), m: so(toiDa) })}
                    </span>
                )}
            </div>
            {loi && (
                <p role="alert" className="text-danger-ink">
                    {loi}
                </p>
            )}
        </div>
    );
}
