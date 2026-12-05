import { ChevronLeft } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { CauBamDuoc } from '../../components/CauBamDuoc';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { LoiApi } from '../../lib/api';
import { apiDoc, type BaiDocChiTiet, type KetQuaDoc } from '../../lib/doc';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';
import { dongPhu } from './DanhSachDoc';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const NUT_CHINH =
    'inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';

const la404 = (x: unknown) => x instanceof LoiApi && x.trangThai === 404;

/** Một bài đọc (G5 tuần 5): thân bài bấm chữ để tra, đánh dấu đã đọc, câu hỏi đọc hiểu chấm ở máy chủ. */
export function BaiDoc() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiBai key={id} id={Number(id)} />;
}

function TaiBai({ id }: { id: number }) {
    const { duLieu, loi, taiLai } = useApi<{ data: BaiDocChiTiet }>(`/doc/${id}`);
    const bai = duLieu?.data;
    useTitle(bai?.title ?? t('doc.tieuDe'));

    if (!bai) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <Sheet className={LE}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('doc.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </Sheet>
        );
    }
    return <DocBai bai={bai} />;
}

function VeDanhSach() {
    return (
        <Link to="/doc" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
            <ChevronLeft size={18} aria-hidden="true" />
            {t('doc.veDanhSach')}
        </Link>
    );
}

function DocBai({ bai }: { bai: BaiDocChiTiet }) {
    const khach = useTaiKhoan().toi?.guest === true;
    const [daDoc, setDaDoc] = useState(bai.read);
    const [dangGhi, setDangGhi] = useState(false);
    // Bài vừa bị gỡ (da-doc hay tra-loi trả 404): thay cả thân bằng câu báo
    const [daGo, setDaGo] = useState(false);

    const doiDaDoc = async () => {
        const moi = !daDoc;
        setDangGhi(true);
        setDaDoc(moi);
        try {
            const r = await apiDoc.daDoc(bai.id, moi);
            setDaDoc(r.data.read);
        } catch (x) {
            setDaDoc(!moi);
            if (la404(x)) setDaGo(true);
        } finally {
            setDangGhi(false);
        }
    };

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <VeDanhSach />
                <h1 lang="de" className="text-headline font-bold break-words">
                    {bai.title}
                </h1>
                <p className="mt-1 text-label text-ink-2 tabular-nums">{dongPhu(bai)}</p>
                {bai.intro && !daGo && <p className="mt-2 text-ink-2">{bai.intro}</p>}
            </div>
            {daGo ? (
                <div role="alert" className={`border-t border-line ${LE} py-5`}>
                    <p>{t('doc.daGo')}</p>
                    <Link to="/doc" className={`${NUT_VIEN} mt-3`}>
                        {t('doc.veDanhSach')}
                    </Link>
                </div>
            ) : (
                <>
                    <article lang="de" className={`border-t border-line ${LE} py-5`}>
                        <p lang="vi" className="mb-3 text-label text-ink-2">
                            {t('doc.bamDeTra')}
                        </p>
                        <div className="max-w-prose space-y-4 leading-relaxed">
                            {bai.paragraphs.map((d, i) => (
                                <CauBamDuoc key={i} cau={d} className="block" />
                            ))}
                        </div>
                        {!khach && (
                            <button type="button" aria-pressed={daDoc} disabled={dangGhi} onClick={() => void doiDaDoc()} className={`${NUT_VIEN} mt-5`} lang="vi">
                                {daDoc ? t('doc.boDanhDau') : t('doc.danhDau')}
                            </button>
                        )}
                        <Nguon bai={bai} />
                    </article>
                    {bai.questions.length > 0 && <CauHoi bai={bai} khiGo={() => setDaGo(true)} khiNop={() => setDaDoc(true)} />}
                </>
            )}
        </Sheet>
    );
}

function Nguon({ bai }: { bai: BaiDocChiTiet }) {
    if (!bai.source && !bai.source_url) return null;
    return (
        <footer lang="vi" className="mt-6 border-t border-line pt-3 text-label text-ink-2">
            {bai.source && (
                <p>
                    {[t('doc.nguon', { ten: bai.source.name }), bai.source.license].filter(Boolean).join(' · ')}
                    {bai.source.attribution && <span className="block">{bai.source.attribution}</span>}
                </p>
            )}
            {bai.kind === 'news' && bai.source_url && (
                <p className="mt-1">
                    <a href={bai.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-tim underline underline-offset-2">
                        {t('doc.baiGoc')}
                    </a>
                </p>
            )}
        </footer>
    );
}

function CauHoi({ bai, khiGo, khiNop }: { bai: BaiDocChiTiet; khiGo: () => void; khiNop: () => void }) {
    const id = useId();
    const [chon, setChon] = useState<Record<number, string>>({});
    const [ketQua, setKetQua] = useState<KetQuaDoc | null>(null);
    const [dangNop, setDangNop] = useState(false);
    const [loiNop, setLoiNop] = useState<string | null>(null);
    const du = bai.questions.every((q) => chon[q.id] !== undefined);
    const theoCau = new Map(ketQua?.results.map((r) => [r.question_id, r]) ?? []);

    const nop = async (e: FormEvent) => {
        e.preventDefault();
        if (!du || dangNop) return;
        setDangNop(true);
        setLoiNop(null);
        try {
            const r = await apiDoc.traLoi(
                bai.id,
                bai.questions.map((q) => ({ question_id: q.id, choice: chon[q.id] })),
            );
            setKetQua(r.data);
            khiNop();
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
            {bai.quiz && !ketQua && <p className="mt-1 text-ink-2 tabular-nums">{t('doc.lanTruoc', { x: so(bai.quiz.correct), n: so(bai.quiz.total) })}</p>}
            <form onSubmit={(e) => void nop(e)} className="mt-3 space-y-5">
                {bai.questions.map((q, i) => {
                    const kq = theoCau.get(q.id);
                    return (
                        <fieldset key={q.id} className="rounded-md border border-line p-4">
                            <legend lang="de" className="px-1 font-semibold">
                                {so(i + 1)}. {q.question}
                            </legend>
                            <div className="mt-1 space-y-1">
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
