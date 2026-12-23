import { Pencil } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { CanhBai } from '../../components/CanhBai';
import { CauBamDuoc } from '../../components/CauBamDuoc';
import { BangPhimTat } from '../../components/nghe/BangPhimTat';
import { LoiBaiHat } from '../../components/nghe/LoiBaiHat';
import { MayPhatDay } from '../../components/nghe/MayPhatDay';
import { TrinhPhat } from '../../components/nghe/TrinhPhat';
import { NutVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { useAnDieuHuong } from '../../lib/banPhim';
import { useDoc, useMocVaoMay } from '../../lib/docDong';
import { kemVe, useVe } from '../../lib/duongVe';
import { cauDangPhat, type BaiNgheChiTiet } from '../../lib/nghe';
import { useTocDo, type TocDo } from '../../lib/tocDo';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { NGHE_MOI_MS, type MayPhat, type TrangThaiPhat } from '../../lib/youtube';
import { t } from '../../i18n';
import { tGhep } from '../../i18n/ghep';
import { KhongThay } from '../KhongThay';
import { laGo } from '../hoc/chung';

const LE = 'px-5 md:px-8';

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
    const ve = useVe();

    const may = useRef<MayPhat | null>(null);
    const [coMay, setCoMay] = useState(false);
    const [trangThai, setTrangThai] = useState<TrangThaiPhat>(bai.kind === 'youtube' ? 'dang-tai' : 'san-sang');
    const [chon, setChon] = useState(0);
    const [lap, setLap] = useState(false);
    const [tocDo, datTocDo] = useTocDo();
    // Phím S: qua lại giữa 0,75× và mốc trước đó
    const truocCham = useRef<TocDo>(1);
    // Người học vừa bấm dừng (khi đó không lặp lại); đã phát ít nhất một lần (Phát thì phát tiếp thay vì phát câu)
    const nguoiDung = useRef(false);
    const daPhat = useRef(false);
    const truoc = useRef<TrangThaiPhat>(trangThai);

    const phatDuoc = coMay && trangThai !== 'loi' && trangThai !== 'dang-tai';
    const dangPhat = trangThai === 'dang-phat';

    const { nay, onDoc } = useDoc({ cau, may, dangPhat, tocDo });
    useMocVaoMay(may, trangThai, tocDo);
    useAnDieuHuong('thu');

    const phatCau = (i: number, lapCau = lap) => {
        const c = cau[i];
        if (!c || c.start_ms === null || !phatDuoc) return;
        setChon(i);
        nguoiDung.current = false;
        daPhat.current = true;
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
        if (tocDo === 0.75) datTocDo(truocCham.current);
        else {
            truocCham.current = tocDo;
            datTocDo(0.75);
        }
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
                if (e.target instanceof HTMLElement && e.target.closest('[role="group"], [role="radiogroup"]')) return;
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

    const kyTu = nay.i === chon ? nay.kyTu : 0;
    const dong = cau.map((c) => ({ id: c.id, ai: c.speaker, chu: c.text, dich: c.translation }));

    return (
        <div className="bg-box text-on-box md:rounded-lg">
            <CanhBai
                ten="lt-nghe"
                rong
                dau={<NutVe tren="canh" macDinh="/nghe" nhan={t('nghe.veNghe')} />}
            >
                <h1 className="text-headline font-bold break-words">{tGhep('nghe.loiThoaiTieuDe', { ten: <span lang="de">{bai.title}</span> })}</h1>
                <Link to={kemVe(`/nghe/${bai.id}`, ve)} className="mt-1 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4">
                    <Pencil size={18} aria-hidden="true" />
                    {t('nghe.sangChepChinhTa')}
                </Link>
            </CanhBai>

            <div className={bai.kind === 'youtube' ? `bg-sheet text-ink ${LE} py-5` : `mx-auto max-w-[46rem] ${LE} [&_p]:text-on-box-2!`}>
                <TrinhPhat
                    bai={bai}
                    onMay={(m) => {
                        may.current = m;
                        setCoMay(m !== null);
                    }}
                    onTrangThai={setTrangThai}
                    onDoc={(i, k) => {
                        onDoc(i, k);
                        if (k === null) setChon(i);
                    }}
                />
            </div>
            {trangThai === 'loi' && (
                <p role="alert" className={`${LE} pt-4 font-semibold`}>
                    {t(bai.kind === 'tts' ? 'nghe.khongCoGiong' : 'nghe.videoLoi')}
                </p>
            )}

            <div className={`mx-auto max-w-[46rem] ${LE} py-5`}>
                {!coMoc ? (
                    <>
                        <p className="text-on-box-2">{t('nghe.khongMoc')}</p>
                        <ol aria-label={t('nghe.dsCau')} lang="de" className="mt-4 space-y-3 font-display text-[1.25rem] font-bold">
                            {cau.map((c) => (
                                <li key={c.id}>
                                    {c.speaker && <strong className="text-label text-on-box-2">{c.speaker}: </strong>}
                                    {c.text}
                                    {c.translation && (
                                        <span lang="en" className="block font-sans text-body font-normal text-on-box-2 italic">
                                            {c.translation}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ol>
                    </>
                ) : (
                    <>
                        <LoiBaiHat
                            ds={dong}
                            nay={trangThai === 'loi' ? null : chon}
                            kyTu={kyTu}
                            dang={dangPhat}
                            khoa={!phatDuoc}
                            onBam={phatCau}
                            cauNay={(d) => <CauBamDuoc key={d.id} cau={d.chu} />}
                        />
                        <div className="mt-4 [&_summary]:text-on-box-2 [&_dl]:text-on-box-2">
                            <BangPhimTat
                                ds={[
                                    [t('phim.space'), t('nghe.phimPhatDung')],
                                    [t('phim.muiTen'), t('nghe.phimCau')],
                                    ['R', t('nghe.phimLap')],
                                    ['S', t('nghe.phimTocDo')],
                                ]}
                            />
                        </div>
                    </>
                )}
            </div>
            {coMoc && (
                <MayPhatDay
                    so={cau.length}
                    nay={chon}
                    phan={kyTu / Math.max(1, cau[chon]?.text.length ?? 1)}
                    dang={dangPhat}
                    khoa={!phatDuoc}
                    tocDo={tocDo}
                    lap={lap}
                    onChon={phatCau}
                    onPhatDung={phatDung}
                    onTocDo={datTocDo}
                    onLap={doiLap}
                />
            )}
        </div>
    );
}
