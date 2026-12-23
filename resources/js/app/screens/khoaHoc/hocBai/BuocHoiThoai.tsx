import { LoiBaiHat } from "../../../components/nghe/LoiBaiHat";
import { MayPhatDay } from "../../../components/nghe/MayPhatDay";
import { NgheFile } from "../../../components/nghe/NgheFile";
import { ChuMd, VanBanMd } from "../../../components/VanBanMd";
import { useGiongMay } from "../../../lib/docDong";
import { chuDoc, type LuotLoi } from "../../../lib/hocBai";
import type { KhoiKhoaHoc } from "../../../lib/khoaHoc";
import { useTocDo } from "../../../lib/tocDo";
import { t } from "../../../i18n";
import { NutLink } from "../../luyenTap/chung";

/**
 * Bước hội thoại (giao diện L đợt 18b): lời thoại kiểu lời bài hát trên nền tối, câu đang đọc sáng lên, bản dịch mở dưới câu đó.
 * Bài có file âm thanh thì nghe bằng trình phát của trình duyệt (chưa có mốc từng câu nên không tô câu).
 */
export function BuocHoiThoai({
    hoi,
    clip,
    ve,
}: {
    hoi: { canh: string; luot: LuotLoi[]; sau: string };
    clip?: KhoiKhoaHoc["clip"];
    /** Đường của bước này, để nút quay lại của bài nghe về đúng đây. */
    ve: string;
}) {
    const [tocDo, datTocDo] = useTocDo();
    const may = useGiongMay(
        hoi.luot.map((l) => ({ speaker: l.ai, text: chuDoc(l.de) })),
        tocDo,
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
                    {clip?.audio_url && (
                        <NgheFile
                            src={clip.audio_url}
                            nhan={t("hocBai.ngheCa")}
                            nen="toi"
                            className="mb-4"
                        />
                    )}
                    {!coFile && loi && (
                        <p role="alert" className="mb-2 text-label">
                            {t("nghe.khongCoGiong")}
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
                        tocDo={tocDo}
                        onChon={may.phatTu}
                        onPhatDung={may.phatDung}
                        onTocDo={datTocDo}
                        // Ngồi khít trên thanh nút dưới của trình học (viền 1px, 12px, nút 48px, lề dưới)
                        day="calc(61px + max(1rem, env(safe-area-inset-bottom)))"
                    />
                )}
            </div>
            {clip && (
                <NutLink to={`/nghe/${clip.id}`} ve={ve} className="mt-4">
                    {t("khoaHoc.chepChinhTa")}
                </NutLink>
            )}
            {hoi.sau && <VanBanMd chu={hoi.sau} lang="de" className="mt-4" />}
        </div>
    );
}
