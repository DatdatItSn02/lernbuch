import { useId, useState, type FormEvent } from 'react';
import { LoiApi } from '../lib/api';
import { apiBo, GIOI_HAN, oDaDoi, oTuThe, type OTheRieng } from '../lib/boThe';
import { useCoMang } from '../lib/mang';
import type { TheChiTiet, TheTomTat } from '../lib/noiDung';
import { useApi } from '../lib/useApi';
import { DangTai, LoiTai } from './TaiNoiDung';
import { ngonNgu, t, type Khoa } from '../i18n';

export const THE_RONG: OTheRieng = { front: '', article: null, forms: '', meaning: '', example: '', example_meaning: '', note: '' };

type ONhap = { ten: keyof OTheRieng; nhan: Khoa; toiDa: number; duc?: boolean; batBuoc?: boolean; dai?: boolean };

const CAC_O: ONhap[] = [
    { ten: 'front', nhan: 'boThe.matTruoc', toiDa: GIOI_HAN.front, duc: true, batBuoc: true },
    { ten: 'forms', nhan: 'boThe.dang', toiDa: GIOI_HAN.forms, duc: true },
    { ten: 'meaning', nhan: 'boThe.nghia', toiDa: GIOI_HAN.nghia, batBuoc: true },
    { ten: 'example', nhan: 'boThe.viDu', toiDa: GIOI_HAN.viDu, duc: true },
    { ten: 'example_meaning', nhan: 'boThe.nghiaViDu', toiDa: GIOI_HAN.viDu },
    { ten: 'note', nhan: 'boThe.ghiChu', toiDa: GIOI_HAN.ghiChu, dai: true },
];

const MAO_TU = ['der', 'die', 'das'] as const;

const O = 'mt-1 w-full rounded-md border border-line-strong bg-paper px-3';

/**
 * Viết hay sửa một thẻ tự viết (G5 tuần 1). Lỗi 422 hiện dưới đúng ô; lỗi khác hiện dưới form.
 * luu ném LoiApi khi máy chủ từ chối; xong thì form tự trống lại (viết thẻ mới) hoặc đóng (sửa: do nơi gọi quyết).
 */
export function FormTheRieng({
    dau = THE_RONG,
    tieuDe,
    luu,
    huy,
}: {
    dau?: OTheRieng;
    tieuDe: string;
    luu: (o: OTheRieng) => Promise<void>;
    huy?: () => void;
}) {
    const id = useId();
    const coMang = useCoMang();
    const [o, setO] = useState<OTheRieng>(dau);
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<LoiApi | null>(null);

    const gui = async (e: FormEvent) => {
        e.preventDefault();
        setDang(true);
        setLoi(null);
        try {
            await luu(o);
            setO(dau);
        } catch (x) {
            setLoi(x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang'));
        } finally {
            setDang(false);
        }
    };

    const loiO = (ten: string) => loi?.loiCua(ten);
    const coLoiO = loi !== null && Object.keys(loi.loiO).length > 0;
    return (
        <form onSubmit={(e) => void gui(e)} className="flex max-w-xl flex-col gap-3" aria-label={tieuDe}>
            <h2 className="text-title font-bold">{tieuDe}</h2>
            {CAC_O.slice(0, 1).map((c) => (
                <ONhapView key={c.ten} c={c} id={id} gt={o[c.ten] ?? ''} doi={(v) => setO({ ...o, [c.ten]: v })} loi={loiO(c.ten)} />
            ))}
            <div>
                <label htmlFor={`${id}-article`} className="block text-label font-semibold">
                    {t('boThe.maoTu')}
                </label>
                <select
                    id={`${id}-article`}
                    value={o.article ?? ''}
                    onChange={(e) => setO({ ...o, article: (e.target.value || null) as OTheRieng['article'] })}
                    className={`${O} min-h-11`}
                >
                    <option value="">{t('boThe.khongMaoTu')}</option>
                    {MAO_TU.map((m) => (
                        <option key={m} value={m} lang="de">
                            {m}
                        </option>
                    ))}
                </select>
            </div>
            {CAC_O.slice(1).map((c) => (
                <ONhapView key={c.ten} c={c} id={id} gt={o[c.ten] ?? ''} doi={(v) => setO({ ...o, [c.ten]: v })} loi={loiO(c.ten)} />
            ))}
            {loi && !coLoiO && (
                <p role="alert" className="text-label text-danger-ink">
                    {loi.message}
                </p>
            )}
            {!coMang && <p className="text-label text-ink-2">{t('boThe.canMang')}</p>}
            <p className="flex flex-wrap gap-2">
                <button
                    type="submit"
                    disabled={dang || !coMang || o.front.trim() === '' || o.meaning.trim() === ''}
                    className="inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60"
                >
                    {t('boThe.luu')}
                </button>
                {huy && (
                    <button
                        type="button"
                        onClick={huy}
                        className="inline-flex min-h-11 items-center rounded-md border border-line-strong px-4 font-semibold hover:bg-sunken"
                    >
                        {t('boThe.huy')}
                    </button>
                )}
            </p>
        </form>
    );
}

function ONhapView({ c, id, gt, doi, loi }: { c: ONhap; id: string; gt: string; doi: (v: string) => void; loi: string | undefined }) {
    const ma = `${id}-${c.ten}`;
    const chung = {
        id: ma,
        value: gt,
        maxLength: c.toiDa,
        required: c.batBuoc,
        lang: c.duc ? 'de' : undefined,
        'aria-invalid': loi ? true : undefined,
        'aria-describedby': loi ? `${ma}-loi` : undefined,
    } as const;
    return (
        <div>
            <label htmlFor={ma} className="block text-label font-semibold">
                {t(c.nhan)}
            </label>
            {c.dai ? (
                <textarea {...chung} rows={3} onChange={(e) => doi(e.target.value)} className={`${O} py-2`} />
            ) : (
                <input {...chung} onChange={(e) => doi(e.target.value)} className={`${O} min-h-11`} />
            )}
            {loi && (
                <p id={`${ma}-loi`} className="mt-1 text-label text-danger-ink">
                    {loi}
                </p>
            )}
        </div>
    );
}

/** Sửa một thẻ tự viết: tải đủ thẻ (câu ví dụ, ghi chú) rồi mở form; chỉ gửi ô đã đổi. */
export function SuaTheRieng({ theId, xong, huy }: { theId: number; xong: (the: TheTomTat) => void; huy: () => void }) {
    const { duLieu, loi, taiLai } = useApi<{ data: TheChiTiet }>(`/the/${theId}`);
    if (!duLieu) return loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />;
    const dau = oTuThe(duLieu.data, ngonNgu());
    return (
        <FormTheRieng
            dau={dau}
            tieuDe={t('boThe.suaThe')}
            huy={huy}
            luu={async (o) => {
                const { data } = await apiBo.suaThe(theId, oDaDoi(o, dau));
                xong(data);
            }}
        />
    );
}
