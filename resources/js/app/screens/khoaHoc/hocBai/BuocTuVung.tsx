import { useState } from "react";
import { Link } from "react-router";
import { AudioButton } from "../../../components/AudioButton";
import { ChuMd, VanBanMd } from "../../../components/VanBanMd";
import { chuDoc, maoTu, type TuCuaBai } from "../../../lib/hocBai";
import { so, t } from "../../../i18n";
import { LOP_NUT_PHU } from "../../luyenTap/chung";

const MAU_MAO = { der: "text-der", die: "text-die", das: "text-das" } as const;

/** Bước từ vựng: thẻ lật từng từ của bài, "Chưa nhớ" đưa thẻ về cuối hàng, "Nhớ rồi" tăng đếm (chỉ trên màn). */
export function BuocTuVung({
    tuVung,
    body,
    topic,
}: {
    tuVung: { tu: TuCuaBai[] };
    body: string;
    topic?: { slug: string; name: string };
}) {
    const tu = tuVung.tu;
    const dau = () => tu.map((_, i) => i);
    const [hang, datHang] = useState<number[]>(dau);
    const [daTraLoi, datDaTraLoi] = useState(0);
    const [daNho, datDaNho] = useState(0);
    const [lat, datLat] = useState(false);
    const the = hang.length > 0 ? tu[hang[0]] : null;

    const traLoi = (nho: boolean) => {
        datHang((h) => (nho ? h.slice(1) : [...h.slice(1), h[0]]));
        datDaTraLoi((n) => n + 1);
        if (nho) datDaNho((n) => n + 1);
        datLat(false);
    };
    const xemLai = () => {
        datHang(dau());
        datDaTraLoi(0);
        datDaNho(0);
        datLat(false);
    };

    return (
        <div>
            <div className="flex justify-between gap-3 text-label font-semibold text-ink-2">
                <span>
                    {the
                        ? t("hocBai.theThu", {
                              i: so(daTraLoi + 1),
                              n: so(daTraLoi + hang.length),
                          })
                        : "\u00a0"}
                </span>
                <span>{t("hocBai.daNho", { k: so(daNho) })}</span>
            </div>
            {the ? (
                <>
                    <button
                        type="button"
                        aria-pressed={lat}
                        onClick={() => datLat((x) => !x)}
                        className="mt-2 flex min-h-60 w-full flex-col items-center justify-center rounded-lg border border-line bg-sheet p-6 text-center shadow-sheet"
                    >
                        <TuDuc de={the.de} />
                        {lat ? (
                            <>
                                <span
                                    aria-hidden="true"
                                    className="my-4 block h-0.5 w-10 rounded-pill bg-line"
                                />
                                <span
                                    lang="en"
                                    className="block text-title font-bold"
                                >
                                    <ChuMd chu={the.nghia} />
                                </span>
                                {the.ghiChu && (
                                    <span className="mt-2 block text-ink-2">
                                        <ChuMd chu={the.ghiChu} />
                                    </span>
                                )}
                            </>
                        ) : (
                            <span className="mt-4 block text-label text-ink-2">
                                {t("hocBai.chamDeXem")}
                            </span>
                        )}
                    </button>
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                        <AudioButton text={chuDoc(the.de)} />
                    </div>
                    {lat && (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() => traLoi(false)}
                                className={LOP_NUT_PHU}
                            >
                                {t("hocBai.chuaNho")}
                            </button>
                            <button
                                type="button"
                                onClick={() => traLoi(true)}
                                className={LOP_NUT_PHU}
                            >
                                {t("hocBai.nhoRoi")}
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <div className="mt-2 rounded-lg border border-line bg-sheet p-6 text-center">
                    <p className="font-semibold">
                        {t("hocBai.hetThe", { n: so(tu.length) })}
                    </p>
                    <button
                        type="button"
                        onClick={xemLai}
                        className={`${LOP_NUT_PHU} mt-3`}
                    >
                        {t("hocBai.xemLai")}
                    </button>
                </div>
            )}
            <details className="mt-6">
                <summary className="min-h-11 cursor-pointer py-2 font-semibold">
                    {t("hocBai.xemBang")}
                </summary>
                <VanBanMd chu={body} lang="de" className="mt-2" />
            </details>
            {topic && (
                <Link
                    to={`/chu-de/${encodeURIComponent(topic.slug)}`}
                    className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
                >
                    {t("khoaHoc.hocTuCuaBai")}
                </Link>
            )}
        </div>
    );
}

function TuDuc({ de }: { de: string }) {
    const { mao, con } = maoTu(de);
    return (
        <span lang="de" className="block text-study-word font-bold break-words">
            {mao && <span className={MAU_MAO[mao]}>{mao} </span>}
            <ChuMd chu={con} />
        </span>
    );
}
