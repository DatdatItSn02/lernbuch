// Chế độ thi (đề thi thử đợt 26): đề viết lại câu với từ bắt buộc (các đề luyện Viết C2). Ba màn dùng chung một cách trình bày
// câu: Teil đang làm (câu gốc, từ bắt buộc, ô viết), bước tự kiểm sau khi nộp (câu của mình đặt ngay trên câu mẫu, rồi các ô tự
// kiểm) và phần xem lại ở trang kết quả. Từ bắt buộc do máy chủ kiểm khi nộp; app chỉ báo thiếu từ ở bước tự kiểm, không báo lúc
// đang làm.
import { Check, X } from 'lucide-react';
import { useId, useState, type ReactNode, type RefObject } from 'react';
import { DuoiO } from '../../components/ThanhNhap';
import { O_GO_DUC } from '../../lib/banPhim';
import { TEN_PHAN_THI } from '../../lib/thi/cauLenh';
import type { PhanVietLai } from '../../lib/thi/deThi';
import { coTuKhoa, type BaiThi } from '../../lib/thi/trangThai';
import type { CauVietLai, KetQuaCauVietLai } from '../../lib/viet';
import { so, t } from '../../i18n';
import { SoCau } from './CauThi';
import { TamGiay } from './KhungThi';
import { DauTeil, DeBai, ToGiay } from './ToDe';

/** Câu gốc mang số, như một câu hỏi trên tờ đề. */
function CauGoc({ so: stt, chu }: { so: number; chu: string }) {
    return (
        <p className="grid grid-cols-[30px_minmax(0,1fr)] gap-1 font-semibold">
            <SoCau so={stt} />
            <span lang="de">{chu}</span>
        </p>
    );
}

/** Teil đang làm: mỗi câu gốc một ô viết tự cao theo chữ, từ bắt buộc đứng ngay dưới câu. */
export function TeilVietLai({ p, tl, onGo, tieuDe }: { p: PhanVietLai; tl: Record<string, string>; onGo: (cau: string, chu: string) => void; tieuDe: RefObject<HTMLHeadingElement | null> }) {
    const id = useId();
    // Hàng phím ä ö ü ß (máy có chuột) gõ vào ô vừa có con trỏ
    const [oNay, setONay] = useState(p.cau[0]?.id ?? '');
    return (
        <ToGiay>
            <DauTeil p={p} tieuDe={tieuDe} />
            <DeBai doan={p.de} />
            <ol className="mt-[22px] grid gap-[22px]">
                {p.cau.map((c, k) => (
                    <li key={c.id} data-cau-viet-lai={c.id}>
                        <CauGoc so={k + 1} chu={c.sentence} />
                        <div className="mt-1.5 ml-[30px]">
                            <p className="text-label text-ink-2">
                                {t('baiViet.tuKhoa', { x: '' })}
                                <b lang="de" className="rounded-[6px] bg-sunken px-1.5 py-0.5 text-[0.9375rem] font-bold text-ink">
                                    {c.keyword}
                                </b>
                            </p>
                            {/* rows chỉ dùng ở trình duyệt chưa có field-sizing; ở trình duyệt có thì ô cao theo chữ, thấp nhất hai dòng */}
                            <textarea
                                id={`${id}-${c.id}`}
                                {...O_GO_DUC}
                                autoCapitalize="sentences"
                                aria-label={t('baiViet.cauCuaBan', { n: k + 1 })}
                                rows={3}
                                maxLength={400}
                                value={tl[c.id] ?? ''}
                                onFocus={() => setONay(c.id)}
                                onChange={(e) => onGo(c.id, e.target.value)}
                                className="mt-2 block field-sizing-content min-h-[4.3rem] w-full resize-none rounded-md border-[1.5px] border-line-strong bg-sheet px-3 py-2 text-[1.0625rem] leading-[1.55] outline-none focus:border-focus focus:shadow-[0_0_0_1.5px_var(--color-focus)]"
                            />
                        </div>
                    </li>
                ))}
            </ol>
            <DuoiO oId={`${id}-${oNay}`} giaTri={tl[oNay] ?? ''} />
        </ToGiay>
    );
}

/**
 * Một câu để so: câu gốc, rồi một khung hai ngăn, câu của mình ở trên, câu mẫu ngay dưới. cuaBan null: máy này không còn giữ câu
 * đã viết (xem kết quả ở máy khác), chỉ hiện câu mẫu. Câu thiếu từ bắt buộc: ngăn của mình đổi nền kèm một dòng nói rõ từ nào.
 */
function SoVoiMau({ so: stt, c, cuaBan, coTu, children }: { so: number; c: CauVietLai; cuaBan: string | null; /** Máy chủ đã kiểm từ bắt buộc (phần xem lại). */ coTu?: boolean; children?: ReactNode }) {
    const thieu = cuaBan !== null && cuaBan !== '' && !(coTu ?? coTuKhoa(cuaBan, c.keyword));
    return (
        <li data-cau-viet-lai={c.id}>
            <CauGoc so={stt} chu={c.sentence} />
            <div className="mt-2 ml-[30px] grid gap-2">
                <div className="overflow-clip rounded-[10px] border-[1.5px] border-line leading-[1.55]">
                    {cuaBan !== null && (
                        <div data-cua-ban data-o={thieu ? 'sai' : undefined} className={`px-3.5 py-2.5 ${thieu ? 'bg-danger-tint' : ''}`}>
                            <p>
                                <span className="block text-label font-bold text-ink-2">{t('thi.vietLai.cuaBan')}</span>
                                {cuaBan ? <span lang="de">{cuaBan}</span> : <span className="text-ink-2">{t('thi.kq.boTrong')}</span>}
                            </p>
                            {thieu && (
                                <p data-thieu-tu className="mt-1.5 flex items-start gap-1.5 text-label font-semibold text-danger-ink">
                                    <X size={18} strokeWidth={2.6} aria-hidden="true" className="mt-px shrink-0" />
                                    <span>
                                        {t('thi.vietLai.thieuTu')} <b lang="de">{c.keyword}</b>
                                    </span>
                                </p>
                            )}
                        </div>
                    )}
                    <p data-cau-mau className={`bg-gp-meo-nen px-3.5 py-2.5 ${cuaBan !== null ? 'border-t-[1.5px] border-line' : ''}`}>
                        <span className="block text-label font-bold text-success-ink">{t('baiViet.cauMau')}</span>
                        <span lang="de">{c.sample}</span>
                    </p>
                </div>
                {children}
            </div>
        </li>
    );
}

const O_TU_KIEM = 'grid min-h-12 w-full grid-cols-[28px_minmax(0,1fr)] items-center gap-2.5 rounded-[10px] border-[1.5px] py-2 pr-3 pl-2.5 text-left font-semibold transition-colors duration-150';

/**
 * Bước tự kiểm sau khi nộp: từng câu của mình cạnh câu mẫu; câu có từ bắt buộc thì đánh dấu các ô tự kiểm, câu thiếu từ hay bỏ
 * trống được 0 điểm nên không có ô nào.
 */
export function TuKiemVietLai({ p, bai, onDoi, tieuDe }: { p: PhanVietLai; bai: BaiThi; onDoi: (cau: string, o: string[]) => void; tieuDe: RefObject<HTMLHeadingElement | null> }) {
    const tl = bai.tl[p.id] ?? {};
    return (
        <TamGiay rong coChan giua={false}>
            <h2 ref={tieuDe} tabIndex={-1} lang="de" className="font-display text-[1.3rem] leading-tight font-extrabold tracking-[-0.02em] outline-none">
                {`${TEN_PHAN_THI[p.skill]} · ${p.teil ?? p.ten}`}
            </h2>
            <p className="mt-1 text-ink-2">{t('thi.vietLai.cach')}</p>
            <ol className="mt-[18px] grid gap-[22px]">
                {p.cau.map((c, k) => {
                    const cau = (tl[c.id] ?? '').trim();
                    const danh = bai.vl?.[p.id]?.[c.id] ?? [];
                    return (
                        <SoVoiMau key={c.id} so={k + 1} c={c} cuaBan={cau}>
                            {coTuKhoa(cau, c.keyword) &&
                                c.checks.map((o) => {
                                    const bat = danh.includes(o.id);
                                    return (
                                        <button key={o.id} type="button" aria-pressed={bat} onClick={() => onDoi(c.id, bat ? danh.filter((x) => x !== o.id) : [...danh, o.id])} className={`${O_TU_KIEM} ${bat ? 'border-success-ink bg-gp-meo-nen' : 'border-line-strong'}`}>
                                            <i className={`grid size-7 place-items-center rounded-[7px] border-[1.5px] ${bat ? 'border-success-ink bg-success-ink text-sheet' : 'border-line-strong'}`}>
                                                <Check size={18} strokeWidth={3} aria-hidden="true" className={bat ? '' : 'opacity-0'} />
                                            </i>
                                            <span>{o.desc}</span>
                                        </button>
                                    );
                                })}
                        </SoVoiMau>
                    );
                })}
            </ol>
        </TamGiay>
    );
}

/** Phần xem lại ở trang kết quả: review là kết quả máy chủ trả lúc nộp (chỉ máy đã làm đề còn giữ); không có thì chỉ hiện câu mẫu. */
export function XemVietLai({ p, review }: { p: PhanVietLai; review: KetQuaCauVietLai[] | null }) {
    return (
        <ol className="mt-3.5 grid gap-[22px]">
            {p.cau.map((c, k) => {
                const r = review?.find((x) => x.id === c.id);
                return (
                    <SoVoiMau key={c.id} so={k + 1} c={c} cuaBan={r ? r.answer : null} coTu={r?.keyword_ok}>
                        {r && r.keyword_ok && <p className="text-label font-semibold text-ink-2 tabular-nums">{t('thi.vietLai.diemCau', { x: so(r.score), m: so(r.max) })}</p>}
                    </SoVoiMau>
                );
            })}
        </ol>
    );
}
