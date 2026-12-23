import { ChevronLeft, Mic, Square } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router";
import { CongAi } from "../../components/ai/CongAi";
import { BangDiemL } from "../../components/BangDiemL";
import { DaiDeLuyen } from "../../components/DaiDeLuyen";
import { NutTuCham, TuChamPhan } from "../../components/de/TuChamPhan";
import {
    DsLoi,
    NUT_AI,
    NUT_PHU_AI,
    TrangThaiHoi,
    useHoiAi,
} from "../../components/ai/KetQuaAi";
import { CanhBai, NUT_TREN_CANH } from "../../components/CanhBai";
import { GhiNgheLai } from "../../components/noi/GhiNgheLai";
import { Sheet } from "../../components/Shell";
import { coTabAi } from "../../lib/ai";
import { coMicro } from "../../lib/ghiAm";
import { thanDe, useThamSoDe } from "../../lib/deLuyen";
import { demTu } from "../../lib/viet";
import { coNhanGiong, nhanGiongDai } from "../../lib/nhanGiong";
import {
    apiNoi,
    chuThoiLuong,
    type DeNoiChiTiet,
    type KetQuaNoi,
    type LuotNoi,
} from "../../lib/noi";
import { so, t } from "../../i18n";
import { useTaiKhoan } from "../../state/taiKhoan";

const LE = "px-5 md:px-8";
const TIEU_DE_2 = "text-title font-bold";
const NUT_VIEN =
    "inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60";

type TrangThai =
    | { o: "san" }
    | { o: "nghe"; giay: number; chu: string }
    | { o: "xong"; chu: string; giay: number }
    | { o: "loi"; chu: string };

const dongHo = (giay: number) =>
    `${Math.floor(giay / 60)}:${String(giay % 60).padStart(2, "0")}`;

/** Bài nói dài (Đức–Anh đợt 6): trình duyệt chép lời, AI chấm bản chép theo bảng tiêu chí; không gửi âm thanh đi. */
export function NoiDai({ de }: { de: DeNoiChiTiet }) {
    const id = useId();
    const { toi } = useTaiKhoan();
    const thamDe = useThamSoDe();
    const [ghi, setGhi] = useState<boolean | null>(null);
    const [tt, setTt] = useState<TrangThai>({ o: "san" });
    const [luot, setLuot] = useState<LuotNoi | null>(
        de.latest?.kind === "long" ? de.latest : null,
    );
    const [soLan, setSoLan] = useState(de.submissions.length);
    const phien = useRef<ReturnType<typeof nhanGiongDai> | null>(null);
    const dem = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
    const tieuDeKq = useRef<HTMLHeadingElement>(null);
    const { dangHoi, loi, hoi, thuLai } = useHoiAi<KetQuaNoi>();
    const minW = de.min_words ?? 3;
    const maxS = de.long_seconds ?? 60;
    const coAi = coTabAi(toi?.ai);
    const chepDuoc = coNhanGiong() && de.mode !== "off";

    useEffect(
        () => () => {
            if (dem.current !== undefined) clearInterval(dem.current);
            phien.current?.huy();
        },
        [],
    );

    const batDau = async () => {
        const n = nhanGiongDai({
            toiDaGiay: maxS + 30,
            onChu: (c) =>
                setTt((cu) => (cu.o === "nghe" ? { ...cu, chu: c } : cu)),
        });
        phien.current = n;
        setTt({ o: "nghe", giay: 0, chu: "" });
        let g = 0;
        dem.current = setInterval(() => {
            g += 1;
            setTt((cu) => (cu.o === "nghe" ? { ...cu, giay: g } : cu));
        }, 1000);
        const kq = await n.ketQua;
        if (dem.current !== undefined) clearInterval(dem.current);
        dem.current = undefined;
        if (phien.current !== n) return;
        phien.current = null;
        if ("loi" in kq)
            return setTt({
                o: "loi",
                chu: t(
                    kq.loi === "tu-choi"
                        ? "phatAm.tuChoiMicro"
                        : kq.loi === "khong-nghe"
                          ? "phatAm.im"
                          : "phatAm.loiGhi",
                ),
            });
        setTt({ o: "xong", chu: kq.text, giay: Math.max(kq.giay, g) });
    };

    const nop = async () => {
        if (tt.o !== "xong" || dangHoi) return;
        const r = await hoi(() =>
            apiNoi.nopDai(de.id, tt.chu, tt.giay, thanDe(thamDe)),
        );
        if (!r) return;
        if (r.exam) setGhi(r.exam.recorded);
        setLuot(r.data);
        setSoLan((n) => n + 1);
        setTt({ o: "san" });
        window.setTimeout(() => tieuDeKq.current?.focus(), 0);
    };

    const soTu = tt.o === "xong" ? demTu(tt.chu) : 0;
    // Đợt 21: đang làm đề và phần chưa có điểm thì tự chấm được; bài mẫu chỉ hiện từ lúc tự chấm
    const [moTuCham, setMoTuCham] = useState(false);
    const choTuCham = thamDe !== null && ghi === null;
    const dangTuCham = choTuCham && moTuCham;
    const mauHien = !choTuCham || dangTuCham ? (de.sample ?? null) : null;
    const mayCham = chepDuoc && coAi;
    const ghiNghe = (
        <GhiNgheLai
            toiDaGiay={maxS + 30}
            mau={mauHien ? { chu: mauHien } : null}
        />
    );

    return (
        <Sheet>
            <DaiDeLuyen d={thamDe} ghi={ghi} />
            <CanhBai
                ten="lt-noi"
                rong
                dau={
                    thamDe === null && (
                        <Link to="/noi" aria-label={t('baiNoi.veDanhSach')} className={NUT_TREN_CANH}>
                            <ChevronLeft size={24} aria-hidden="true" />
                        </Link>
                    )
                }
            >
                <h1 lang="de" className="text-headline font-bold break-words">
                    {de.title}
                </h1>
                <p className="mt-1 text-label text-on-box/80 tabular-nums">
                    {[
                        de.level,
                        t("baiNoi.noiDai"),
                        chuThoiLuong(de.min_seconds ?? 0, maxS),
                        soLan > 0
                            ? t("baiNoi.soLuotNoi", { n: so(soLan) })
                            : null,
                    ]
                        .filter(Boolean)
                        .join(" · ")}
                </p>
            </CanhBai>

            <section
                aria-labelledby={`${id}-de`}
                className={`border-t border-line ${LE} py-5`}
            >
                <h2 id={`${id}-de`} className={TIEU_DE_2}>
                    {t("baiNoi.de")}
                </h2>
                <p lang="de" className="mt-2 max-w-prose whitespace-pre-line">
                    {de.prompt}
                </p>
                {de.points.length > 0 && (
                    <ul lang="de" className="mt-3 list-disc space-y-1 pl-6">
                        {de.points.map((y) => (
                            <li key={y}>{y}</li>
                        ))}
                    </ul>
                )}
                <p className="mt-3 text-label text-ink-2">
                    {t("baiNoi.goiYDai", {
                        tg: chuThoiLuong(de.min_seconds ?? 0, maxS),
                        n: minW,
                    })}
                </p>
                {(de.criteria ?? []).length > 0 && (
                    <details className="mt-3">
                        <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">
                            {t("baiViet.tieuChi")}
                        </summary>
                        <ul className="mt-1 space-y-2">
                            {(de.criteria ?? []).map((c) => (
                                <li key={c.code}>
                                    <span className="font-semibold">
                                        {c.name}
                                    </span>{" "}
                                    <span className="text-ink-2 tabular-nums">
                                        ({t("baiViet.toiDa", { n: c.max })})
                                    </span>
                                    {c.desc && (
                                        <span className="block text-ink-2">
                                            {c.desc}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </details>
                )}
                {de.sample && !choTuCham && (
                    <details className="mt-1">
                        <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">
                            {t("baiNoi.baiMauDai")}
                        </summary>
                        <p
                            lang="de"
                            className="mt-1 max-w-prose whitespace-pre-line"
                        >
                            {de.sample}
                        </p>
                    </details>
                )}
                {de.set && thamDe === null && (
                    <p className="mt-2">
                        <Link
                            to={`/noi/bo-de/${de.set.code}`}
                            className="font-semibold underline underline-offset-2"
                        >
                            {t("baiNoi.xemBoDe", { x: de.set.title })}
                        </Link>
                    </p>
                )}
            </section>

            <section
                aria-labelledby={`${id}-noi`}
                className={`border-t border-line ${LE} py-5`}
            >
                <h2 id={`${id}-noi`} className={TIEU_DE_2}>
                    {t("baiNoi.phanNoi")}
                </h2>
                {!mayCham || dangTuCham ? (
                    <>
                        <p className="mt-2 max-w-prose text-ink-2">
                            {t(
                                thamDe !== null
                                    ? "deLuyen.noiTuCham"
                                    : !chepDuoc
                                      ? "baiNoi.khongChep"
                                    : "baiNoi.khongAiDai",
                            )}
                        </p>
                        {coMicro() ? (
                            <div className="mt-3">{ghiNghe}</div>
                        ) : (
                            <DongHoTay />
                        )}
                        {!coAi && !dangTuCham && <CongAi>{null}</CongAi>}
                    </>
                ) : (
                    <>
                        <p className="mt-1 text-label text-ink-2">
                            {t("baiNoi.chepRieng")}
                        </p>
                        {tt.o === "nghe" ? (
                            <div className="mt-3">
                                <div className="flex flex-wrap items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => phien.current?.dung()}
                                        className={NUT_PHU_AI}
                                    >
                                        <Square
                                            size={18}
                                            aria-hidden="true"
                                            fill="currentColor"
                                        />
                                        {t("phatAm.dung")}
                                    </button>
                                    <span
                                        role="status"
                                        className="text-label text-ink-2 tabular-nums"
                                    >
                                        {t("baiNoi.dangChep", {
                                            tg: dongHo(tt.giay),
                                            n: demTu(tt.chu),
                                        })}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            tt.o !== "xong" && (
                                <button
                                    type="button"
                                    onClick={() => void batDau()}
                                    disabled={dangHoi}
                                    className={`mt-3 ${NUT_PHU_AI}`}
                                >
                                    <Mic size={18} aria-hidden="true" />
                                    {luot
                                        ? t("baiNoi.noiLai")
                                        : t("baiNoi.batDau")}
                                </button>
                            )
                        )}
                        {tt.o === "loi" && (
                            <p role="alert" className="mt-2 font-semibold">
                                {tt.chu}
                            </p>
                        )}
                        {tt.o === "xong" && (
                            <div className="mt-3">
                                <p className="font-semibold">
                                    {t("baiNoi.banChep")}
                                </p>
                                <p
                                    lang="de"
                                    className="mt-1 max-w-prose rounded-md bg-sunken px-3 py-2 whitespace-pre-line"
                                >
                                    {tt.chu}
                                </p>
                                <p className="mt-1 text-label text-ink-2 tabular-nums">
                                    {t("baiNoi.soTuGiay", {
                                        n: soTu,
                                        tg: dongHo(tt.giay),
                                    })}
                                </p>
                                {soTu < minW && (
                                    <p className="mt-1 text-label text-danger-ink">
                                        {t("baiNoi.chuaDuTu", { n: minW })}
                                    </p>
                                )}
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => void nop()}
                                        disabled={dangHoi || soTu < minW}
                                        className={NUT_AI}
                                    >
                                        {t("baiNoi.nopDai")}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setTt({ o: "san" })}
                                        disabled={dangHoi}
                                        className={NUT_VIEN}
                                    >
                                        {t("baiNoi.noiLai")}
                                    </button>
                                </div>
                                <TrangThaiHoi
                                    dangHoi={dangHoi}
                                    loi={loi}
                                    onThuLai={() => void thuLai()}
                                />
                            </div>
                        )}
                        {/* Chép và ghi không chạy cùng lúc được (hai nơi cùng giành micro): ghi để ở riêng */}
                        {coMicro() && tt.o !== "nghe" && (
                            <details className="mt-4">
                                <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">
                                    {t("ghiNghe.chiGhi")}
                                </summary>
                                <div className="mt-2">{ghiNghe}</div>
                            </details>
                        )}
                    </>
                )}
                {dangTuCham ? (
                    <TuChamPhan
                        de={thamDe}
                        cacY={de.points}
                        mau={de.sample ?? null}
                        noi
                        onXong={setGhi}
                    />
                ) : (
                    choTuCham &&
                    tt.o !== "nghe" && (
                        <NutTuCham
                            chinh={!mayCham}
                            noi
                            disabled={dangHoi}
                            onClick={() => setMoTuCham(true)}
                        />
                    )
                )}
            </section>

            {luot && (
                <section
                    aria-labelledby={`${id}-kq`}
                    className={`border-t border-line ${LE} py-5`}
                >
                    <h2
                        id={`${id}-kq`}
                        ref={tieuDeKq}
                        tabIndex={-1}
                        className={`${TIEU_DE_2} outline-none`}
                    >
                        {t("baiNoi.ketQuaLan", { n: luot.attempt })}
                    </h2>
                    <KetQuaDai luot={luot} />
                </section>
            )}
        </Sheet>
    );
}

function DongHoTay() {
    const [giay, setGiay] = useState<number | null>(null);
    const [chay, setChay] = useState(false);
    useEffect(() => {
        if (!chay) return;
        const h = setInterval(() => setGiay((g) => (g ?? 0) + 1), 1000);
        return () => clearInterval(h);
    }, [chay]);
    const bam = () => {
        if (!chay) setGiay(0);
        setChay(!chay);
    };
    return (
        <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" onClick={bam} className={NUT_VIEN}>
                {chay ? t("baiNoi.dungDongHo") : t("baiNoi.batDongHo")}
            </button>
            {giay !== null && (
                <span role="timer" className="tabular-nums">
                    {dongHo(giay)}
                </span>
            )}
        </div>
    );
}

function KetQuaDai({ luot }: { luot: LuotNoi }) {
    return (
        <div className="mt-2 space-y-6">
            <div>
                <p className="text-title font-bold tabular-nums">
                    {t("baiNoi.tong", { x: so(luot.scores.overall) })}
                </p>
                <p className="mt-1 text-label text-ink-2">
                    {t("baiNoi.uocLuongDai")}
                </p>
                {luot.cut && (
                    <p className="mt-1 text-label">{t("baiNoi.daCat")}</p>
                )}
            </div>
            <BangDiemL
                nhan={t("baiNoi.bangDiem")}
                cot={[
                    t("baiViet.cotTieuChi"),
                    t("baiNoi.cotDiem"),
                    t("baiNoi.cotNhanXet"),
                ]}
                dong={(luot.criteria ?? []).map((c) => ({
                    ma: c.code,
                    ten: c.name,
                    diem: `${so(c.score)}/${so(c.max)}`,
                    nhanXet: c.comment,
                }))}
            />
            {luot.summary && (
                <div>
                    <h3 className="font-bold">{t("baiViet.nhanXet")}</h3>
                    <p className="mt-1 max-w-prose">{luot.summary}</p>
                </div>
            )}
            <div>
                <h3 className="font-bold">{t("baiViet.cacLoi")}</h3>
                <div className="mt-1">
                    {luot.errors.length > 0 ? (
                        <DsLoi ds={luot.errors} />
                    ) : (
                        <p>{t("baiViet.khongLoi")}</p>
                    )}
                </div>
            </div>
            {luot.corrected && (
                <div>
                    <h3 className="font-bold">{t("baiViet.daSua")}</h3>
                    <p
                        lang="de"
                        className="mt-1 max-w-prose whitespace-pre-line"
                    >
                        {luot.corrected}
                    </p>
                </div>
            )}
            {luot.tips.length > 0 && (
                <div>
                    <h3 className="font-bold">{t("baiViet.goiY")}</h3>
                    <ul className="mt-1 list-disc space-y-1 pl-6">
                        {luot.tips.map((g) => (
                            <li key={g}>{g}</li>
                        ))}
                    </ul>
                </div>
            )}
            <details>
                <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">
                    {t("baiNoi.banChep")}
                </summary>
                <p lang="de" className="mt-1 max-w-prose whitespace-pre-line">
                    {luot.transcript}
                </p>
            </details>
        </div>
    );
}
