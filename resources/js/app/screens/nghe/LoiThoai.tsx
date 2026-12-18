import { ChevronLeft, ChevronRight, Pause, Pencil, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { CauBamDuoc } from '../../components/CauBamDuoc';
import { BangPhimTat } from '../../components/nghe/BangPhimTat';
import { TrinhPhat } from '../../components/nghe/TrinhPhat';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { cauDangPhat, type BaiNgheChiTiet, type CauNghe } from '../../lib/nghe';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { NGHE_MOI_MS, type MayPhat, type TrangThaiPhat } from '../../lib/youtube';
import { so, t } from '../../i18n';
import { tGhep } from '../../i18n/ghep';
import { KhongThay } from '../KhongThay';
import { laGo } from '../hoc/chung';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';
const NUT_TRON = 'inline-flex size-11 items-center justify-center rounded-md border border-line-strong transition-colors duration-200 hover:bg-sunken disabled:opacity-60';

/** Lặp câu: chờ một chút sau khi tới cuối câu rồi phát lại. */
export const CHO_LAP_MS = 400;

/** Vừa nghe vừa xem lời thoại (việc từ, nghe, đọc A2). Không ghi tiến độ. */
export default function LoiThoai() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiBai key={id} id={Number(id)} />;
}

function TaiBai({ id }: { id: number }) {
    const { duLieu, loi, taiLai } = useApi<{ data: BaiNgheChiTiet }>(`/nghe/${id}`);
    const bai = duLieu?.data;
    useTitle(bai ? t('nghe.loiThoaiTieuDe', { ten: bai.title }) : t('nghe.tieuDe'));

    if (!bai) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <Sheet className={LE}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('nghe.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </Sheet>
        );
    }
    return <Xem bai={bai} />;
}

/** Phím của màn bỏ qua: đang gõ, đang ở trong câu bấm-để-tra hay một điều khiển tự xử lý Space. */
const trongDieuKhien = (el: EventTarget | null) =>
    el instanceof HTMLElement && !!el.closest('button, a, summary, input, select, textarea, label, [role="group"]');

function Xem({ bai }: { bai: BaiNgheChiTiet }) {
    const cau = bai.segments;
    const coMoc = bai.timed && cau.some((c) => c.start_ms !== null);

    const may = useRef<MayPhat | null>(null);
    const [coMay, setCoMay] = useState(false);
    const [trangThai, setTrangThai] = useState<TrangThaiPhat>(bai.kind === 'youtube' ? 'dang-tai' : 'san-sang');
    const [chon, setChon] = useState(0);
    const [lap, setLap] = useState(false);
    const [cham, setCham] = useState(false);
    // Người học vừa bấm dừng (khi đó không lặp lại); đã phát ít nhất một lần (Phát thì phát tiếp thay vì phát câu)
    const nguoiDung = useRef(false);
    const daPhat = useRef(false);
    const truoc = useRef<TrangThaiPhat>(trangThai);
    const dong = useRef<(HTMLLIElement | null)[]>([]);

    const phatDuoc = coMay && trangThai !== 'loi' && trangThai !== 'dang-tai';
    const dangPhat = trangThai === 'dang-phat';

    const phatCau = (i: number, lapCau = lap) => {
        const c = cau[i];
        if (!c || c.start_ms === null || !phatDuoc) return;
        setChon(i);
        nguoiDung.current = false;
        daPhat.current = true;
        may.current?.datTocDo(cham ? 0.75 : 1);
        may.current?.phat(c.start_ms, lapCau ? c.end_ms : null);
    };

    const phatDung = () => {
        if (!phatDuoc) return;
        if (dangPhat) {
            nguoiDung.current = true;
            may.current?.dung();
        } else if (daPhat.current && !lap) {
            nguoiDung.current = false;
            may.current?.tiepTuc();
        } else {
            phatCau(chon);
        }
    };

    const doiLap = () => {
        const moi = !lap;
        setLap(moi);
        // Đang phát thì phát lại câu đang chọn theo chế độ mới
        if (dangPhat) phatCau(chon, moi);
    };

    const doiCham = () => {
        const moi = !cham;
        setCham(moi);
        may.current?.datTocDo(moi ? 0.75 : 1);
    };

    // Câu đang chọn chạy theo chỗ đang phát (không lặp)
    useEffect(() => {
        if (!dangPhat || lap) return;
        const h = setInterval(() => {
            const ms = may.current?.viTriMs();
            if (ms !== null && ms !== undefined) setChon(cauDangPhat(cau, ms));
        }, NGHE_MOI_MS);
        return () => clearInterval(h);
    }, [dangPhat, lap, cau]);

    // Lặp: trình phát tự dừng ở cuối câu (không do người học) thì phát lại
    useEffect(() => {
        const vuaDung = truoc.current === 'dang-phat' && trangThai === 'dung';
        truoc.current = trangThai;
        if (!vuaDung || !lap || nguoiDung.current) return;
        const h = setTimeout(() => phatCau(chon), CHO_LAP_MS);
        return () => clearTimeout(h);
        // phatCau đọc state mới nhất mỗi lần vẽ; chỉ chạy lại khi trạng thái đổi
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [trangThai]);

    // Câu đang chọn luôn trong tầm nhìn
    useEffect(() => {
        dong.current[chon]?.scrollIntoView?.({ block: 'nearest' });
    }, [chon]);

    // Phím: Space phát/dừng, ← → đổi câu, R lặp, S chậm
    useEffect(() => {
        if (!coMoc) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey || laGo(e.target)) return;
            const k = e.key;
            if (k === ' ') {
                if (trongDieuKhien(e.target)) return;
                e.preventDefault();
                phatDung();
            } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
                if (e.target instanceof HTMLElement && e.target.closest('[role="group"]')) return;
                e.preventDefault();
                phatCau(Math.max(0, Math.min(cau.length - 1, chon + (k === 'ArrowLeft' ? -1 : 1))));
            } else if (k === 'r' || k === 'R') {
                e.preventDefault();
                doiLap();
            } else if (k === 's' || k === 'S') {
                e.preventDefault();
                doiCham();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    });

    const dangChon = cau[chon];

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/nghe" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('nghe.veNghe')}
                </Link>
                <h1 className="text-headline font-bold break-words">{tGhep('nghe.loiThoaiTieuDe', { ten: <span lang="de">{bai.title}</span> })}</h1>
                <p className="mt-2">
                    <Link to={`/nghe/${bai.id}`} className={NUT_VIEN}>
                        <Pencil size={18} aria-hidden="true" />
                        {t('nghe.sangChepChinhTa')}
                    </Link>
                </p>
            </div>

            <div className={`flex flex-col gap-4 border-t border-line ${LE} py-5`}>
                <TrinhPhat
                    bai={bai}
                    onMay={(m) => {
                        may.current = m;
                        setCoMay(m !== null);
                    }}
                    onTrangThai={setTrangThai}
                />
                {trangThai === 'loi' && (
                    <p role="alert" className="text-danger-ink">
                        {t('nghe.videoLoi')}
                    </p>
                )}

                {!coMoc ? (
                    <>
                        <p className="text-ink-2">{t('nghe.khongMoc')}</p>
                        <ol aria-label={t('nghe.dsCau')} lang="de" className="space-y-2">
                            {cau.map((c) => (
                                <li key={c.id}>
                                    <ChuCau c={c} />
                                </li>
                            ))}
                        </ol>
                    </>
                ) : (
                    <>
                        {dangChon && (
                            <div aria-live="polite" className="rounded-md border border-line px-4 py-5 text-center text-title font-semibold break-words">
                                <CauBamDuoc key={dangChon.id} cau={dangChon.text} />
                            </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                            <button type="button" className={NUT_TRON} disabled={!phatDuoc || chon === 0} onClick={() => phatCau(chon - 1)} aria-label={t('nghe.cauTruoc')} aria-keyshortcuts="ArrowLeft">
                                <ChevronLeft size={20} aria-hidden="true" />
                            </button>
                            <span className="min-w-16 text-center tabular-nums">{t('nghe.cauSo', { n: so(chon + 1), tong: so(cau.length) })}</span>
                            <button type="button" className={NUT_TRON} disabled={!phatDuoc || chon >= cau.length - 1} onClick={() => phatCau(chon + 1)} aria-label={t('nghe.cauSau')} aria-keyshortcuts="ArrowRight">
                                <ChevronRight size={20} aria-hidden="true" />
                            </button>
                            <button type="button" className={NUT_VIEN} disabled={!phatDuoc} onClick={phatDung} aria-keyshortcuts="Space">
                                {dangPhat ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                                {dangPhat ? t('nghe.dung') : t('nghe.phat')}
                            </button>
                            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 px-1">
                                <input type="checkbox" checked={lap} onChange={doiLap} className="size-5 accent-tim" aria-keyshortcuts="R" />
                                {t('nghe.lapCau')}
                            </label>
                            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 px-1">
                                <input type="checkbox" checked={cham} onChange={doiCham} className="size-5 accent-tim" aria-keyshortcuts="S" />
                                {t('nghe.cheDoCham')}
                            </label>
                        </div>
                        <ol aria-label={t('nghe.dsCau')} className="max-h-[50vh] divide-y divide-line overflow-y-auto border-y border-line">
                            {cau.map((c, i) => (
                                <li
                                    key={c.id}
                                    ref={(el) => {
                                        dong.current[i] = el;
                                    }}
                                    aria-current={i === chon ? 'true' : undefined}
                                    className={`flex items-start gap-3 px-3 py-2 ${i === chon ? 'bg-tim-tint' : ''}`}
                                >
                                    <button
                                        type="button"
                                        className={NUT_TRON}
                                        disabled={!phatDuoc || c.start_ms === null}
                                        onClick={() => phatCau(i)}
                                        aria-label={t('nghe.ngheTuCau', { n: so(i + 1) })}
                                    >
                                        {i === chon && dangPhat ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                                    </button>
                                    <span lang="de" className="min-w-0 flex-1 pt-2 break-words">
                                        <ChuCau c={c} />
                                    </span>
                                </li>
                            ))}
                        </ol>
                        <BangPhimTat
                            ds={[
                                [t('phim.space'), t('nghe.phimPhatDung')],
                                [t('phim.muiTen'), t('nghe.phimCau')],
                                ['R', t('nghe.phimLap')],
                                ['S', t('nghe.phimCham')],
                            ]}
                        />
                    </>
                )}
            </div>
        </Sheet>
    );
}

/** Một câu của lời thoại: người nói (đậm) và bản dịch tiếng Anh khi có (bài nhập từ khoá học, Đức–Anh đợt 7a). */
function ChuCau({ c }: { c: CauNghe }) {
    return (
        <>
            {c.speaker && <strong>{c.speaker}: </strong>}
            {c.text}
            {c.translation && (
                <span lang="en" className="block text-label text-ink-2">
                    {c.translation}
                </span>
            )}
        </>
    );
}
