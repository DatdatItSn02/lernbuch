import { ChevronRight, Volume2 } from 'lucide-react';
import { useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router';
import { nghe } from '../lib/amThanh';
import { api } from '../lib/api';
import { srcSetAnh, tuChinh, type AnhNgay, type TuAnh } from '../lib/anhNgay';
import type { SoTay } from '../lib/noiDung';
import { rung } from '../lib/rung';
import { quenDaTai } from '../lib/useApi';
import { useTaiKhoan } from '../state/taiKhoan';
import { t } from '../i18n';
import { HinhSao } from './HinhSao';
import { Phieu } from './Phieu';

// Giao diện L, đợt 4: ảnh của ngày kèm nhãn từ (Hôm nay, màn Ảnh hôm nay) và phiếu từ mở khi bấm nhãn.

const kep = (v: number) => Math.min(92, Math.max(8, v));

/**
 * Ảnh không cắt (khung theo đúng tỉ lệ gốc) để nhãn nằm đúng toạ độ. kieu 'the' (Hôm nay): điện thoại chỉ hiện từ chính ở góc
 * dưới trái và một link tới màn Ảnh hôm nay; máy tính hiện mọi nhãn theo toạ độ. kieu 'lon' (màn Ảnh hôm nay): mọi nhãn ở mọi cỡ.
 */
export function AnhCuaNgay({ anh, kieu }: { anh: AnhNgay; kieu: 'the' | 'lon' }) {
    const [mo, setMo] = useState<number | null>(null);
    // Nhãn vừa bấm: phiếu đóng thì tiêu điểm về đúng nhãn đó
    const nhanBam = useRef<HTMLButtonElement | null>(null);
    const chinh = tuChinh(anh);
    const iChinh = chinh ? anh.words.indexOf(chinh) : -1;
    const n = anh.words.length;

    const nutNhan = (w: TuAnh, i: number, lop: string, viTri: boolean) => (
        <button
            key={`${i}-${viTri ? 'p' : 'c'}`}
            type="button"
            aria-haspopup="dialog"
            onClick={(e) => {
                nhanBam.current = e.currentTarget;
                setMo(i);
            }}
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

            {mo !== null && anh.words[mo] && <PhieuTu tu={anh.words[mo]} onDong={() => setMo(null)} nut={nhanBam} />}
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
                    <Link to={`/tu/${tu.card.id}`} className="ml-auto inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2">
                        {t('anhNgay.moThe')}
                    </Link>
                )}
            </div>
        </Phieu>
    );
}
