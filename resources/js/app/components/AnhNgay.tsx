import { ChevronRight, Star, Volume2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { nghe } from '../lib/amThanh';
import { api } from '../lib/api';
import { srcSetAnh, tuChinh, type AnhNgay, type TuAnh } from '../lib/anhNgay';
import type { SoTay } from '../lib/noiDung';
import { quenDaTai } from '../lib/useApi';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';

// Giao diện L, đợt 4: ảnh của ngày kèm nhãn từ (Hôm nay, màn Ảnh hôm nay) và phiếu từ mở khi bấm nhãn.

const kep = (v: number) => Math.min(92, Math.max(8, v));

/**
 * Ảnh không cắt (khung theo đúng tỉ lệ gốc) để nhãn nằm đúng toạ độ. kieu 'the' (Hôm nay): điện thoại chỉ hiện từ chính ở góc
 * dưới trái và một link tới màn Ảnh hôm nay; máy tính hiện mọi nhãn theo toạ độ. kieu 'lon' (màn Ảnh hôm nay): mọi nhãn ở mọi cỡ.
 */
export function AnhCuaNgay({ anh, kieu }: { anh: AnhNgay; kieu: 'the' | 'lon' }) {
    const [mo, setMo] = useState<number | null>(null);
    const nhan = useRef(new Map<string, HTMLButtonElement>());
    const chinh = tuChinh(anh);
    const iChinh = chinh ? anh.words.indexOf(chinh) : -1;
    const n = anh.words.length;

    const dong = () => {
        const i = mo;
        setMo(null);
        if (i === null) return;
        // Cùng một từ có thể có hai nhãn (nhãn theo toạ độ ở máy tính, nhãn góc ở điện thoại): trả tiêu điểm về nhãn đang hiện
        const ung = [nhan.current.get(`${i}-p`), nhan.current.get(`${i}-c`)].filter((e): e is HTMLButtonElement => !!e);
        requestAnimationFrame(() => (ung.find((e) => e.offsetParent !== null) ?? ung[0])?.focus());
    };

    const nutNhan = (w: TuAnh, i: number, lop: string, viTri: boolean) => (
        <button
            key={`${i}-${viTri ? 'p' : 'c'}`}
            ref={(el) => {
                const khoa = `${i}-${viTri ? 'p' : 'c'}`;
                if (el) nhan.current.set(khoa, el);
                else nhan.current.delete(khoa);
            }}
            type="button"
            aria-haspopup="dialog"
            onClick={() => setMo(i)}
            style={viTri ? { left: `${kep(w.x)}%`, top: `${kep(w.y)}%` } : undefined}
            className={`absolute min-h-11 max-w-[80%] items-center gap-1.5 rounded-pill bg-paper px-4 text-label text-ink shadow-raised transition-transform duration-200 hover:-translate-y-0.5 ${lop}`}
        >
            <b lang="de" className="truncate font-semibold">
                {w.front}
            </b>
            <span className="truncate">{w.meaning}</span>
        </button>
    );

    return (
        <div data-anh-ngay>
            <div className="relative overflow-hidden rounded-lg bg-sunken" style={{ aspectRatio: `${anh.width} / ${Math.max(1, anh.height)}` }}>
                <img
                    src={anh.src['960']}
                    srcSet={srcSetAnh(anh)}
                    sizes={kieu === 'the' ? '(min-width: 768px) 58vw, 100vw' : '(min-width: 768px) 720px, 100vw'}
                    width={anh.width}
                    height={anh.height}
                    alt={anh.alt}
                    loading="eager"
                    decoding="async"
                    className="absolute inset-0 size-full object-cover"
                />
                {anh.words.map((w, i) => nutNhan(w, i, `-translate-x-1/2 -translate-y-1/2 ${kieu === 'the' ? 'hidden md:inline-flex' : 'inline-flex'}`, true))}
                {kieu === 'the' && chinh && nutNhan(chinh, iChinh, 'bottom-3 left-3 inline-flex md:hidden', false)}
            </div>

            {kieu === 'the' && n > 0 && (
                <>
                    <Link
                        to="/anh-hom-nay"
                        className="mt-2 flex min-h-11 items-center justify-between gap-3 rounded-md px-1 text-label font-semibold text-ink hover:underline md:hidden"
                    >
                        <span>{t('anhNgay.coNTu', { n })}</span>
                        <ChevronRight size={20} aria-hidden="true" />
                    </Link>
                    <div className="mt-3 hidden flex-wrap items-baseline justify-between gap-x-4 gap-y-1 md:flex">
                        <p className="text-label text-ink-2">{t('anhNgay.tieuDeDong', { ten: [anh.title, anh.place].filter(Boolean).join(', ') })}</p>
                        <Link to="/anh-hom-nay" className="inline-flex min-h-11 items-center text-label font-semibold text-ink underline underline-offset-2">
                            {t('anhNgay.xemNTu', { n })}
                        </Link>
                    </div>
                </>
            )}

            {mo !== null && anh.words[mo] && <PhieuTu tu={anh.words[mo]} onDong={dong} />}
        </div>
    );
}

/** Nút nghe một từ: file Piper của thẻ nếu có, không thì giọng của trình duyệt. */
export function NutNghe({ tu }: { tu: TuAnh }) {
    return (
        <button
            type="button"
            aria-label={t('anhNgay.nghe', { tu: tu.front })}
            onClick={() => void nghe(tu.front, { url: tu.card?.audio ?? null })}
            className="grid size-11 shrink-0 place-items-center rounded-pill text-ink hover:bg-sunken"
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
                className="grid size-11 shrink-0 place-items-center rounded-pill text-ink hover:bg-sunken"
            >
                <Star size={22} aria-hidden="true" className={sao ? 'fill-current text-tim' : ''} />
            </button>
            {loi && (
                <span role="alert" className="text-label font-semibold text-danger">
                    {t('loi.chung')}
                </span>
            )}
        </>
    );
}

/** Phiếu từ: hộp thoại nhỏ ở đáy màn. Mở thì tiêu điểm vào nút Đóng; Esc đóng (nơi mở trả tiêu điểm về nhãn đã bấm). */
export function PhieuTu({ tu, onDong }: { tu: TuAnh; onDong: () => void }) {
    const id = useId();
    const nutDong = useRef<HTMLButtonElement>(null);
    useEffect(() => nutDong.current?.focus(), []);

    const phim = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            onDong();
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={id}
            onKeyDown={phim}
            className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-sm rounded-lg border border-line bg-sheet p-5 shadow-raised md:bottom-8"
        >
            <div className="flex items-start justify-between gap-3">
                <p id={id} lang="de" className="text-title font-bold">
                    {tu.front}
                </p>
                <button ref={nutDong} type="button" onClick={onDong} aria-label={t('anhNgay.dong')} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-pill hover:bg-sunken">
                    <X size={20} aria-hidden="true" />
                </button>
            </div>
            <p className="mt-1 text-body text-ink-2">{tu.meaning}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
                <NutNghe tu={tu} />
                <NutSao tu={tu} />
                {tu.card && (
                    <Link to={`/tu/${tu.card.id}`} className="ml-auto inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                        {t('anhNgay.moThe')}
                    </Link>
                )}
            </div>
        </div>
    );
}
