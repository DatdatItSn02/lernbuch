import { LoiBaiHat } from "../../../components/nghe/LoiBaiHat";
import { MayPhatDay } from "../../../components/nghe/MayPhatDay";
import { ChuMd, VanBanMd } from "../../../components/VanBanMd";
import { useGiongMay } from "../../../lib/docDong";
import { chuDoc, type LuotLoi } from "../../../lib/hocBai";
import type { KhoiKhoaHoc } from "../../../lib/khoaHoc";
import { t } from "../../../i18n";
import { NutLink } from "../../luyenTap/chung";

/**
 * Bước hội thoại (giao diện L đợt 18b): lời thoại kiểu lời bài hát trên nền tối, câu đang đọc sáng lên, bản dịch mở dưới câu đó.
 * Bài có file âm thanh thì nghe bằng trình phát của trình duyệt (chưa có mốc từng câu nên không tô câu).
 */
export function BuocHoiThoai({
    hoi,
    clip,
}: {
    hoi: { canh: string; luot: LuotLoi[]; sau: string };
    clip?: KhoiKhoaHoc["clip"];
}) {
    const may = useGiongMay(
        hoi.luot.map((l) => ({ speaker: l.ai, text: chuDoc(l.de) })),
    );
    const coFile = !!clip?.audio_url;
    const loi = may.trangThai === "loi";
    const nay = coFile || loi ? null : may.nay.i;

    return (
        <div>
            {hoi.canh && (
                <p lang="de" className="text-ink-2 italic">
                    <ChuMd chu={hoi.canh} />
                </p>
            )}
            <div className="-mx-5 mt-4 bg-box text-on-box sm:mx-0 sm:rounded-lg">
                <div className="px-5 py-4">
                    {coFile ? (
                        <audio
                            controls
                            preload="none"
                            src={clip?.audio_url ?? undefined}
                            aria-label={t("hocBai.ngheCa")}
                            className="mb-3 w-full"
                        />
                    ) : (
                        <p
                            role={loi ? "alert" : undefined}
                            className="mb-2 text-label text-on-box-2"
                        >
                            {t(loi ? "nghe.khongCoGiong" : "nghe.giongMay")}
                        </p>
                    )}
                    <LoiBaiHat
                        ds={hoi.luot.map((l, i) => ({
                            id: i,
                            ai: l.ai,
                            chu: chuDoc(l.de),
                            dich: l.dich.replace(/\*/g, ""),
                            hien: <ChuMd chu={l.de} />,
                        }))}
                        nay={nay}
                        kyTu={may.nay.kyTu}
                        dang={may.dangPhat}
                        khoa={coFile}
                        onBam={may.phatTu}
                    />
                </div>
                {!coFile && (
                    <MayPhatDay
                        so={may.so}
                        nay={may.nay.i}
                        phan={
                            may.nay.kyTu /
                            Math.max(1, may.cau[may.nay.i]?.text.length ?? 1)
                        }
                        dang={may.dangPhat}
                        cham={may.cham}
                        onChon={may.phatTu}
                        onPhatDung={may.phatDung}
                        onCham={may.doiCham}
                        day="5rem"
                    />
                )}
            </div>
            {clip && (
                <NutLink to={`/nghe/${clip.id}`} className="mt-4">
                    {t("khoaHoc.chepChinhTa")}
                </NutLink>
            )}
            {hoi.sau && <VanBanMd chu={hoi.sau} lang="de" className="mt-4" />}
        </div>
    );
}
