import { useId, useRef, useState } from "react";
import { LoiApi } from "../../lib/api";
import { DuoiO } from "../../components/ThanhNhap";
import { O_GO_DUC } from "../../lib/banPhim";
import { thanDe, useThamSoDe } from "../../lib/deLuyen";
import {
    apiViet,
    type BaiNop,
    type CauVietLai,
    type DeVietChiTiet,
} from "../../lib/viet";
import { so, t } from "../../i18n";
import { KhungDeLe, LE, NUT_CHINH, NUT_VIEN } from "./ChungDeLe";

/** Đề viết lại câu (Đức–Anh đợt 5): viết từng câu, xem câu mẫu, tự đánh dấu, máy chủ kiểm từ bắt buộc. */
export function VietLai({ de }: { de: DeVietChiTiet }) {
    const id = useId();
    const thamDe = useThamSoDe();
    const cacCau = (de.items ?? []) as CauVietLai[];
    const [tl, setTl] = useState<Record<string, string>>({});
    const [danh, setDanh] = useState<Record<string, string[]>>({});
    const [moMau, setMoMau] = useState(false);
    const [kq, setKq] = useState<BaiNop | null>(
        de.latest?.items ? de.latest : null,
    );
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    const [ghi, setGhi] = useState<boolean | null>(null);
    const tieuDeKq = useRef<HTMLHeadingElement>(null);
    const du = cacCau.every((c) => (tl[c.id] ?? "").trim() !== "");

    const batTat = (cau: string, kiem: string) =>
        setDanh((cu) => {
            const ds = cu[cau] ?? [];
            return {
                ...cu,
                [cau]: ds.includes(kiem)
                    ? ds.filter((x) => x !== kiem)
                    : [...ds, kiem],
            };
        });

    const luu = async () => {
        if (dang) return;
        setDang(true);
        setLoi(null);
        try {
            const r = await apiViet.nopVietLai(
                de.id,
                cacCau.map((c) => ({
                    id: c.id,
                    answer: (tl[c.id] ?? "").trim(),
                    checks: danh[c.id] ?? [],
                })),
                thanDe(thamDe),
            );
            if (r.exam) setGhi(r.exam.recorded);
            setKq(r.data);
            window.setTimeout(() => tieuDeKq.current?.focus(), 0);
        } catch (x) {
            setLoi(
                x instanceof LoiApi && x.trangThai === 422
                    ? (x.loiCua("items") ?? t("baiViet.dienDuCacO"))
                    : t("baiViet.nopLoi"),
            );
        } finally {
            setDang(false);
        }
    };

    const lamLai = () => {
        setKq(null);
        setMoMau(false);
        setTl({});
        setDanh({});
    };

    if (kq?.items) {
        const theoMa = new Map(cacCau.map((c) => [c.id, c]));
        return (
            <KhungDeLe
                de={de}
                thamDe={thamDe}
                ghi={ghi}
                phu={t("baiViet.kieuRewrite")}
            >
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
                    <ol className="mt-3 space-y-4">
                        {kq.items.map((k, i) => (
                            <li key={k.id}>
                                <p className="font-semibold tabular-nums">
                                    {t("baiViet.cauCuaBan", { n: i + 1 })} ·{" "}
                                    {t("baiViet.diemCau", {
                                        x: so(k.score),
                                        m: so(k.max),
                                    })}
                                </p>
                                {theoMa.get(k.id) && (
                                    <p lang="de" className="text-ink-2">
                                        {theoMa.get(k.id)?.sentence}
                                    </p>
                                )}
                                <p lang="de" className="mt-1">
                                    {k.answer}
                                </p>
                                {!k.keyword_ok && (
                                    <p className="mt-1 text-label text-danger-ink">
                                        {t("baiViet.thieuTuKhoa")}
                                    </p>
                                )}
                                <p className="mt-1 text-label text-ink-2">
                                    {t("baiViet.cauMau")}:{" "}
                                    <span lang="de">{k.sample}</span>
                                </p>
                            </li>
                        ))}
                    </ol>
                    <button
                        type="button"
                        onClick={lamLai}
                        className={`mt-4 ${NUT_VIEN}`}
                    >
                        {t("baiViet.lamLai")}
                    </button>
                </section>
            </KhungDeLe>
        );
    }

    return (
        <KhungDeLe
            de={de}
            thamDe={thamDe}
            ghi={ghi}
            phu={t("baiViet.kieuRewrite")}
        >
            <section
                aria-labelledby={`${id}-cc`}
                className={`border-t border-line ${LE} py-5`}
            >
                <h2 id={`${id}-cc`} className="text-title font-bold">
                    {t("baiViet.caccau")}
                </h2>
                <ol className="mt-3 max-w-prose space-y-6">
                    {cacCau.map((c, i) => (
                        <li key={c.id}>
                            <p className="text-label font-semibold text-ink-2">
                                {t("baiViet.cauGoc")}
                            </p>
                            <p lang="de">{c.sentence}</p>
                            <p className="mt-1 text-label text-ink-2">
                                {t("baiViet.tuKhoa", { x: "" })}
                                <strong lang="de" className="text-ink">
                                    {c.keyword}
                                </strong>
                            </p>
                            <label
                                htmlFor={`${id}-${c.id}`}
                                className="mt-2 block font-semibold"
                            >
                                {t("baiViet.cauCuaBan", { n: i + 1 })}
                            </label>
                            <textarea
                                id={`${id}-${c.id}`}
                                {...O_GO_DUC}
                                rows={2}
                                maxLength={400}
                                readOnly={moMau}
                                value={tl[c.id] ?? ""}
                                onChange={(e) =>
                                    setTl((cu) => ({
                                        ...cu,
                                        [c.id]: e.target.value,
                                    }))
                                }
                                className="mt-1 block w-full rounded-md border border-line-strong bg-paper px-3 py-2 read-only:bg-sunken"
                            />
                            <DuoiO oId={`${id}-${c.id}`} giaTri={tl[c.id] ?? ""} khoa={moMau} />
                            {moMau && (
                                <div className="mt-2">
                                    <p className="text-label text-ink-2">
                                        {t("baiViet.cauMau")}:{" "}
                                        <span lang="de">{c.sample}</span>
                                    </p>
                                    <fieldset className="mt-1">
                                        <legend className="text-label font-semibold">
                                            {t("baiViet.tuKiem")}
                                        </legend>
                                        {c.checks.map((k) => (
                                            <label
                                                key={k.id}
                                                className="flex min-h-11 items-center gap-2"
                                            >
                                                <input
                                                    type="checkbox"
                                                    className="size-5"
                                                    checked={(
                                                        danh[c.id] ?? []
                                                    ).includes(k.id)}
                                                    onChange={() =>
                                                        batTat(c.id, k.id)
                                                    }
                                                />
                                                {k.desc}
                                            </label>
                                        ))}
                                    </fieldset>
                                </div>
                            )}
                        </li>
                    ))}
                </ol>
                {loi && (
                    <p role="alert" className="mt-3 text-danger-ink">
                        {loi}
                    </p>
                )}
                {!moMau ? (
                    <button
                        type="button"
                        onClick={() =>
                            du
                                ? setMoMau(true)
                                : setLoi(t("baiViet.dienDuCacO"))
                        }
                        className={`mt-4 ${NUT_CHINH}`}
                    >
                        {t("baiViet.xemMauTuCham")}
                    </button>
                ) : (
                    <button
                        type="button"
                        disabled={dang}
                        onClick={() => void luu()}
                        className={`mt-4 ${NUT_CHINH}`}
                    >
                        {t("baiViet.luuKetQua")}
                    </button>
                )}
            </section>
        </KhungDeLe>
    );
}
