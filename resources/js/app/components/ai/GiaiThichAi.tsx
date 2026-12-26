// Lời giải thích từ do AI viết (người dùng 26/12/2026, docs/viec-giai-thich-chung.md): người đầu tiên bấm thì AI viết, máy chủ lưu lại, từ
// đó ai mở thẻ cũng thấy ngay trong tab Nghĩa và ví dụ, không tốn lượt. Chưa có thì là một dòng mời bấm; bấm rồi thì chữ hiện đúng chỗ đó.
// Chữ AI trả về luôn hiện như chữ (React tự thoát), không bao giờ chạy như mã.
import { Flag, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ngonNgu, t } from '../../i18n';
import { coTabAi, giaiThichTu, tachNgoac, type GiaiThichTu, type MetaAi } from '../../lib/ai';
import { giamChuyenDong } from '../../lib/chang';
import type { TheChiTiet } from '../../lib/noiDung';
import { rung } from '../../lib/rung';
import { useTaiKhoan } from '../../state/taiKhoan';
import { AudioButton } from '../AudioButton';
import { Xuong } from '../KhungXuong';
import { HopGhiChu } from '../nguPhap/HopGhiChu';
import { Phieu, useDongPhieu } from '../Phieu';
import { OViDu } from '../theTu/OViDu';
import { PhieuBaoLoi } from '../theTu/PhieuBaoLoi';
import { CongAi } from './CongAi';
import { NUT_PHU_AI, TrangThaiHoi, useHoiAi } from './KetQuaAi';

/** Còn chừng này lượt trở xuống thì nói ở dòng mời, để người học khỏi bất ngờ khi hết. */
const SAP_HET = 5;
const TEN_PHAN = 'text-label font-bold text-ink-2';

/** So hai câu ví dụ, bỏ qua hoa thường, khoảng trắng và dấu câu. */
const gonCau = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Câu ví dụ AI viết thêm mà thẻ chưa có. */
function viDuThem(d: GiaiThichTu, daCo: string[]): GiaiThichTu['examples'] {
    const cu = new Set(daCo.map(gonCau));
    return d.examples.filter((x) => !cu.has(gonCau(x.de)));
}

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
    return { d: kq?.data, dangHoi, loi, chay };
}

/** Chữ AI viết: từ trong ngoặc hiện đậm, bỏ dấu ngoặc. */
function ChuAi({ chu }: { chu: string }) {
    return tachNgoac(chu).map((p, i) => (p.dam ? <strong key={i}>{p.chu}</strong> : p.chu));
}

const TieuDeAi = ({ chu, dangViet = false }: { chu: string; dangViet?: boolean }) => (
    <h2 className={`flex items-center gap-1.5 ${TEN_PHAN}`}>
        <Sparkles size={16} aria-hidden="true" className={`shrink-0 text-lua ${dangViet ? 'animate-pulse motion-reduce:animate-none' : ''}`} />
        {chu}
    </h2>
);

/** Nghĩa và cách dùng, rồi ô Lỗi hay gặp. Bản quản trị đã duyệt thì không còn nhãn AI. */
function LoiGiai({ d }: { d: GiaiThichTu }) {
    const loi = d.common_mistakes;
    return (
        <>
            {d.reviewed ? <h2 className={TEN_PHAN}>{t('ai.giaiThichThem')}</h2> : <TieuDeAi chu={t('ai.aiGiaiThich')} />}
            {[d.meaning, d.usage].filter(Boolean).map((doan, i) => (
                <p key={i} className="mt-1.5 break-words whitespace-pre-line">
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

/** "Thêm ví dụ" và các ô câu; không có câu nào mới thì không vẽ gì. */
function ThemViDu({ children }: { children: ReactNode[] }) {
    const id = useId();
    if (children.length === 0) return null;
    return (
        <>
            <h3 id={id} className={`mt-4 mb-1.5 ${TEN_PHAN}`}>
                {t('ai.themViDu')}
            </h3>
            <ul aria-labelledby={id} className="space-y-1.5">
                {children}
            </ul>
        </>
    );
}

/** Khung chờ có hình của lời giải thích, để lúc chữ về không nhảy bố cục. */
const XuongAi = () => (
    <div data-khung-xuong>
        <TieuDeAi chu={t('ai.dangViet')} dangViet />
        <div aria-hidden="true">
            <Xuong className="mt-3 h-4 w-11/12" />
            <Xuong className="mt-2.5 h-4 w-full" />
            <Xuong className="mt-2.5 h-4 w-3/5" />
            <Xuong className="mt-4 h-20" />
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
 * Khối giải thích ở trang thẻ từ, cuối tab Nghĩa và ví dụ. Đã có bản lưu thì hiện cho mọi người. Chưa có thì mời bấm, chỉ với tài khoản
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
    // Đang có câu báo lỗi ngay bên dưới thì dòng phụ không nói lại chuyện hết lượt
    const phu = con === null || con > SAP_HET || loi ? t('ai.giaiThichMoTa') : con > 0 ? t('ai.conLuot', { n: con }) : t('ai.hetLuotHomNay');
    return (
        <div
            ref={khung}
            role="group"
            aria-label={t('ai.giaiThich')}
            tabIndex={-1}
            aria-live="polite"
            data-giai-thich-ai
            className={`scroll-mt-24 scroll-mb-24 outline-none ${d || dangHoi ? 'mt-5 border-t border-line pt-4' : 'mt-4'}`}
        >
            {d ? (
                <div className={coTuDau ? undefined : 'lb-doi'}>
                    <LoiGiai d={d} />
                    <ThemViDu>
                        {viDuThem(d, the.examples.map((x) => x.sentence)).map((x) => (
                            <OViDu key={x.de} cau={x.de} dich={[{ tieng: ngonNgu(), chu: x.vi }]} />
                        ))}
                    </ThemViDu>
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
                        className="flex min-h-16 w-full items-center gap-3 rounded-md border border-line-strong bg-sheet py-2 pr-3.5 pl-2 text-left transition-colors duration-200 hover:bg-sunken"
                    >
                        <span className="grid size-11 shrink-0 place-items-center rounded-[8px] bg-tim-tint text-lua">
                            <Sparkles size={22} aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                            <span className="block font-bold">{t('ai.giaiThich')}</span>
                            <span className="block text-label leading-snug text-ink-2">{phu}</span>
                        </span>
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
 * Giải thích ngay trong phiên học: nút phụ, không giành chỗ của nút chấm. tuDong: hỏi ngay khi hiện (Cài đặt: AI tự giải thích khi sai).
 * daCo: câu ví dụ thẻ đang hiện, để không lặp lại.
 */
export function GiaiThichTrongPhien({ cardId, tuDong, daCo }: { cardId: number; tuDong: boolean; daCo: string[] }) {
    const { d, dangHoi, loi, chay } = useGiaiThich(cardId);
    const khung = useOLai(dangHoi);
    const daGoi = useRef(false);
    useEffect(() => {
        if (!tuDong || daGoi.current) return;
        daGoi.current = true;
        void chay();
    }, [tuDong, chay]);
    return (
        <div ref={khung} role="group" aria-label={t('ai.giaiThich')} tabIndex={-1} aria-live="polite" data-giai-thich-ai className={`mt-4 scroll-mb-24 outline-none ${d || dangHoi ? 'border-t border-line pt-4 text-left' : ''}`}>
            {d ? (
                <div className="lb-doi">
                    <LoiGiai d={d} />
                    <ThemViDu>
                        {viDuThem(d, daCo).map((x) => (
                            <li key={x.de} className="flex items-center gap-3 rounded-md bg-sunken p-3">
                                <AudioButton text={x.de} label={t('nghe.viDu')} iconOnly />
                                <p className="min-w-0 leading-snug">
                                    <span lang="de" className="block font-semibold break-words">
                                        {x.de}
                                    </span>
                                    <span className="mt-0.5 block text-ink-2">{x.vi}</span>
                                </p>
                            </li>
                        ))}
                    </ThemViDu>
                    {!d.reviewed && <p className="mt-3 text-label text-ink-2">{t('ai.aiVietCoTheSai')}</p>}
                </div>
            ) : dangHoi ? (
                <XuongAi />
            ) : (
                <>
                    <button type="button" onClick={() => void chay()} className={NUT_PHU_AI}>
                        <Sparkles size={18} aria-hidden="true" />
                        {t('ai.giaiThich')}
                    </button>
                    <TrangThaiHoi dangHoi={false} loi={loi} onThuLai={() => void chay()} />
                </>
            )}
        </div>
    );
}
