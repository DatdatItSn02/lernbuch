import { LoiBaiHat } from "../../../components/nghe/LoiBaiHat";
import { MayPhatDay } from "../../../components/nghe/MayPhatDay";
import { NgheFile } from "../../../components/nghe/NgheFile";
import { ChuMd, VanBanMd } from "../../../components/VanBanMd";
import { useGiongMay } from "../../../lib/docDong";
import { chuDoc, type LuotLoi } from "../../../lib/hocBai";
import type { KhoiKhoaHoc } from "../../../lib/khoaHoc";
import { useTocDo } from "../../../lib/tocDo";
import { t } from "../../../i18n";

/**
 * Bước hội thoại (giao diện L đợt 18b): lời thoại kiểu lời bài hát trên nền tối, câu đang đọc sáng lên, bản dịch mở dưới câu đó.
 * Bài có file âm thanh thì nghe bằng trình phát của trình duyệt (chưa có mốc từng câu nên không tô câu).
 */
export function BuocHoiThoai({
    hoi,
    clip,
    kin = false,
}: {
    hoi: { canh: string; luot: LuotLoi[]; sau: string };
    clip?: KhoiKhoaHoc["clip"];
    /** Màn máy tính: khối hội thoại cao đúng phần còn lại của màn, chỉ lời thoại cuộn, máy phát luôn ở dưới. */
    kin?: boolean;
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
        <div className={kin ? "flex h-full min-h-0 flex-col" : ""}>
            {hoi.canh && (
                <p lang="de" className="text-ink-2 italic">
                    <ChuMd chu={hoi.canh} />
                </p>
            )}
            <div className={kin ? "mt-3 flex min-h-0 max-h-[36rem] flex-1 flex-col overflow-hidden rounded-lg bg-box text-on-box" : "-mx-5 mt-4 bg-box text-on-box sm:mx-0 sm:rounded-lg"}>
                <div className={kin ? "min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5 [scrollbar-color:var(--color-box-2)_transparent]" : "px-5 py-4"}>
                    <div className="mx-auto max-w-[62rem]">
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
                        {kin && hoi.sau && <VanBanMd chu={hoi.sau} lang="de" className="mt-6 text-on-box-2" />}
                    </div>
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
                        dinh={!kin}
                        // Ngồi khít trên thanh nút dưới của trình học (viền 1px, 12px, nút 48px, lề dưới)
                        day="calc(61px + max(1rem, env(safe-area-inset-bottom)))"
                    />
                )}
            </div>
            {hoi.sau && !kin && <VanBanMd chu={hoi.sau} lang="de" className="mt-4" />}
        </div>
    );
}
