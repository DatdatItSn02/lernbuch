import { ChevronLeft, LayoutList, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { DangTai, LoiTai } from "../../../components/TaiNoiDung";
import {
    buocMacDinh,
    cacBuoc,
    cacTrang,
    docBuoc,
    gomTrang,
    tachHoiThoai,
    tachTongQuan,
    tachTuVung,
    tenBuoc,
    tenKhoi,
    coBangCap,
    uocCao,
    type BuocHoc,
} from "../../../lib/hocBai";
import {
    CAU_MOT_LUOT,
    danhDauKhoi,
    maCuoi,
    type KetQuaBo,
    type PhanChiTiet,
} from "../../../lib/khoaHoc";
import { MAN_HOC, useKhopMan } from "../../../lib/khopMan";
import { useApi } from "../../../lib/useApi";
import { tiengCua } from "../../../lib/soanMd";
import { useTitle } from "../../../lib/useTitle";
import { so, t } from "../../../i18n";
import { LOP_NUT_CHINH, LOP_NUT_PHU, NutLink } from "../../luyenTap/chung";
import { KhongThay } from "../../KhongThay";
import { MA_CHUONG } from "../ChuongKhoaHoc";
import { NUT_TREN_CANH } from "../../../components/CanhBai";
import { ChuMd } from "../../../components/nguPhap/ChuMau";
import { OSo } from "../../../components/nguPhap/TieuDeSo";
import { Phieu } from "../../../components/Phieu";
import { ThanhDoan } from "../../../components/ThanhDoan";
import { BuocBaiTap, type KetQuaNhung } from "./BuocBaiTap";
import { BuocHoiThoai } from "./BuocHoiThoai";
import { BuocNoiDung } from "./BuocNoiDung";
import { BuocTuVung } from "./BuocTuVung";
import { docMenu, ghiMenu, menuKe } from "../../../lib/menuBai";
import { CotBuoc, PhieuBuoc } from "./CacBuocHoc";
import { XongBai } from "./XongBai";

const KHUNG = "mx-auto w-full max-w-xl px-5 lg:max-w-[calc(64rem+4rem)] lg:px-8";
/** 30/12: bước chỉ có một thẻ hay một danh sách ngắn thì đứng trong cột hẹp giữa màn; tên bước và nút dưới thẳng mép với cột đó. */
/** Bước Từ vựng: thẻ rộng hơn để câu ví dụ nằm gọn. */
const KHUNG_THE = "mx-auto w-full max-w-xl px-5 lg:max-w-[calc(54rem+4rem)] lg:px-8";
const KHUNG_HEP = "mx-auto w-full max-w-xl px-5 lg:max-w-[calc(44rem+4rem)] lg:px-8";

/**
 * Trình học một bài (lộ trình học đợt 2): mỗi bước một màn, nút "Tiếp" dưới tự đánh dấu bước đã xong. Làm lại 29/12: máy tính dùng cả bề ngang,
 * các bước của bài nằm sẵn ở cột trái; điện thoại có thanh tiến độ và một phiếu các bước. Trong bài không còn link sang phần khác của web.
 */
export function HocBai() {
    const { chuong = "", phan = "" } = useParams();
    if (!MA_CHUONG.test(chuong) || !/^S\d{2}$/.test(phan)) return <KhongThay />;
    return <TaiBai key={`${chuong}/${phan}`} chuong={chuong} phan={phan} />;
}

function TaiBai({ chuong, phan }: { chuong: string; phan: string }) {
    const { duLieu, loi, taiLai } = useApi<PhanChiTiet>(
        `/khoa-hoc/${chuong}/${phan}`,
    );
    const [xongMoi, datXong] = useState<string[] | null>(null);
    const p = duLieu?.data;
    useTitle(p ? p.title_de : t("khoaHoc.tieuDe"));

    if (!p || !duLieu) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <div className={`${KHUNG} min-h-dvh bg-paper py-6`}>
                {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}
            </div>
        );
    }
    return (
        <TrinhHoc
            chuong={chuong}
            phan={phan}
            p={p}
            // Lộ trình học đợt 5: hợp với kết quả PUT gần nhất, để tải lại (sau khi làm bài nhúng) không mất bước vừa xong
            xong={new Set([...duLieu.meta.done, ...(xongMoi ?? [])])}
            datXong={datXong}
            sets={duLieu.meta.sets}
            taiLai={taiLai}
        />
    );
}

function TrinhHoc({
    chuong,
    phan,
    p,
    xong,
    datXong,
    sets,
    taiLai,
}: {
    chuong: string;
    phan: string;
    p: PhanChiTiet["data"];
    xong: Set<string>;
    sets?: Record<string, KetQuaBo>;
    datXong: (d: string[]) => void;
    taiLai: () => void;
}) {
    const navigate = useNavigate();
    const [tim] = useSearchParams();
    const buoc = cacBuoc(p);
    const doc = docBuoc(tim.get("b"), buoc.length);
    const vi: number | "xong" =
        buoc.length === 0 ? "xong" : (doc ?? buocMacDinh(buoc, xong));
    const b: BuocHoc | null = vi === "xong" ? null : buoc[vi];
    const khoi = b?.khoi;
    const rong = useKhopMan(MAN_HOC);
    const [moBuoc, datMoBuoc] = useState(false);
    const [menu, datMenu] = useState(docMenu);
    const doiMenu = () => {
        const k = menuKe(menu);
        ghiMenu(k);
        datMenu(k);
    };
    const nutBuoc = useRef<HTMLButtonElement>(null);
    // Các điểm của bước Ngữ pháp, Phát âm, Landeskunde; máy tính xếp hai điểm ngắn cạnh nhau
    const trangNP = useMemo(() => {
        if (khoi?.kind === "grammar" && khoi.body && !khoi.set) return cacTrang("grammar", khoi.body);
        if (b?.loai !== "mo-dau" || !p.intro || (p.kind === "overview" && tachTongQuan(p.intro))) return null;
        return cacTrang(p.kind, p.intro);
    }, [khoi, b?.loai, p.intro, p.kind]);
    const nhomTrang = useMemo(() => gomTrang(trangNP ?? [], rong), [trangNP, rong]);
    // Điểm đang xem nằm trên địa chỉ (?t=), để tải lại hay lùi về thì vẫn đúng điểm này
    const doT = docBuoc(tim.get("t"), trangNP?.length ?? 0);
    const iNhom = Math.max(0, nhomTrang.findIndex((g) => g.includes(typeof doT === "number" ? doT : 0)));
    const dangXem = nhomTrang[iNhom] ?? [];
    const trang = dangXem[0] ?? 0;
    const [dangGui, datDangGui] = useState(false);
    const [loiGhi, datLoiGhi] = useState(false);
    const h1 = useRef<HTMLHeadingElement>(null);
    // Lộ trình học đợt 3b: thẻ đã chấm (vào hàng ôn) trong lần mở trình học này
    const [daCham, datDaCham] = useState<ReadonlySet<number>>(() => new Set());
    // Lộ trình học đợt 5: kết quả bộ vừa làm ngay trong trình học
    const [vuaLam, datVuaLam] = useState<(KetQuaNhung & { code: string }) | null>(null);
    const choDang = `${vi}:${trang}`;
    const truoc = useRef(choDang);

    // Đổi bước (hay trang) thì lên đầu màn, đưa focus vào tiêu đề của bước
    useEffect(() => {
        if (truoc.current === choDang) return;
        truoc.current = choDang;
        window.scrollTo(0, 0);
        h1.current?.focus({ preventScroll: true });
    }, [choDang]);

    const day = `/khoa-hoc/${chuong}/${phan}`;
    const toiBuoc = (i: number | "xong", t = 0) =>
        `${day}/hoc?b=${i === "xong" ? "xong" : i + 1}${t > 0 ? `&t=${t + 1}` : ""}`;
    // Chỗ đang học: ôn câu sai xong thì quay về đúng đây
    const noiNay = toiBuoc(vi, trang);
    const soNhom = buoc[0]?.soNhom ?? 0;
    const nhomXong = (g: number) =>
        buoc
            .filter((b) => b.nhom === g)
            .every((b) => b.khoi && xong.has(b.khoi.code));
    const nhomDang = b ? b.nhom : soNhom + 1;
    const doanXong = Array.from({ length: soNhom }, (_, i) => vi === "xong" || nhomXong(i + 1));

    const sang = (i: number | "xong") => {
        datLoiGhi(false);
        navigate(toiBuoc(i));
    };
    const ke = vi === "xong" ? "xong" : vi + 1 < buoc.length ? vi + 1 : "xong";

    const tiep = async () => {
        const k = b?.khoi;
        if (k && !k.set && !xong.has(k.code)) {
            datDangGui(true);
            datLoiGhi(false);
            try {
                const r = await danhDauKhoi(chuong, phan, true, maCuoi(k.code));
                datXong(r.data.done);
            } catch {
                datLoiGhi(true);
                return;
            } finally {
                datDangGui(false);
            }
        }
        sang(ke);
    };
    /** Bài nghe: làm xong câu hỏi thì khối lời thoại đi kèm cũng xong. */
    const xongKem = async () => {
        if (!b?.kem || xong.has(b.kem.code)) return;
        try {
            datXong((await danhDauKhoi(chuong, phan, true, maCuoi(b.kem.code))).data.done);
        } catch {
            // Không ghi được thì lần làm sau ghi lại; bài nghe vẫn đã xong
        }
    };

    const ma = p.lesson_code ?? phan;
    const kq = khoi ? sets?.[khoi.code] : undefined;
    // Lộ trình học đợt 5: ?lam=1 ở bước có bộ bài tập thì làm bài ngay trong trình học. 29/12: bộ chưa làm thì vào thẳng câu đầu, không qua
    // một màn chỉ ghi số câu (trừ bài tự kiểm: người học cần biết mức đạt trước khi làm)
    const tuVao =
        !!khoi?.set && !xong.has(khoi.code) && !(kq && kq.answered > 0) && kq?.need === undefined && vuaLam?.code !== khoi.code;
    const dangLam = !!khoi?.set && (tim.get("lam") === "1" || tuVao);
    const toiLam = `${toiBuoc(vi)}&lam=1`;
    const xongLam = (k: KetQuaNhung) => {
        if (khoi) datVuaLam({ ...k, code: khoi.code });
        void xongKem();
        taiLai();
        navigate(toiBuoc(vi), { replace: true });
    };
    const tuVung = khoi?.kind === "vocab" ? tachTuVung(khoi.body) : null;
    const hoiThoai = khoi?.kind === "dialog" ? tachHoiThoai(khoi.body) : null;
    const nhieuTrang = nhomTrang.length > 1;
    const conTrang = nhieuTrang && iNhom < nhomTrang.length - 1;
    // Giao diện L đợt 27: trang ngữ pháp lấy tên của điểm ngữ pháp ("1 Sie or du?") làm tiêu đề, thân bài không lặp lại tên đó. Hai điểm cạnh
    // nhau thì mỗi điểm giữ tên của nó, tiêu đề là tên bước
    const diem = trangNP && dangXem.length === 1 && trangNP[trang].ten !== null ? trangNP[trang] : null;
    // Hai bộ bài tập liền nhau: "Bài tập 1/2"
    const coDem = (ten: string) =>
        b && b.trongNhom[1] > 1
            ? t("hocBai.tenDem", { ten, i: so(b.trongNhom[0]), m: so(b.trongNhom[1]) })
            : ten;

    let tieuDe;
    if (!b) tieuDe = t("hocBai.xongBai");
    else if (tuVung) tieuDe = t("hocBai.tuVung");
    else if (hoiThoai) tieuDe = t("hocBai.hoiThoai");
    else if (diem)
        tieuDe = (
            <span className="flex items-start gap-3">
                {diem.so !== null && (
                    <OSo
                        so={diem.so}
                        className="size-9.5 rounded-sm bg-tim text-title text-on-tim"
                    />
                )}
                <span lang={tiengCua(diem.ten ?? "")} className="min-w-0 pt-0.5">
                    <ChuMd chu={diem.ten ?? ""} />
                </span>
            </span>
        );
    else if (khoi) {
        const ten = tenKhoi(khoi);
        tieuDe = <span lang={ten.duc ? "de" : undefined}>{coDem(ten.chu)}</span>;
    } else tieuDe = <span lang="de">{p.title_de}</span>;

    const sangTrang = (t: number) => navigate(toiBuoc(vi, t), { replace: true });
    const lui = () => {
        if (nhieuTrang && iNhom > 0) sangTrang(nhomTrang[iNhom - 1][0]);
        else if (vi === "xong") sang(buoc.length - 1);
        else if (vi > 0) sang(vi - 1);
    };
    const coLui =
        (nhieuTrang && iNhom > 0) || (vi === "xong" ? buoc.length > 0 : vi > 0);
    const tenKe =
        ke === "xong"
            ? t("hocBai.xongBaiNut")
            : t("hocBai.tiep", { ten: tenBuoc(buoc[ke].kind) });
    // Mã bài và số bước chỉ còn trong tên đọc của thanh: trên màn, thanh đoạn, "3/6" và tiêu đề đã nói đủ
    const nhanThanh = t("hocBai.tenThanh", {
        ma,
        buoc:
            b && b.nhom > 0
                ? t("hocBai.buocThu", { x: so(b.nhom), n: so(soNhom) })
                : b
                  ? t("hocBai.moDau")
                  : t("hocBai.xongBai"),
    });

    const cot = { buoc, vi, ten: p.title_de, xong, toiBuoc, trang: trangNP ?? undefined, dangXem };
    const motDiemNgan = dangXem.length === 1 && !!trangNP && !coBangCap(trangNP[trang].body) && !/^\s*\|/m.test(trangNP[trang].body) && uocCao(trangNP[trang].body) <= 520;
    const khung = tuVung ? KHUNG_THE : hoiThoai || khoi?.kind === "goals" || khoi?.set || motDiemNgan ? KHUNG_HEP : KHUNG;
    const nutBuocNay = (lop: string) => (
        <button
            ref={nutBuoc}
            type="button"
            aria-haspopup="dialog"
            aria-label={t("hocBai.cacBuoc")}
            title={t("hocBai.cacBuoc")}
            onClick={() => datMoBuoc(true)}
            className={lop}
        >
            <LayoutList size={21} aria-hidden="true" />
        </button>
    );

    return (
        <div data-menu={rong ? menu : undefined} className={`min-h-dvh bg-paper ${rong ? "lb-co-cot" : ""}`}>
            {rong && <CotBuoc {...cot} chuong={chuong} kieu={menu} onDoiKieu={doiMenu} />}
            <div className="flex min-h-dvh min-w-0 flex-col">
            {/* Lộ trình học đợt 5: màn Xong bài không có đầu trang (MungXong có nút đóng về trang chương) */}
            {b && !dangLam && !rong && (
            <header className={`${KHUNG} pt-3`}>
                <div className="flex items-center gap-3">
                    <Link
                        to={`/khoa-hoc/${chuong}`}
                        aria-label={t("hocBai.thoat")}
                        className="-ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink"
                    >
                        <X size={22} aria-hidden="true" />
                    </Link>
                    <div className="min-w-0 flex-1">
                        {soNhom > 0 && (
                            <ThanhDoan
                                xong={doanXong}
                                dang={nhomDang - 1}
                                nhan={nhanThanh}
                                cao="h-2"
                            />
                        )}
                    </div>
                    {soNhom > 0 && (
                        <span
                            aria-hidden="true"
                            className="shrink-0 text-label font-semibold text-ink-2 tabular-nums"
                        >
                            {so(b ? b.nhom : soNhom)}/{so(soNhom)}
                        </span>
                    )}
                    {nutBuocNay("-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink")}
                </div>
            </header>
            )}

            {!b ? (
                <main className="flex w-full flex-1 flex-col pb-8 lg:pb-0">
                    <XongBai
                        chuong={chuong}
                        p={p}
                        buoc={buoc}
                        xong={xong}
                        toiBuoc={toiBuoc}
                        sets={sets}
                        soVaoHangOn={daCham.size}
                    />
                </main>
            ) : dangLam && khoi?.set ? (
                <BuocBaiTap
                    key={khoi.code}
                    slug={khoi.set.slug}
                    items={khoi.set.items}
                    kieu={khoi.kind}
                    ve={toiBuoc(vi)}
                    onXong={xongLam}
                    dau={
                        rong ? undefined : (
                        <>
                            <Link to={`/khoa-hoc/${chuong}`} aria-label={t("hocBai.thoat")} className={NUT_TREN_CANH}>
                                <X size={22} aria-hidden="true" />
                            </Link>
                            <div className="min-w-0 flex-1">
                                {soNhom > 0 && (
                                    <ThanhDoan
                                        xong={doanXong}
                                        dang={nhomDang - 1}
                                        nen="anh"
                                        nhan={nhanThanh}
                                        cao="h-2"
                                    />
                                )}
                            </div>
                            {soNhom > 0 && (
                                <span aria-hidden="true" className="shrink-0 rounded-sm bg-box px-2 py-0.5 text-label font-semibold tabular-nums">
                                    {so(b.nhom)}/{so(soNhom)}
                                </span>
                            )}
                            {nutBuocNay(NUT_TREN_CANH)}
                        </>
                        )
                    }
                />
            ) : (
            <main className={`${khung} flex-1 pt-5 pb-8 lg:flex lg:flex-col lg:pt-[clamp(1.75rem,7dvh,5rem)]`}>
                {nhieuTrang && !rong && (
                    <p className="mb-2 text-label font-semibold text-ink-2 tabular-nums">
                        {t("hocBai.trang", {
                            x: so(iNhom + 1),
                            n: so(nhomTrang.length),
                        })}
                    </p>
                )}
                <h1
                    ref={h1}
                    tabIndex={-1}
                    className="text-headline leading-tight font-bold break-words outline-none"
                >
                    {tieuDe}
                </h1>
                <div key={choDang} className="lb-doi mt-4">
                    {tuVung && khoi ? (
                        <BuocTuVung
                            key={khoi.code}
                            tuVung={tuVung}
                            topic={khoi.topic}
                            chuong={chuong}
                            phan={phan}
                            daCham={daCham}
                            onCham={(id) => datDaCham((s) => new Set(s).add(id))}
                        />
                    ) : hoiThoai && khoi ? (
                        <BuocHoiThoai hoi={hoiThoai} clip={khoi.clip} />
                    ) : (
                        <BuocNoiDung
                            kieu={p.kind}
                            khoi={khoi}
                            intro={b.loai === "mo-dau" ? p.intro : null}
                            trang={trangNP ? dangXem.map((i) => trangNP[i]) : null}
                            xong={khoi ? xong.has(khoi.code) : false}
                            ve={noiNay}
                            kq={kq}
                        />
                    )}
                </div>
            </main>
            )}

            {b && !dangLam && (
                <footer className="sticky bottom-0 border-t border-line bg-sheet pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                    <div className={khung}>
                        {loiGhi && (
                            <p role="alert" className="mb-2 font-semibold">
                                {t("khoaHoc.khongLuuDuoc")}
                            </p>
                        )}
                        {vuaLam && vuaLam.code === khoi?.code && vuaLam.tong > 0 && (
                            <p role="status" className="mb-2">
                                {t("hocBai.vuaLam", { x: so(vuaLam.dung), n: so(vuaLam.tong) })}
                            </p>
                        )}
                        <div className="flex items-center gap-2 lg:justify-end">
                            {coLui && (
                                <button
                                    type="button"
                                    disabled={dangGui}
                                    onClick={lui}
                                    aria-label={
                                        nhieuTrang && iNhom > 0
                                            ? t("hocBai.trangTruoc")
                                            : t("hocBai.buocTruoc")
                                    }
                                    className="grid size-12 shrink-0 place-items-center rounded-md border border-line-strong text-ink transition-colors duration-200 hover:bg-sunken disabled:opacity-60"
                                >
                                    <ChevronLeft size={24} aria-hidden="true" />
                                </button>
                            )}
                            {khoi?.set && !xong.has(khoi.code) ? (
                                <>
                                    <button
                                        type="button"
                                        disabled={dangGui}
                                        onClick={() => sang(ke)}
                                        className={`${LOP_NUT_PHU} min-h-12 shrink-0`}
                                    >
                                        {t("hocBai.boQua")}
                                    </button>
                                    <NutLink
                                        chinh
                                        to={toiLam}
                                        className="min-h-12 flex-1 lg:min-w-80 lg:flex-none"
                                    >
                                        {/* Lộ trình học đợt 3: bài tự kiểm đã làm mà chưa đạt thì nút chính là Làm lại */}
                                        {kq && kq.need !== undefined && kq.answered > 0
                                            ? t("hocBai.lamLai")
                                            : t("khoaHoc.lamBai", {
                                                  n: so(
                                                      Math.min(
                                                          khoi.set.items,
                                                          CAU_MOT_LUOT,
                                                      ),
                                                  ),
                                              })}
                                    </NutLink>
                                </>
                            ) : (
                                <>
                                    {khoi?.set && (
                                        <NutLink
                                            to={toiLam}
                                            className="min-h-12 shrink-0"
                                        >
                                            {t("hocBai.lamLai")}
                                        </NutLink>
                                    )}
                                    <button
                                        type="button"
                                        disabled={dangGui}
                                        onClick={
                                            conTrang
                                                ? () => sangTrang(nhomTrang[iNhom + 1][0])
                                                : () => void tiep()
                                        }
                                        className={`${LOP_NUT_CHINH} min-h-12 min-w-0 flex-1 lg:min-w-80 lg:flex-none`}
                                    >
                                        {conTrang ? t("hocBai.trangKe") : tenKe}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </footer>
            )}
            </div>
            {moBuoc && (
                <Phieu tieuDe={p.title_de} langTieuDe="de" onDong={() => datMoBuoc(false)} nut={nutBuoc}>
                    <PhieuBuoc {...cot} />
                </Phieu>
            )}
        </div>
    );
}
