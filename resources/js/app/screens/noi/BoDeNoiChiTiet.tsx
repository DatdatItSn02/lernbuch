import { useId, useState } from "react";
import { Link, useParams } from "react-router";
import { KhungLam, PhanGap } from "../../components/KhungLam";
import { GhiNgheLai } from "../../components/noi/GhiNgheLai";
import { Sheet } from "../../components/Shell";
import { DangTai, LoiTai } from "../../components/TaiNoiDung";
import { bia } from "../../lib/bia";
import { coMicro } from "../../lib/ghiAm";
import { apiNoi, chuBaiMau, type BangThiNoi, type BoDeChiTiet, type KetQuaTuCham, type PhanBoDe, type TongTuCham } from "../../lib/noi";
import { tiengDich } from "../../lib/soanMd";
import { useApi } from "../../lib/useApi";
import { useTitle } from "../../lib/useTitle";
import { so, t, type Khoa } from "../../i18n";
import { KhongThay } from "../KhongThay";
import { KhoiNoi } from "./KhoiNoi";
import { TuChamNhom } from "./TuChamNoi";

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
    return <Bo b={duLieu.data} />;
}

function Bo({ b }: { b: BoDeChiTiet }) {
    // Đức–Anh đợt 8: tổng tự chấm cập nhật sau mỗi lần lưu một nhóm
    const [tong, setTong] = useState<TongTuCham | undefined>(b.self);
    const [nay, setNay] = useState(0);
    const daLuu = (kq: KetQuaTuCham) => setTong(kq.self);
    const gio = [
        b.time.prep ? t("boDeNoi.chuanBi", { n: b.time.prep }) : null,
        b.time.exam ? t("boDeNoi.thi", { n: b.time.exam }) : null,
        b.time.mode && HINH_THUC[b.time.mode]
            ? t(HINH_THUC[b.time.mode])
            : null,
    ].filter(Boolean);

    return (
        <KhungLam
            anh={bia("lt-noi")}
            ve={{ to: "/noi/bo-de", nhan: t("boDeNoi.tieuDe") }}
            ten={b.title}
            nhan={[b.level, b.certificate, ...gio]}
            de={
                <>
                    <p className="mt-2 text-label text-on-box-2">{t("boDeNoi.huongDan")}</p>
                    {/* 29/12: mỗi lúc một phần, chọn ở đây; trước kia cả ba phần nối thành một trang dài */}
                    <ul aria-label={t("boDeNoi.cacPhan")} className="mt-3.5 grid gap-1.5">
                        {b.parts.map((p, i) => (
                            <li key={p.part}>
                                <button
                                    type="button"
                                    aria-current={i === nay ? "true" : undefined}
                                    onClick={() => setNay(i)}
                                    className={`flex min-h-12 w-full items-center gap-3 rounded-md px-3 py-1.5 text-left leading-snug font-semibold transition-colors duration-200 ${i === nay ? "bg-on-box text-box" : "bg-on-box/12 hover:bg-on-box/18"}`}
                                >
                                    <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-[8px] text-label font-extrabold ${i === nay ? "bg-nhan text-on-nhan" : "bg-on-box/12"}`}>
                                        {so(p.part)}
                                    </span>
                                    <span lang="de" className="min-w-0 break-words">
                                        {p.title}
                                    </span>
                                </button>
                            </li>
                        ))}
                    </ul>
                    {b.tasks.length > 0 && (
                        <PhanGap ten={t("boDeNoi.deDai")}>
                            <ul>
                                {b.tasks.map((d) => (
                                    <li key={d.id}>
                                        <Link to={`/noi/${d.id}`} lang="de" className="inline-flex min-h-11 items-center font-semibold text-on-box underline underline-offset-2">
                                            {d.title}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </PhanGap>
                    )}
                </>
            }
        >
            {b.parts.map((p, i) => (
                <div key={p.part} hidden={i !== nay}>
                    <Phan ma={b.code} p={p} nhom={b.rubric?.groups.find((n) => n.part === p.part)?.criteria} daLuu={daLuu} />
                </div>
            ))}
            {b.rubric && tong && <KetQuaTuChamBo ma={b.code} bang={b.rubric} tong={tong} daLuu={daLuu} />}
        </KhungLam>
    );
}

function Phan({
    ma,
    p,
    nhom,
    daLuu,
}: {
    ma: string;
    p: PhanBoDe;
    nhom?: BangThiNoi["groups"][number]["criteria"];
    daLuu: (kq: KetQuaTuCham) => void;
}) {
    const id = useId();
    const [xong, setXong] = useState(p.done);
    const [daGhi, setDaGhi] = useState(false);
    // Máy không ghi được thì không bắt nói trước
    const [moMau, setMoMau] = useState(() => !coMicro());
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
            className={`${LE} py-5`}
        >
            <h2 id={`${id}-p`} className="text-title font-bold">
                {t("boDeNoi.teil", { n: so(p.part) })} ·{" "}
                <span lang="de">{p.title}</span>
            </h2>
            {/* Màn rất rộng: đề và thẻ gợi ý bên trái, ghi âm bên phải */}
            <div className="xl:grid xl:grid-cols-2 xl:gap-8">
                <div className="min-w-0">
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
                </div>
                <div className="min-w-0 xl:-mt-3">
                    <BuocNoi
                        nay={!daGhi ? 0 : 1}
                        tuCham={!!nhom && nhom.length > 0}
                    />
                    <div className="mt-3">
                        <GhiNgheLai
                            toiDaGiay={Math.min(300, Math.max(60, (p.target_minutes ?? 2) * 60))}
                            mau={moMau && chuBaiMau(p.sample) ? { chu: chuBaiMau(p.sample) } : null}
                            onGhiXong={() => {
                                setDaGhi(true);
                                setMoMau(true);
                            }}
                        />
                    </div>
                    {/* Bài mẫu chỉ mở sau khi đã nói một lần, hoặc tự chọn bỏ qua */}
                    {p.sample.length > 0 &&
                        (moMau ? (
                            <details className="mt-4">
                                <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">
                                    {t("boDeNoi.xemMau")}
                                </summary>
                                <div className="mt-2">
                                    <KhoiNoi ds={p.sample} />
                                </div>
                            </details>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setMoMau(true)}
                                className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
                            >
                                {t("ghiNghe.boQua")}
                            </button>
                        ))}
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
                    {nhom && nhom.length > 0 && (
                        <details className="mt-3">
                            <summary className="lb-gap inline-flex min-h-11 cursor-pointer items-center font-semibold">
                                {t("boDeNoi.tuChamPhan")}
                            </summary>
                            <div className="mt-2">
                                <TuChamNhom
                                    ma={ma}
                                    part={p.part}
                                    criteria={nhom}
                                    rating={p.rating}
                                    score={p.self_score}
                                    daLuu={(kq) => {
                                        // máy chủ đã đánh dấu phần này là đã luyện
                                        setXong(true);
                                        daLuu(kq);
                                    }}
                                />
                            </div>
                        </details>
                    )}
                </div>
            </div>
        </section>
    );
}

/** Ba bước của một phần: nói, nghe lại, tự chấm (phần không có bảng điểm thì chỉ hai bước). */
function BuocNoi({ nay, tuCham }: { nay: number; tuCham: boolean }) {
    const ds = [t("ghiNghe.buocNoi"), t("ghiNghe.buocNghe")];
    if (tuCham) ds.push(t("ghiNghe.buocCham"));
    return (
        <ol
            aria-label={t("ghiNghe.buoc")}
            className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-label font-semibold"
        >
            {ds.map((x, i) => (
                <li
                    key={x}
                    aria-current={i === nay ? "step" : undefined}
                    className={`flex items-center gap-2 ${i === nay ? "" : "text-ink-2"}`}
                >
                    <span
                        aria-hidden="true"
                        className={`grid size-6 place-items-center rounded-[6px] tabular-nums ${i === nay ? "bg-nhan text-on-nhan" : "bg-sunken"}`}
                    >
                        {i + 1}
                    </span>
                    {x}
                </li>
            ))}
        </ol>
    );
}

function KetQuaTuChamBo({
    ma,
    bang,
    tong,
    daLuu,
}: {
    ma: string;
    bang: BangThiNoi;
    tong: TongTuCham;
    daLuu: (kq: KetQuaTuCham) => void;
}) {
    const id = useId();
    const caBai = bang.groups.find((n) => n.part === null)?.criteria;
    return (
        <section aria-labelledby={`${id}-kq`} className={`border-t border-line ${LE} py-5`}>
            <h2 id={`${id}-kq`} className="text-title font-bold">
                {t("boDeNoi.ketQuaTuCham")}
            </h2>
            {bang.guide && (
                <p lang={tiengDich(bang.guide)} className="mt-2 max-w-prose text-ink-2">
                    {bang.guide}
                </p>
            )}
            {caBai && caBai.length > 0 && (
                <div className="mt-4">
                    <h3 className="font-bold">{t("boDeNoi.caBai")}</h3>
                    <div className="mt-2">
                        <TuChamNhom ma={ma} part={0} criteria={caBai} rating={tong.all?.rating} score={tong.all?.score} daLuu={daLuu} />
                    </div>
                </div>
            )}
            <p className="mt-4 tabular-nums">{t("boDeNoi.daChamNhom", { n: so(tong.rated), m: so(tong.groups) })}</p>
            <p className="mt-1 text-title font-bold tabular-nums">
                {tong.complete
                    ? t("boDeNoi.tongTuCham", { x: so(tong.raw), m: so(tong.raw_max), y: so(tong.scaled), n: so(tong.scaled_max) })
                    : t("boDeNoi.chuaDuNhom")}
            </p>
            <p className="mt-1 text-label text-ink-2">{t("deLuyen.luyenTapThoi")}</p>
            {bang.pass_rule && (
                <p lang={tiengDich(bang.pass_rule)} className="mt-2 max-w-prose text-label text-ink-2">
                    {bang.pass_rule}
                </p>
            )}
        </section>
    );
}
