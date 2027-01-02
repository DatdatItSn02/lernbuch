import { useCallback, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { AudioButton } from './AudioButton';
import { HinhSao } from './HinhSao';
import { choDuoi, KhungTheChu, type ChoThe } from './KhungTheChu';
import { LinkThe } from './LinkThe';
import { api } from '../lib/api';
import { boChamLung, type MucTo } from '../lib/doc';
import type { SoTay } from '../lib/noiDung';
import { rung } from '../lib/rung';
import { tiengDich } from '../lib/soanMd';
import { tachChu } from '../lib/tachChu';
import { quenDaTai } from '../lib/useApi';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';

export type KhiSao = (the: number, sao: boolean) => void;

/**
 * Đoạn của bài đọc có từ khó chọn sẵn (docs/viec-giao-dien-tu-kho.md): chỉ các chỗ tô chạm được, chạm thì hiện nghĩa ghi trong bảng từ của bài,
 * không gọi mạng; phần còn lại là chữ thường, bôi đen và chép được. Một cụm bị tách ("hat … dabei") là một chỗ: mảnh đầu là nút, chạm mảnh
 * nào cũng mở cùng một thẻ. Cả đoạn là một điểm dừng Tab, mũi tên đi giữa các chỗ tô.
 */
export function CauToTu({ cau, to, className = '', sang, khiSao }: { cau: string; to: MucTo[]; className?: string; sang?: [number, number]; khiSao?: KhiSao }) {
    const ds = [...to].sort((a, b) => a.mark.at[0][0] - b.mark.at[0][0]);
    const manh = ds.flatMap((m, k) => m.mark.at.map(([dau, cuoi], j) => ({ k, j, dau, cuoi }))).sort((a, b) => a.dau - b.dau);
    const [chon, setChon] = useState<({ k: number } & ChoThe) | null>(null);
    const [nho, setNho] = useState(0);
    const [re, setRe] = useState<number | null>(null);
    const nhom = useRef<HTMLSpanElement>(null);
    const id = useId();
    const dungO = Math.min(nho, ds.length - 1);

    const nutCua = (k: number) => nhom.current?.querySelector<HTMLElement>(`[data-o="${k}"]`);
    const mo = (k: number, o: HTMLElement) => setChon((c) => (c?.k === k ? null : { k, ...choDuoi(o) }));
    const dong = useCallback((veChu: boolean) => {
        setChon((c) => {
            if (c && veChu) nhom.current?.querySelector<HTMLElement>(`[data-o="${c.k}"]`)?.focus();
            return null;
        });
    }, []);

    const phim = (e: KeyboardEvent<HTMLSpanElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
            const o = nutCua(dungO);
            if (!o || e.target !== o) return;
            e.preventDefault();
            e.stopPropagation();
            if (!e.repeat) mo(dungO, o);
            return;
        }
        const toi = e.key === 'ArrowRight' ? Math.min(dungO + 1, ds.length - 1) : e.key === 'ArrowLeft' ? Math.max(dungO - 1, 0) : e.key === 'Home' ? 0 : e.key === 'End' ? ds.length - 1 : undefined;
        if (toi === undefined) return;
        e.preventDefault();
        setNho(toi);
        nutCua(toi)?.focus();
    };

    // Như bút dạ quang chạy từ trái sang phải: chữ sau bắt đầu muộn hơn (cùng nhịp với CauBamDuoc)
    const tre = (o: number) => ({ animationDelay: `${Math.round((550 * Math.max(0, o - sang![0])) / (sang![1] - sang![0]))}ms` });
    /** Chữ thường trong [a, b); phần nằm trong câu đang nghe hay câu chứng minh thì tô sáng. */
    const thuong = (a: number, b: number): ReactNode => {
        if (!sang || b <= sang[0] || a >= sang[1]) return cau.slice(a, b);
        const x = Math.max(a, sang[0]);
        const y = Math.min(b, sang[1]);
        let o = x;
        return (
            <>
                {cau.slice(a, x)}
                {tachChu(cau.slice(x, y)).map((p) => {
                    const dau = o;
                    o += p.chu.length;
                    return (
                        <span key={dau} data-sang style={tre(dau)} className="lb-da-quang">
                            {p.chu}
                        </span>
                    );
                })}
                {cau.slice(y, b)}
            </>
        );
    };

    let den = 0;
    const con: ReactNode[] = [];
    for (const { k, j, dau, cuoi } of manh) {
        if (dau > den) con.push(<span key={`c${den}`}>{thuong(den, dau)}</span>);
        const dangMo = chon?.k === k;
        const trong = sang !== undefined && dau < sang[1] && cuoi > sang[0];
        con.push(
            <span
                key={`t${dau}`}
                data-to={k}
                data-sang={trong || undefined}
                style={trong && !dangMo ? tre(dau) : undefined}
                onClick={(e: MouseEvent<HTMLSpanElement>) => mo(k, e.currentTarget)}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setRe(k)}
                onPointerLeave={() => setRe(null)}
                className={`cursor-pointer rounded-t-[3px] border-b-2 border-nhan box-decoration-clone ${
                    dangMo ? 'bg-nhan text-on-nhan' : trong ? 'lb-da-quang' : re === k ? 'bg-nhan/40' : 'bg-tim-tint'
                }`}
                {...(j === 0 && {
                    role: 'button',
                    'data-o': k,
                    tabIndex: k === dungO ? 0 : -1,
                    'aria-label': ds[k].mark.text,
                    'aria-expanded': dangMo,
                    'aria-controls': dangMo ? id : undefined,
                    onFocus: () => setNho(k),
                })}
            >
                {cau.slice(dau, cuoi)}
            </span>,
        );
        den = cuoi;
    }
    if (den < cau.length) con.push(<span key={`c${den}`}>{thuong(den, cau.length)}</span>);

    return (
        <div className="relative">
            <p className={className}>
                <span ref={nhom} lang="de" {...(ds.length > 0 && { role: 'group', 'aria-label': t('theTu.bamChu'), onKeyDown: phim })}>
                    {con}
                </span>
            </p>
            {chon && ds[chon.k] && <TheTuKho key={chon.k} id={id} muc={ds[chon.k]} cho={chon} nhom={nhom} onDong={dong} khiSao={khiSao} />}
        </div>
    );
}

/** Thẻ nghĩa của một chỗ tô: chữ, nguyên mẫu khi khác, nghĩa theo tiếng giao diện, nghe; từ điển có đúng từ đó thì thêm link và nút lưu. */
function TheTuKho({ id, muc, cho, nhom, onDong, khiSao }: { id: string; muc: MucTo; cho: ChoThe; nhom: RefObject<HTMLSpanElement | null>; onDong: (veChu: boolean) => void; khiSao?: KhiSao }) {
    const khach = useTaiKhoan().toi?.guest === true;
    const the = muc.card;
    const [sao, datSao] = useState(the?.starred ?? false);
    const [, mao, tu] = /^(der|die|das) (.+)$/.exec(muc.head) ?? [null, null, muc.head];
    const chu = (
        <>
            {mao && <span className="text-nhan">{mao} </span>}
            {tu}
        </>
    );
    const TO = 'font-display text-headline leading-tight font-bold break-words';

    const luu = async (theId: number) => {
        const moi = !sao;
        rung(moi ? 'dung' : 'cham');
        datSao(moi);
        try {
            const r = await api.sua<{ data: SoTay }>(`/the/${theId}/so-tay`, { starred: moi });
            datSao(r.data.starred);
            quenDaTai();
            khiSao?.(theId, r.data.starred);
        } catch {
            datSao(!moi);
        }
    };

    return (
        <KhungTheChu id={id} ten={t('theTu.traChuCua', { chu: muc.head })} cho={cho} nhom={nhom} onDong={onDong}>
            <p className="sr-only" role="status">
                {t('theTu.traChuCua', { chu: muc.head })}
            </p>
            {the ? (
                <LinkThe id={the.id} lang="de" className={`${TO} underline-offset-4 hover:underline`}>
                    {chu}
                </LinkThe>
            ) : (
                <p lang="de" className={TO}>
                    {chu}
                </p>
            )}
            {muc.base && <p className="mt-0.5 text-label text-on-box/80">{t('doc.nguyenMau', { tu: muc.base })}</p>}
            <div className="clear-both mt-2 border-t border-on-box/25 pt-2">
                <p lang={tiengDich(muc.en)}>{muc.en}</p>
                {muc.def && (
                    <p lang="de" className="mt-0.5 text-label text-on-box/80">
                        {muc.def}
                    </p>
                )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
                {the && !khach && (
                    <button
                        type="button"
                        aria-pressed={sao}
                        onClick={() => void luu(the.id)}
                        className="inline-flex min-h-11 items-center gap-2 rounded-md bg-nhan px-3 text-label font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                    >
                        <HinhSao bat={sao} co={18} lop="fill-current" />
                        {t(sao ? 'theTu.daLuuSoTay' : 'theTu.luuSoTay')}
                        <span className="sr-only">: {muc.head}</span>
                    </button>
                )}
                <AudioButton text={boChamLung(muc.head)} iconOnly label={t('nghe.nghe')} />
            </div>
        </KhungTheChu>
    );
}
