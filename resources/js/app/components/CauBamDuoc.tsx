import { Star, X } from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { DongDang, TuDuc } from './Article';
import { api } from '../lib/api';
import type { SoTay, TheTomTat } from '../lib/noiDung';
import { quenDaTai, useApi } from '../lib/useApi';
import { useStore } from '../state/store';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';
import { laGiaoDienL } from '../lib/giaoDien';

/** Tách câu thành chữ (bấm được) và phần xen giữa (khoảng trắng, dấu câu). Chữ gồm cả dấu nối và lược: "geht's", "E-Mail". */
export function tachChu(cau: string): { chu: string; laTu: boolean }[] {
    const ra: { chu: string; laTu: boolean }[] = [];
    let cuoi = 0;
    for (const m of cau.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu)) {
        if (m.index > cuoi) ra.push({ chu: cau.slice(cuoi, m.index), laTu: false });
        ra.push({ chu: m[0], laTu: true });
        cuoi = m.index + m[0].length;
    }
    if (cuoi < cau.length) ra.push({ chu: cau.slice(cuoi), laTu: false });
    return ra;
}

/**
 * Câu tiếng Đức bấm từng chữ để tra (GET /tra-chu). Cả câu là một điểm dừng Tab; mũi tên trái/phải đi giữa các chữ,
 * Enter hay Space để tra. sauCau (vd bản dịch) nằm ngay dưới câu; bảng tra hiện sau đó, không chen giữa câu và bản dịch.
 */
export function CauBamDuoc({ cau, className = '', sauCau, sang }: { cau: string; className?: string; sauCau?: ReactNode; sang?: [number, number] }) {
    const phan = tachChu(cau);
    // Đức–Anh đợt 4: mảnh nằm trong [đầu, cuối) của sang thì tô sáng (câu chứng minh của bài đọc)
    const dau: number[] = [];
    phan.reduce((n, p) => (dau.push(n), n + p.chu.length), 0);
    const trongSang = (i: number) => sang !== undefined && dau[i] < sang[1] && dau[i] + phan[i].chu.length > sang[0];
    const tu = phan.flatMap((p, i) => (p.laTu ? [i] : []));
    const [chon, setChon] = useState<number | null>(null);
    const [dungO, setDungO] = useState(tu[0] ?? 0);
    const nhom = useRef<HTMLSpanElement>(null);
    const panelId = useId();

    const diChuyen = (e: KeyboardEvent<HTMLSpanElement>) => {
        const i = tu.indexOf(dungO);
        const toi = e.key === 'ArrowRight' ? tu[Math.min(i + 1, tu.length - 1)] : e.key === 'ArrowLeft' ? tu[Math.max(i - 1, 0)] : e.key === 'Home' ? tu[0] : e.key === 'End' ? tu[tu.length - 1] : undefined;
        if (toi === undefined) return;
        e.preventDefault();
        setDungO(toi);
        nhom.current?.querySelector<HTMLButtonElement>(`[data-o="${toi}"]`)?.focus();
    };

    return (
        <>
            <p className={className}>
                <span ref={nhom} role="group" aria-label={t('theTu.bamChu')} onKeyDown={diChuyen} lang="de">
                    {phan.map((p, i) =>
                        p.laTu ? (
                            <button
                                key={i}
                                type="button"
                                data-o={i}
                                tabIndex={i === dungO ? 0 : -1}
                                aria-expanded={chon === i}
                                aria-controls={chon === i ? panelId : undefined}
                                onFocus={() => setDungO(i)}
                                onClick={() => setChon(chon === i ? null : i)}
                                data-sang={trongSang(i) || undefined}
                                className={`rounded-sm underline decoration-ink-3 decoration-dotted underline-offset-4 transition-colors duration-200 hover:bg-tim-tint ${
                                    chon === i || trongSang(i) ? 'bg-tim-tint decoration-tim' : ''
                                }`}
                            >
                                {p.chu}
                            </button>
                        ) : (
                            <span key={i} data-sang={trongSang(i) || undefined} className={trongSang(i) ? 'bg-tim-tint' : undefined}>
                                {p.chu}
                            </span>
                        ),
                    )}
                </span>
            </p>
            {sauCau}
            {chon !== null && <BangTraChu key={chon} id={panelId} chu={phan[chon].chu} onDong={() => setChon(null)} />}
        </>
    );
}

/** Bảng nghĩa của một chữ vừa bấm: tối đa 3 thẻ khớp, kèm link mở thẻ. */
function BangTraChu({ id, chu, onDong }: { id: string; chu: string; onDong: () => void }) {
    const { settings } = useStore();
    const { duLieu, loi, sua } = useApi<{ data: TheTomTat[] }>(`/tra-chu?chu=${encodeURIComponent(chu)}`);
    const khach = useTaiKhoan().toi?.guest === true;
    const ds = duLieu?.data;
    // G5 tuần 5: đánh sao ngay trong bảng tra (như batSao ở màn Tra từ); lỗi thì trả lại như cũ
    const batSao = async (the: TheTomTat) => {
        const sao = !the.starred;
        const dat = (s: boolean) => sua((cu) => ({ ...cu, data: cu.data.map((x) => (x.id === the.id ? { ...x, starred: s } : x)) }));
        dat(sao);
        try {
            const r = await api.sua<{ data: SoTay }>(`/the/${the.id}/so-tay`, { starred: sao });
            dat(r.data.starred);
            quenDaTai();
        } catch {
            dat(!sao);
        }
    };
    const langs = (['vi', 'en', 'zh'] as const).filter((l) => settings.langs[l]);

    return (
        <div id={id} role="region" aria-label={t('theTu.traChuCua', { chu })} className="mt-2 rounded-md bg-sunken px-4 py-3">
            <div className="flex items-start justify-between gap-3">
                <p aria-live="polite" className="min-w-0 pt-2.5 text-label text-ink-2">
                    {loi ? t('theTu.traChuLoi', { chu }) : !ds ? t('theTu.traChuDangTra', { chu }) : ds.length === 0 ? t('theTu.traChuKhongCo', { chu }) : t('theTu.traChuCua', { chu })}
                </p>
                <button type="button" onClick={onDong} aria-label={t('theTu.traChuDong')} className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink">
                    <X size={18} aria-hidden="true" />
                </button>
            </div>
            {ds && ds.length > 0 && (
                <ul className="mt-1 divide-y divide-line">
                    {ds.map((the) => (
                        <li key={the.id} className="flex items-start gap-3 py-2">
                            <div className="min-w-0 flex-1">
                                <Link to={`/tu/${the.id}`} className="font-semibold underline-offset-2 hover:underline">
                                    <TuDuc the={the} />
                                </Link>
                                <span className="ml-2 text-label text-ink-2">
                                    <DongDang the={the} />
                                </span>
                                {langs.map((l) =>
                                    the.meanings[l] ? (
                                        <span key={l} lang={l} className={`block ${l === 'vi' ? '' : 'text-label text-ink-2'} ${l === 'zh' ? 'font-zh' : ''}`}>
                                            {the.meanings[l]}
                                        </span>
                                    ) : null,
                                )}
                            </div>
                            {!khach && (
                                <button
                                    type="button"
                                    aria-pressed={the.starred}
                                    aria-label={t(the.starred ? 'soTay.boSao' : 'soTay.danhSao', { tu: the.front })}
                                    onClick={() => void batSao(the)}
                                    className={`flex size-11 shrink-0 items-center justify-center ${laGiaoDienL() ? 'rounded-pill' : 'rounded-md'} border border-line transition-colors duration-200 hover:bg-sunken ${the.starred ? 'text-warning-ink' : 'text-ink-2'}`}
                                >
                                    <Star size={20} aria-hidden="true" fill={the.starred ? 'currentColor' : 'none'} />
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
