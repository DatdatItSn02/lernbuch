import { DocLoiThoai } from "../../../components/nghe/DocLoiThoai";
import { VanBanMd } from "../../../components/VanBanMd";
import {
    CAU_MOT_LUOT,
    duongLamBo,
    type KhoiKhoaHoc,
} from "../../../lib/khoaHoc";
import { so, t } from "../../../i18n";
import { NutLink } from "../../luyenTap/chung";

/** Bước nội dung chung: bước mở đầu, ngữ pháp (một trang mỗi lần), bài đọc, lời thoại, bài tập (thẻ giới thiệu). */
export function BuocNoiDung({
    khoi,
    intro,
    trang,
    xong,
    ve,
}: {
    khoi?: KhoiKhoaHoc;
    intro: string | null;
    trang: { ds: string[]; i: number } | null;
    xong: boolean;
    ve: string;
}) {
    if (!khoi) return intro ? <VanBanMd chu={intro} lang="de" /> : null;
    const body = trang ? trang.ds[trang.i] : khoi.body;
    return (
        <div className="space-y-4">
            {khoi.clip && (
                <div className="space-y-2">
                    {khoi.clip.audio_url ? (
                        <audio
                            controls
                            preload="none"
                            src={khoi.clip.audio_url}
                            aria-label={t("khoaHoc.ngheKhoi")}
                            className="w-full"
                        />
                    ) : (
                        <DocLoiThoai lines={khoi.clip.lines ?? []} />
                    )}
                    <NutLink to={`/nghe/${khoi.clip.id}`}>
                        {t("khoaHoc.chepChinhTa")}
                    </NutLink>
                </div>
            )}
            {trang && trang.ds.length > 1 && (
                <p className="text-label font-semibold text-ink-2">
                    {t("hocBai.trang", {
                        x: so(trang.i + 1),
                        n: so(trang.ds.length),
                    })}
                </p>
            )}
            {body &&
                (khoi.hidden ? (
                    <details>
                        <summary className="min-h-11 cursor-pointer py-2 font-semibold">
                            {t("khoaHoc.loiThoai")}
                        </summary>
                        <VanBanMd chu={body} lang="de" className="mt-2" />
                    </details>
                ) : (
                    <VanBanMd chu={body} lang="de" />
                ))}
            {khoi.set && (
                <div className="rounded-lg border border-line bg-sheet p-4">
                    <p lang="de" className="font-bold">
                        {khoi.title_de}
                    </p>
                    <p className="text-ink-2">
                        {t("hocBai.soCau", { n: so(khoi.set.items) })} ·{" "}
                        {xong ? t("hocBai.daLam") : t("hocBai.chuaLam")}
                    </p>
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
            )}
            {(khoi.lesson || khoi.topic) && (
                <div className="flex flex-wrap gap-2">
                    {khoi.lesson && (
                        <NutLink
                            to={`/ngu-phap/${encodeURIComponent(khoi.lesson.slug)}`}
                        >
                            {t("khoaHoc.moBaiNguPhap")}
                        </NutLink>
                    )}
                    {khoi.topic && (
                        <NutLink
                            to={`/chu-de/${encodeURIComponent(khoi.topic.slug)}`}
                        >
                            {t("khoaHoc.hocTuCuaBai")}
                        </NutLink>
                    )}
                </div>
            )}
        </div>
    );
}
