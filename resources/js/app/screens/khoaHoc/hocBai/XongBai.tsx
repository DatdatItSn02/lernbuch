import { Link } from "react-router";
import {
    duongOnSai,
    tachTuVung,
    tongKetQua,
    trangThaiTuKiem,
    type BuocHoc,
} from "../../../lib/hocBai";
import type { KetQuaBo, PhanChiTiet } from "../../../lib/khoaHoc";
import { bia, biaChuong } from "../../../lib/bia";
import { MungXong, OSoLieu } from "../../../components/MungXong";
import { so, t } from "../../../i18n";
import { NutLink } from "../../luyenTap/chung";

/**
 * Màn "Xong bài": ảnh ăn mừng (MungXong, lộ trình học đợt 5), tối đa ba ô số (bước đã xong, từ mới, câu đúng hay bộ bài tập);
 * từ vào hàng ôn, ôn câu sai, bài tự kiểm, bước chưa xong; dẫn sang bài kế. Không gọi API.
 */
export function XongBai({
    chuong,
    p,
    buoc,
    xong,
    toiBuoc,
    sets,
    soVaoHangOn = 0,
}: {
    chuong: string;
    p: PhanChiTiet["data"];
    buoc: BuocHoc[];
    xong: Set<string>;
    toiBuoc: (i: number | "xong") => string;
    sets?: Record<string, KetQuaBo>;
    soVaoHangOn?: number;
}) {
    const khoi = p.blocks;
    const daXong = khoi.filter((k) => xong.has(k.code)).length;
    const soTu = khoi.reduce(
        (n, k) =>
            n + (k.kind === "vocab" ? (tachTuVung(k.body)?.tu.length ?? 0) : 0),
        0,
    );
    const bo = khoi.filter((k) => k.set);
    const boXong = bo.filter((k) => xong.has(k.code)).length;
    const dauChua = buoc.findIndex((b) => b.khoi && !xong.has(b.khoi.code));
    // Lộ trình học đợt 3: số câu đúng của các bộ đã làm, câu sai để ôn, bài tự kiểm đạt hay chưa
    const kq = tongKetQua(
        sets,
        khoi.map((k) => k.code),
    );
    const o: { so: number; sau?: string; nhan: string }[] = [
        ...(khoi.length > 0
            ? [{ so: daXong, sau: `/${so(khoi.length)}`, nhan: t("hocBai.oBuoc") }]
            : []),
        ...(soTu > 0 ? [{ so: soTu, nhan: t("hocBai.oTu") }] : []),
        ...(kq.scored > 0
            ? [{ so: kq.correct, sau: `/${so(kq.scored)}`, nhan: t("hocBai.oDung") }]
            : bo.length > 0
              ? [{ so: boXong, sau: `/${so(bo.length)}`, nhan: t("hocBai.oBo") }]
              : []),
    ];
    const tuKiem = khoi.flatMap((k) => {
        const s = sets?.[k.code];
        const tt = trangThaiTuKiem(s);
        return s && tt !== "khong" ? [{ k, s, tt }] : [];
    });
    const chuaDat = tuKiem.find((x) => x.tt !== "dat");
    const chuongDay = `/khoa-hoc/${chuong}`;
    const xongHet = khoi.length > 0 && daXong === khoi.length && !chuaDat;

    return (
        <div className="lb-hai-xong mx-auto w-full max-w-xl flex-1">
            <MungXong
                bia={biaChuong(chuong) ?? bia("dinh-nui")}
                tua={t("hocBai.xongBai")}
                phu={p.title_de}
                langPhu="de"
                kieu={xongHet ? "lon" : "thuong"}
                dong={{ to: chuongDay }}
                tenDong={t("hocBai.thoat")}
            />
            <div className="px-5 pt-3.5 md:px-0" data-xong-chi-tiet>
            {o.length > 0 && <OSoLieu ds={o} />}
            {soVaoHangOn > 0 && (
                <p className="mt-4">
                    {t("hocBai.daVaoHangOn", { k: so(soVaoHangOn) })}{" "}
                    <Link
                        to="/hoc?on=1"
                        state={{ tu: toiBuoc("xong") }}
                        className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                    >
                        {t("hocBai.onTheHomNay")}
                    </Link>
                </p>
            )}
            {kq.wrong > 0 && (
                <NutLink
                    to={duongOnSai(kq.slugSai, toiBuoc("xong"))}
                    className="mt-4"
                >
                    {t("hocBai.onSaiBai", { k: so(kq.wrong) })}
                </NutLink>
            )}
            {tuKiem.length > 0 &&
                (chuaDat ? (
                    <p className="mt-4">
                        {t("hocBai.tuKiemChuaDat", {
                            x: so(chuaDat.s.correct),
                            n: so(chuaDat.s.scored),
                            need: so(chuaDat.s.need ?? 0),
                        })}{" "}
                        <Link
                            to={toiBuoc(
                                buoc.findIndex((b) => b.khoi?.code === chuaDat.k.code),
                            )}
                            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                        >
                            {t("hocBai.lamLai")}
                        </Link>
                    </p>
                ) : (
                    <p className="mt-4 font-semibold">{t("hocBai.tuKiemDat")}</p>
                ))}
            {dauChua >= 0 && (
                <p className="mt-4">
                    {t("hocBai.conBuoc", { k: so(khoi.length - daXong) })}{" "}
                    <Link
                        to={toiBuoc(dauChua)}
                        className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                    >
                        {t("hocBai.veBuoc")}
                    </Link>
                </p>
            )}
            <div className="mt-6 flex flex-col gap-2">
                {p.next ? (
                    <>
                        <NutLink
                            chinh
                            to={`${chuongDay}/${p.next.section}/hoc`}
                        >
                            {t("hocBai.baiKe", { ten: p.next.title_de })}
                        </NutLink>
                        <NutLink to={chuongDay}>{t("hocBai.veChuong")}</NutLink>
                    </>
                ) : (
                    <NutLink chinh to={chuongDay}>
                        {t("hocBai.veChuong")}
                    </NutLink>
                )}
            </div>
            </div>
        </div>
    );
}
