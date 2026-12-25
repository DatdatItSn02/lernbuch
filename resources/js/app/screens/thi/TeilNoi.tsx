// Chế độ thi (đề thi thử đợt 26): phần Nói. Thẻ gợi ý từ các ý của đề, rồi khối ghi âm (ghi một lần). Ghi xong thì bài được gửi
// chấm ngay; điểm chỉ hiện ở trang kết quả.
import type { RefObject } from 'react';
import { KhoiGhiAm, type LuotGhi, type VuaGhi } from '../../components/noi/KhoiGhiAm';
import type { PhanNoi } from '../../lib/thi/deThi';
import { t } from '../../i18n';
import { DauTeil, ToGiay } from './ToDe';

export function TeilNoi({
    p,
    da,
    url,
    coAi,
    daNoiXong,
    onXong,
    onDangGhi,
    onKhongMicro,
    buocDung,
    tieuDe,
}: {
    p: PhanNoi;
    /** Lượt đã ghi của Teil này (từ bài thi đang lưu); url: bản ghi còn trong bộ nhớ để nghe lại. */
    da: LuotGhi | null;
    url: string | null;
    /** Phần này được AI chấm: khi ghi có ô "App nghe được". */
    coAi: boolean;
    /** Không có micro và đã bấm "Tôi đã nói xong". */
    daNoiXong: boolean;
    onXong: (kq: VuaGhi) => void;
    onDangGhi: (dang: boolean) => void;
    onKhongMicro: () => void;
    /** Hết giờ: khép bản ghi đang ghi dở. */
    buocDung: boolean;
    tieuDe: RefObject<HTMLHeadingElement | null>;
}) {
    return (
        <div className="flex flex-1 flex-col min-[60rem]:mx-auto min-[60rem]:w-full min-[60rem]:max-w-[47.5rem] min-[60rem]:flex-none min-[60rem]:px-4 min-[60rem]:pb-[5.5rem]">
            <ToGiay>
                <DauTeil p={p} tieuDe={tieuDe} />
                <div lang="de" className="mt-3.5 grid gap-2.5 text-[1.0625rem] leading-[1.55] whitespace-pre-line">
                    {p.de.map((d, i) => (
                        <p key={i}>{d}</p>
                    ))}
                </div>
                {p.y.length > 0 && (
                    <ul lang="de" className="mt-3.5 grid grid-cols-2 gap-2">
                        {p.y.map((y, i) => (
                            <li key={i} className="grid min-h-14 place-items-center rounded-[10px] border-[1.5px] border-line-strong p-2 text-center font-display text-[1.05rem] leading-snug font-bold">
                                {y}
                            </li>
                        ))}
                    </ul>
                )}
                <div className="mt-[18px]">
                    {daNoiXong && !da ? (
                        <p data-khoi-ghi data-o="tu-noi" className="rounded-[20px] bg-box px-4 py-3.5 font-semibold text-on-box">
                            {t('thi.noi.daTuNoi')}
                        </p>
                    ) : (
                        <KhoiGhiAm
                            toiDaGiay={p.giay}
                            toiThieuGiay={p.giayMin}
                            deNoi={coAi ? p.contentId : null}
                            giuHet={p.kieu === 'long'}
                            da={da}
                            url={url}
                            ghiChu={{ san: t(coAi ? 'thi.noi.motLanCoChu' : 'thi.noi.motLan'), xong: t(coAi ? 'thi.noi.aiChamSau' : 'thi.noi.tuChamSau') }}
                            onXong={onXong}
                            onDangGhi={onDangGhi}
                            onKhongMicro={onKhongMicro}
                            buocDung={buocDung}
                        />
                    )}
                </div>
            </ToGiay>
        </div>
    );
}
