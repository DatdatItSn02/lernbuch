import { ChevronLeft } from "lucide-react";
import { useId, useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { Sheet } from "../../components/Shell";
import { DangTai, LoiTai } from "../../components/TaiNoiDung";
import { DongThuVien, LocChip } from "../../components/ThuVienL";
import type { DanhSachDocTheo } from "../../lib/docTheo";
import { TEN_CAP } from "../../lib/noiDung";
import { useApi } from "../../lib/useApi";
import { useTitle } from "../../lib/useTitle";
import { so, t } from "../../i18n";

const LE = "px-5 md:px-8";
const CAP = Object.values(TEN_CAP);

/** Đọc theo (Đức–Anh đợt 6): nhóm câu theo cấp và chủ đề, số câu đã đạt của mỗi nhóm. */
export default function DocTheo() {
    useTitle(t("docTheo.tieuDe"));
    const uid = useId();
    const [params, setParams] = useSearchParams();
    const { duLieu, loi, taiLai } = useApi<{ data: DanhSachDocTheo }>(
        "/noi/doc-theo",
    );
    const capChon = CAP.includes(params.get("cap") ?? "")
        ? (params.get("cap") as string)
        : "";
    const nhom = useMemo(() => {
        const ds = duLieu?.data.groups ?? [];
        return CAP.filter((c) => !capChon || c === capChon)
            .map((cap) => ({ cap, ds: ds.filter((g) => g.level === cap) }))
            .filter((x) => x.ds.length > 0);
    }, [duLieu, capChon]);

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link
                    to="/noi"
                    className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink"
                >
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t("baiNoi.tieuDe")}
                </Link>
                <h1 className="text-headline font-bold">
                    {t("docTheo.tieuDe")}
                </h1>
                <p className="mt-1 text-ink-2">{t("docTheo.moTa")}</p>
                {duLieu && duLieu.data.total > 0 && (
                    <p className="mt-1 text-label text-ink-2 tabular-nums">
                        {t("docTheo.tongDat", {
                            x: so(duLieu.data.passed),
                            n: so(duLieu.data.total),
                        })}
                    </p>
                )}
            </div>
            {!duLieu ? (
                <div className={LE}>
                    {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}
                </div>
            ) : duLieu.data.groups.length === 0 ? (
                <p className={`border-t border-line ${LE} py-5 text-ink-2`}>
                    {t("docTheo.trong")}
                </p>
            ) : (
                <>
                    <div className={`border-t border-line ${LE} py-4`}>
                        <LocChip
                            nhan={t("doc.locCap")}
                            tatCa={t("doc.tatCaCap")}
                            cac={CAP.map((c) => ({ gia: c, ten: c }))}
                            gia={capChon}
                            onDoi={(g) =>
                                setParams(g ? { cap: g } : {}, {
                                    replace: true,
                                })
                            }
                        />
                    </div>
                    {nhom.map(({ cap, ds }) => (
                        <section
                            key={cap}
                            aria-labelledby={`${uid}-${cap}`}
                            className={`border-t border-line ${LE} py-5`}
                        >
                            <h2
                                id={`${uid}-${cap}`}
                                className="text-title font-bold"
                            >
                                {cap}
                            </h2>
                            <ul className="mt-2 divide-y divide-line">
                                {ds.map((g) => (
                                    <li key={g.key}>
                                        <DongThuVien
                                            to={`/noi/doc-theo/${g.key}`}
                                            ten={g.topic}
                                            ngon="en"
                                            khoa={g.locked}
                                            phu={t("docTheo.soCau", {
                                                n: so(g.total),
                                            })}
                                            ketQua={
                                                g.passed > 0
                                                    ? t("docTheo.daDat", {
                                                          x: so(g.passed),
                                                          n: so(g.total),
                                                      })
                                                    : null
                                            }
                                            dat={g.passed === g.total}
                                            thanh={
                                                g.total > 0
                                                    ? (g.passed / g.total) * 100
                                                    : 0
                                            }
                                        />
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </>
            )}
        </Sheet>
    );
}
