import { X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { DongDang } from './Article';
import { AudioButton } from './AudioButton';
import { HinhSao } from './HinhSao';
import { LinkThe } from './LinkThe';
import { api } from '../lib/api';
import { cacNghiaHien } from '../lib/luyen';
import type { SoTay, TheTomTat } from '../lib/noiDung';
import { rung } from '../lib/rung';
import { quenDaTai, useApi } from '../lib/useApi';
import { useStore } from '../state/store';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';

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

/** Chữ thứ i của câu đứng đầu câu: đầu đoạn, hoặc sau . ! ? : (viết hoa ở đó không nói lên là tên riêng). */
const oDauCau = (phan: { chu: string }[], i: number) => /(^|[.!?:]["“”„»«\s–-]*)$/u.test(
    phan
        .slice(0, i)
        .map((p) => p.chu)
        .join(''),
);

/** Dấu mở đứng ngay trước một chữ: " „" → "„". Đi cùng chữ sau, không để rớt lại cuối dòng. */
const dinhTruoc = (chu: string) => /(?:^|\s)([^\s\p{L}\p{N}]+)$/u.exec(chu)?.[1] ?? '';

/** Phần dấu câu dính liền sau một chữ: ". " → ".". */
const dinhSau = (chu: string) => /^\S*/.exec(chu)![0];

/** Bề rộng thẻ tra (px) khi khung đủ chỗ. */
const RONG_THE = 352;
type DangTra = { i: number; tren: number; trai: number };

/**
 * Câu tiếng Đức bấm từng chữ để tra (GET /tra-chu). Cả câu là một điểm dừng Tab; mũi tên trái/phải đi giữa các chữ,
 * Enter hay Space để tra. Giao diện L đợt 18d: thẻ nghĩa nổi ngay dưới chữ; đóng khi bấm ra ngoài, Esc, cuộn đi xa.
 * sauCau (vd bản dịch) nằm ngay dưới câu.
 */
export function CauBamDuoc({ cau, className = '', sauCau, sang, chuDauLon = false }: { cau: string; className?: string; sauCau?: ReactNode; sang?: [number, number]; /** Đợt 18c: chữ cái đầu cao hai dòng (đoạn mở bài đọc). */ chuDauLon?: boolean }) {
    const phan = tachChu(cau);
    // Đức–Anh đợt 4: mảnh nằm trong [đầu, cuối) của sang thì tô sáng (câu chứng minh của bài đọc)
    const dau: number[] = [];
    phan.reduce((n, p) => (dau.push(n), n + p.chu.length), 0);
    const trongSang = (i: number) => sang !== undefined && dau[i] < sang[1] && dau[i] + phan[i].chu.length > sang[0];
    // Tô như bút dạ quang chạy từ trái sang phải trong 0,7 giây: chữ sau bắt đầu muộn hơn
    const tre = (i: number) => ({ animationDelay: `${Math.round((550 * Math.max(0, dau[i] - sang![0])) / (sang![1] - sang![0]))}ms` });
    const tu = phan.flatMap((p, i) => (p.laTu ? [i] : []));
    const [chon, setChon] = useState<DangTra | null>(null);
    const [dungO, setDungO] = useState(tu[0] ?? 0);
    const nhom = useRef<HTMLSpanElement>(null);
    const panelId = useId();

    /** Phần xen giữa (dấu câu, khoảng trắng), chu bắt đầu ở ký tự thứ lech của mảnh: chỉ tô phần nằm trong câu, dấu của câu bên cạnh thì không. */
    const manh = (i: number, chu: string, lech = 0) => {
        if (!trongSang(i)) return <span key={`m${i}`}>{chu}</span>;
        const o = dau[i] + lech;
        const a = Math.min(chu.length, Math.max(0, sang![0] - o));
        const b = Math.min(chu.length, Math.max(a, sang![1] - o));
        return (
            <span key={`m${i}`}>
                {chu.slice(0, a)}
                {b > a && (
                    <span data-sang style={tre(i)} className="lb-da-quang">
                        {chu.slice(a, b)}
                    </span>
                )}
                {chu.slice(b)}
            </span>
        );
    };

    const diChuyen = (e: KeyboardEvent<HTMLSpanElement>) => {
        const i = tu.indexOf(dungO);
        const toi = e.key === 'ArrowRight' ? tu[Math.min(i + 1, tu.length - 1)] : e.key === 'ArrowLeft' ? tu[Math.max(i - 1, 0)] : e.key === 'Home' ? tu[0] : e.key === 'End' ? tu[tu.length - 1] : undefined;
        if (toi === undefined) return;
        e.preventDefault();
        setDungO(toi);
        nhom.current?.querySelector<HTMLButtonElement>(`[data-o="${toi}"]`)?.focus();
    };

    const bam = (i: number, nut: HTMLButtonElement) => {
        if (chon?.i === i) return setChon(null);
        const khung = nut.offsetParent instanceof HTMLElement ? nut.offsetParent.clientWidth : 0;
        setChon({ i, tren: nut.offsetTop + nut.offsetHeight + 6, trai: Math.max(0, Math.min(nut.offsetLeft, khung - Math.min(khung, RONG_THE))) });
    };
    const dong = useCallback((veChu: boolean) => {
        setChon((c) => {
            if (c && veChu) nhom.current?.querySelector<HTMLButtonElement>(`[data-o="${c.i}"]`)?.focus();
            return null;
        });
    }, []);

    return (
        <>
            <div className="relative">
                <p className={className}>
                    {chuDauLon && phan[0]?.laTu && (
                        <span aria-hidden="true" lang="de" className="float-left mt-1 mr-2.5 font-display text-[3.4rem] leading-[0.82] font-extrabold">
                            {phan[0].chu.charAt(0)}
                        </span>
                    )}
                    <span ref={nhom} role="group" aria-label={t('theTu.bamChu')} onKeyDown={diChuyen} lang="de">
                        {phan.map((p, i) => {
                            if (!p.laTu) {
                                // Dấu câu dính liền chữ trước đã vẽ cùng chữ đó
                                const bo = i > 0 ? dinhSau(p.chu).length : 0;
                                const het = p.chu.length - (phan[i + 1]?.laTu ? dinhTruoc(p.chu).length : 0);
                                return het > bo && manh(i, p.chu.slice(bo, het), bo);
                            }
                            const dinh = phan[i + 1] ? dinhSau(phan[i + 1].chu) : '';
                            const truoc = i > 0 ? dinhTruoc(phan[i - 1].chu) : '';
                            const nut = (
                                <button
                                    key={i}
                                    type="button"
                                    data-o={i}
                                    tabIndex={i === dungO ? 0 : -1}
                                    aria-expanded={chon?.i === i}
                                    aria-controls={chon?.i === i ? panelId : undefined}
                                    onFocus={() => setDungO(i)}
                                    onClick={(e) => bam(i, e.currentTarget)}
                                    data-sang={trongSang(i) || undefined}
                                    style={trongSang(i) ? tre(i) : undefined}
                                    className={`rounded-sm text-left transition-colors duration-200 ${
                                        chon?.i === i ? 'bg-nhan text-on-nhan' : `hover:bg-tim-tint ${trongSang(i) ? 'lb-da-quang scroll-mt-24' : ''}`
                                    }`}
                                >
                                    {chuDauLon && i === 0 ? (
                                        <>
                                            <span className="sr-only">{p.chu.charAt(0)}</span>
                                            {p.chu.slice(1)}
                                        </>
                                    ) : (
                                        p.chu
                                    )}
                                </button>
                            );
                            // Nút là khối riêng nên trình duyệt có thể xuống dòng ngay trước dấu câu: giữ hai thứ liền nhau
                            return dinh || truoc ? (
                                <span key={i} className="whitespace-nowrap">
                                    {truoc && manh(i - 1, truoc, phan[i - 1].chu.length - truoc.length)}
                                    {nut}
                                    {dinh && manh(i + 1, dinh)}
                                </span>
                            ) : (
                                nut
                            );
                        })}
                    </span>
                </p>
                {chon && <TheTraChu key={chon.i} id={panelId} chu={phan[chon.i].chu} dauCau={oDauCau(phan, chon.i)} cho={chon} nhom={nhom} onDong={dong} />}
            </div>
            {sauCau}
        </>
    );
}

type MucTra = TheTomTat & { card_ids?: number[] };
type KetQuaTraChu = { data: MucTra[]; meta?: { kind: 'ok' | 'name' | 'none'; lemma: string | null; note: string | null } };

/** Thẻ nghĩa của chữ vừa bấm: tối đa 3 mục (máy chủ đã gộp thẻ trùng), kèm sao, nghe, link mở thẻ. */
function TheTraChu({
    id,
    chu,
    dauCau,
    cho,
    nhom,
    onDong,
}: {
    id: string;
    chu: string;
    dauCau: boolean;
    cho: DangTra;
    nhom: RefObject<HTMLSpanElement | null>;
    onDong: (veChu: boolean) => void;
}) {
    const { settings } = useStore();
    const { duLieu, loi, sua } = useApi<KetQuaTraChu>(`/tra-chu?chu=${encodeURIComponent(chu)}${dauCau ? '&dau_cau=1' : ''}`);
    const khach = useTaiKhoan().toi?.guest === true;
    const the = useRef<HTMLDivElement>(null);
    const ds = duLieu?.data;
    const { kind, lemma, note } = duLieu?.meta ?? { kind: 'ok', lemma: null, note: null };

    useEffect(() => {
        const ngoai = (e: PointerEvent) => {
            const o = e.target as Node;
            if (!the.current?.contains(o) && !nhom.current?.contains(o)) onDong(false);
        };
        // Bắt trước các phím tắt của màn (Esc của Chép chính tả là gõ lại)
        const phim = (e: globalThis.KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            e.stopPropagation();
            onDong(true);
        };
        const doiCo = () => onDong(false);
        document.addEventListener('pointerdown', ngoai);
        document.addEventListener('keydown', phim, true);
        window.addEventListener('resize', doiCo);
        return () => {
            document.removeEventListener('pointerdown', ngoai);
            document.removeEventListener('keydown', phim, true);
            window.removeEventListener('resize', doiCo);
        };
    }, [nhom, onDong]);

    // Thẻ nằm thấp quá mép màn thì cuộn vừa đủ thấy; sau đó người học cuộn quá 80px thì đóng
    useEffect(() => {
        the.current?.scrollIntoView?.({ block: 'nearest' });
        const luc = window.scrollY;
        const cuon = () => Math.abs(window.scrollY - luc) > 80 && onDong(false);
        window.addEventListener('scroll', cuon, { passive: true });
        return () => window.removeEventListener('scroll', cuon);
    }, [ds, onDong]);

    // G5 tuần 5: đánh sao ngay trong bảng tra (như batSao ở màn Tra từ); lỗi thì trả lại như cũ
    const batSao = async (the: TheTomTat) => {
        const sao = !the.starred;
        rung(sao ? 'dung' : 'cham');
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
    const bao = loi ? t('theTu.traChuLoi', { chu }) : !ds ? t('theTu.traChuDangTra', { chu }) : ds.length > 0 ? null : t(kind === 'name' ? 'theTu.traChuTenRieng' : 'theTu.traChuKhongCo', { chu });

    return (
        <div
            ref={the}
            id={id}
            role="region"
            aria-label={t('theTu.traChuCua', { chu })}
            style={{ top: cho.tren, left: cho.trai, width: `min(100%, ${RONG_THE}px)` }}
            className="absolute z-10 scroll-mt-20 scroll-mb-24 rounded-lg bg-box px-4 pt-3 pb-4 font-sans text-body font-normal text-on-box shadow-raised"
        >
            <button
                type="button"
                onClick={() => onDong(true)}
                aria-label={t('theTu.traChuDong')}
                className="float-right -mt-1 -mr-2 flex size-11 items-center justify-center rounded-md text-on-box/80 hover:bg-on-box/10 hover:text-on-box"
            >
                <X size={18} aria-hidden="true" />
            </button>
            <p aria-live="polite" className={bao ? 'py-1.5' : 'sr-only'}>
                {bao ?? t('theTu.traChuCua', { chu })}
            </p>
            {lemma && (
                <p lang="de" className="text-label text-on-box/80">
                    {chu} {note ? `= ${note}` : `→ ${lemma}`}
                </p>
            )}
            {ds && ds.length > 0 && (
                <ul className="divide-y divide-on-box/25">
                    {ds.map((x) => (
                        <li key={x.id} className="py-3 first:pt-0 last:pb-0">
                            <LinkThe id={x.id} lang="de" className="font-display text-headline leading-tight font-bold break-words underline-offset-4 hover:underline">
                                {x.article ? (
                                    <>
                                        <span className="text-nhan">{x.article}</span> {x.word}
                                    </>
                                ) : (
                                    x.front
                                )}
                            </LinkThe>
                            <p className="text-label text-on-box/80 [&_*]:text-on-box/80!">
                                <DongDang the={x} />
                            </p>
                            <div className="clear-both mt-2 border-t border-on-box/25 pt-2">
                                {cacNghiaHien(x, settings.langs).map((l, i) => (
                                    <span key={l} lang={l} className={`block ${i === 0 ? '' : 'text-label text-on-box/80'} ${l === 'zh' ? 'font-zh' : ''}`}>
                                        {x.meanings[l]}
                                    </span>
                                ))}
                            </div>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                {!khach && (
                                    <button
                                        type="button"
                                        aria-pressed={x.starred}
                                        onClick={() => void batSao(x)}
                                        className="inline-flex min-h-11 items-center gap-2 rounded-md bg-nhan px-3 text-label font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                                    >
                                        <HinhSao bat={x.starred} co={18} lop="fill-current" />
                                        {t(x.starred ? 'theTu.daLuuSoTay' : 'theTu.luuSoTay')}
                                        <span className="sr-only">: {x.front}</span>
                                    </button>
                                )}
                                <AudioButton text={x.front} url={x.audio} iconOnly label={t('nghe.nghe')} />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
