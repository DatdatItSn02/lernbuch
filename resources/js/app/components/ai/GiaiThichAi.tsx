// Lời giải thích từ do AI viết (người dùng 26/12/2026, docs/viec-giai-thich-chung.md): người đầu tiên bấm thì AI viết, máy chủ lưu lại, từ
// đó ai mở thẻ cũng thấy ngay trong tab Nghĩa và ví dụ, không tốn lượt. Chưa có thì là một dòng mời bấm; bấm rồi thì chữ hiện đúng chỗ đó.
// 02/01/2027 (người dùng chọn phương án 1, docs/viec-giao-dien-ai-mien-phi.md): bài đã lưu hiện sẵn kèm nhãn "Miễn phí", từ chưa có ghi "1 lượt".
// Chữ AI trả về luôn hiện như chữ (React tự thoát), không bao giờ chạy như mã.
import { Flag, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { t } from '../../i18n';
import { coTabAi, giaiThichTu, tachNgoac, type GiaiThichTu, type MetaAi } from '../../lib/ai';
import { giamChuyenDong } from '../../lib/chang';
import { gioMoi } from '../../lib/goi';
import type { TheChiTiet } from '../../lib/noiDung';
import { rung } from '../../lib/rung';
import { useTaiKhoan } from '../../state/taiKhoan';
import { Xuong } from '../KhungXuong';
import { HopGhiChu } from '../nguPhap/HopGhiChu';
import { Phieu, useDongPhieu } from '../Phieu';
import { PhieuBaoLoi } from '../theTu/PhieuBaoLoi';
import { CongAi } from './CongAi';
import { NUT_PHU_AI, TrangThaiHoi, useHoiAi } from './KetQuaAi';

const KHUNG_AI = 'rounded-md border border-line-strong bg-sheet';

/** Hỏi lời giải thích của một thẻ; lượt nào AI phải viết mới thì số lượt đã dùng của tài khoản đổi theo. */
function useGiaiThich(cardId: number, onCo?: (d: GiaiThichTu) => void) {
    const { toi, nhanToi } = useTaiKhoan();
    const { kq, dangHoi, loi, hoi } = useHoiAi<{ data: GiaiThichTu; meta: MetaAi }>();
    const moiNhat = useRef({ toi, nhanToi, onCo });
    useEffect(() => {
        moiNhat.current = { toi, nhanToi, onCo };
    });
    const chay = useCallback(async () => {
        const r = await hoi(() => giaiThichTu(cardId));
        if (!r) return;
        const nay = moiNhat.current;
        if (nay.toi?.ai.state === 'ready' && !r.meta.cached) nay.nhanToi({ ...nay.toi, ai: { ...nay.toi.ai, used: r.meta.used } });
        nay.onCo?.(r.data);
    }, [hoi, cardId]);
    return { d: kq?.data, coSan: kq?.meta.cached === true, dangHoi, loi, chay };
}

/** Chữ AI viết: từ trong ngoặc hiện đậm, bỏ dấu ngoặc. */
function ChuAi({ chu }: { chu: string }) {
    return tachNgoac(chu).map((p, i) => (p.dam ? <strong key={i}>{p.chu}</strong> : p.chu));
}

const OSao = ({ dangViet = false }: { dangViet?: boolean }) => (
    <span className="grid size-11 shrink-0 place-items-center rounded-sm bg-tim-tint text-lua max-[22.5rem]:hidden">
        <Sparkles size={22} aria-hidden="true" className={dangViet ? 'animate-pulse motion-reduce:animate-none' : ''} />
    </span>
);

/** Nhãn giá: Miễn phí (bài đã lưu, nền màu) hay số lượt phải trả (chỉ viền). */
function NhanGia({ chu, mienPhi = false }: { chu: string; mienPhi?: boolean }) {
    return (
        <span data-nhan-gia={mienPhi ? 'mien-phi' : 'luot'} className={`shrink-0 rounded-sm px-2 py-1 text-label leading-snug whitespace-nowrap ${mienPhi ? 'bg-tim-tint font-bold text-gp-chu-y' : 'border border-line-strong font-semibold text-ink-2'}`}>
            {chu}
        </span>
    );
}

/** Đầu khung của bài giải thích. mienPhi: bài lấy từ kho chung, không trừ lượt. */
const DauAi = ({ mienPhi, dangViet }: { mienPhi?: boolean; dangViet?: boolean }) => (
    <div className="flex items-center gap-3">
        <OSao dangViet={dangViet} />
        <h2 className="min-w-0 flex-1 leading-snug font-bold">{dangViet ? t('ai.dangViet') : t('ai.giaiThich')}</h2>
        {mienPhi && <NhanGia chu={t('ai.mienPhi')} mienPhi />}
    </div>
);

/** Nghĩa và cách dùng, rồi ô Lỗi hay gặp. */
function LoiGiai({ d, mienPhi }: { d: GiaiThichTu; mienPhi: boolean }) {
    const loi = d.common_mistakes;
    return (
        <>
            <DauAi mienPhi={mienPhi} />
            {[d.meaning, d.usage].filter(Boolean).map((doan, i) => (
                <p key={i} className="mt-2 break-words whitespace-pre-line">
                    <ChuAi chu={doan} />
                </p>
            ))}
            {loi.length > 0 && (
                <HopGhiChu loai="loi-hay-gap">
                    {loi.length === 1 ? (
                        <p className="break-words">
                            <ChuAi chu={loi[0]} />
                        </p>
                    ) : (
                        // Mỗi lỗi một dòng, ngăn bằng vạch mảnh: chữ thẳng mép với tên ô, điện thoại không mất chỗ cho dấu chấm đầu dòng
                        <ul className="divide-y divide-gp-chu-y/25 *:py-1.5 *:first:pt-0 *:last:pb-0">
                            {loi.map((l, i) => (
                                <li key={i} className="break-words">
                                    <ChuAi chu={l} />
                                </li>
                            ))}
                        </ul>
                    )}
                </HopGhiChu>
            )}
        </>
    );
}

/** Khung chờ có hình của lời giải thích, để lúc chữ về không nhảy bố cục. coSan: đang lấy bài đã lưu, không nói AI đang viết. */
const XuongAi = ({ coSan = false }: { coSan?: boolean }) => (
    <div data-khung-xuong>
        <DauAi mienPhi={coSan} dangViet={!coSan} />
        <div aria-hidden="true">
            <Xuong className="mt-3 h-4 w-11/12" />
            <Xuong className="mt-2.5 h-4 w-3/5" />
            {!coSan && <Xuong className="mt-4 h-20" />}
        </div>
    </div>
);

/** Trong phiếu, khi đã qua hai bước khai ngày sinh và đồng ý: làm tiếp việc người học vừa bấm, rồi đóng phiếu. */
function QuaCong({ lamTiep }: { lamTiep: () => void }) {
    const dong = useDongPhieu();
    const daQua = useRef(false);
    useEffect(() => {
        if (daQua.current) return;
        daQua.current = true;
        lamTiep();
        dong();
    }, [dong, lamTiep]);
    return null;
}

/** Bấm xong thì nút vừa bấm biến mất: tiêu điểm ở lại khối này, và khối lộ hết ra (trên thanh dưới của điện thoại). */
function useOLai(dangHoi: boolean) {
    const khung = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => {
        if (!dangHoi) return;
        khung.current?.focus({ preventScroll: true });
        khung.current?.scrollIntoView?.({ block: 'nearest', behavior: giamChuyenDong() ? 'auto' : 'smooth' });
    }, [dangHoi]);
    return khung;
}

/**
 * Khối giải thích ở trang thẻ từ, ngay dưới nghĩa. Đã có bản lưu thì hiện sẵn cho mọi người, nhãn Miễn phí. Chưa có thì mời bấm, chỉ với tài khoản
 * dùng được AI; chưa khai ngày sinh hay chưa đồng ý thì hai bước đó mở trong phiếu rồi AI viết luôn. Không có gì để hiện thì không vẽ gì.
 */
export function KhoiGiaiThichAi({ the, onCo }: { the: TheChiTiet; onCo: (d: GiaiThichTu) => void }) {
    const { toi } = useTaiKhoan();
    const d = the.ai_explain;
    // Bản có sẵn từ lúc mở thẻ thì đứng yên; bản vừa viết xong thì mờ dần vào chỗ của khung chờ
    const [coTuDau] = useState(d !== undefined);
    const [moCong, setMoCong] = useState(false);
    const [moBao, setMoBao] = useState(false);
    const nutMoi = useRef<HTMLButtonElement>(null);
    const nutBao = useRef<HTMLButtonElement>(null);
    const { dangHoi, loi, chay } = useGiaiThich(the.id, (moi) => {
        rung('dung');
        onCo(moi);
    });
    const khung = useOLai(dangHoi);
    const ai = toi?.ai;

    if (the.own || (!d && !dangHoi && !moCong && !coTabAi(ai))) return null;

    const con = ai?.state === 'ready' && ai.limit >= 0 ? Math.max(0, ai.limit - ai.used) : null;
    const gia = con === 0 ? t('ai.hetLuot') : ai?.state === 'ready' && con === null ? null : t('ai.motLuot');
    // Đang có câu báo lỗi ngay bên dưới thì dòng phụ không nói lại chuyện hết lượt
    const phu = con === null || loi ? t('ai.giaiThichMoTa') : con > 0 ? t('ai.conLuotHomNay', { n: con }) : ai?.state === 'ready' ? t('ai.coLuotMoiLuc', { gio: gioMoi(ai.reset_at, toi?.timezone) }) : '';
    return (
        <div
            ref={khung}
            role="group"
            aria-label={t('ai.giaiThich')}
            tabIndex={-1}
            aria-live="polite"
            data-giai-thich-ai
            className={`mt-4 scroll-mt-24 scroll-mb-24 outline-none ${d || dangHoi ? `${KHUNG_AI} p-2.5 pr-3.5` : ''}`}
        >
            {d ? (
                <div className={coTuDau ? undefined : 'lb-doi'}>
                    <LoiGiai d={d} mienPhi={coTuDau} />
                    {!d.reviewed && (
                        <div className="mt-2 flex min-h-11 items-center justify-between gap-3 text-label text-ink-2">
                            <p>{t('ai.aiVietCoTheSai')}</p>
                            {toi && !toi.guest && (
                                <button ref={nutBao} type="button" onClick={() => setMoBao(true)} aria-haspopup="dialog" aria-label={t('ai.baoLoiGiaiThich')} className="-mr-2.5 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-2.5 font-semibold hover:bg-sunken hover:text-ink">
                                    <Flag size={16} aria-hidden="true" />
                                    {t('hoTro.baoLoi')}
                                </button>
                            )}
                        </div>
                    )}
                    {moBao && <PhieuBaoLoi loai="card_ai" ma={d.id} onDong={() => setMoBao(false)} nut={nutBao} />}
                </div>
            ) : dangHoi ? (
                <XuongAi />
            ) : (
                <>
                    <button
                        ref={nutMoi}
                        type="button"
                        onClick={() => (ai?.state === 'ready' ? void chay() : setMoCong(true))}
                        aria-haspopup={ai?.state === 'ready' ? undefined : 'dialog'}
                        className={`flex min-h-16 w-full items-center gap-3 ${KHUNG_AI} py-2 pr-3.5 pl-2 max-[22.5rem]:pl-3.5 text-left transition-colors duration-200 hover:bg-sunken`}
                    >
                        <OSao />
                        <span className="min-w-0 flex-1">
                            <span className="block font-bold">{t('ai.giaiThich')}</span>
                            <span className="block text-label leading-snug text-ink-2">{phu}</span>
                        </span>
                        {gia && <NhanGia chu={gia} />}
                    </button>
                    <TrangThaiHoi dangHoi={false} loi={loi} onThuLai={() => void chay()} />
                </>
            )}
            {moCong && (
                // Lời đồng ý dài: máy tính cho hộp rộng và cao hơn các phiếu khác, để cả lời lẫn nút Tôi đồng ý vừa một màn
                <Phieu tieuDe={t('ai.giaiThich')} onDong={() => setMoCong(false)} nut={nutMoi} className="md:max-h-[calc(100dvh-3rem)]! md:max-w-[34rem]!">
                    <CongAi>
                        <QuaCong lamTiep={() => void chay()} />
                    </CongAi>
                </Phieu>
            )}
        </div>
    );
}

/**
 * Giải thích ngay trong phiên học. coSan: thẻ đã có bài lưu, lấy về và hiện luôn sau khi người học trả lời (miễn phí, không giành tiêu điểm;
 * lấy không được thì im lặng để lại nút). tuDong: hỏi AI ngay khi hiện (Cài đặt: AI tự giải thích khi sai).
 */
export function GiaiThichTrongPhien({ cardId, tuDong, coSan }: { cardId: number; tuDong: boolean; coSan: boolean }) {
    const { d, coSan: laBanLuu, dangHoi, loi, chay } = useGiaiThich(cardId);
    const [daBam, setDaBam] = useState(false);
    const khung = useOLai(dangHoi && (daBam || !coSan));
    const daGoi = useRef(false);
    useEffect(() => {
        if (!(tuDong || coSan) || daGoi.current) return;
        daGoi.current = true;
        void chay();
    }, [tuDong, coSan, chay]);
    const bam = () => {
        setDaBam(true);
        void chay();
    };
    return (
        <div ref={khung} role="group" aria-label={t('ai.giaiThich')} tabIndex={-1} aria-live="polite" data-giai-thich-ai className={`mt-4 scroll-mb-24 outline-none ${d || dangHoi ? `${KHUNG_AI} p-2.5 pr-3.5 text-left` : ''}`}>
            {d ? (
                <div className="lb-doi">
                    <LoiGiai d={d} mienPhi={laBanLuu} />
                    {!d.reviewed && <p className="mt-3 text-label text-ink-2">{t('ai.aiVietCoTheSai')}</p>}
                </div>
            ) : dangHoi ? (
                <XuongAi coSan={coSan} />
            ) : (
                <>
                    <button type="button" onClick={bam} className={NUT_PHU_AI}>
                        <Sparkles size={18} aria-hidden="true" />
                        {t('ai.giaiThich')}
                    </button>
                    <TrangThaiHoi dangHoi={false} loi={coSan && !daBam ? null : loi} onThuLai={bam} />
                </>
            )}
        </div>
    );
}
