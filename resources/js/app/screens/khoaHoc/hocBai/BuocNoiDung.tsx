import { Check } from "lucide-react";
import { AnhBia } from "../../../components/AnhBia";
import { DocLoiThoai } from "../../../components/nghe/DocLoiThoai";
import { NgheFile } from "../../../components/nghe/NgheFile";
import { VanBanMd } from "../../../components/VanBanMd";
import { bia } from "../../../lib/bia";
import {
    CAU_MOT_LUOT,
    duongLamBo,
    type KetQuaBo,
    type KhoiKhoaHoc,
} from "../../../lib/khoaHoc";
import { duongOnSai, trangThaiTuKiem } from "../../../lib/hocBai";
import { so, t } from "../../../i18n";
import { NutLink } from "../../luyenTap/chung";

const hoaDau = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** Bước nội dung chung: bước mở đầu, ngữ pháp (một trang mỗi lần), bài đọc, lời thoại, bài tập (thẻ giới thiệu). */
export function BuocNoiDung({
    khoi,
    intro,
    trang,
    xong,
    ve,
    kq,
}: {
    khoi?: KhoiKhoaHoc;
    intro: string | null;
    trang: { ds: string[]; i: number } | null;
    xong: boolean;
    ve: string;
    kq?: KetQuaBo;
}) {
    if (!khoi) return intro ? <VanBanMd chu={intro} lang="de" /> : null;
    const body = trang ? trang.ds[trang.i] : khoi.body;
    return (
        <div className="space-y-4">
            {khoi.clip && (
                <div className="space-y-2">
                    {khoi.clip.audio_url ? (
                        <NgheFile
                            src={khoi.clip.audio_url}
                            nhan={t("khoaHoc.ngheKhoi")}
                        />
                    ) : (
                        <DocLoiThoai lines={khoi.clip.lines ?? []} />
                    )}
                    <NutLink to={`/nghe/${khoi.clip.id}`} ve={ve}>
                        {t("khoaHoc.chepChinhTa")}
                    </NutLink>
                </div>
            )}
            {body &&
                (khoi.hidden ? (
                    <details>
                        <summary className="min-h-11 cursor-pointer py-2 font-semibold">
                            {t("khoaHoc.loiThoai")}
                        </summary>
                        <VanBanMd chu={body} lang="de" className="mt-2" />
                    </details>
                ) : khoi.kind === "grammar" ? (
                    // Tên điểm ngữ pháp đã là tiêu đề của màn (HocBai)
                    <VanBanMd chu={body} nguPhap boDiem cap={2} />
                ) : (
                    <VanBanMd chu={body} lang="de" />
                ))}
            {khoi.set && (
                // Đợt 27i: ảnh và một con số lớn thay cho khung chữ nhỏ
                <div className="overflow-hidden rounded-lg border border-line bg-sheet shadow-sheet">
                    <AnhBia b={bia("lt-bai-tap")} chu={null} className="aspect-[16/7] w-full" />
                    <div className="p-4">
                        <p className="font-display text-headline leading-tight font-bold tabular-nums">
                            {kq && kq.answered > 0
                                ? t("hocBai.dung", { x: so(kq.correct), n: so(kq.scored) })
                                : t("hocBai.soCau", { n: so(khoi.set.items) })}
                        </p>
                        {kq && kq.answered > 0 && kq.answered < kq.items && (
                            <p className="mt-1 text-ink-2">{hoaDau(t("hocBai.daLamMotPhan", { a: so(kq.answered), m: so(kq.items) }))}</p>
                        )}
                        {xong && (
                            <p className="mt-1 flex items-center gap-1.5 font-semibold text-success-ink">
                                <Check size={18} strokeWidth={2.75} aria-hidden="true" />
                                {t("hocBai.daLam")}
                            </p>
                        )}
                        {/* Lộ trình học đợt 3: bài tự kiểm có điểm đạt; nhãn bằng chữ, không chỉ màu */}
                        {kq?.need !== undefined &&
                            (trangThaiTuKiem(kq) === "chua-lam" ? (
                                <p className="mt-1">
                                    {t("hocBai.canDat", {
                                        need: so(kq.need),
                                        n: so(kq.scored),
                                    })}
                                </p>
                            ) : (
                                <p className="mt-1 font-bold">
                                    {kq.passed
                                        ? t("hocBai.dat")
                                        : t("hocBai.chuaDat", { need: so(kq.need) })}
                                </p>
                            ))}
                        {kq && kq.wrong > 0 && (
                            <NutLink to={duongOnSai([kq.slug], ve)} className="mt-3">
                                {t("hocBai.onSai", { k: so(kq.wrong) })}
                            </NutLink>
                        )}
                        {khoi.set.items > CAU_MOT_LUOT && (
                            <NutLink
                                to={duongLamBo(
                                    khoi.set.slug,
                                    khoi.set.items,
                                    ve,
                                    CAU_MOT_LUOT,
                                )}
                                className="mt-3"
                            >
                                {t("khoaHoc.cauTu", {
                                    a: so(CAU_MOT_LUOT + 1),
                                    b: so(khoi.set.items),
                                })}
                            </NutLink>
                        )}
                    </div>
                </div>
            )}
            {(khoi.lesson || khoi.topic) && (
                <div className="flex flex-wrap gap-2">
                    {khoi.lesson && (
                        <NutLink
                            to={`/ngu-phap/${encodeURIComponent(khoi.lesson.slug)}`}
                            ve={ve}
                        >
                            {t("khoaHoc.moBaiNguPhap")}
                        </NutLink>
                    )}
                    {khoi.topic && (
                        <NutLink
                            to={`/chu-de/${encodeURIComponent(khoi.topic.slug)}`}
                            ve={ve}
                        >
                            {t("khoaHoc.hocTuCuaBai")}
                        </NutLink>
                    )}
                </div>
            )}
        </div>
    );
}
