import { ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { CanhBai, NUT_TREN_CANH } from '../../components/CanhBai';
import { CauHoiTungCau } from '../../components/CauHoiTungCau';
import { DaiDeLuyen } from '../../components/DaiDeLuyen';
import { MayPhatDay } from '../../components/nghe/MayPhatDay';
import { TrinhPhat } from '../../components/nghe/TrinhPhat';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { thanDe, useThamSoDe } from '../../lib/deLuyen';
import { useGiongMay } from '../../lib/docDong';
import { apiNghe, type BaiNgheChiTiet } from '../../lib/nghe';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import type { TrangThaiPhat } from '../../lib/youtube';
import { t } from '../../i18n';
import { tGhep } from '../../i18n/ghep';
import { KhongThay } from '../KhongThay';

const LE = 'px-5 md:px-8';

/** Nghe hiểu (G5 tuần 8): nghe bài thư viện (không hiện lời thoại), trả lời câu hỏi trắc nghiệm chấm ở máy chủ. */
export default function NgheHieu() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiBai key={id} id={Number(id)} />;
}

function TaiBai({ id }: { id: number }) {
    const { duLieu, loi, taiLai } = useApi<{ data: BaiNgheChiTiet }>(`/nghe/${id}`);
    const bai = duLieu?.data;
    useTitle(bai ? t('nghe.hieuTieuDe', { ten: bai.title }) : t('nghe.tieuDe'));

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
    return <Hieu bai={bai} />;
}

function Hieu({ bai }: { bai: BaiNgheChiTiet }) {
    const de = useThamSoDe();
    const [ghi, setGhi] = useState<boolean | null>(null);
    const [trangThai, setTrangThai] = useState<TrangThaiPhat | null>(null);
    const [daGo, setDaGo] = useState(false);
    const cauHoi = bai.questions ?? [];

    const coHoi = !daGo && cauHoi.length > 0;
    return (
        <div className={coHoi ? 'md:grid md:grid-cols-[minmax(0,1fr)_minmax(18rem,26rem)] md:gap-6 lg:gap-8' : ''}>
            <div className={`min-w-0 self-start bg-sheet md:rounded-lg md:border md:border-line ${coHoi ? 'lb-chua-ngan' : ''}`}>
                <DaiDeLuyen d={de} ghi={ghi} />
                <CanhBai
                    ten="lt-nghe"
                    rong
                    dau={
                        de === null && (
                            <Link to="/nghe" aria-label={t('nghe.veNghe')} className={NUT_TREN_CANH}>
                                <ChevronLeft size={24} aria-hidden="true" />
                            </Link>
                        )
                    }
                >
                    <h1 className="text-headline font-bold break-words">{tGhep('nghe.hieuTieuDe', { ten: <span lang="de">{bai.title}</span> })}</h1>
                    <p className="mt-1 text-on-box/80">{t('nghe.hieuMoTa')}</p>
                </CanhBai>
                {!coHoi ? (
                    <p role={daGo ? 'alert' : undefined} className={`${LE} py-5`}>
                        {t('nghe.hieuKhongCo')}
                    </p>
                ) : (
                    <div className={`flex flex-col gap-4 ${LE} py-5`}>
                        {bai.kind === 'tts' ? (
                            <MayNgheHieu lines={bai.segments} />
                        ) : (
                            <TrinhPhat bai={{ ...bai, timed: false }} onMay={() => {}} onTrangThai={setTrangThai} />
                        )}
                        {trangThai === 'loi' && (
                            <p role="alert" className="text-danger-ink">
                                {t('nghe.videoLoi')}
                            </p>
                        )}
                    </div>
                )}
            </div>
            {coHoi && (
                <CauHoiTungCau
                    cauHoi={cauHoi}
                    lanTruoc={null}
                    moSan
                    thi={de !== null}
                    kiem={(tl) => apiNghe.kiemCau(bai.id, tl)}
                    nop={async (answers) => (await apiNghe.traLoi(bai.id, answers, thanDe(de))).data}
                    khiGo={() => setDaGo(true)}
                    khiNop={(kq) => {
                        if (kq.exam) setGhi(kq.exam.recorded);
                    }}
                />
            )}
        </div>
    );
}

/** Bài giọng máy: máy phát có vạch từng câu để biết đang nghe tới đâu; không hiện lời thoại (đang làm câu hỏi). */
function MayNgheHieu({ lines }: { lines: BaiNgheChiTiet['segments'] }) {
    const may = useGiongMay(lines);
    return (
        <div>
            <div className="overflow-hidden rounded-[20px]">
                <MayPhatDay
                    so={may.so}
                    nay={may.nay.i}
                    phan={may.nay.kyTu / Math.max(1, may.cau[may.nay.i]?.text.length ?? 1)}
                    dang={may.dangPhat}
                    cham={may.cham}
                    onChon={may.phatTu}
                    onPhatDung={may.phatDung}
                    onCham={may.doiCham}
                    dinh={false}
                />
            </div>
            <p role={may.trangThai === 'loi' ? 'alert' : undefined} className="mt-2 text-label text-ink-2">
                {t(may.trangThai === 'loi' ? 'nghe.khongCoGiong' : 'nghe.giongMay')}
            </p>
        </div>
    );
}
