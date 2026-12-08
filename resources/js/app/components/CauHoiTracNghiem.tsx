import { useId, useState, type FormEvent } from 'react';
import { LoiApi } from '../lib/api';
import type { CauHoiDoc, DiemDoc } from '../lib/doc';
import { so, t } from '../i18n';
import { CauBamDuoc } from './CauBamDuoc';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const NUT_CHINH =
    'inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';

const la404 = (x: unknown) => x instanceof LoiApi && x.trangThai === 404;

export type KetQuaTracNghiem = {
    correct: number;
    total: number;
    results: { question_id: number; correct: boolean; answer: string; evidence: string | null }[];
    exam?: { recorded: boolean };
};

/**
 * Câu hỏi trắc nghiệm chấm ở máy chủ (bài đọc G5 tuần 5, nghe hiểu G5 tuần 8): radio, Nộp, kết quả từng câu kèm câu chứng
 * minh, Làm lại. Máy chủ trả 404 (bài vừa bị gỡ) thì gọi khiGo.
 */
export function CauHoiTracNghiem({
    cauHoi,
    lanTruoc,
    nop: guiDi,
    khiGo,
    khiNop,
}: {
    cauHoi: CauHoiDoc[];
    lanTruoc: DiemDoc | null;
    nop: (answers: { question_id: number; choice: string }[]) => Promise<KetQuaTracNghiem>;
    khiGo: () => void;
    khiNop: (kq: KetQuaTracNghiem) => void;
}) {
    const id = useId();
    const [chon, setChon] = useState<Record<number, string>>({});
    const [ketQua, setKetQua] = useState<KetQuaTracNghiem | null>(null);
    const [dangNop, setDangNop] = useState(false);
    const [loiNop, setLoiNop] = useState<string | null>(null);
    const du = cauHoi.every((q) => chon[q.id] !== undefined);
    const theoCau = new Map(ketQua?.results.map((r) => [r.question_id, r]) ?? []);

    const nop = async (e: FormEvent) => {
        e.preventDefault();
        if (!du || dangNop) return;
        setDangNop(true);
        setLoiNop(null);
        try {
            const kq = await guiDi(cauHoi.map((q) => ({ question_id: q.id, choice: chon[q.id] })));
            setKetQua(kq);
            khiNop(kq);
        } catch (x) {
            if (la404(x)) khiGo();
            else setLoiNop(t('doc.nopLoi'));
        } finally {
            setDangNop(false);
        }
    };

    const lamLai = () => {
        setChon({});
        setKetQua(null);
        setLoiNop(null);
    };

    return (
        <section aria-labelledby={`${id}-ch`} className={`border-t border-line ${LE} py-5`}>
            <h2 id={`${id}-ch`} className="text-title font-bold">
                {t('doc.cauHoi')}
            </h2>
            {lanTruoc && !ketQua && <p className="mt-1 text-ink-2 tabular-nums">{t('doc.lanTruoc', { x: so(lanTruoc.correct), n: so(lanTruoc.total) })}</p>}
            <form onSubmit={(e) => void nop(e)} className="mt-3 divide-y divide-line border-y border-line">
                {cauHoi.map((q, i) => {
                    const kq = theoCau.get(q.id);
                    return (
                        <fieldset key={q.id} className="pb-4">
                            <legend lang="de" className="float-left w-full px-1 pt-4 font-semibold">
                                {so(i + 1)}. {q.question}
                            </legend>
                            <div className="clear-left mt-1 space-y-1">
                                {q.options.map((o) => (
                                    <label key={o} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-sunken has-disabled:cursor-default">
                                        <input
                                            type="radio"
                                            name={`${id}-q${q.id}`}
                                            value={o}
                                            checked={chon[q.id] === o}
                                            disabled={ketQua !== null}
                                            onChange={() => setChon((cu) => ({ ...cu, [q.id]: o }))}
                                            className="size-5 accent-tim"
                                        />
                                        <span lang="de">{o}</span>
                                    </label>
                                ))}
                            </div>
                            {kq && (
                                <div className="mt-3 border-t border-line pt-3">
                                    <p className={`font-bold ${kq.correct ? 'text-success-ink' : 'text-danger-ink'}`}>{kq.correct ? t('doc.dung') : t('doc.chuaDung')}</p>
                                    <p>
                                        {t('doc.dapAn')} <span lang="de">{kq.answer}</span>
                                    </p>
                                    {kq.evidence && (
                                        <div className="mt-1">
                                            <span className="text-label text-ink-2">{t('doc.trongBai')}</span>
                                            <div lang="de">
                                                <CauBamDuoc cau={kq.evidence} />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </fieldset>
                    );
                })}
                <p role="status" className="font-bold tabular-nums empty:hidden">
                    {ketQua ? t('doc.ketQua', { x: so(ketQua.correct), n: so(ketQua.total) }) : ''}
                </p>
                {loiNop && (
                    <p role="alert" className="text-danger-ink">
                        {loiNop}
                    </p>
                )}
                {ketQua ? (
                    <button type="button" onClick={lamLai} className={NUT_VIEN}>
                        {t('doc.lamLai')}
                    </button>
                ) : (
                    <button type="submit" disabled={!du || dangNop} className={NUT_CHINH}>
                        {t('doc.nop')}
                    </button>
                )}
            </form>
        </section>
    );
}
