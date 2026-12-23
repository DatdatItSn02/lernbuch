import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { DaiDeLuyen } from "../../components/DaiDeLuyen";
import { Sheet } from "../../components/Shell";
import type { ThamSoDe } from "../../lib/deLuyen";
import type { DeVietChiTiet, LanNop } from "../../lib/viet";
import { so, t } from "../../i18n";

export const LE = "px-5 md:px-8";
export const NUT_CHINH =
    "inline-flex min-h-11 items-center justify-center rounded-md bg-tim px-5 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60";
export const NUT_VIEN =
    "inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60";

/** Khung chung của đề biểu mẫu và viết lại câu (Đức–Anh đợt 5): về danh sách, tên đề, đề bài, lần nộp gần nhất. */
export function KhungDeLe({
    de,
    thamDe,
    ghi,
    phu,
    children,
}: {
    de: DeVietChiTiet;
    thamDe: ThamSoDe | null;
    ghi: boolean | null;
    phu: string;
    children: ReactNode;
}) {
    const lan: LanNop | undefined = de.submissions[0];
    return (
        <Sheet>
            <DaiDeLuyen d={thamDe} ghi={ghi} />
            <div className={`${LE} pt-6 pb-4`}>
                {thamDe === null && (
                    <Link
                        to="/viet"
                        className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink"
                    >
                        <ChevronLeft size={18} aria-hidden="true" />
                        {t("baiViet.veDanhSach")}
                    </Link>
                )}
                <h1 lang="de" className="text-headline font-bold break-words">
                    {de.title}
                </h1>
                <p className="mt-1 text-label text-ink-2 tabular-nums">
                    {[
                        de.level,
                        phu,
                        lan
                            ? t("baiViet.daNop", {
                                  n: de.submissions.length,
                                  x: so(lan.score),
                                  m: so(lan.max),
                              })
                            : null,
                    ]
                        .filter(Boolean)
                        .join(" · ")}
                </p>
            </div>
            <section className={`border-t border-line ${LE} py-5`}>
                <h2 className="text-title font-bold">{t("baiViet.de")}</h2>
                <p lang="de" className="mt-2 max-w-prose whitespace-pre-line">
                    {de.prompt}
                </p>
                {de.note && (
                    <p className="mt-2 max-w-prose text-ink-2">{de.note}</p>
                )}
                <p className="mt-2 text-label text-ink-2">
                    {t("baiViet.khongDungAi")}
                </p>
            </section>
            {children}
        </Sheet>
    );
}
