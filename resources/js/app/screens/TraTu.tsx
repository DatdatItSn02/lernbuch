import { History, Search, Star, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { coDang, DongDang, tenSacThai, TuDuc } from '../components/Article';
import { TraTuAi } from '../components/ai/TraTuAi';
import { PHU_O, VachThuoc } from '../components/chuDe/OTu';
import { DayLoc, NhomLoc } from '../components/DayLoc';
import { Kbd } from '../components/Kbd';
import { KhungXuong, Xuong } from '../components/KhungXuong';
import { AnhPhu } from '../components/AnhPhu';
import { AnhThe } from '../components/AnhTu';
import { LoiTai } from '../components/TaiNoiDung';
import { LinkThe } from '../components/LinkThe';
import { DongThe, NUT_CUOI_DONG, NutNgheThe, NutSaoThe } from '../components/theTu/DongThe';
import { KHUNG_THU_VIEN } from '../components/thuVien/TrangThuVien';
import { coTabAi, GIOI_HAN } from '../lib/ai';
import { api } from '../lib/api';
import { useDuongNay } from '../lib/duongVe';
import { cacNghiaHien } from '../lib/luyen';
import { docTienDo, TEN_TIEN_DO, TIEN_DO, tenLoaiTu, type KetQuaTra, type MucLichSu, type SoTay, type TienDo } from '../lib/noiDung';
import { rung } from '../lib/rung';
import { quenDaTai, useApi, type KetQuaApi } from '../lib/useApi';
import { useNghe } from '../lib/useNghe';
import { useTitle } from '../lib/useTitle';
import { useStore } from '../state/store';
import { useTaiKhoan } from '../state/taiKhoan';
import { so, t } from '../i18n';

/** Ngừng gõ chừng này thì tra. */
export const CHO_TRA_MS = 250;

const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
const quaNgan = (q: string) => q.length < 2 && !/\p{Script=Han}/u.test(q);

/**
 * Tra từ: gõ tiếng Đức, Việt, Anh hoặc Trung, không cần dấu; từ khớp đúng đứng đầu. Chữ đang tra nằm trên đường dẫn (?q=).
 * Mở một thẻ từ kết quả (hay bấm Enter) thì ghi vào lịch sử tra; ô trống thì hiện các lần tra gần đây.
 */
export function TraTu() {
    useTitle(t('khung.traTu'));
    const uid = useId();
    const tu = useDuongNay();
    const [params, setParams] = useSearchParams();
    const q = (params.get('q') ?? '').trim();
    const tienDo = docTienDo(params.get('tien_do'));
    // Giữ lọc tiến độ khi còn chữ tra; ô trống thì bỏ
    const datTra = (chuTra: string, loc: TienDo | '' = tienDo) => setParams(chuTra ? { q: chuTra, ...(loc ? { tien_do: loc } : {}) } : {}, { replace: true });
    const coAi = coTabAi(useTaiKhoan().toi?.ai);
    const [chu, setChu] = useState(params.get('q') ?? '');
    const oTim = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (chu.trim() === q) return;
        const hen = window.setTimeout(() => datTra(chu.trim()), CHO_TRA_MS);
        return () => window.clearTimeout(hen);
        // datTra đổi theo mỗi lần render; chỉ chạy lại khi chữ gõ đổi
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [chu]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
            e.preventDefault();
            oTim.current?.focus();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const kq = useApi<{ data: KetQuaTra[]; meta: { total: number; limit: number; suggestions?: string[] } }>(
        q && !quaNgan(q) ? `/tra-tu?q=${encodeURIComponent(q)}${tienDo ? `&tien_do=${tienDo}` : ''}` : null,
    );
    const lichSu = useApi<{ data: MucLichSu[] }>(q === '' ? '/tra-tu/lich-su' : null);
    const ghiLichSu = (term: string, cardId?: number) => void api.gui('/tra-tu/lich-su', cardId ? { term, card_id: cardId } : { term }).catch(() => {});

    const batSao = async (the: KetQuaTra) => {
        const sao = !the.starred;
        rung(sao ? 'dung' : 'cham');
        const doi = (s: boolean) => kq.sua((cu) => ({ ...cu, data: cu.data.map((x) => (x.id === the.id ? { ...x, starred: s } : x)) }));
        doi(sao);
        try {
            const r = await api.sua<{ data: SoTay }>(`/the/${the.id}/so-tay`, { starred: sao });
            doi(r.data.starred);
            quenDaTai();
        } catch {
            doi(!sao);
        }
    };

    const ketQua = kq.duLieu?.data;
    const tong = kq.duLieu?.meta.total ?? 0;
    const goiY = !tienDo && tong === 0 ? (kq.duLieu?.meta.suggestions ?? []) : [];
    const coKhoiAi = !tienDo && coAi && q.trim().length <= GIOI_HAN.traTu;
    const chonGoiY = (moi: string) => {
        setChu(moi);
        datTra(moi, '');
    };
    // Câu báo cần hiện chữ: gõ ngắn quá, không có kết quả, nhiều hơn số đang hiện
    const bao =
        q === ''
            ? null
            : quaNgan(q)
              ? t('traTu.goNgan')
              : !ketQua
                ? null
                : tong === 0
                  ? t(tienDo ? 'traTu.khongCoMuc' : 'traTu.khongCo')
                  : tong > ketQua.length
                    ? t('traTu.ketQuaNhieu', { n: so(tong), hien: so(ketQua.length) })
                    : null;

    const trong = q === '';
    return (
        <div className={KHUNG_THU_VIEN}>
            <header className="flex min-h-11 items-center justify-between gap-3">
                <h1 className="font-display text-headline leading-tight font-bold">{t('khung.traTu')}</h1>
                <Link to="/so-tay" state={{ tu }} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line bg-sheet px-3.5 font-bold transition-colors duration-200 hover:border-line-strong">
                    <Star size={18} aria-hidden="true" className="fill-nhan text-pen" />
                    {t('khung.soTay')}
                </Link>
            </header>
            <form
                role="search"
                className="relative mt-2.5"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (chu.trim()) {
                        datTra(chu.trim());
                        ghiLichSu(chu.trim());
                    }
                }}
            >
                <Search size={22} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-2" />
                <input
                    ref={oTim}
                    type="search"
                    value={chu}
                    onChange={(e) => setChu(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape' && chu) {
                            e.preventDefault();
                            setChu('');
                        }
                    }}
                    aria-label={t('traTu.oTim')}
                    aria-keyshortcuts="/"
                    aria-describedby={`${uid}-kq`}
                    placeholder={t('traTu.goiY')}
                    autoComplete="off"
                    spellCheck={false}
                    className="h-14 w-full rounded-md border-[1.5px] border-line-strong bg-sheet pr-4 pl-12 text-title font-semibold placeholder:text-body placeholder:font-normal placeholder:text-ink-2"
                />
                {chu === '' && (
                    <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-ink-2 pointer-coarse:hidden">
                        <Kbd>/</Kbd>
                    </span>
                )}
            </form>
            {/* Số kết quả chỉ để đọc lên; phần cần người học làm gì tiếp thì mới hiện chữ */}
            <p id={`${uid}-kq`} role="status" className={`text-ink-2 tabular-nums ${bao ? 'mt-3' : 'sr-only'}`}>
                {bao ?? (ketQua && !trong ? t('traTu.ketQua', { n: so(tong) }) : '')}
            </p>
            {ketQua && (tong > 1 || tienDo !== '') && (
                <DayLoc className="-mx-5 mt-3 px-5 md:mx-0 md:px-0">
                    <NhomLoc
                        ten={t('tienDoThe.loc')}
                        name={`${uid}-tien-do`}
                        value={tienDo}
                        onChange={(v) => datTra(q, v)}
                        options={(['', ...TIEN_DO] as const).map((v) => ({ value: v, label: t(TEN_TIEN_DO[v]) }))}
                    />
                </DayLoc>
            )}

            {!trong && !quaNgan(q) && (
                <section aria-label={t('khung.traTu')} aria-busy={kq.dangTai} className="mt-3">
                    {ketQua && tong === 0 ? (
                        <>
                            {goiY.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <p className="mr-1">{t('traTu.coPhai')}</p>
                                    {goiY.map((tu) => (
                                        <button key={tu} type="button" lang="de" onClick={() => chonGoiY(tu)} className="min-h-11 rounded-md border border-line bg-sheet px-3.5 font-bold transition-colors duration-200 hover:border-line-strong">
                                            {tu}
                                        </button>
                                    ))}
                                </div>
                            )}
                            {coKhoiAi && (
                                <div className={goiY.length > 0 ? 'mt-4' : ''}>
                                    <TraTuAi tu={q.trim()} />
                                </div>
                            )}
                        </>
                    ) : ketQua ? (
                        <ul className={`grid gap-1.5 transition-opacity duration-200 md:grid-cols-2 xl:grid-cols-3 ${kq.dangTai ? 'opacity-60' : ''}`}>
                            {ketQua.map((the, i) => {
                                const mo = () => ghiLichSu(q, the.id);
                                const sao = <NutSaoThe bat={the.starred} nhan={t('traTu.themSao', { tu: the.front })} onBam={() => void batSao(the)} />;
                                return i === 0 && the.match === 'exact' ? <TheKhop key={the.id} the={the} onMo={mo} sao={sao} /> : <DongThe key={the.id} the={the} onMo={mo} sau={sao} />;
                            })}
                        </ul>
                    ) : kq.loi ? (
                        <LoiTai loi={kq.loi} taiLai={kq.taiLai} />
                    ) : (
                        <KhungXuong>
                            <div className="grid gap-1.5 md:grid-cols-2">
                                <Xuong className="h-32 md:col-span-2" />
                                {[0, 1, 2, 3].map((i) => (
                                    <Xuong key={i} className="h-[4.25rem]" />
                                ))}
                            </div>
                        </KhungXuong>
                    )}
                </section>
            )}

            {trong && (
                <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:gap-8">
                    <LichSuTra lichSu={lichSu} onChon={(term) => setChu(term)} />
                    <AnhPhu ten="ch-55" className="h-44 rounded-lg md:h-64 lg:h-[26rem]" />
                </div>
            )}
        </div>
    );
}

/** Từ khớp đúng chữ đang tra: ô lớn hơn các ô còn lại, đủ loại từ, dạng, nghĩa ở mọi tiếng đang bật, nên thường không phải mở thẻ nữa. */
function TheKhop({ the, onMo, sao }: { the: KetQuaTra; onMo: () => void; sao: ReactNode }) {
    const { settings } = useStore();
    const { dang, phat, loi } = useNghe();
    const nghia = cacNghiaHien(the, settings.langs);
    const sacThai = tenSacThai(the);
    const loai = [tenLoaiTu(the.pos), the.level].filter(Boolean).join(' · ');
    return (
        <li data-the-khop className="relative flex items-start gap-3 rounded-lg border border-line bg-sheet p-4 shadow-sheet transition-colors duration-200 has-[[data-phu]:active]:bg-sunken hover:border-line-strong not-last:mb-1.5 md:col-span-2 md:gap-5 xl:col-span-3 md:p-5">
            <div className="min-w-0 flex-1">
                <LinkThe id={the.id} data-phu onClick={onMo} className="lb-yen block font-display text-headline leading-tight font-bold break-words hyphens-auto after:absolute after:inset-0 after:content-['']">
                    <TuDuc the={the} />
                </LinkThe>
                <p className="mt-1 text-label text-ink-2">
                    {loai}
                    {loai && coDang(the) && ' · '}
                    <DongDang the={the} />
                </p>
                {nghia.map((l, i) => (
                    <p key={l} lang={l} className={`break-words ${i === 0 ? 'mt-2 text-title leading-snug font-semibold' : 'text-ink-2'} ${l === 'zh' ? 'font-zh' : ''}`}>
                        {the.meanings[l]}
                    </p>
                ))}
                {sacThai && <span className="mt-1.5 inline-block rounded-[6px] bg-tim-tint px-1.5 text-label font-semibold">{sacThai}</span>}
                {!!the.box && <VachThuoc muc={the.box} />}
                {loi && (
                    <p role="status" className="mt-1 text-label text-danger-ink">
                        {loi}
                    </p>
                )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1 md:flex-row-reverse md:items-center md:gap-2">
                <div className="w-24 empty:hidden min-[24rem]:w-28 md:w-44">
                    <AnhThe the={the} />
                </div>
                <div className="-mr-1.5 flex">
                    <NutNgheThe the={the} dang={dang !== null} onNghe={() => void phat(the.front, { url: the.audio })} />
                    {sao}
                </div>
            </div>
        </li>
    );
}

/** Lịch sử tra của chính mình: mở lại thẻ đã xem, tra lại chữ cũ, xoá từng mục hay xoá hết. */
function LichSuTra({ lichSu, onChon }: { lichSu: KetQuaApi<{ data: MucLichSu[] }>; onChon: (term: string) => void }) {
    const ds = lichSu.duLieu?.data;
    const xoa = async (id: number | null) => {
        lichSu.sua((cu) => ({ data: id === null ? [] : cu.data.filter((m) => m.id !== id) }));
        try {
            await api.xoa(id === null ? '/tra-tu/lich-su' : `/tra-tu/lich-su/${id}`);
        } catch {
            lichSu.taiLai();
        }
    };
    const lopChu = `lb-yen block w-full py-3 text-left font-bold break-words ${PHU_O}`;
    return (
        <section aria-labelledby="tra-gan-day" className="min-w-0">
            <div className="flex min-h-11 items-center justify-between gap-3">
                <h2 id="tra-gan-day" className="text-title leading-tight font-bold">
                    {t('traTu.ganDay')}
                </h2>
                {ds && ds.length > 0 && (
                    <button type="button" onClick={() => void xoa(null)} className="-mr-2.5 min-h-11 rounded-md px-2.5 text-label font-semibold text-ink-2 underline underline-offset-4 hover:bg-sunken hover:text-ink">
                        {t('traTu.xoaHet')}
                    </button>
                )}
            </div>
            {!ds ? (
                lichSu.loi ? (
                    <LoiTai loi={lichSu.loi} taiLai={lichSu.taiLai} />
                ) : (
                    <KhungXuong className="mt-1.5">
                        <div className="grid gap-1.5 md:grid-cols-2">
                            {[0, 1, 2, 3].map((i) => (
                                <Xuong key={i} className="h-13" />
                            ))}
                        </div>
                    </KhungXuong>
                )
            ) : ds.length === 0 ? (
                <p className="mt-1 text-ink-2">{t('traTu.chuaCoLichSu')}</p>
            ) : (
                <ul className="mt-1.5 grid gap-1.5 md:grid-cols-2">
                    {ds.map((m) => (
                        <li key={m.id} className="relative flex min-h-13 items-center gap-2.5 rounded-md border border-line bg-sheet pr-1 pl-3.5 transition-colors duration-200 hover:border-line-strong">
                            <History size={18} aria-hidden="true" className="shrink-0 text-ink-2" />
                            <div className="min-w-0 flex-1 leading-tight">
                                {m.card ? (
                                    <LinkThe id={m.card.id} className={lopChu}>
                                        <span lang="de">{m.card.front}</span>
                                        {m.term.toLowerCase() !== m.card.front.toLowerCase() && (
                                            <>
                                                {' '}
                                                <span className="font-normal text-ink-2">{`· ${m.term}`}</span>
                                            </>
                                        )}
                                    </LinkThe>
                                ) : (
                                    <button type="button" onClick={() => onChon(m.term)} className={lopChu}>
                                        {m.term}
                                    </button>
                                )}
                            </div>
                            <button type="button" onClick={() => void xoa(m.id)} aria-label={t('traTu.xoaMuc', { tu: m.card?.front ?? m.term })} className={NUT_CUOI_DONG}>
                                <X size={18} aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
