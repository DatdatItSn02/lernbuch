import { Link } from "react-router";
import { tachTuVung, type BuocHoc } from "../../../lib/hocBai";
import type { PhanChiTiet } from "../../../lib/khoaHoc";
import { so, t } from "../../../i18n";
import { NutLink } from "../../luyenTap/chung";

/** Màn "Xong bài": số bước đã xong, số từ của bài, số bộ bài tập đã làm; dẫn sang bài kế. Không gọi API. */
export function XongBai({
    chuong,
    p,
    buoc,
    xong,
    toiBuoc,
}: {
    chuong: string;
    p: PhanChiTiet["data"];
    buoc: BuocHoc[];
    xong: Set<string>;
    toiBuoc: (i: number) => string;
}) {
    const khoi = p.blocks;
    const daXong = khoi.filter((k) => xong.has(k.code)).length;
    const soTu = khoi.reduce(
        (n, k) =>
            n + (k.kind === "vocab" ? (tachTuVung(k.body)?.tu.length ?? 0) : 0),
        0,
    );
    const bo = khoi.filter((k) => k.set);
    const boXong = bo.filter((k) => xong.has(k.code)).length;
    const dauChua = buoc.findIndex((b) => b.khoi && !xong.has(b.khoi.code));
    const o = [
        ...(khoi.length > 0
            ? [
                  {
                      so: `${so(daXong)}/${so(khoi.length)}`,
                      nhan: t("hocBai.oBuoc"),
                  },
              ]
            : []),
        ...(soTu > 0 ? [{ so: so(soTu), nhan: t("hocBai.oTu") }] : []),
        ...(bo.length > 0
            ? [{ so: `${so(boXong)}/${so(bo.length)}`, nhan: t("hocBai.oBo") }]
            : []),
    ];
    const chuongDay = `/khoa-hoc/${chuong}`;

    return (
        <div>
            {o.length > 0 && (
                <dl className="grid grid-cols-3 gap-2">
                    {o.map((x) => (
                        <div
                            key={x.nhan}
                            className="flex flex-col rounded-lg border border-line bg-sheet p-3 text-center"
                        >
                            <dt className="text-label text-ink-2">{x.nhan}</dt>
                            <dd className="order-first text-title font-bold tabular-nums">
                                {x.so}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
            {dauChua >= 0 && (
                <p className="mt-4">
                    {t("hocBai.conBuoc", { k: so(khoi.length - daXong) })}{" "}
                    <Link
                        to={toiBuoc(dauChua)}
                        className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                    >
                        {t("hocBai.veBuoc")}
                    </Link>
                </p>
            )}
            <div className="mt-6 flex flex-col gap-2">
                {p.next ? (
                    <>
                        <NutLink
                            chinh
                            to={`${chuongDay}/${p.next.section}/hoc`}
                        >
                            {t("hocBai.baiKe", { ten: p.next.title_de })}
                        </NutLink>
                        <NutLink to={chuongDay}>{t("hocBai.veChuong")}</NutLink>
                    </>
                ) : (
                    <NutLink chinh to={chuongDay}>
                        {t("hocBai.veChuong")}
                    </NutLink>
                )}
            </div>
        </div>
    );
}
