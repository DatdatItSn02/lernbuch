import { useId, useState } from "react";
import { AudioButton } from "../../../components/AudioButton";
import { DocLoiThoai } from "../../../components/nghe/DocLoiThoai";
import { ChuMd, VanBanMd } from "../../../components/VanBanMd";
import { chuDoc, type LuotLoi } from "../../../lib/hocBai";
import type { KhoiKhoaHoc } from "../../../lib/khoaHoc";
import { t } from "../../../i18n";
import { NutLink } from "../../luyenTap/chung";

/** Bước hội thoại: mỗi lượt lời một bong bóng (người nói thứ hai bên phải), nghe cả bài, bật tắt bản dịch. */
export function BuocHoiThoai({
    hoi,
    clip,
}: {
    hoi: { canh: string; luot: LuotLoi[]; sau: string };
    clip?: KhoiKhoaHoc["clip"];
}) {
    const [dich, datDich] = useState(true);
    const idDich = useId();
    const nguoi: string[] = [];
    for (const l of hoi.luot) if (!nguoi.includes(l.ai)) nguoi.push(l.ai);
    const coDich = hoi.luot.some((l) => l.dich !== "");

    return (
        <div>
            {hoi.canh && (
                <p lang="de" className="text-ink-2 italic">
                    <ChuMd chu={hoi.canh} />
                </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                {clip?.audio_url ? (
                    <audio
                        controls
                        preload="none"
                        src={clip.audio_url}
                        aria-label={t("hocBai.ngheCa")}
                        className="w-full"
                    />
                ) : (
                    <DocLoiThoai
                        lines={
                            clip?.lines ??
                            hoi.luot.map((l) => ({
                                speaker: l.ai,
                                text: chuDoc(l.de),
                            }))
                        }
                        label={t("hocBai.ngheCa")}
                    />
                )}
                {coDich && (
                    <label
                        htmlFor={idDich}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-semibold"
                    >
                        <input
                            id={idDich}
                            type="checkbox"
                            checked={dich}
                            onChange={(e) => datDich(e.target.checked)}
                            className="size-5 accent-tim"
                        />
                        {t("hocBai.hienDich")}
                    </label>
                )}
            </div>
            <ol className="mt-4 space-y-3">
                {hoi.luot.map((l, i) => {
                    const phai = nguoi.indexOf(l.ai) === 1;
                    return (
                        <li
                            key={i}
                            className={`flex items-end gap-2 ${phai ? "flex-row-reverse" : ""}`}
                        >
                            <span
                                aria-hidden="true"
                                className="flex size-9 shrink-0 items-center justify-center rounded-pill border border-line bg-sunken text-label font-bold"
                            >
                                {l.ai.slice(0, 1).toUpperCase()}
                            </span>
                            <div
                                className={`max-w-[85%] min-w-0 rounded-lg border border-line p-3 ${phai ? "bg-tim-tint" : "bg-sheet"}`}
                            >
                                <p className="text-label font-bold">{l.ai}</p>
                                <div className="flex items-start gap-1">
                                    <p
                                        lang="de"
                                        className="min-w-0 flex-1 break-words"
                                    >
                                        <ChuMd chu={l.de} />
                                    </p>
                                    <AudioButton text={chuDoc(l.de)} iconOnly />
                                </div>
                                {dich && l.dich && (
                                    <p
                                        lang="en"
                                        className="mt-1 text-ink-2 italic"
                                    >
                                        <ChuMd chu={l.dich} />
                                    </p>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ol>
            {clip && (
                <NutLink to={`/nghe/${clip.id}`} className="mt-4">
                    {t("khoaHoc.chepChinhTa")}
                </NutLink>
            )}
            {hoi.sau && <VanBanMd chu={hoi.sau} lang="de" className="mt-4" />}
        </div>
    );
}
