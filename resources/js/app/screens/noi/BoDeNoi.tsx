import { ChevronLeft } from "lucide-react";
import { useId, useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { Sheet } from "../../components/Shell";
import { DangTai, LoiTai } from "../../components/TaiNoiDung";
import { DongThuVien, LocChip } from "../../components/ThuVienL";
import type { BoDeTomTat } from "../../lib/noi";
import { TEN_CAP } from "../../lib/noiDung";
import { useApi } from "../../lib/useApi";
import { useTitle } from "../../lib/useTitle";
import { so, t } from "../../i18n";

const LE = "px-5 md:px-8";
const CAP = Object.values(TEN_CAP);

/** Bộ đề nói (Đức–Anh đợt 6): danh sách theo cấp, số phần đã luyện. */
export default function BoDeNoi() {
    useTitle(t("boDeNoi.tieuDe"));
    const uid = useId();
    const [params, setParams] = useSearchParams();
    const { duLieu, loi, taiLai } = useApi<{ data: BoDeTomTat[] }>(
        "/noi/bo-de",
    );
    const capChon = CAP.includes(params.get("cap") ?? "")
        ? (params.get("cap") as string)
        : "";
    const nhom = useMemo(() => {
        const ds = duLieu?.data ?? [];
        return CAP.filter((c) => !capChon || c === capChon)
            .map((cap) => ({ cap, ds: ds.filter((b) => b.level === cap) }))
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
                    {t("boDeNoi.tieuDe")}
                </h1>
                <p className="mt-1 text-ink-2">{t("boDeNoi.moTa")}</p>
            </div>
            {!duLieu ? (
                <div className={LE}>
                    {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}
                </div>
            ) : duLieu.data.length === 0 ? (
                <p className={`border-t border-line ${LE} py-5 text-ink-2`}>
                    {t("boDeNoi.trong")}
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
                                {ds.map((b) => (
                                    <li key={b.code}>
                                        <DongThuVien
                                            to={`/noi/bo-de/${b.code}`}
                                            ten={b.title}
                                            khoa={b.locked}
                                            phu={[
                                                b.certificate,
                                                t("boDeNoi.soPhan", {
                                                    n: b.parts,
                                                }),
                                            ].join(" · ")}
                                            ketQua={
                                                b.score
                                                    ? t("boDeNoi.daTuCham", {
                                                          x: so(b.score.scaled),
                                                          m: so(b.score.max),
                                                      })
                                                    : b.done > 0
                                                    ? t("boDeNoi.daLuyen", {
                                                          x: so(b.done),
                                                          n: so(b.parts),
                                                      })
                                                    : null
                                            }
                                            dat={b.done === b.parts}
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
