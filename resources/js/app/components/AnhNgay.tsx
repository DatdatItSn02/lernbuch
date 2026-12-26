import { Volume2 } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react';
import { Link } from 'react-router';
import { nghe } from '../lib/amThanh';
import { api } from '../lib/api';
import { LOP_KHUNG_NGANG, biMepCat, choNhan, chonChoCat, diemTrongKhung, srcSetAnh, tuChinh, xepNhan, type AnhNgay, type TuAnh } from '../lib/anhNgay';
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

/** Nút nghe, nút sao: z-[1] để nằm trên phần bấm của cả ô (màn Ảnh hôm nay). */
const NUT_NHO = 'relative z-[1] grid size-11 shrink-0 place-items-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-sunken hover:text-ink';

const NHAN = 'absolute max-w-[calc(100%-1.25rem)] -translate-x-1/2 -translate-y-1/2 items-center text-label';

/**
 * Ảnh của ngày kèm nhãn từ; bấm nhãn mở phiếu của từ. kieu 'lon' (màn Ảnh hôm nay): ảnh không cắt, nhãn của mọi từ; điện thoại chỉ
 * ghi chữ Đức cho đỡ che ảnh (nghĩa nằm ở danh sách ngay dưới).
 * kieu 'ngang' (đầu màn Hôm nay, đợt 27): ảnh phủ hết bề ngang màn hình, cắt sao cho phần chính của ảnh và mọi nhãn nằm trọn trong
 * khung (chonChoCat; dữ liệu ảnh phải có phần chính và các từ gọn trong một dải ngang, test `tests/js/anhNgayDuTu.test.ts` giữ điều
 * đó); điện thoại chỉ hiện nhãn của từ chính, máy tính hiện nhãn của mọi từ.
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
            {kieu === 'ngang' ? <KhungNgang anh={anh} bam={bam} /> : <KhungLon anh={anh} bam={bam} />}
            {mo !== null && anh.words[mo] && <PhieuTu tu={anh.words[mo]} onDong={() => setMo(null)} nut={nhanBam} />}
        </div>
    );
}

type Bam = (i: number) => (e: MouseEvent<HTMLButtonElement>) => void;

/**
 * Nhãn một từ trên ảnh: khối tối, ô vuông màu mơ đứng đầu (không phủ chữ thẳng lên ảnh). gon: điện thoại chỉ có chữ Đức trong khối
 * thấp hơn, chỗ chạm vẫn 44px.
 */
function NhanTu({ w, bam, className, style, gon = false }: { w: TuAnh; bam: ReturnType<Bam>; className: string; style: CSSProperties; gon?: boolean }) {
    return (
        <button type="button" data-nhan-tu aria-haspopup="dialog" onClick={bam} style={style} className={`${className} group min-h-11`}>
            <span className={`flex max-w-full min-w-0 items-center gap-2 rounded-md bg-box/92 pr-3 pl-2.5 text-on-box shadow-raised group-hover:bg-box ${gon ? 'min-h-8 md:min-h-11' : 'min-h-11'}`}>
                <i aria-hidden="true" className="size-2 shrink-0 rounded-[2px] bg-nhan" />
                <b lang="de" className="truncate font-bold">
                    {w.front}
                </b>
                <span className={`truncate text-on-box-2 ${gon ? 'max-md:hidden' : ''}`}>{w.meaning}</span>
            </span>
        </button>
    );
}

type Diem = { x: number; y: number };

/**
 * Đo khung rồi đặt từng nhãn đúng chỗ của nó trên ảnh (`choNhan`: ngay trên vật, hoặc cạnh vật khi đứng trên thì che mất vật), không
 * cắt chữ, không chồng nhau (lib/anhNgay.ts). cat: khung cắt bớt ảnh (ảnh phủ ngang): chọn luôn chỗ đặt ảnh theo các nhãn, và không
 * hiện nhãn mà chỗ của nó bị mép khung cắt ngang.
 */
function useDatNhan(khung: RefObject<HTMLDivElement | null>, anh: AnhNgay, cat = false): { viTri: (w: TuAnh, i: number) => CSSProperties; anhO: Diem | null; doDuoc: boolean } {
    const chinh = tuChinh(anh);
    const [dat, setDat] = useState<{ cho: (Diem | null)[]; anh: Diem } | null>(null);
    const doDuoc = typeof ResizeObserver !== 'undefined';

    // Layout effect: lần đo đầu tới trước khi trình duyệt vẽ khung hình kế tiếp
    useLayoutEffect(() => {
        const el = khung.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const nhan = [...el.querySelectorAll<HTMLElement>('[data-nhan-tu]')];
        const tiLe = anh.width / Math.max(1, anh.height);
        const tinh = () => {
            const k = { rong: el.clientWidth, cao: el.clientHeight };
            if (k.rong === 0 || k.cao === 0) return;
            const cho = anh.words.map((w) => ({ ...choNhan(w), main: w.main }));
            const o = cat ? chonChoCat(k, tiLe, anh.focus, cho) : anh.focus;
            // Từ chính được đặt trước, các từ khác tránh nó
            const thuTu = anh.words.map((_, i) => i).sort((a, b) => Number(anh.words[b] === chinh) - Number(anh.words[a] === chinh));
            const xep = xepNhan(
                k,
                thuTu.map((i) => {
                    const p = diemTrongKhung(k, tiLe, o, cho[i]);
                    return { ...p, w: cat && biMepCat(k, tiLe, o, p) ? 0 : (nhan[i]?.offsetWidth ?? 0), h: nhan[i]?.offsetHeight ?? 0 };
                }),
            );
            const moi = { cho: anh.words.map((_, i) => xep[thuTu.indexOf(i)]), anh: o };
            setDat((cu) => (JSON.stringify(cu) === JSON.stringify(moi) ? cu : moi));
        };
        const xem = new ResizeObserver(tinh);
        xem.observe(el);
        for (const x of nhan) xem.observe(x);
        return () => xem.disconnect();
    }, [khung, anh, chinh, cat]);

    return {
        // Chưa đo xong thì nhãn chưa hiện (trình duyệt cũ không đo được: đặt theo phần trăm)
        viTri: (w, i) => {
            const p = dat?.cho[i];
            if (p) return { left: p.x, top: p.y };
            const n = choNhan(w);
            return { left: `${kep(n.x)}%`, top: `${kep(n.y)}%`, visibility: dat !== null || doDuoc ? 'hidden' : undefined };
        },
        anhO: dat?.anh ?? null,
        doDuoc,
    };
}

/** Ảnh nguyên khung, không cắt. */
function KhungLon({ anh, bam }: { anh: AnhNgay; bam: Bam }) {
    const khung = useRef<HTMLDivElement>(null);
    const { viTri } = useDatNhan(khung, anh);
    return (
        <div ref={khung} data-khung-lon className="relative overflow-hidden rounded-lg bg-sunken" style={{ aspectRatio: `${anh.width} / ${Math.max(1, anh.height)}` }}>
            <img
                src={anh.src['960']}
                srcSet={srcSetAnh(anh)}
                sizes="(min-width: 896px) 620px, 100vw"
                width={anh.width}
                height={anh.height}
                alt={anh.alt}
                loading="eager"
                decoding="async"
                className="absolute inset-0 size-full object-cover"
            />
            {anh.words.map((w, i) => (
                <NhanTu key={i} w={w} bam={bam(i)} gon className={`${NHAN} inline-flex`} style={viTri(w, i)} />
            ))}
        </div>
    );
}

/** Ảnh phủ hết bề ngang màn hình. */
function KhungNgang({ anh, bam }: { anh: AnhNgay; bam: Bam }) {
    const khung = useRef<HTMLDivElement>(null);
    const chinh = tuChinh(anh);
    const { viTri, anhO, doDuoc } = useDatNhan(khung, anh, true);
    const n = anh.words.length;
    // Chỗ đặt ảnh tính từ khung đã đo; chưa đo xong thì chưa hiện ảnh (khỏi thấy ảnh nhảy từ chỗ điểm giữ sang chỗ đã tính)
    const o = anhO ?? anh.focus;

    return (
        <>
            <div ref={khung} data-khung-ngang className={`${LOP_KHUNG_NGANG} overflow-hidden bg-sunken`}>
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
                    style={{ objectPosition: `${Math.round(o.x * 100) / 100}% ${Math.round(o.y * 100) / 100}%`, visibility: doDuoc && anhO === null ? 'hidden' : undefined }}
                />
                {anh.words.map((w, i) => (
                    <NhanTu key={i} w={w} bam={bam(i)} className={`${NHAN} ${w === chinh ? 'inline-flex' : 'hidden md:inline-flex'}`} style={viTri(w, i)} />
                ))}
            </div>
            {/* Điện thoại: địa danh đứng dòng riêng dưới tên ảnh, vì cùng dòng thì bị cắt cụt giữa chữ ("Appe…"); máy tính: một dòng */}
            <div className="mx-auto flex min-h-11 w-full max-w-6xl items-center justify-between gap-4 px-5 text-label max-md:py-2 md:px-8">
                <p className="min-w-0 text-ink-2 max-md:leading-snug md:truncate">
                    <b className="font-bold text-ink">{anh.title}</b>
                    {anh.place && (
                        <>
                            <span className="max-md:hidden"> · </span>
                            <span className="max-md:block">{anh.place}</span>
                        </>
                    )}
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
            className={NUT_NHO}
        >
            <Volume2 size={20} aria-hidden="true" />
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
                className={NUT_NHO}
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
