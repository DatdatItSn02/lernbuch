import { Check, RotateCcw } from "lucide-react";
import { BiaLon } from "../../../components/chuDe/BiaLon";
import { DocLoiThoai } from "../../../components/nghe/DocLoiThoai";
import { NgheVanBan } from "../../../components/nghe/NgheCaBai";
import { NgheFile } from "../../../components/nghe/NgheFile";
import { OSo } from "../../../components/nguPhap/TieuDeSo";
import { ChuMd, VanBanMd } from "../../../components/VanBanMd";
import { bia } from "../../../lib/bia";
import { CAU_MOT_LUOT, duongLamBo, type KetQuaBo, type KhoiKhoaHoc } from "../../../lib/khoaHoc";
import { coBangCap, duongOnSai, tachTongQuan, trangThaiTuKiem, uocCao, type TrangHoc } from "../../../lib/hocBai";
import { soanMd, tiengCua } from "../../../lib/soanMd";
import { cauCuaVanBan } from "../../../lib/vanBanDoc";
import { so, t } from "../../../i18n";
import { NutLink } from "../../luyenTap/chung";
import { BuocMucTieu, BuocTongQuan } from "./BuocMoDau";

const hoaDau = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
/** Cao hơn chừng này (px, cột 540) thì trên máy tính chữ chảy thành hai cột. */
const HAI_COT = 520;
/** Các khối của bài không bị cắt đôi giữa hai cột. */
const LOP_HAI_COT = "lg:columns-2 lg:gap-x-10 lg:[&>*]:break-inside-avoid";
/**
 * Chữ chảy hai cột chỉ khi có nhiều đoạn chữ và không có bảng: bảng rộng chen giữa thì chữ trên, dưới bảng dồn thành cục nửa màn, nửa kia
 * trống (người dùng 30/12 14:29). Còn lại thì chữ trải hết bề ngang khung.
 */
const haiCot = (body: string) => {
    const k = soanMd(body);
    return uocCao(body) > HAI_COT && k.length > 3 && !k.some((x) => x.kieu === "bang");
};
const TO = "rounded-lg lg:border lg:border-line lg:bg-sheet lg:p-6 lg:shadow-sheet";

/**
 * Bước nội dung chung. Làm lại 29/12 (người dùng: "không gian dư quá nhiều", "bài học nhiều chữ"): trên máy tính, hai điểm ngắn đứng cạnh nhau,
 * điểm dài chảy thành hai cột; điện thoại mỗi lúc một điểm.
 */
export function BuocNoiDung({
    kieu,
    khoi,
    intro,
    trang,
    xong,
    ve,
    kq,
}: {
    /** Loại của phần (lesson, pronunciation, culture, overview…). */
    kieu: string;
    khoi?: KhoiKhoaHoc;
    intro: string | null;
    /** Các điểm đang hiện (một, hay hai trên máy tính). */
    trang: TrangHoc[] | null;
    xong: boolean;
    ve: string;
    kq?: KetQuaBo;
}) {
    const tq = !khoi && kieu === "overview" && intro ? tachTongQuan(intro) : null;
    if (tq) return <BuocTongQuan tq={tq} />;
    if (trang && trang.length > 0) return <CacDiem kieu={khoi?.kind ?? kieu} ds={trang} />;
    if (!khoi) return null;
    const cauNghe = khoi.kind === "text" && khoi.body && !khoi.set && !khoi.clip ? cauCuaVanBan(khoi.body) : [];
    return (
        <div className="space-y-4">
            {cauNghe.length > 0 && <NgheVanBan cau={cauNghe} nhan={t("nghe.ngheDoan")} />}
            {khoi.clip &&
                (khoi.clip.audio_url ? <NgheFile src={khoi.clip.audio_url} nhan={t("khoaHoc.ngheKhoi")} /> : <DocLoiThoai lines={khoi.clip.lines ?? []} />)}
            {khoi.body &&
                (khoi.hidden ? (
                    <details>
                        <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("khoaHoc.loiThoai")}</summary>
                        <VanBanMd chu={khoi.body} lang="de" className="mt-2" />
                    </details>
                ) : khoi.kind === "goals" ? (
                    <BuocMucTieu body={khoi.body} />
                ) : (
                    !khoi.set && (
                        <div className={khoi.kind === "goals" ? "" : TO}>
                            <VanBanMd chu={khoi.body} lang="de" className={haiCot(khoi.body) ? LOP_HAI_COT : undefined} />
                        </div>
                    )
                ))}
            {khoi.set && <KetQuaBoBai khoi={khoi} xong={xong} ve={ve} kq={kq} />}
        </div>
    );
}

function CacDiem({ kieu, ds }: { kieu: string; ds: TrangHoc[] }) {
    const nguPhap = kieu === "grammar";
    const am = kieu === "pronunciation";
    const doi = ds.length > 1;
    const p = ds[0];
    const than = (x: TrangHoc, lop = "") => (
        <VanBanMd chu={x.body} nguPhap={nguPhap} am={am} boDiem={nguPhap && x.ten !== null} cap={doi ? 3 : 2} lang={nguPhap ? undefined : tiengCua(x.body)} className={lop} />
    );
    if (doi) {
        return (
            <div className="grid gap-5 lg:grid-cols-2 lg:items-stretch">
                {ds.map((x, i) => (
                    <section key={i} className={TO}>
                        {x.ten && (
                            <h2 className="mb-3 flex items-start gap-3 text-title font-bold">
                                {x.so !== null && <OSo so={x.so} className="size-8.5 rounded-sm bg-tim text-title text-on-tim" />}
                                <span lang={tiengCua(x.ten)} className="min-w-0 pt-[3px]">
                                    <ChuMd chu={x.ten} />
                                </span>
                            </h2>
                        )}
                        {than(x)}
                    </section>
                ))}
            </div>
        );
    }
    // Bảng chữ cái, bảng âm: các ô nghe trải hết bề ngang
    if ((am && /^\s*\|/m.test(p.body)) || (nguPhap && coBangCap(p.body))) return than(p);
    return <div className={TO}>{than(p, haiCot(p.body) ? LOP_HAI_COT : "")}</div>;
}

/** Bộ bài tập đã làm (hay bài tự kiểm có mức đạt): ảnh chương, số câu đúng thật lớn, ôn câu sai. Bộ chưa làm thì vào thẳng câu đầu. */
function KetQuaBoBai({ khoi, xong, ve, kq }: { khoi: KhoiKhoaHoc; xong: boolean; ve: string; kq?: KetQuaBo }) {
    if (!khoi.set) return null;
    const daLam = !!kq && kq.answered > 0;
    const phan = daLam && kq.scored > 0 ? kq.correct / kq.scored : 0;
    return (
        <div className="overflow-hidden rounded-lg border border-line bg-sheet shadow-sheet lg:mx-auto lg:grid lg:min-h-80 lg:max-w-[48rem] lg:grid-cols-2">
            <div className="relative h-40 lg:h-auto">
                <BiaLon b={bia("lt-bai-tap")} nhan="" sizes="(min-width: 64rem) 40rem, 100vw" uuTien />
            </div>
            <div className="flex flex-col justify-center p-5 lg:p-7">
                {daLam && kq.scored > 0 ? (
                    <p aria-label={t("hocBai.dung", { x: so(kq.correct), n: so(kq.scored) })} className="font-display leading-none font-extrabold tabular-nums">
                        <span className="text-display">{so(kq.correct)}</span>
                        <span className="text-headline text-ink-2">/{so(kq.scored)}</span>
                    </p>
                ) : (
                    <p className="font-display text-headline leading-tight font-bold tabular-nums">{t("hocBai.soCau", { n: so(khoi.set.items) })}</p>
                )}
                {daLam && kq.scored > 0 && (
                    <div aria-hidden="true" className="mt-4 h-2.5 overflow-hidden rounded-sm bg-line">
                        <span className={`block h-full rounded-sm ${phan >= 0.7 ? "bg-success-ink" : "bg-nhan-strong"}`} style={{ width: `${phan * 100}%` }} />
                    </div>
                )}
                {daLam && kq.answered < kq.items && <p className="mt-2 text-ink-2">{hoaDau(t("hocBai.daLamMotPhan", { a: so(kq.answered), m: so(kq.items) }))}</p>}
                {xong && (
                    <p className="mt-2 flex items-center gap-1.5 font-semibold text-success-ink">
                        <Check size={18} strokeWidth={2.75} aria-hidden="true" />
                        {t("hocBai.daLam")}
                    </p>
                )}
                {/* Lộ trình học đợt 3: bài tự kiểm có điểm đạt; nhãn bằng chữ, không chỉ màu */}
                {kq?.need !== undefined &&
                    (trangThaiTuKiem(kq) === "chua-lam" ? (
                        <p className="mt-1">{t("hocBai.canDat", { need: so(kq.need), n: so(kq.scored) })}</p>
                    ) : (
                        <p className="mt-1 font-bold">{kq.passed ? t("hocBai.dat") : t("hocBai.chuaDat", { need: so(kq.need) })}</p>
                    ))}
                {(!!kq?.wrong || khoi.set.items > CAU_MOT_LUOT) && (
                    <div className="mt-5 flex flex-wrap gap-2">
                        {kq && kq.wrong > 0 && (
                            <NutLink to={duongOnSai([kq.slug], ve)}>
                                <RotateCcw size={18} aria-hidden="true" />
                                {t("hocBai.onSai", { k: so(kq.wrong) })}
                            </NutLink>
                        )}
                        {khoi.set.items > CAU_MOT_LUOT && (
                            <NutLink to={duongLamBo(khoi.set.slug, khoi.set.items, ve, CAU_MOT_LUOT)}>
                                {t("khoaHoc.cauTu", { a: so(CAU_MOT_LUOT + 1), b: so(khoi.set.items) })}
                            </NutLink>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
