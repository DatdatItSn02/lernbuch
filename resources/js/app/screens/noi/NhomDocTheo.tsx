import { ChevronLeft } from "lucide-react";
import { useId, useState } from "react";
import { Link, useParams } from "react-router";
import { AudioButton } from "../../components/AudioButton";
import { CongAi } from "../../components/ai/CongAi";
import { NutPhatAm, useCoMayCham } from "../../components/ai/ChamPhatAm";
import { CanhBai, NUT_TREN_CANH } from "../../components/CanhBai";
import { GhiNgheLai } from "../../components/noi/GhiNgheLai";
import { Sheet } from "../../components/Shell";
import { DangTai, LoiTai } from "../../components/TaiNoiDung";
import {
    cauBatDau,
    tuDanhDau,
    type CauDocTheo,
    type ChiTietNhomDocTheo,
} from "../../lib/docTheo";
import { coMicro } from "../../lib/ghiAm";
import type { KetQuaDat } from "../../lib/phatAm";
import { useApi } from "../../lib/useApi";
import { useTitle } from "../../lib/useTitle";
import { so, t } from "../../i18n";
import { KhongThay } from "../KhongThay";

const LE = "px-5 md:px-8";
const NUT =
    "inline-flex min-h-11 items-center justify-center rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-50";

/** Một nhóm câu đọc theo (Đức–Anh đợt 6): mỗi lần một câu, nghe mẫu, đọc, máy chấm; đạt khi hơn một nửa số từ khớp. */
export default function NhomDocTheo() {
    const { nhom = "" } = useParams();
    if (!/^[a-z0-9-]{3,40}$/.test(nhom)) return <KhongThay />;
    return <TaiNhom key={nhom} nhom={nhom} />;
}

function TaiNhom({ nhom }: { nhom: string }) {
    const { duLieu, loi, taiLai } = useApi<{ data: ChiTietNhomDocTheo }>(
        `/noi/doc-theo/${nhom}`,
    );
    useTitle(duLieu?.data.topic ?? t("docTheo.tieuDe"));
    if (loi?.trangThai === 404) return <KhongThay />;
    if (!duLieu) {
        return (
            <Sheet className={LE}>
                {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}
            </Sheet>
        );
    }
    return <Nhom d={duLieu.data} />;
}

function Nhom({ d }: { d: ChiTietNhomDocTheo }) {
    const id = useId();
    const [cau, setCau] = useState<CauDocTheo[]>(d.sentences);
    const [chiChua, setChiChua] = useState(false);
    const [loiDat, setLoiDat] = useState(false);
    const mayCham = useCoMayCham();
    const [vt, setVt] = useState(() => cauBatDau(d.sentences));
    const ds = chiChua
        ? cau.filter((c) => !c.passed || c.id === cau[vt]?.id)
        : cau;
    const hien = Math.max(
        0,
        ds.findIndex((c) => c.id === cau[vt]?.id),
    );
    const c = ds[hien];
    const soDat = cau.filter((x) => x.passed).length;

    const den = (buoc: number) => {
        const sau = ds[hien + buoc];
        if (sau) setVt(cau.findIndex((x) => x.id === sau.id));
    };
    const datCau = (ma: number, passed: boolean) =>
        setCau((cu) => cu.map((x) => (x.id === ma ? { ...x, passed } : x)));
    const danhDau = async (ma: number, dat: boolean) => {
        setLoiDat(false);
        datCau(ma, dat);
        try {
            datCau(ma, await tuDanhDau(ma, dat));
        } catch {
            datCau(ma, !dat);
            setLoiDat(true);
        }
    };
    const khiCham = (kq: KetQuaDat) => {
        if (!c) return;
        const pct =
            kq.total > 0 ? Math.floor((kq.matched * 100) / kq.total) : 0;
        setCau((cu) =>
            cu.map((x) =>
                x.id === c.id
                    ? {
                          ...x,
                          passed: x.passed || kq.passed,
                          best: Math.max(x.best ?? 0, pct),
                      }
                    : x,
            ),
        );
    };

    return (
        <Sheet>
            <CanhBai
                ten="lt-noi"
                rong
                dau={
                    <Link to="/noi/doc-theo" aria-label={t('docTheo.tieuDe')} className={NUT_TREN_CANH}>
                        <ChevronLeft size={24} aria-hidden="true" />
                    </Link>
                }
            >
                <h1 lang="en" className="text-headline font-bold">
                    {d.topic}
                </h1>
                <p className="mt-1 text-label text-on-box/80 tabular-nums">
                    {[
                        d.level,
                        t("docTheo.viTri", {
                            x: so(hien + 1),
                            n: so(ds.length),
                        }),
                        t("docTheo.daDat", { x: so(soDat), n: so(cau.length) }),
                    ]
                        .filter(Boolean)
                        .join(" · ")}
                </p>
                <label className="mt-3 flex min-h-11 items-center gap-2">
                    <input
                        type="checkbox"
                        className="size-5"
                        checked={chiChua}
                        onChange={(e) => setChiChua(e.target.checked)}
                    />
                    {t("docTheo.chiChuaDat")}
                </label>
            </CanhBai>
            {!c ? (
                <p className={`border-t border-line ${LE} py-5`}>
                    {t("docTheo.hetCau")}
                </p>
            ) : (
                <section
                    aria-labelledby={`${id}-cau`}
                    className={`border-t border-line ${LE} py-6`}
                >
                    <h2 id={`${id}-cau`} className="sr-only">
                        {t("docTheo.viTri", {
                            x: so(hien + 1),
                            n: so(ds.length),
                        })}
                    </h2>
                    <p lang="de" className="text-title font-bold break-words">
                        {c.text}
                    </p>
                    <p lang="en" className="mt-1 text-ink-2">
                        {c.en}
                    </p>
                    <p className="mt-1 text-label text-ink-2">
                        {[
                            c.grammar,
                            c.passed
                                ? t("docTheo.daDatCau")
                                : c.best !== null
                                  ? t("docTheo.tot", { n: c.best })
                                  : null,
                        ]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                    <div className="mt-4">
                        <AudioButton text={c.text} url={c.audio_url} />
                    </div>
                    {mayCham ? (
                        <CongAi>
                            <NutPhatAm
                                key={c.id}
                                sentenceId={c.id}
                                chu={c.text}
                                url={c.audio_url}
                                nhan={t("docTheo.doc")}
                                onKetQua={khiCham}
                            />
                        </CongAi>
                    ) : (
                        <>
                            {/* Máy không chấm được: ghi, nghe lại, tự đánh dấu. Khai tuổi, đồng ý AI (nếu còn thiếu) vẫn hiện. */}
                            <CongAi>{null}</CongAi>
                            {coMicro() && (
                                <div className="mt-4">
                                    <GhiNgheLai
                                        key={c.id}
                                        toiDaGiay={30}
                                        mau={{ chu: c.text, url: c.audio_url }}
                                    />
                                </div>
                            )}
                            <label className="mt-3 flex min-h-11 items-center gap-2 font-semibold">
                                <input
                                    type="checkbox"
                                    className="size-5 accent-tim"
                                    checked={c.passed}
                                    onChange={(e) =>
                                        void danhDau(c.id, e.target.checked)
                                    }
                                />
                                {t("ghiNghe.tuDat")}
                            </label>
                            {loiDat && (
                                <p role="alert" className="text-danger-ink">
                                    {t("ghiNghe.tuDatLoi")}
                                </p>
                            )}
                        </>
                    )}
                    <div className="mt-6 flex flex-wrap gap-2">
                        <button
                            type="button"
                            className={NUT}
                            disabled={hien === 0}
                            onClick={() => den(-1)}
                        >
                            {t("docTheo.truoc")}
                        </button>
                        <button
                            type="button"
                            className={NUT}
                            disabled={hien >= ds.length - 1}
                            onClick={() => den(1)}
                        >
                            {t("docTheo.sau")}
                        </button>
                    </div>
                </section>
            )}
        </Sheet>
    );
}
