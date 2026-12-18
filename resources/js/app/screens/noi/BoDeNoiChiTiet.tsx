import { ChevronLeft } from "lucide-react";
import { useId, useState } from "react";
import { Link, useParams } from "react-router";
import { Sheet } from "../../components/Shell";
import { DangTai, LoiTai } from "../../components/TaiNoiDung";
import { apiNoi, type BoDeChiTiet, type PhanBoDe } from "../../lib/noi";
import { useApi } from "../../lib/useApi";
import { useTitle } from "../../lib/useTitle";
import { so, t, type Khoa } from "../../i18n";
import { KhongThay } from "../KhongThay";
import { KhoiNoi } from "./KhoiNoi";

const LE = "px-5 md:px-8";
const HINH_THUC: Record<string, Khoa> = {
    pair: "boDeNoi.theoCap",
    group: "boDeNoi.theoNhom",
    single_with_examiner: "boDeNoi.motMinh",
};

/** Một bộ đề nói tự luyện (Đức–Anh đợt 6): từng phần có đề, bài mẫu ẩn, đánh dấu đã luyện; đề nói dài cùng chủ đề. */
export default function BoDeNoiChiTiet() {
    const { ma = "" } = useParams();
    if (!/^[a-z0-9-]{3,24}$/.test(ma)) return <KhongThay />;
    return <TaiBo key={ma} ma={ma} />;
}

function TaiBo({ ma }: { ma: string }) {
    const { duLieu, loi, taiLai } = useApi<{ data: BoDeChiTiet }>(
        `/noi/bo-de/${ma}`,
    );
    useTitle(duLieu?.data.title ?? t("boDeNoi.tieuDe"));
    if (loi?.trangThai === 404) return <KhongThay />;
    if (!duLieu)
        return (
            <Sheet className={LE}>
                {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}
            </Sheet>
        );
    const b = duLieu.data;
    const gio = [
        b.time.prep ? t("boDeNoi.chuanBi", { n: b.time.prep }) : null,
        b.time.exam ? t("boDeNoi.thi", { n: b.time.exam }) : null,
        b.time.mode && HINH_THUC[b.time.mode]
            ? t(HINH_THUC[b.time.mode])
            : null,
    ].filter(Boolean);

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link
                    to="/noi/bo-de"
                    className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink"
                >
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t("boDeNoi.tieuDe")}
                </Link>
                <h1 lang="de" className="text-headline font-bold break-words">
                    {b.title}
                </h1>
                <p className="mt-1 text-label text-ink-2">
                    {[b.level, b.certificate].filter(Boolean).join(" · ")}
                </p>
                {gio.length > 0 && (
                    <p className="mt-1 text-label text-ink-2">
                        {gio.join(" · ")}
                    </p>
                )}
                <p className="mt-2 max-w-prose text-ink-2">
                    {t("boDeNoi.huongDan")}
                </p>
            </div>
            {b.parts.map((p) => (
                <Phan key={p.part} ma={b.code} p={p} />
            ))}
            {b.tasks.length > 0 && (
                <section className={`border-t border-line ${LE} py-5`}>
                    <h2 className="text-title font-bold">
                        {t("boDeNoi.deDai")}
                    </h2>
                    <ul className="mt-2 space-y-1">
                        {b.tasks.map((d) => (
                            <li key={d.id}>
                                <Link
                                    to={`/noi/${d.id}`}
                                    lang="de"
                                    className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                                >
                                    {d.title}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </Sheet>
    );
}

function Phan({ ma, p }: { ma: string; p: PhanBoDe }) {
    const id = useId();
    const [xong, setXong] = useState(p.done);
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);

    const doi = async (gia: boolean) => {
        setXong(gia);
        setDang(true);
        setLoi(null);
        try {
            await apiNoi.danhDauPhan(ma, p.part, gia);
        } catch {
            setXong(!gia);
            setLoi(t("boDeNoi.loiDanhDau"));
        } finally {
            setDang(false);
        }
    };

    return (
        <section
            aria-labelledby={`${id}-p`}
            className={`border-t border-line ${LE} py-5`}
        >
            <h2 id={`${id}-p`} className="text-title font-bold">
                {t("boDeNoi.teil", { n: so(p.part) })} ·{" "}
                <span lang="de">{p.title}</span>
            </h2>
            <p lang="de" className="mt-2 max-w-prose whitespace-pre-line">
                {p.instructions}
            </p>
            {p.target_minutes !== null && (
                <p className="mt-1 text-label text-ink-2">
                    {t("boDeNoi.nenNoi", { n: p.target_minutes })}
                </p>
            )}
            <div className="mt-4">
                <KhoiNoi ds={p.blocks} />
            </div>
            {p.sample.length > 0 && (
                <details className="mt-4">
                    <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">
                        {t("boDeNoi.xemMau")}
                    </summary>
                    <div className="mt-2">
                        <KhoiNoi ds={p.sample} />
                    </div>
                </details>
            )}
            <label className="mt-3 flex min-h-11 items-center gap-2 font-semibold">
                <input
                    type="checkbox"
                    className="size-5"
                    checked={xong}
                    disabled={dang}
                    onChange={(e) => void doi(e.target.checked)}
                />
                {t("boDeNoi.daLuyenPhan")}
            </label>
            {loi && (
                <p role="alert" className="text-danger-ink">
                    {loi}
                </p>
            )}
        </section>
    );
}
