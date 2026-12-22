import { Check, X } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { LoiApi } from "../../lib/api";
import { DuoiO } from "../../components/ThanhNhap";
import { O_GO_DUC } from "../../lib/banPhim";
import { thanDe, useThamSoDe } from "../../lib/deLuyen";
import {
    apiViet,
    type BaiNop,
    type DeVietChiTiet,
    type OBieuMau,
} from "../../lib/viet";
import { so, t } from "../../i18n";
import { KhungDeLe, LE, NUT_CHINH, NUT_VIEN } from "./ChungDeLe";

/** Đề biểu mẫu (Đức–Anh đợt 5): điền từng ô, máy chủ so với đáp án, không dùng AI. */
export function BieuMau({ de }: { de: DeVietChiTiet }) {
    const id = useId();
    const thamDe = useThamSoDe();
    const cacO = (de.items ?? []) as OBieuMau[];
    const [giaTri, setGiaTri] = useState<Record<string, string>>({});
    const [kq, setKq] = useState<BaiNop | null>(
        de.latest?.fields ? de.latest : null,
    );
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    const [ghi, setGhi] = useState<boolean | null>(null);
    const tieuDeKq = useRef<HTMLHeadingElement>(null);
    const du = cacO.every((o) => (giaTri[o.id] ?? "").trim() !== "");

    const nop = async (e: FormEvent) => {
        e.preventDefault();
        if (dang) return;
        if (!du) return setLoi(t("baiViet.dienDuCacO"));
        setDang(true);
        setLoi(null);
        try {
            const r = await apiViet.nopBieuMau(de.id, giaTri, thanDe(thamDe));
            if (r.exam) setGhi(r.exam.recorded);
            setKq(r.data);
            window.setTimeout(() => tieuDeKq.current?.focus(), 0);
        } catch (x) {
            setLoi(
                x instanceof LoiApi && x.trangThai === 422
                    ? (x.loiCua("fields") ?? t("baiViet.dienDuCacO"))
                    : t("baiViet.nopLoi"),
            );
        } finally {
            setDang(false);
        }
    };

    return (
        <KhungDeLe
            de={de}
            thamDe={thamDe}
            ghi={ghi}
            phu={t("baiViet.kieuForm")}
        >
            {kq?.fields ? (
                <section
                    aria-labelledby={`${id}-kq`}
                    className={`border-t border-line ${LE} py-5`}
                >
                    <h2
                        id={`${id}-kq`}
                        ref={tieuDeKq}
                        tabIndex={-1}
                        className="text-title font-bold tabular-nums outline-none"
                    >
                        {t("baiViet.tong", { x: so(kq.score), m: so(kq.max) })}
                    </h2>
                    <ul className="mt-3 divide-y divide-line">
                        {kq.fields.map((f) => (
                            <li
                                key={f.id}
                                className="flex items-start gap-3 py-2"
                            >
                                {f.correct ? (
                                    <Check
                                        size={20}
                                        className="mt-0.5 shrink-0 text-success-ink"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <X
                                        size={20}
                                        className="mt-0.5 shrink-0 text-danger-ink"
                                        aria-hidden="true"
                                    />
                                )}
                                <div lang="de" className="min-w-0 break-words">
                                    <span className="font-semibold">
                                        {f.label}
                                    </span>
                                    : {f.value || "—"}
                                    {f.correct ? (
                                        <span className="sr-only">
                                            {" "}
                                            (
                                            {t("baiViet.dungSai", {
                                                x: f.label,
                                            })}
                                            )
                                        </span>
                                    ) : (
                                        <span className="block text-label text-ink-2">
                                            {t("baiViet.dapAnDung", {
                                                x: f.key,
                                            })}
                                        </span>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                    <button
                        type="button"
                        onClick={() => setKq(null)}
                        className={`mt-4 ${NUT_VIEN}`}
                    >
                        {t("baiViet.lamLai")}
                    </button>
                </section>
            ) : (
                <form
                    onSubmit={(e) => void nop(e)}
                    noValidate
                    className={`border-t border-line ${LE} py-5`}
                >
                    <h2 className="text-title font-bold">
                        {t("baiViet.oBieuMau")}
                    </h2>
                    <div className="mt-3 grid max-w-prose gap-4">
                        {cacO.map((o) => (
                            <div key={o.id}>
                                <label
                                    htmlFor={`${id}-${o.id}`}
                                    lang="de"
                                    className="block font-semibold"
                                >
                                    {o.label}
                                </label>
                                <input
                                    id={`${id}-${o.id}`}
                                    {...O_GO_DUC}
                                    maxLength={200}
                                    value={giaTri[o.id] ?? ""}
                                    onChange={(e) =>
                                        setGiaTri((c) => ({
                                            ...c,
                                            [o.id]: e.target.value,
                                        }))
                                    }
                                    className="mt-1 block min-h-11 w-full rounded-md border border-line-strong bg-paper px-3"
                                />
                                <DuoiO oId={`${id}-${o.id}`} giaTri={giaTri[o.id] ?? ""} />
                            </div>
                        ))}
                    </div>
                    {loi && (
                        <p role="alert" className="mt-3 text-danger-ink">
                            {loi}
                        </p>
                    )}
                    <button
                        type="submit"
                        disabled={dang}
                        className={`mt-4 ${NUT_CHINH}`}
                    >
                        {t("baiViet.nopBieuMau")}
                    </button>
                </form>
            )}
        </KhungDeLe>
    );
}
