import { Check } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { LoiApi } from '../../lib/api';
import { apiDe, diemTuCham, type LuotDe, type MucDuc, type ThamSoDe } from '../../lib/deLuyen';
import { useApi } from '../../lib/useApi';
import { so, t, type Khoa } from '../../i18n';
import { MA_DAI } from '../DaiDeLuyen';

const O_CHON =
    'mt-2 flex min-h-12 cursor-pointer gap-3 rounded-sm border px-3.5 py-2.5 transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus';
const LOP = (on: boolean) => `${O_CHON} ${on ? 'border-ink bg-tim-tint' : 'border-line-strong bg-sheet hover:border-ink'}`;
const CAC_MUC: { muc: MucDuc; ten: Khoa; phu: Khoa }[] = [
    { muc: 2, ten: 'tuChamDe.tot', phu: 'tuChamDe.totPhu' },
    { muc: 1, ten: 'tuChamDe.vua', phu: 'tuChamDe.vuaPhu' },
    { muc: 0, ten: 'tuChamDe.kem', phu: 'tuChamDe.kemPhu' },
];

/**
 * Tự chấm một phần Viết tự do hay Nói khi đang làm đề (đợt 21): xem bài mẫu, đánh dấu các ý đã có, chọn mức tiếng Đức, ghi điểm
 * vào đề. Chỉ gửi các lựa chọn; bài viết và bản ghi âm không rời máy.
 */
export function TuChamPhan({ de, cacY, mau, noi = false, onXong }: { de: ThamSoDe; cacY: string[]; mau: string | null; /** Phần Nói (đổi câu dặn). */ noi?: boolean; onXong: (recorded: boolean) => void }) {
    const id = useId();
    const [co, setCo] = useState<boolean[]>(() => Array<boolean>(Math.max(1, cacY.length)).fill(false));
    const [muc, setMuc] = useState<MucDuc | null>(null);
    const [dangGui, setDangGui] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    const tieuDe = useRef<HTMLHeadingElement>(null);
    const { duLieu } = useApi<{ data: LuotDe }>(`/de-luyen/luot/${de.luot}`);
    const diem = duLieu?.data.parts.find((p) => p.id === de.phan)?.points;

    useEffect(() => tieuDe.current?.focus(), []);

    const gui = async () => {
        if (muc === null || dangGui) return;
        setDangGui(true);
        setLoi(null);
        try {
            const r = await apiDe.tuCham(de.luot, de.phan, co, muc);
            onXong(r.data.recorded);
            document.getElementById(MA_DAI)?.focus();
        } catch (x) {
            setLoi(x instanceof LoiApi && x.ma !== null && x.ma !== 'mat_mang' && x.message ? x.message : t('tuChamDe.loi'));
            setDangGui(false);
        }
    };

    return (
        <section aria-labelledby={`${id}-t`} data-tu-cham className="mt-6 border-t border-line pt-5">
            <h2 id={`${id}-t`} ref={tieuDe} tabIndex={-1} className="scroll-mt-28 text-title font-bold outline-none">
                {t('tuChamDe.tieuDe')}
            </h2>
            {mau && (
                <>
                    <h3 className="mt-3 font-semibold">{t('tuChamDe.baiMau')}</h3>
                    <p lang="de" className="mt-2 max-w-prose rounded-md bg-sunken px-3.5 py-3 whitespace-pre-line">
                        {mau}
                    </p>
                </>
            )}
            <fieldset className="mt-5 min-w-0 max-w-prose">
                <legend className="font-semibold">{t(cacY.length > 0 ? 'tuChamDe.cacY' : 'tuChamDe.daLamHoi')}</legend>
                {co.map((c, i) => (
                    <label key={i} className={LOP(c)}>
                        <input type="checkbox" checked={c} onChange={() => setCo((cu) => cu.map((v, j) => (j === i ? !v : v)))} className="sr-only" />
                        <span aria-hidden="true" className={`mt-0.5 grid size-5.5 shrink-0 place-items-center rounded-[4px] border-2 ${c ? 'border-tim bg-tim text-on-tim' : 'border-line-strong bg-sheet text-transparent'}`}>
                            <Check size={16} strokeWidth={3} />
                        </span>
                        <span lang={cacY.length > 0 ? 'de' : undefined} className="min-w-0 break-words">
                            {cacY[i] ?? t('tuChamDe.daLam')}
                        </span>
                    </label>
                ))}
            </fieldset>
            <fieldset className="mt-5 min-w-0 max-w-prose">
                <legend className="font-semibold">{t('tuChamDe.mucHoi')}</legend>
                {CAC_MUC.map((m) => (
                    <label key={m.muc} className={`${LOP(muc === m.muc)} items-center justify-between`}>
                        <input type="radio" name={`${id}-m`} checked={muc === m.muc} onChange={() => setMuc(m.muc)} className="sr-only" />
                        <span>
                            {t(m.ten)} <small className="block text-label text-ink-2">{t(m.phu)}</small>
                        </span>
                        <Check size={20} strokeWidth={2.6} aria-hidden="true" className={`shrink-0 ${muc === m.muc ? 'text-tim' : 'invisible'}`} />
                    </label>
                ))}
            </fieldset>
            <div className="max-w-prose">
                <p aria-live="polite" className="mt-5 flex items-baseline justify-between gap-3 font-semibold empty:hidden">
                    {muc !== null && diem !== undefined && (
                        <>
                            {t('tuChamDe.seGhi')}{' '}
                            <b className="font-display text-title font-extrabold tabular-nums">{`${so(diemTuCham(diem, co.filter(Boolean).length, co.length, muc))}/${so(diem)}`}</b>
                        </>
                    )}
                </p>
                <button
                    type="button"
                    onClick={() => void gui()}
                    disabled={muc === null || dangGui}
                    className="mt-2.5 flex min-h-13 w-full items-center justify-center rounded-sm bg-nhan px-5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-60"
                >
                    {t('tuChamDe.ghi')}
                </button>
                {loi && (
                    <p role="alert" className="mt-2 font-semibold text-danger-ink">
                        {loi}
                    </p>
                )}
                <p className="mt-2.5 text-label text-ink-2">{t(noi ? 'tuChamDe.riengNoi' : 'tuChamDe.riengViet')}</p>
            </div>
        </section>
    );
}

/** Nút mở khối tự chấm. chinh: đường chính (không có AI); không thì là nút phụ cạnh nút nộp cho AI. */
export function NutTuCham({ chinh, noi = false, disabled = false, onClick }: { chinh: boolean; noi?: boolean; disabled?: boolean; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`mt-3 inline-flex min-h-11 items-center justify-center rounded-md px-4 py-2 font-semibold transition-colors duration-200 disabled:opacity-60 ${
                chinh ? 'bg-nhan font-bold text-on-nhan hover:bg-nhan-strong' : 'border border-line-strong hover:bg-sunken'
            }`}
        >
            {t(!chinh ? 'tuChamDe.moPhu' : noi ? 'tuChamDe.moNoi' : 'tuChamDe.moViet')}
        </button>
    );
}
