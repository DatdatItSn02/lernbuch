import { Volume2 } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react';
import { Link } from 'react-router';
import { nghe } from '../lib/amThanh';
import { api } from '../lib/api';
import { diemTrongKhung, srcSetAnh, tuChinh, xepNhan, type AnhNgay, type TuAnh } from '../lib/anhNgay';
import type { SoTay } from '../lib/noiDung';
import { rung } from '../lib/rung';
import { quenDaTai } from '../lib/useApi';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';
import { HinhSao } from './HinhSao';
import { Phieu } from './Phieu';
import { LinkThe } from './LinkThe';

// Giao diện L, đợt 4: ảnh của ngày kèm nhãn từ (Hôm nay, màn Ảnh hôm nay) và phiếu từ mở khi bấm nhãn.

const kep = (v: number) => Math.min(92, Math.max(8, v));

const NHAN = 'absolute max-w-[calc(100%-1.25rem)] -translate-x-1/2 -translate-y-1/2 items-center text-label';

/**
 * Ảnh của ngày kèm nhãn từ; bấm nhãn mở phiếu của từ. kieu 'lon' (màn Ảnh hôm nay): ảnh không cắt, đủ mọi nhãn theo toạ độ.
 * kieu 'ngang' (đầu màn Hôm nay, đợt 27): ảnh phủ hết bề ngang màn hình, cắt theo điểm giữ của ảnh; điện thoại chỉ hiện nhãn của
 * từ chính, máy tính hiện mọi nhãn còn nằm trong khung.
 */
export function AnhCuaNgay({ anh, kieu }: { anh: AnhNgay; kieu: 'ngang' | 'lon' }) {
    const [mo, setMo] = useState<number | null>(null);
    // Nhãn vừa bấm: phiếu đóng thì tiêu điểm về đúng nhãn đó
    const nhanBam = useRef<HTMLButtonElement | null>(null);
    const bam = (i: number) => (e: MouseEvent<HTMLButtonElement>) => {
        nhanBam.current = e.currentTarget;
        setMo(i);
    };

    return (
        <div data-anh-ngay>
            {kieu === 'ngang' ? (
                <KhungNgang anh={anh} bam={bam} />
            ) : (
                <div className="relative overflow-hidden rounded-lg bg-sunken" style={{ aspectRatio: `${anh.width} / ${Math.max(1, anh.height)}` }}>
                    <img
                        src={anh.src['960']}
                        srcSet={srcSetAnh(anh)}
                        sizes="(min-width: 768px) 720px, 100vw"
                        width={anh.width}
                        height={anh.height}
                        alt={anh.alt}
                        loading="eager"
                        decoding="async"
                        className="absolute inset-0 size-full object-cover"
                    />
                    {anh.words.map((w, i) => (
                        <NhanTu key={i} w={w} bam={bam(i)} className={`${NHAN} inline-flex`} style={{ left: `${kep(w.x)}%`, top: `${kep(w.y)}%` }} />
                    ))}
                </div>
            )}
            {mo !== null && anh.words[mo] && <PhieuTu tu={anh.words[mo]} onDong={() => setMo(null)} nut={nhanBam} />}
        </div>
    );
}

/** Nhãn một từ trên ảnh: khối tối, ô vuông màu mơ đứng đầu (không phủ chữ thẳng lên ảnh). */
function NhanTu({ w, bam, className, style }: { w: TuAnh; bam: (e: MouseEvent<HTMLButtonElement>) => void; className: string; style: CSSProperties }) {
    return (
        <button
            type="button"
            data-nhan-tu
            aria-haspopup="dialog"
            onClick={bam}
            style={style}
            className={`${className} min-h-11 gap-2 rounded-md bg-box/92 pr-3 pl-2.5 text-on-box shadow-raised hover:bg-box`}
        >
            <i aria-hidden="true" className="size-2 shrink-0 rounded-[2px] bg-nhan" />
            <b lang="de" className="truncate font-bold">
                {w.front}
            </b>
            <span className="truncate text-on-box-2">{w.meaning}</span>
        </button>
    );
}

/** Ảnh phủ hết bề ngang: đo khung rồi đặt từng nhãn đúng vật của nó, không cắt chữ, không chồng nhau (lib/anhNgay.ts). */
function KhungNgang({ anh, bam }: { anh: AnhNgay; bam: (i: number) => (e: MouseEvent<HTMLButtonElement>) => void }) {
    const khung = useRef<HTMLDivElement>(null);
    const chinh = tuChinh(anh);
    const [cho, setCho] = useState<({ x: number; y: number } | null)[] | null>(null);
    const n = anh.words.length;

    useEffect(() => {
        const el = khung.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const nhan = [...el.querySelectorAll<HTMLElement>('[data-nhan-tu]')];
        const tinh = () => {
            const k = { rong: el.clientWidth, cao: el.clientHeight };
            if (k.rong === 0 || k.cao === 0) return;
            // Từ chính được đặt trước, các từ khác tránh nó
            const thuTu = anh.words.map((_, i) => i).sort((a, b) => Number(anh.words[b] === chinh) - Number(anh.words[a] === chinh));
            const dat = xepNhan(
                k,
                thuTu.map((i) => ({ ...diemTrongKhung(k, anh.width / Math.max(1, anh.height), anh.focus, anh.words[i]), w: nhan[i]?.offsetWidth ?? 0, h: nhan[i]?.offsetHeight ?? 0 })),
            );
            const moi = anh.words.map((_, i) => dat[thuTu.indexOf(i)]);
            setCho((cu) => (JSON.stringify(cu) === JSON.stringify(moi) ? cu : moi));
        };
        const xem = new ResizeObserver(tinh);
        xem.observe(el);
        for (const x of nhan) xem.observe(x);
        return () => xem.disconnect();
    }, [anh, chinh]);

    // Chưa đo xong thì nhãn chưa hiện (trình duyệt cũ không đo được: đặt theo phần trăm)
    const viTri = (w: TuAnh, i: number): CSSProperties => {
        const p = cho?.[i];
        if (p) return { left: p.x, top: p.y };
        return { left: `${kep(w.x)}%`, top: `${kep(w.y)}%`, visibility: cho !== null || typeof ResizeObserver !== 'undefined' ? 'hidden' : undefined };
    };

    return (
        <>
            <div ref={khung} data-khung-ngang className="relative left-1/2 aspect-[16/10] w-screen -translate-x-1/2 overflow-hidden bg-sunken md:aspect-auto md:h-[clamp(17.5rem,31vw,26.25rem)]">
                <img
                    src={anh.src['960']}
                    srcSet={srcSetAnh(anh)}
                    sizes="100vw"
                    width={anh.width}
                    height={anh.height}
                    alt={anh.alt}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    className="absolute inset-0 size-full object-cover"
                    style={{ objectPosition: `${anh.focus.x}% ${anh.focus.y}%` }}
                />
                {anh.words.map((w, i) => (
                    <NhanTu key={i} w={w} bam={bam(i)} className={`${NHAN} ${w === chinh ? 'inline-flex' : 'hidden md:inline-flex'}`} style={viTri(w, i)} />
                ))}
            </div>
            <div className="mx-auto flex min-h-11 w-full max-w-6xl items-center justify-between gap-4 px-5 text-label md:px-8">
                <p className="min-w-0 truncate text-ink-2">
                    <b className="font-bold text-ink">{anh.title}</b>
                    {anh.place && ` · ${anh.place}`}
                </p>
                {n > 0 && (
                    <Link to="/anh-hom-nay" className="inline-flex min-h-11 shrink-0 items-center font-semibold text-ink underline underline-offset-3">
                        {t('anhNgay.nTu', { n })}
                    </Link>
                )}
            </div>
        </>
    );
}

/** Nút nghe một từ: file Piper của thẻ nếu có, không thì giọng của trình duyệt. */
export function NutNghe({ tu }: { tu: TuAnh }) {
    return (
        <button
            type="button"
            aria-label={t('anhNgay.nghe', { tu: tu.front })}
            onClick={() => void nghe(tu.front, { url: tu.card?.audio ?? null })}
            className="grid size-11 shrink-0 place-items-center rounded-md text-ink hover:bg-sunken"
        >
            <Volume2 size={22} aria-hidden="true" />
        </button>
    );
}

// Sao đã đổi trong lần mở này (phiếu từ đóng rồi mở lại vẫn đúng, dữ liệu ảnh không tải lại)
const daSao = new Map<number, boolean>();

/** Nút sao Sổ tay của từ có thẻ (PUT /the/{id}/so-tay), cập nhật lạc quan; lỗi thì trả lại và báo. Khách không có nút. */
export function NutSao({ tu }: { tu: TuAnh }) {
    const khach = useTaiKhoan().toi?.guest === true;
    const [sao, setSao] = useState(tu.card ? (daSao.get(tu.card.id) ?? tu.card.starred) : false);
    const [loi, setLoi] = useState(false);
    if (!tu.card || khach) return null;
    const id = tu.card.id;

    const doi = async () => {
        const moi = !sao;
        rung(moi ? 'dung' : 'cham');
        setSao(moi);
        setLoi(false);
        try {
            const r = await api.sua<{ data: SoTay }>(`/the/${id}/so-tay`, { starred: moi });
            setSao(r.data.starred);
            daSao.set(id, r.data.starred);
            quenDaTai();
        } catch {
            setSao(!moi);
            setLoi(true);
        }
    };

    return (
        <>
            <button
                type="button"
                aria-label={t('anhNgay.luu', { tu: tu.front })}
                aria-pressed={sao}
                onClick={() => void doi()}
                className="grid size-11 shrink-0 place-items-center rounded-md text-ink hover:bg-sunken"
            >
                <HinhSao bat={sao} co={22} />
            </button>
            {loi && (
                <span role="alert" className="text-label font-semibold text-danger">
                    {t('loi.chung')}
                </span>
            )}
        </>
    );
}

/** Phiếu từ trên ảnh (đợt 27k: dùng Phieu chung, kéo xuống để đóng). nut: nhãn đã bấm, để trả tiêu điểm về. */
export function PhieuTu({ tu, onDong, nut }: { tu: TuAnh; onDong: () => void; nut?: RefObject<HTMLElement | null> }) {
    return (
        <Phieu tieuDe={tu.front} langTieuDe="de" onDong={onDong} nut={nut}>
            <p className="text-body text-ink-2">{tu.meaning}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
                <NutNghe tu={tu} />
                <NutSao tu={tu} />
                {tu.card && (
                    <LinkThe id={tu.card.id} className="ml-auto inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                        {t('anhNgay.moThe')}
                    </LinkThe>
                )}
            </div>
        </Phieu>
    );
}
