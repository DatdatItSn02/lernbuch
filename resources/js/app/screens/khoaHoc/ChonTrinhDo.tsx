// Lộ trình học đợt 1 (docs/viec-lo-trinh-hoc-dot-1.md mục 4.2): người học chọn trình độ A1–C2 cho lộ trình.
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { DauKhoa } from "../../components/Goi";
import { datTrinhDo, type HocTiep } from "../../lib/khoaHoc";
import { TEN_CAP } from "../../lib/noiDung";
import { t, type Khoa } from "../../i18n";
import { LOP_NUT_CHINH, LOP_NUT_PHU } from "../luyenTap/chung";

export function ChonTrinhDo({
    cac,
    dangChon,
    khoaCap,
    onXong,
    onHuy,
    tuFocus = false,
}: {
    cac: number[];
    dangChon: number | null;
    khoaCap: Set<number>;
    onXong: (level: number | null, next: HocTiep | null) => void;
    onHuy?: () => void;
    tuFocus?: boolean;
}) {
    const uid = useId();
    const [chon, datChon] = useState<number | null>(
        dangChon ?? (cac.length > 0 ? Math.min(...cac) : null),
    );
    const [dangGui, datDangGui] = useState(false);
    const [loi, datLoi] = useState(false);
    const dau = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (tuFocus) dau.current?.focus();
    }, [tuFocus]);

    const gui = async (e: FormEvent) => {
        e.preventDefault();
        if (chon === null) return;
        datDangGui(true);
        datLoi(false);
        try {
            const r = await datTrinhDo(chon);
            onXong(r.data.level, r.data.next);
        } catch {
            datLoi(true);
        } finally {
            datDangGui(false);
        }
    };

    return (
        <form onSubmit={(e) => void gui(e)} className="max-w-xl">
            <fieldset aria-describedby={`${uid}-mo-ta`}>
                <legend className="text-title font-bold">
                    {t("khoaHoc.chonTrinhDo")}
                </legend>
                <p id={`${uid}-mo-ta`} className="mt-1 text-ink-2">
                    {t("khoaHoc.chonTrinhDoMoTa")}
                </p>
                {/* Lộ trình học đợt 4: chưa chắc thì làm bài kiểm tra xếp trình độ */}
                <Link
                    to="/khoa-hoc/xep-trinh-do"
                    className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                >
                    {t("xepTrinhDo.loiVao")}
                </Link>
                <div className="mt-4 flex flex-col gap-2">
                    {cac.map((cap, i) => (
                        <label
                            key={cap}
                            className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-md border px-4 py-3 ${chon === cap ? "border-ink" : "border-line"}`}
                        >
                            <input
                                ref={i === 0 ? dau : undefined}
                                type="radio"
                                name={`${uid}-cap`}
                                value={cap}
                                checked={chon === cap}
                                onChange={() => datChon(cap)}
                                className="mt-1 size-5 shrink-0"
                            />
                            <span className="min-w-0">
                                <span className="flex flex-wrap items-center gap-2 font-bold">
                                    {TEN_CAP[cap] ?? cap}
                                    {khoaCap.has(cap) && (
                                        <span className="inline-flex items-center gap-1 text-label font-normal text-ink-2">
                                            <DauKhoa />
                                            {t("khoaHoc.capCanGoi")}
                                        </span>
                                    )}
                                </span>
                                <span className="block text-label text-ink-2">
                                    {t(`khoaHoc.capMoTa.${cap}` as Khoa)}
                                </span>
                            </span>
                        </label>
                    ))}
                </div>
            </fieldset>
            {loi && (
                <p role="alert" className="mt-3 font-semibold">
                    {t("khoaHoc.khongLuuDuoc")}
                </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
                <button
                    type="submit"
                    disabled={dangGui || chon === null}
                    className={LOP_NUT_CHINH}
                >
                    {dangChon === null
                        ? t("khoaHoc.batDauHoc")
                        : t("khoaHoc.luuTrinhDo")}
                </button>
                {onHuy && (
                    <button
                        type="button"
                        onClick={onHuy}
                        className={LOP_NUT_PHU}
                    >
                        {t("chung.huy")}
                    </button>
                )}
            </div>
        </form>
    );
}
