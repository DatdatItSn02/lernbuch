// Làm bài tập theo Lernbuch (exercises.js): chấm ngay từng câu (drive: câu sai quay lại một lần sau 4 câu, tổng kết,
// làm lại câu sai) và làm cả phiếu rồi chấm (runSheet). Mỗi câu tính lần trả lời đầu tiên; câu ôn lại chỉ để luyện.
import { KiemDapAn } from '../../components/ai/KiemDapAn';
import { nenTuGiaiThich } from '../../components/ai/NutGiaiThichTu';
import { useTaiKhoan } from '../../state/taiKhoan';
import { Check, Coins, X } from 'lucide-react';
import { HIEN_XU } from '../../lib/xu';
import { Giay, MungXong, OSoLieu } from '../../components/MungXong';
import { bia } from '../../lib/bia';
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link, useNavigate } from 'react-router';
import { AudioButton } from '../../components/AudioButton';
import { DocLoiThoai } from '../../components/nghe/DocLoiThoai';
import { NgheFile } from '../../components/nghe/NgheFile';
import { Kbd } from '../../components/Kbd';
import { chamCau, chuLuaChon, deTron, laTracNghiem, tachDe, type Diem, type LoaiCau } from '../../lib/baiTap';
import { tron } from '../../lib/luyen';
import { rung } from '../../lib/rung';
import { tiengCua, tiengDich } from '../../lib/soanMd';
import { GiaiThichViet } from '../../components/ChiCoTiengViet';
import { so, t } from '../../i18n';
import { DaiKetQua, NutDay, laGo, laNut, phimNghe, useTieuDiemTiep } from '../hoc/chung';
import { LOP_NUT_CHINH, LOP_NUT_PHU } from './chung';
import { createPortal } from 'react-dom';
import { CanhBai, NUT_TREN_CANH } from '../../components/CanhBai';
import { MotManh } from '../../components/SuaTungChu';
import { DuoiO } from '../../components/ThanhNhap';
import { mayCham, O_GO_DUC, useNutNhap } from '../../lib/banPhim';
import { cham as soTungChu, type Manh } from '../../lib/chepChinhTa';
import { NutBaoLoi } from '../../components/NutBaoLoi';
import type { LoaiMuc } from '../../lib/hoTro';
import { cauDeNghe } from '../../lib/vanBanDoc';
import { ChuMd, VanBanMd } from '../../components/VanBanMd';

/** Một câu để làm: câu bài tập, câu chia động từ hay câu Điền câu, cùng một dạng. */
export type CauChay = {
    khoa: string;
    kind: LoaiCau;
    prompt: string;
    answers: string[];
    options: string[] | null;
    options_text?: string[];
    hint: string | null;
    explanation: string | null;
    label: string | null;
    case_sensitive: boolean;
    bank: string[] | null;
    tokens: string[] | null;
    lead: string | null;
    frag: string[];
    /** Tên bộ hay chủ đề, hiện ở đầu thẻ. */
    nhom: string;
    /** Chữ để nghe (động từ, từ của câu điền): P nghe, S nghe chậm sau khi trả lời. */
    nghe?: { chu: string; url: string | null } | null;
    /** Thêm dưới câu hỏi (nghĩa của từ cần điền) và sau khi trả lời (câu đầy đủ kèm bản dịch). */
    truoc?: ReactNode;
    sau?: ReactNode;
    /** Câu bài tập điền từ, sửa lỗi: hỏi AI khi câu trả lời khác đáp án mẫu (Kiểm đáp án). */
    ai?: { exercise_id: number } | null;
    /** Mục để báo lỗi sau khi trả lời (câu bài tập). */
    baoLoi?: { loai: LoaiMuc; ma: number } | null;
    /** Bản dịch máy (giao diện khác tiếng Việt): mt = có trường đang hiện bản chưa duyệt; vi = các trường còn tiếng Việt. */
    mt?: boolean;
    vi?: string[];
    /** Đức–Anh đợt 2: không khớp đáp án mẫu thì người học tự bấm đúng hay sai. */
    tuCham?: boolean;
    /** Câu mở (kind open): viết hoặc nói, xem bài mẫu, không chấm. */
    mo?: { cach: 'write' | 'say'; viDu: boolean } | null;
    /** Lời dặn của nhóm (câu khoá học), ngữ cảnh của câu, ngữ cảnh chung và lời thoại của bộ (markdown). */
    loiDan?: string | null;
    ctx?: string | null;
    ngCanhBo?: string | null;
    loiThoai?: string | null;
    /** Đức–Anh đợt 7a: địa chỉ file âm thanh bài nghe của bộ (phát ở trên câu, không dựng lại khi sang câu kế). */
    amThanh?: string | null;
    /** Đức–Anh đợt 7b: lời thoại của bài nghe giọng máy (đọc bằng giọng có sẵn của máy). */
    docLoiThoai?: { speaker: string | null; text: string }[] | null;
};

/** tuCham: người học tự bấm "Tôi làm đúng" (máy chủ tính đúng, không cộng xu). */
export type KetQuaCau = { khoa: string; diem: Diem; traLoi: string; tuCham?: boolean };

/** Kết quả gửi lên máy chủ: xu (null là chưa biết), làm quá nhanh, chưa gửi được (mất mạng), máy chủ từ chối. */
export type DaGui = { xu: number | null; quaNhanh: boolean; chuaGui: boolean; loi: boolean };


/** Câu gõ chữ: đề có chỗ trống thì điền, đề tiếng Việt hay tiếng Anh thì dịch, còn lại (đổi câu, ghép từ) thì viết. */
const nhanGo = (de: string) => t(/_{2,}/.test(de) ? 'lamBai.dienChoTrong' : tiengCua(de) === 'de' ? 'lamBai.vietTraLoi' : 'lamBai.dichSangDuc');

const nhanCua = (c: CauChay) =>
    (c.vi?.includes('label') ? null : c.label) ?? (c.kind === 'open' ? t(c.mo?.cach === 'say' ? 'lamBai.cauNoi' : 'lamBai.cauViet') : laTracNghiem(c) ? t('lamBai.chonDapAn') : c.kind === 'order' ? t('lamBai.sapXep') : c.kind === 'fix' ? t('lamBai.suaLoi') : nhanGo(c.prompt));

/** Lời dặn của sách có hai tiếng: "Ergänzen Sie. — Complete." là câu tiếng Đức rồi câu tiếng Anh (hay bản dịch của câu đó). */
export function tachLoiDan(chu: string): [string, string | null] {
    const i = chu.indexOf(' — ');
    return i > 0 ? [chu.slice(0, i).trim(), chu.slice(i + 3).trim() || null] : [chu, null];
}

/** Đề có chỗ trống và chữ đậm; chỗ trống có thể thay bằng ô nhập (phiếu). */
export function De({ chu, oTrong }: { chu: string; oTrong?: ReactNode }) {
    return (
        <>
            {tachDe(chu).map((m, i) =>
                m.kieu === 'trong' ? (
                    <Fragment key={i}>
                        {oTrong ?? (
                            <span className="mx-0.5 inline-block w-16 border-b-2 border-ink-2 align-baseline">
                                <span className="sr-only">{t('lamBai.choTrong')}</span>
                            </span>
                        )}
                    </Fragment>
                ) : m.kieu === 'dam' ? (
                    <strong key={i}>{m.chu}</strong>
                ) : (
                    <Fragment key={i}>{m.chu}</Fragment>
                ),
            )}
        </>
    );
}

function chuBao(diem: Diem, traLoi: string, phieu = false) {
    return diem === 2 ? t('lamBai.dung') : diem === 1 ? t('lamBai.dungChu') : phieu && !traLoi ? t('lamBai.chuaLam') : t('lamBai.chuaDung');
}

/** Đáp án mẫu ít lỗi nhất so với chữ đã gõ (câu có nhiều đáp án). */
function dapAnGan(c: CauChay, traLoi: string): string {
    const loi = (a: string) => soTungChu(a, traLoi).manh.filter((m) => m.loai !== 'dung').length;
    return c.answers.reduce((x, y) => (loi(y) < loi(x) ? y : x), c.answers[0] ?? '');
}

/** Đề là một dãy số đọc từng số (0151 4455 → "null eins fünf eins …"): mỗi số một ô; không phải thì null. */
export function daySo(c: Pick<CauChay, 'kind' | 'prompt' | 'answers'>): string[] | null {
    if (!/^\d[\d ]+$/.test(c.prompt.trim())) return null;
    const ds = c.prompt.replace(/ /g, '').split('');
    return ds.length >= 3 && ds.length <= 12 && soTu(c.answers[0] ?? '') === ds.length ? ds : null;
}
const soTu = (chu: string) => chu.trim().split(/[\s,]+/).filter(Boolean).length;

/** Dãy ô số của đề: gõ tới chữ thứ mấy ô thứ ấy lật sang nền mơ; chấm xong ô đúng xanh, ô sai cam và rung nhẹ. */
function DaySo({ c, ds, daGo, manh }: { c: CauChay; ds: string[]; daGo: number; manh: Manh[] | null }) {
    const kq = manh?.filter((m) => m.dapAn !== null).map((m) => m.loai === 'dung' || m.loai === 'chinhTa');
    // Khoảng trống trong đề thành khe giữa hai cụm số
    const khe = new Set<number>();
    let n = 0;
    for (const k of c.prompt.trim()) {
        if (k === ' ') khe.add(n - 1);
        else n++;
    }
    return (
        <p role="img" aria-label={c.prompt} data-day-so className="mt-3 flex max-w-md gap-1.5 [perspective:600px]">
            {ds.map((x, i) => {
                const o = kq ? (kq[i] ? 'dung' : 'sai') : i < daGo ? 'go' : 'trong';
                return (
                    <span
                        key={`${i}-${o}`}
                        aria-hidden="true"
                        data-o={o}
                        className={`grid h-13 min-w-0 flex-1 place-items-center rounded-md font-display text-headline font-extrabold ${khe.has(i) ? 'mr-2.5' : ''} ${
                            o === 'dung'
                                ? 'bg-[oklch(43%_0.09_165)] text-[oklch(97.5%_0.008_75)]'
                                : o === 'sai'
                                  ? 'lb-lac bg-[oklch(50%_0.13_45)] text-[oklch(97.5%_0.008_75)]'
                                  : o === 'go'
                                    ? 'lb-lat bg-nhan text-on-nhan'
                                    : 'bg-on-box/12 text-on-box inset-ring inset-ring-on-box/25'
                        }`}
                    >
                        {x}
                    </span>
                );
            })}
        </p>
    );
}

/** Đáp án của một câu; đáp án là lựa chọn có bản dịch thì hiện bản dịch. */
function DapAn({ c }: { c: CauChay }) {
    const goc = c.answers[0] ?? '';
    const hien = chuLuaChon(c, goc);
    return <span lang={hien === goc ? 'de' : tiengDich(hien)}>{hien}</span>;
}

/** Sau khi trả lời: đáp án (khi sai hoặc có lời giải), lời giải, phần thêm. */
function SauTraLoi({ c, diem, traLoi }: { c: CauChay; diem: Diem; traLoi: string }) {
    const { toi } = useTaiKhoan();
    const cauDung = cauDeNghe(c);
    return (
        <>
            {/* Đợt 18a: đúng sai nằm ở dải kết quả dưới đáy; ở đây sửa từng chữ (câu chọn đáp án đã tô ngay ở lựa chọn) */}
            {traLoi && diem < 2 && !laTracNghiem(c) && (
                <ul lang="de" aria-label={t('oGo.suaTungChu')} data-sua-tung-chu className="mt-3 mb-3 flex flex-wrap gap-x-3 gap-y-1">
                    {soTungChu(dapAnGan(c, traLoi), traLoi).manh.map((m, i) => (
                        <MotManh key={i} m={m} />
                    ))}
                </ul>
            )}
            {(diem < 2 || c.explanation) && (
                <p className="mt-2">
                    <span className="font-semibold">{`${t('lamBai.dapAn')} `}</span>
                    <DapAn c={c} />
                </p>
            )}
            {c.explanation && (
                <GiaiThichViet viet={c.vi?.includes('explanation') ?? false} className="mt-1 text-ink-2">
                    {c.explanation}
                </GiaiThichViet>
            )}
            {c.ai && diem < 2 && <KiemDapAn than={c.ai} traLoi={traLoi} tuDong={nenTuGiaiThich(toi, true)} />}
            {c.baoLoi && <NutBaoLoi loai={c.baoLoi.loai} ma={c.baoLoi.ma} />}
            {c.nghe && (
                <div className="mt-3 flex gap-2">
                    <AudioButton text={c.nghe.chu} url={c.nghe.url} label={t('lamBai.phatAm')} shortcut="P" />
                    <AudioButton text={c.nghe.chu} url={c.nghe.url} slow label={t('nghe.cham')} shortcut="S" />
                </div>
            )}
            {!c.nghe && cauDung && (
                <div className="mt-3">
                    <AudioButton text={cauDung} label={t('nghe.ngheCauDung')} shortcut="P" />
                </div>
            )}
            {c.sau}
        </>
    );
}

/** Sắp xếp: bấm từ để đặt vào câu, bấm lại để bỏ ra; phím 1–9 đặt từ, Backspace bỏ từ cuối. */
function SapXep({ c, khoa, coPhim, onDoi }: { c: CauChay; khoa: boolean; coPhim: boolean; onDoi: (giaTri: string, du: boolean) => void }) {
    const manh = useMemo(() => tron((c.tokens ?? []).map((chu, i) => ({ chu, i }))), [c.tokens]);
    const [da, setDa] = useState<number[]>([]);
    const con = manh.filter((m) => !da.includes(m.i));

    const doi = (moi: number[]) => {
        setDa(moi);
        const chu = [c.lead ?? '', ...moi.map((i) => (c.tokens ?? [])[i])].filter(Boolean).join(' ');
        onDoi(chu, moi.length === manh.length);
    };

    useLayoutEffect(() => {
        if (!coPhim || khoa) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey || laGo(e.target)) return;
            if (/^[1-9]$/.test(e.key)) {
                const m = con[Number(e.key) - 1];
                if (m) {
                    e.preventDefault();
                    doi([...da, m.i]);
                }
            } else if (e.key === 'Backspace' && da.length > 0) {
                e.preventDefault();
                doi(da.slice(0, -1));
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    return (
        <div>
            <div aria-label={t('lamBai.cauCuaBan')} role="group" className="flex min-h-14 flex-wrap items-center gap-1.5 rounded-md border-[1.5px] border-dashed border-line-strong p-2">
                {c.lead && (
                    <span lang="de" className="rounded-md bg-sunken px-3 py-2 font-semibold">
                        {c.lead}
                    </span>
                )}
                {da.map((i, k) => (
                    <button
                        key={`${i}-${k}`}
                        type="button"
                        lang="de"
                        disabled={khoa}
                        onClick={() => doi(da.filter((x) => x !== i))}
                        aria-label={t('lamBai.boTu', { tu: (c.tokens ?? [])[i] })}
                        className="min-h-11 rounded-md border border-tim bg-tim-tint px-3 font-semibold disabled:cursor-default"
                    >
                        {(c.tokens ?? [])[i]}
                    </button>
                ))}
                {da.length === 0 && !c.lead && <span className="px-1 text-label text-ink-2">{t('lamBai.bamTu')}</span>}
            </div>
            <div role="group" aria-label={t('lamBai.cacTu')} className="mt-3 flex flex-wrap gap-1.5">
                {con.map((m, k) => (
                    <button
                        key={m.i}
                        type="button"
                        lang="de"
                        disabled={khoa}
                        onClick={() => doi([...da, m.i])}
                        aria-label={t('lamBai.themTu', { tu: m.chu })}
                        className="flex min-h-11 items-center gap-2 rounded-md border border-line bg-sheet px-3 font-semibold hover:border-line-strong hover:bg-sunken disabled:cursor-default"
                    >
                        {m.chu}
                        {coPhim && k < 9 && <Kbd>{String(k + 1)}</Kbd>}
                    </button>
                ))}
            </div>
        </div>
    );
}

/** Ô gõ: từ cho sẵn bấm để chèn; phím ä ö ü ß ở dưới ô (máy có chuột) hay trên thanh nhập (máy chạm). */
function OGo({ c, giaTri, onDoi, khoa, oRef, nhan }: { c: CauChay; giaTri: string; onDoi: (v: string) => void; khoa: boolean; oRef: RefObject<HTMLInputElement | null>; nhan: string }) {
    const chen = (chu: string) => {
        const o = oRef.current;
        if (!o || khoa) return;
        onDoi(giaTri ? `${giaTri.replace(/\s*$/, ' ')}${chu}` : chu);
        requestAnimationFrame(() => o.focus());
    };
    return (
        <>
            {c.bank && c.bank.length > 0 && (
                <div role="group" aria-label={t('lamBai.tuChoSan')} className="mt-3 flex flex-wrap gap-1.5">
                    {c.bank.map((w) => (
                        <button
                            key={w}
                            type="button"
                            lang="de"
                            tabIndex={-1}
                            disabled={khoa}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => chen(w)}
                            className="min-h-11 rounded-md border border-line bg-sheet px-3 font-semibold hover:bg-sunken disabled:opacity-60"
                        >
                            {w}
                        </button>
                    ))}
                </div>
            )}
            <input
                ref={oRef}
                type="text"
                {...O_GO_DUC}
                enterKeyHint="done"
                value={giaTri}
                onChange={(e) => onDoi(e.target.value)}
                readOnly={khoa}
                aria-label={nhan}
                className="mt-3 min-h-12 w-full rounded-md border-[1.5px] border-line-strong bg-paper px-3 text-title outline-offset-2 read-only:bg-sunken"
            />
            <DuoiO oRef={oRef} giaTri={giaTri} khoa={khoa} />
        </>
    );
}

/** Một câu ở cách chấm ngay: chọn, xếp hay gõ; Enter kiểm tra, rồi Enter (hoặc Space) sang câu sau. */
function MotCau({
    c,
    onLai,
    hienNhom,
    onTraLoi,
    onTiep,
    khungDe,
}: {
    c: CauChay;
    onLai: boolean;
    hienNhom: boolean;
    /** Đợt 18a: khối chữ của cảnh ảnh trên đầu màn; đề bài vẽ vào đó (ảnh không dựng lại khi sang câu). */
    khungDe: HTMLElement | null;
    onTraLoi: (diem: Diem, traLoi: string, tuCham?: boolean) => void;
    onTiep: (diem: Diem) => void;
}) {
    const tn = laTracNghiem(c);
    const mo = c.kind === 'open';
    const [go, setGo] = useState(c.kind === 'fix' ? deTron(c.prompt) : '');
    const [viet, setViet] = useState('');
    const [xep, setXep] = useState({ chu: '', du: false });
    // cho: câu tự chấm trả lời chưa khớp mẫu, đang chờ người học bấm đúng hay sai
    const [kq, setKq] = useState<{ diem: Diem; traLoi: string; chon?: number; cho?: boolean } | null>(null);
    const oGo = useRef<HTMLInputElement>(null);
    const oViet = useRef<HTMLTextAreaElement>(null);
    const nutTiep = useTieuDiemTiep(kq !== null);

    const tra = useCallback(
        (traLoi: string, chon?: number) => {
            if (kq) return;
            if (mo) {
                // Câu mở: không chấm, xem bài mẫu
                const chu = traLoi.trim().slice(0, 500) || '-';
                setKq({ diem: 2, traLoi: chu });
                onTraLoi(2, chu);
                return;
            }
            const diem = traLoi ? chamCau(c, traLoi) : 0;
            if (c.tuCham && traLoi && diem < 2) {
                setKq({ diem, traLoi, chon, cho: true });
                return;
            }
            rung(diem === 2 ? 'dung' : diem === 1 ? 'cham' : 'sai');
            setKq({ diem, traLoi, chon });
            onTraLoi(diem, traLoi);
        },
        [kq, c, mo, onTraLoi],
    );

    const tuCham = (dung: boolean) => {
        if (!kq?.cho) return;
        const diem: Diem = dung ? 2 : kq.diem;
        setKq({ diem, traLoi: kq.traLoi });
        onTraLoi(diem, kq.traLoi, dung || undefined);
    };

    const kiem = useCallback(() => {
        if (kq) return;
        if (mo) {
            tra(viet);
            return;
        }
        if (c.kind === 'order') {
            if (xep.du) tra(xep.chu);
            return;
        }
        const v = go.trim();
        if (!v) {
            oGo.current?.focus();
            return;
        }
        tra(v);
    }, [kq, c.kind, mo, viet, xep, go, tra]);

    useEffect(() => {
        if (c.kind === 'fix') oGo.current?.select();
        else oGo.current?.focus();
    }, [c.kind]);

    useLayoutEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const doc = c.nghe ?? (kq ? { chu: cauDeNghe(c), url: null } : null);
            if (kq && doc?.chu && phimNghe(e, doc.chu, doc.url)) return;
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (!kq && tn && /^[1-6]$/.test(e.key) && !laGo(e.target)) {
                const i = Number(e.key) - 1;
                if (i < (c.options ?? []).length) {
                    e.preventDefault();
                    tra((c.options ?? [])[i], i);
                }
            } else if (!kq && e.key === 'Enter' && !tn && !laNut(e.target) && !(e.target instanceof HTMLTextAreaElement)) {
                e.preventDefault();
                kiem();
            } else if (kq && !kq.cho && (e.key === 'Enter' || e.key === ' ') && !laNut(e.target)) {
                e.preventDefault();
                onTiep(kq.diem);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [kq, tn, c, kiem, tra, onTiep]);

    const lenh = c.loiDan ? tachLoiDan(c.loiDan) : null;
    const goChu = !tn && !mo && c.kind !== 'order';
    useNutNhap(
        kq
            ? null
            : goChu
              ? { nhan: t('luyen.kiemTra'), onClick: kiem, disabled: go.trim() === '' }
              : mo && c.mo?.cach !== 'say'
                ? { nhan: t('lamBai.xemBaiMau'), onClick: kiem }
                : null,
    );
    const day = goChu ? daySo(c) : null;
    const manh = day && kq ? soTungChu(dapAnGan(c, kq.traLoi), kq.traLoi).manh : null;
    const soDung = manh?.filter((m) => m.dapAn !== null && (m.loai === 'dung' || m.loai === 'chinhTa')).length ?? 0;

    const deBai = (
        <>
            {/* Đợt 27i: một dòng yêu cầu. Tên bộ chỉ hiện khi lượt trộn nhiều bộ (Luyện nhanh, Ôn câu sai) */}
            {(hienNhom || onLai) && (
                <p className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-on-box/80">
                    {hienNhom && <span>{c.nhom}</span>}
                    {onLai && <span className="rounded-sm bg-nhan px-2 py-0.5 font-bold text-on-nhan">{t('hoc.onLai')}</span>}
                </p>
            )}
            <h1 className="leading-snug font-semibold break-words" data-loi-dan={c.loiDan ? '' : undefined}>
                {lenh ? (
                    <>
                        <span lang="de">
                            <ChuMd chu={lenh[0]} />
                        </span>
                        {lenh[1] && (
                            <span lang={tiengDich(lenh[1])} className="font-normal text-on-box/80">
                                {' '}
                                <ChuMd chu={lenh[1]} />
                            </span>
                        )}
                    </>
                ) : (
                    nhanCua(c)
                )}
            </h1>
            {day ? (
                <DaySo c={c} ds={day} daGo={soTu(go)} manh={manh} />
            ) : (
                c.prompt && (
                    <p lang="de" className="mt-2 font-display text-headline font-bold break-words [&_span]:border-on-box">
                        <De chu={c.prompt} />
                    </p>
                )
            )}
            {c.hint && (
                <p lang={c.vi?.includes('hint') ? 'vi' : undefined} className="mt-2 text-on-box/80">
                    {c.hint}
                </p>
            )}
            {goChu && kq?.diem === 2 && !kq.cho && !onLai && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
                    <Giay n={24} />
                </div>
            )}
        </>
    );

    return (
        <main data-tra-loi className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-5 pt-4 pb-48 md:px-1">
            {khungDe && createPortal(deBai, khungDe)}
            {c.ngCanhBo && (
                <section aria-label={t('lamBai.docTruoc')} className="mb-4 rounded-md border border-line bg-sheet px-5 py-4" data-ngu-canh-bo>
                    <VanBanMd chu={c.ngCanhBo} lang="de" />
                </section>
            )}
            {c.loiThoai && (
                <details className="mb-4 rounded-md border border-line bg-sheet px-5 py-3" data-loi-thoai>
                    <summary className="cursor-pointer font-semibold">{t('lamBai.loiThoai')}</summary>
                    {!c.amThanh && !c.docLoiThoai && <p className="mt-2 text-label text-ink-2">{t('lamBai.chuaCoAmThanh')}</p>}
                    <VanBanMd chu={c.loiThoai} lang="de" className="mt-3" />
                </details>
            )}
            <article>
                <div>
                    {c.ctx && <VanBanMd chu={c.ctx} lang="de" className="mb-3 rounded-md bg-sunken px-3 py-2" />}
                    {c.truoc}

                    <div className={c.truoc ? 'mt-3' : ''}>
                        {tn ? (
                            <div role="group" aria-label={t('lamBai.cacDapAn')} className="grid gap-2">
                                {(c.options ?? []).map((chu, i) => {
                                    const laDung = kq !== null && c.answers.includes(chu);
                                    const laSai = kq?.chon === i && !laDung;
                                    return (
                                        <button
                                            key={chu}
                                            type="button"
                                            onClick={() => tra(chu, i)}
                                            disabled={kq !== null}
                                            aria-keyshortcuts={String(i + 1)}
                                            className={`flex min-h-12 items-center gap-3 rounded-md border-[1.5px] px-3 py-2 text-left lg:min-h-13 lg:px-4 transition-colors duration-200 ${
                                                laDung ? 'border-success-ink bg-gp-meo-nen font-bold' : laSai ? 'border-danger bg-danger-tint' : 'border-line bg-sheet hover:border-line-strong hover:bg-sunken'
                                            } disabled:cursor-default`}
                                        >
                                            <Kbd>{String(i + 1)}</Kbd>
                                            <span className="min-w-0 flex-1 break-words">{chuLuaChon(c, chu)}</span>
                                            {laDung && <Check size={22} strokeWidth={2.75} aria-hidden="true" className="shrink-0 text-success-ink" />}
                                            {laSai && <X size={22} strokeWidth={2.75} aria-hidden="true" className="shrink-0 text-danger-ink" />}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : mo ? (
                            c.mo?.cach === 'say' ? (
                                <p className="text-ink-2">{t('lamBai.noiTo')}</p>
                            ) : (
                                <label className="block">
                                    <span className="mb-1 block text-label font-semibold text-ink-2">{t('lamBai.vietO')}</span>
                                    <textarea
                                        ref={oViet}
                                        {...O_GO_DUC}
                                        rows={4}
                                        maxLength={500}
                                        value={viet}
                                        disabled={kq !== null}
                                        onChange={(e) => setViet(e.target.value)}
                                        className="w-full rounded-md border border-line-strong bg-sheet px-3 py-2"
                                    />
                                </label>
                            )
                        ) : c.kind === 'order' ? (
                            <SapXep c={c} khoa={kq !== null} coPhim onDoi={(chu, du) => setXep({ chu, du })} />
                        ) : (
                            <OGo c={c} giaTri={go} onDoi={setGo} khoa={kq !== null} oRef={oGo} nhan={t('luyen.traLoi')} />
                        )}
                        {mo && c.mo?.cach !== 'say' && <DuoiO oRef={oViet} giaTri={viet} khoa={kq !== null} />}
                        {/* Các ô số trên đề đã sáng lên theo chữ đang gõ: con số chỉ để đọc lên */}
                        {day && !kq && <p className="sr-only">{t('oGo.soSo', { n: Math.min(soTu(go), day.length), tong: day.length })}</p>}
                        {!kq && !tn && !mo && (
                            <button
                                type="button"
                                onClick={() => tra('')}
                                className="mt-3 min-h-11 rounded-md border border-line px-3 text-label font-semibold hover:bg-sunken"
                            >
                                {t('luyen.xemDapAn')}
                            </button>
                        )}
                    </div>

                    {kq?.cho ? (
                        <div className="mt-4" data-tu-cham>
                            <p>{t('lamBai.khongChamChac')}</p>
                            <ul className="mt-2 list-disc pl-5">
                                {c.answers.map((a) => (
                                    <li key={a} lang="de" className="break-words">
                                        {a}
                                    </li>
                                ))}
                            </ul>
                            <div className="mt-3 flex flex-wrap gap-2">
                                <button type="button" onClick={() => tuCham(true)} className={LOP_NUT_CHINH}>
                                    {t('lamBai.toiDung')}
                                </button>
                                <button type="button" onClick={() => tuCham(false)} className={LOP_NUT_PHU}>
                                    {t('lamBai.toiSai')}
                                </button>
                            </div>
                        </div>
                    ) : kq && mo ? (
                        <div className="mt-4" data-bai-mau>
                            <p className="font-semibold">{t(c.mo?.viDu ? 'lamBai.viDu' : 'lamBai.baiMau')}</p>
                            <p lang="de" className="mt-1 break-words whitespace-pre-line">
                                {c.answers[0]}
                            </p>
                        </div>
                    ) : (
                        kq && <SauTraLoi c={c} diem={kq.diem} traLoi={kq.traLoi} />
                    )}
                    {c.mt && <p className="mt-4 text-label text-ink-2">{t('chung.dichMay')}</p>}
                </div>
            </article>
            {kq?.cho ? null : kq && !mo ? (
                <DaiKetQua
                    diem={kq.diem}
                    chu={chuBao(kq.diem, kq.traLoi)}
                    phu={manh && kq.diem < 2 ? t('oGo.dungSo', { n: soDung, tong: manh.filter((m) => m.dapAn !== null).length }) : undefined}
                    nutRef={nutTiep}
                    onTiep={() => onTiep(kq.diem)}
                >
                    {t('luyen.tiep')} <Kbd>{t('phim.enter')}</Kbd>
                </DaiKetQua>
            ) : kq ? (
                <NutDay nutRef={nutTiep} onClick={() => onTiep(kq.diem)}>
                    {t('luyen.tiep')} <Kbd>{t('phim.enter')}</Kbd>
                </NutDay>
            ) : (
                !tn && (
                    <NutDay onClick={kiem} disabled={c.kind === 'order' && !xep.du}>
                        {mo ? t('lamBai.xemBaiMau') : t('luyen.kiemTra')} <Kbd>{t('phim.enter')}</Kbd>
                    </NutDay>
                )
            )}
        </main>
    );
}

/** Dòng xu và tình trạng gửi kết quả ở cuối lượt. */
function DongXu({ daGui }: { daGui: DaGui | null }) {
    if (!daGui) return <p className="mt-3 text-label text-ink-2">{t('chung.dangTai')}</p>;
    return (
        <>
            {HIEN_XU && daGui.xu !== null && (
                <p className="mt-3 flex items-center gap-2 font-semibold">
                    <Coins size={20} aria-hidden="true" />
                    {t('lamBai.xu', { n: so(daGui.xu) })}
                </p>
            )}
            {HIEN_XU && daGui.quaNhanh && <p className="mt-1 text-label text-ink-2">{t('lamBai.quaNhanh')}</p>}
            {daGui.chuaGui && <p className="mt-1 text-label text-ink-2">{t('lamBai.chuaGui')}</p>}
            {daGui.loi && (
                <p role="alert" className="mt-1 text-label font-semibold text-danger">
                    {t('lamBai.loiGui')}
                </p>
            )}
        </>
    );
}

function DanhSachSai({ ds }: { ds: CauChay[] }) {
    if (ds.length === 0) return null;
    return (
        <section aria-labelledby="can-on" className="mt-8">
            <h2 id="can-on" className="text-title font-bold">
                {t('lamBai.canOnLai')}
            </h2>
            <ul className="mt-2 divide-y divide-line">
                {ds.map((c) => (
                    <li key={c.khoa} className="py-3">
                        {c.prompt && (
                            <p lang="de" className="break-words">
                                <De chu={c.prompt} />
                            </p>
                        )}
                        <p className="font-bold">
                            <DapAn c={c} />
                        </p>
                        {c.explanation && (
                            <GiaiThichViet viet={c.vi?.includes('explanation') ?? false} className="text-label text-ink-2">
                                {c.explanation}
                            </GiaiThichViet>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    );
}

/**
 * Chấm ngay từng câu (Lernbuch drive): câu sai lần đầu quay lại một lần sau 4 câu (chỉ để luyện); xong thì gửi kết quả
 * lần đầu của từng câu, tổng kết số câu đúng ngay lần đầu, xu, câu cần ôn lại.
 */
export function ChayBai({
    cau,
    ve,
    onCham,
    onXong,
    onLamLai,
    onLuyenTiep,
    ghiChu,
    nhung,
}: {
    cau: CauChay[];
    ve: string;
    onCham?: (c: CauChay, diem: Diem, traLoi: string) => void;
    onXong: (kq: KetQuaCau[]) => Promise<DaGui>;
    onLamLai: (sai: CauChay[]) => void;
    onLuyenTiep?: () => void;
    ghiChu?: string;
    /** Đợt 12: nhúng vào trình học từng bước: không thanh trên, hết câu gửi kết quả rồi gọi onXong thay màn tổng kết. */
    nhung?: {
        onXong: (kq: { dung: number; tong: number; sai: number }) => void;
        /** Đợt 18a: nút đóng, tiến độ, nút xem cả bài của trình học, đặt trên dải ảnh. */
        dau?: ReactNode;
        /** Ảnh cạnh câu hỏi (tên ở lib/bia.ts). */
        anh?: string;
    };
}) {
    const navigate = useNavigate();
    const [hang, setHang] = useState(() => cau.map((c) => ({ c, onLai: false })));
    const [vt, setVt] = useState(0);
    const [xong, setXong] = useState(0);
    const [kq, setKq] = useState<Record<string, KetQuaCau>>({});
    const [daGui, setDaGui] = useState<DaGui | null>(null);
    const daGoiXong = useRef(false);
    const [khungDe, setKhungDe] = useState<HTMLDivElement | null>(null);
    const nhieuBo = cau.some((c) => c.nhom !== cau[0].nhom);
    const het = vt >= hang.length;
    const muc = het ? null : hang[vt];

    useLayoutEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !e.ctrlKey && !e.metaKey && !e.altKey) navigate(ve);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [navigate, ve]);

    // Xong: gửi lần trả lời đầu của từng câu, theo thứ tự ban đầu
    useEffect(() => {
        if (!het || daGoiXong.current) return;
        daGoiXong.current = true;
        void onXong(cau.map((c) => kq[c.khoa] ?? { khoa: c.khoa, diem: 0, traLoi: '' })).then(setDaGui);
    }, [het, cau, kq, onXong]);

    const traLoi = useCallback(
        (c: CauChay, diem: Diem, chu: string, tuCham?: boolean) => {
            if (kq[c.khoa]) return;
            setKq((x) => ({ ...x, [c.khoa]: { khoa: c.khoa, diem, traLoi: chu, ...(tuCham ? { tuCham: true } : {}) } }));
            onCham?.(c, diem, chu);
        },
        [kq, onCham],
    );

    const tiep = (diem: Diem) => {
        if (!muc) return;
        if (diem === 0 && !muc.onLai) setHang((h) => [...h.slice(0, vt + 4), { c: muc.c, onLai: true }, ...h.slice(vt + 4)]);
        else if (!muc.onLai || diem > 0) setXong((x) => Math.min(cau.length, x + 1));
        setVt((v) => v + 1);
    };

    const pct = cau.length === 0 ? 0 : Math.round(((het ? cau.length : xong) / cau.length) * 100);
    // Câu mở không tính vào tỉ số
    const tinh = cau.filter((c) => c.kind !== 'open');
    const dung = tinh.filter((c) => kq[c.khoa]?.diem === 2);
    const sai = tinh.filter((c) => kq[c.khoa]?.diem !== 2);
    const daBaoNhung = useRef(false);
    useEffect(() => {
        if (!nhung || !het || !daGui || daBaoNhung.current) return;
        daBaoNhung.current = true;
        nhung.onXong({ dung: dung.length, tong: tinh.length, sai: sai.length });
    }, [nhung, het, daGui, dung.length, tinh.length, sai.length]);

    return (
        // Lộ trình học đợt 5: nhúng thì nằm trong khung của trình học (không chiếm cả màn, không nền riêng)
        <div className={nhung ? `${het ? '' : 'lb-hai'} flex flex-1 flex-col text-ink` : `${het ? '' : 'lb-hai'} flex min-h-dvh flex-col bg-paper text-ink`}>
            {!het && (
                <CanhBai
                    ten={nhung?.anh ?? 'lt-bai-tap'}
                    dau={
                        nhung?.dau ? (
                            nhung.dau
                        ) : (
                            <>
                                {/* Nhúng trong trình học trên máy tính: nút rời bài nằm ở cột các bước */}
                                {!nhung && (
                                    <Link to={ve} aria-label={t('lamBai.thoat')} className={NUT_TREN_CANH}>
                                        <X size={24} aria-hidden="true" />
                                    </Link>
                                )}
                                <div
                                    role="progressbar"
                                    aria-label={t('lamBai.tienDo')}
                                    aria-valuemin={0}
                                    aria-valuemax={cau.length}
                                    aria-valuenow={xong}
                                    className="h-2 flex-1 overflow-hidden rounded-sm bg-[color-mix(in_oklch,var(--color-box)_70%,transparent)]"
                                >
                                    <div className="h-full bg-nhan transition-[width] duration-300" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="rounded-sm bg-box px-2 py-0.5 text-label font-semibold text-on-box tabular-nums">{`${xong}/${cau.length}`}</span>
                            </>
                        )
                    }
                >
                    <div ref={setKhungDe} className="relative isolate" />
                </CanhBai>
            )}
            {muc?.c.amThanh ? (
                <div className="mx-auto w-full max-w-[640px] px-4 pt-4" data-am-thanh-bo>
                    <NgheFile src={muc.c.amThanh} nhan={t('lamBai.ngheBaiNghe')} />
                </div>
            ) : (
                muc?.c.docLoiThoai && (
                    <div className="mx-auto w-full max-w-[640px] px-4 pt-4" data-am-thanh-bo>
                        <DocLoiThoai lines={muc.c.docLoiThoai} />
                    </div>
                )
            )}
            {muc ? (
                <MotCau key={vt} khungDe={khungDe} c={muc.c} onLai={muc.onLai} hienNhom={nhieuBo} onTraLoi={(d, chu, tc) => traLoi(muc.c, d, chu, tc)} onTiep={tiep} />
            ) : nhung ? (
                <main className="mx-auto w-full max-w-[640px] flex-1 px-5 py-6">
                    <DongXu daGui={daGui} />
                </main>
            ) : (
                <main className="lb-hai-xong mx-auto w-full max-w-[640px] flex-1 pb-6">
                    {/* Đợt 12: màn tổng kết có ảnh ăn mừng (design/mau/xong-phien.html); đúng hết thì bản lớn */}
                    <MungXong
                        bia={bia('dinh-nui')}
                        tua={
                            tinh.length === 0
                                ? t('lamBai.daXong')
                                : sai.length === 0
                                  ? t('lamBai.dungHet', { tong: so(tinh.length) })
                                  : t('lamBai.ketQua', { ok: so(dung.length), tong: so(tinh.length) })
                        }
                        phu={ghiChu}
                        kieu={tinh.length > 0 && sai.length === 0 ? 'lon' : 'thuong'}
                        dong={{ to: ve }}
                        tenDong={t('lamBai.thoat')}
                    />
                    <div className="px-5 pt-3.5 md:px-0" data-xong-chi-tiet>
                    {tinh.length > 0 && (
                        <OSoLieu
                            ds={[
                                { so: dung.length, nhan: t('xongL.cauDung') },
                                { so: sai.length, nhan: t('xongL.cauCanOn') },
                                { so: tinh.length, nhan: t('xongL.cauDaLam') },
                            ]}
                        />
                    )}
                    <DongXu daGui={daGui} />
                    <DanhSachSai ds={sai} />
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                        {sai.length > 0 && (
                            <button type="button" onClick={() => onLamLai(sai)} className={LOP_NUT_CHINH}>
                                {t('lamBai.lamLaiSai', { n: so(sai.length) })}
                            </button>
                        )}
                        {onLuyenTiep && (
                            <button type="button" onClick={onLuyenTiep} className={sai.length > 0 ? LOP_NUT_PHU : LOP_NUT_CHINH}>
                                {t('lamBai.luyenTiep')}
                            </button>
                        )}
                        <Link to={ve} className={LOP_NUT_PHU}>
                            {t('chung.quayLai')}
                        </Link>
                    </div>
                    </div>
                </main>
            )}
        </div>
    );
}

/** Một dòng của phiếu: chọn (bấm lại để bỏ), xếp, hay gõ; một chỗ trống thì ô gõ nằm ngay trong câu. */
function DongPhieu({
    c,
    so: thuTu,
    giaTri,
    onDoi,
    diem,
    oRef,
    onEnter,
    hienGoiY,
}: {
    c: CauChay;
    so: number;
    giaTri: string;
    onDoi: (v: string, du: boolean) => void;
    diem: Diem | null;
    oRef: (o: HTMLInputElement | null) => void;
    onEnter: () => void;
    hienGoiY: boolean;
}) {
    const tn = laTracNghiem(c);
    const khoa = diem !== null;
    const motCho = c.kind !== 'fix' && !tn && c.kind !== 'order' && (c.prompt.match(/_{2,}/g) ?? []).length === 1;
    const oNho = useRef<HTMLInputElement | null>(null);
    const nhan = t('lamBai.cau', { n: thuTu });
    const oNhap = (rong: boolean) => (
        <input
            ref={(o) => {
                oNho.current = o;
                oRef(o);
            }}
            type="text"
            {...O_GO_DUC}
            value={giaTri}
            onChange={(e) => onDoi(e.target.value, e.target.value.trim() !== '' && (c.kind !== 'fix' || e.target.value.trim() !== deTron(c.prompt)))}
            onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey) {
                    e.preventDefault();
                    onEnter();
                }
            }}
            readOnly={khoa}
            aria-label={nhan}
            className={`min-h-11 rounded-md border-[1.5px] border-line-strong bg-paper px-2 read-only:bg-sunken ${rong ? 'w-full' : 'mx-1 w-36 align-baseline'}`}
        />
    );

    return (
        <li className="flex gap-3 border-b border-line py-3">
            <span className="w-7 shrink-0 pt-2 text-right font-semibold text-ink-2 tabular-nums">{thuTu}</span>
            <div className="min-w-0 flex-1">
                {hienGoiY && c.hint && (
                    <p lang={c.vi?.includes('hint') ? 'vi' : undefined} className="text-label text-ink-2">
                        {c.hint}
                    </p>
                )}
                {c.prompt && (
                    <p lang="de" className="break-words leading-loose">
                        <De chu={c.prompt} oTrong={motCho ? oNhap(false) : undefined} />
                    </p>
                )}
                {tn ? (
                    <div role="group" aria-label={nhan} className="mt-1 flex flex-wrap gap-1.5">
                        {(c.options ?? []).map((chu) => {
                            const on = giaTri === chu;
                            const dungO = khoa && c.answers.includes(chu);
                            const saiO = khoa && on && !dungO;
                            return (
                                <button
                                    key={chu}
                                    type="button"
                                    aria-pressed={on}
                                    disabled={khoa}
                                    onClick={() => onDoi(on ? '' : chu, !on)}
                                    className={`min-h-11 rounded-md border-[1.5px] px-3 font-semibold transition-colors duration-200 disabled:cursor-default ${
                                        dungO ? 'border-success-ink bg-gp-meo-nen' : saiO ? 'border-danger bg-danger-tint' : on ? 'border-ink bg-tim-tint' : 'border-line hover:border-line-strong'
                                    }`}
                                >
                                    {chuLuaChon(c, chu)}
                                </button>
                            );
                        })}
                    </div>
                ) : c.kind === 'order' ? (
                    <div className="mt-1">
                        <SapXep c={c} khoa={khoa} coPhim={false} onDoi={onDoi} />
                    </div>
                ) : (
                    <>
                        {!motCho && <div className="mt-1">{oNhap(true)}</div>}
                        <DuoiO oRef={oNho} giaTri={giaTri} khoa={khoa} />
                        {c.bank && c.bank.length > 0 && (
                            <div role="group" aria-label={t('lamBai.tuChoSan')} className="mt-2 flex flex-wrap gap-1.5">
                                {c.bank.map((w) => (
                                    <button
                                        key={w}
                                        type="button"
                                        lang="de"
                                        tabIndex={-1}
                                        disabled={khoa}
                                        onClick={() => {
                                            const moi = giaTri ? `${giaTri.replace(/\s*$/, ' ')}${w}` : w;
                                            onDoi(moi, true);
                                            oNho.current?.focus();
                                        }}
                                        className="min-h-11 rounded-md border border-line px-3 font-semibold hover:bg-sunken disabled:opacity-60"
                                    >
                                        {w}
                                    </button>
                                ))}
                            </div>
                        )}
                    </>
                )}
                {diem !== null && (
                    <div>
                        <p className={`mt-2 flex items-center gap-2 font-bold ${diem === 2 ? 'text-success-ink' : diem === 1 ? 'text-warning-ink' : 'text-danger-ink'}`}>
                            {diem === 0 ? <X size={18} aria-hidden="true" /> : <Check size={18} aria-hidden="true" />}
                            {chuBao(diem, giaTri, true)}
                        </p>
                        {(diem < 2 || c.explanation) && (
                            <p className="mt-1">
                                <span className="font-semibold">{`${t('lamBai.dapAn')} `}</span>
                                <DapAn c={c} />
                            </p>
                        )}
                        {c.explanation && (
                            <GiaiThichViet viet={c.vi?.includes('explanation') ?? false} className="text-ink-2">
                                {c.explanation}
                            </GiaiThichViet>
                        )}
                    </div>
                )}
                {c.mt && <p className="mt-1 text-label text-ink-2">{t('chung.dichMay')}</p>}
            </div>
        </li>
    );
}

/**
 * Làm cả phiếu rồi chấm (Lernbuch runSheet): Enter sang câu sau, Ctrl+Enter chấm bài; còn câu chưa làm thì hỏi lại.
 * Chấm xong: đúng sai từng câu, lời giải, điều cần ghi nhớ của bộ; làm lại câu sai hoặc cả bộ.
 */
export function PhieuBai({
    cau,
    tieuDe,
    phu,
    loiDan,
    loiDanVi = false,
    ghiNho,
    ve,
    onXong,
    onLamLai,
}: {
    cau: CauChay[];
    tieuDe: string;
    phu: string | null;
    loiDan: string | null;
    /** Lời dặn còn tiếng Việt (chưa có bản dịch) khi giao diện khác tiếng Việt. */
    loiDanVi?: boolean;
    ghiNho: string | null;
    ve: string;
    onXong: (kq: KetQuaCau[]) => Promise<DaGui>;
    onLamLai: (ds: CauChay[]) => void;
}) {
    const [giaTri, setGiaTri] = useState<Record<string, { chu: string; du: boolean }>>({});
    const [diem, setDiem] = useState<Record<string, Diem> | null>(null);
    const [hoi, setHoi] = useState(false);
    const [daGui, setDaGui] = useState<DaGui | null>(null);
    const oNhap = useRef<(HTMLInputElement | null)[]>([]);
    const nutCham = useRef<HTMLButtonElement>(null);
    const dau = useRef<HTMLHeadingElement>(null);
    const daLam = cau.filter((c) => giaTri[c.khoa]?.du).length;

    const cham = useCallback(
        (vanCham = false) => {
            if (diem) return;
            if (!vanCham && daLam < cau.length) {
                setHoi(true);
                return;
            }
            setHoi(false);
            const d: Record<string, Diem> = {};
            for (const c of cau) {
                const v = giaTri[c.khoa];
                d[c.khoa] = v?.du ? chamCau(c, v.chu) : 0;
            }
            setDiem(d);
            requestAnimationFrame(() => dau.current?.focus());
            void onXong(cau.map((c) => ({ khoa: c.khoa, diem: d[c.khoa], traLoi: giaTri[c.khoa]?.du ? giaTri[c.khoa].chu : '' }))).then(setDaGui);
        },
        [diem, daLam, cau, giaTri, onXong],
    );

    useLayoutEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !diem) {
                e.preventDefault();
                cham();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [cham, diem]);

    useEffect(() => {
        // Máy chạm: tiêu điểm đặt sẵn không mở bàn phím mà chỉ che nút Chấm; để người dùng tự chạm vào ô
        if (!mayCham()) oNhap.current.find(Boolean)?.focus();
    }, []);

    const dung = diem ? cau.filter((c) => diem[c.khoa] === 2) : [];
    const sai = diem ? cau.filter((c) => diem[c.khoa] !== 2) : [];

    return (
        <div className="min-h-dvh bg-paper text-ink">
            <main className="mx-auto w-full max-w-[760px] px-5 py-6 pb-28">
                <Link to={ve} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-label font-semibold text-ink-2 hover:text-ink">
                    <X size={18} aria-hidden="true" />
                    {t('chung.quayLai')}
                </Link>
                <h1 ref={dau} tabIndex={-1} className="mt-2 text-headline font-bold">
                    {tieuDe}
                </h1>
                {phu && <p className="text-ink-2">{phu}</p>}
                {loiDan && (
                    <p lang={loiDanVi ? 'vi' : undefined} className="mt-3 font-semibold">
                        {loiDan}
                    </p>
                )}

                {diem && (
                    <section aria-label={t('lamBai.ketQuaPhieu', { ok: so(dung.length), tong: so(cau.length) })} className="mt-4 border-y border-line py-3">
                        <p className="text-title font-bold">
                            {sai.length === 0 ? t('lamBai.dungHet', { tong: so(cau.length) }) : t('lamBai.ketQuaPhieu', { ok: so(dung.length), tong: so(cau.length) })}
                        </p>
                        {sai.length > 0 && <p className="text-ink-2">{t('lamBai.canXemLai', { n: so(sai.length) })}</p>}
                        <DongXu daGui={daGui} />
                        {ghiNho && (
                            <aside className="mt-3 rounded-md bg-sunken px-3 py-2">
                                <p className="text-label font-bold">{t('lamBai.ghiNho')}</p>
                                <p>{ghiNho}</p>
                            </aside>
                        )}
                    </section>
                )}

                <ol className="mt-4">
                    {cau.map((c, i) => (
                        <DongPhieu
                            key={c.khoa}
                            c={c}
                            so={i + 1}
                            giaTri={giaTri[c.khoa]?.chu ?? (c.kind === 'fix' ? deTron(c.prompt) : '')}
                            onDoi={(chu, du) => setGiaTri((x) => ({ ...x, [c.khoa]: { chu, du } }))}
                            diem={diem ? diem[c.khoa] : null}
                            oRef={(o) => {
                                oNhap.current[i] = o;
                            }}
                            onEnter={() => {
                                const sau = oNhap.current.slice(i + 1).find(Boolean);
                                (sau ?? nutCham.current)?.focus();
                            }}
                            hienGoiY={i === 0 || c.hint !== cau[i - 1].hint}
                        />
                    ))}
                </ol>
            </main>

            <footer data-an-khi-go className="fixed inset-x-0 bottom-0 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)]">
                <div className="mx-auto flex max-w-[760px] flex-wrap items-center gap-3 px-5 py-3">
                    {!diem ? (
                        hoi ? (
                            <>
                                <p role="alert" className="mr-auto font-semibold">
                                    {t('lamBai.conChuaLam', { n: so(cau.length - daLam) })}
                                </p>
                                <button type="button" onClick={() => setHoi(false)} className={LOP_NUT_PHU}>
                                    {t('lamBai.lamTiep')}
                                </button>
                                <button type="button" onClick={() => cham(true)} className={LOP_NUT_CHINH}>
                                    {t('lamBai.vanCham')}
                                </button>
                            </>
                        ) : (
                            <>
                                <p className="mr-auto text-label text-ink-2 tabular-nums">{t('lamBai.daLam', { n: so(daLam), tong: so(cau.length) })}</p>
                                <button ref={nutCham} type="button" onClick={() => cham()} className={LOP_NUT_CHINH}>
                                    {t('lamBai.chamBai')} <Kbd>{t('phim.ctrlEnter')}</Kbd>
                                </button>
                            </>
                        )
                    ) : (
                        <>
                            {sai.length > 0 && (
                                <button type="button" onClick={() => onLamLai(sai)} className={LOP_NUT_PHU}>
                                    {t('lamBai.lamLaiSai', { n: so(sai.length) })}
                                </button>
                            )}
                            <button type="button" onClick={() => onLamLai(cau)} className={LOP_NUT_PHU}>
                                {t('lamBai.lamLaiCaBo')}
                            </button>
                            <Link to={ve} className={`${LOP_NUT_CHINH} ml-auto`}>
                                {t('lamBai.xong')}
                            </Link>
                        </>
                    )}
                </div>
            </footer>
        </div>
    );
}
