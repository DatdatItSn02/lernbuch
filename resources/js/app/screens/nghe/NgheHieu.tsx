import { useRef, useState } from 'react';
import { useParams } from 'react-router';
import { CanhBai } from '../../components/CanhBai';
import { CauHoiTungCau } from '../../components/CauHoiTungCau';
import { DaiDeLuyen } from '../../components/DaiDeLuyen';
import { ChonTocDo } from '../../components/nghe/ChonTocDo';
import { MayPhatDay } from '../../components/nghe/MayPhatDay';
import { TrinhPhat } from '../../components/nghe/TrinhPhat';
import { NutVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { thanDe, useThamSoDe } from '../../lib/deLuyen';
import { useGiongMay, useMocVaoMay } from '../../lib/docDong';
import { apiNghe, type BaiNgheChiTiet } from '../../lib/nghe';
import { useTocDo } from '../../lib/tocDo';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import type { MayPhat, TrangThaiPhat } from '../../lib/youtube';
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
    const [daGo, setDaGo] = useState(false);
    const cauHoi = bai.questions ?? [];

    const coHoi = !daGo && cauHoi.length > 0;
    return (
        <div className={coHoi ? 'md:grid md:grid-cols-[minmax(0,1fr)_minmax(18rem,26rem)] md:gap-6 lg:gap-8' : ''}>
            <div className={`min-w-0 self-start ${coHoi ? 'lb-chua-ngan' : ''}`}>
                <DaiDeLuyen d={de} ghi={ghi} />
                {/* Đợt 27e: tên bài và máy phát là một khối; điện thoại không có dải ảnh để cả máy phát nằm trên khay câu hỏi */}
                <CanhBai ten="lt-nghe" rong gon={coHoi} dau={de === null && <NutVe tren="canh" macDinh="/nghe" nhan={t('nghe.veNghe')} />}>
                    <h1 className={`font-bold break-words ${coHoi ? 'text-title md:text-headline' : 'text-headline'}`}>
                        {tGhep('nghe.hieuTieuDe', { ten: <span lang="de">{bai.title}</span> })}
                    </h1>
                </CanhBai>
                {!coHoi ? (
                    <p role={daGo ? 'alert' : undefined} className={`${LE} py-5`}>
                        {t('nghe.hieuKhongCo')}
                    </p>
                ) : bai.kind === 'tts' ? (
                    <MayNgheHieu lines={bai.segments} />
                ) : (
                    <div className={`flex flex-col gap-4 border-line bg-sheet ${LE} py-5 md:rounded-b-lg md:border md:border-t-0`}>
                        <TrinhPhatNgheHieu bai={bai} />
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

/** Bài có file hay video: điều khiển của trình duyệt (hay của YouTube) và dãy mốc tốc độ. */
function TrinhPhatNgheHieu({ bai }: { bai: BaiNgheChiTiet }) {
    const may = useRef<MayPhat | null>(null);
    const [coMay, setCoMay] = useState(false);
    const [trangThai, setTrangThai] = useState<TrangThaiPhat | null>(null);
    const [tocDo, datTocDo] = useTocDo();
    useMocVaoMay(may, trangThai, tocDo);
    return (
        <>
            <TrinhPhat
                bai={{ ...bai, timed: false }}
                onMay={(m) => {
                    may.current = m;
                    setCoMay(m !== null);
                }}
                onTrangThai={setTrangThai}
            />
            {coMay && trangThai !== 'loi' && <ChonTocDo tocDo={tocDo} onDoi={datTocDo} />}
            {trangThai === 'loi' && (
                <p role="alert" className="text-danger-ink">
                    {t('nghe.videoLoi')}
                </p>
            )}
        </>
    );
}

/** Bài giọng máy: máy phát có vạch từng câu để biết đang nghe tới đâu; không hiện lời thoại (đang làm câu hỏi). */
function MayNgheHieu({ lines }: { lines: BaiNgheChiTiet['segments'] }) {
    const [tocDo, datTocDo] = useTocDo();
    const may = useGiongMay(lines, tocDo);
    return (
        <div className="overflow-hidden bg-box text-on-box md:rounded-b-lg">
            {may.trangThai === 'loi' && (
                <p role="alert" className="px-5 pb-3 text-label">
                    {t('nghe.khongCoGiong')}
                </p>
            )}
            <MayPhatDay
                so={may.so}
                nay={may.nay.i}
                phan={may.nay.kyTu / Math.max(1, may.cau[may.nay.i]?.text.length ?? 1)}
                dang={may.dangPhat}
                tocDo={tocDo}
                onChon={may.phatTu}
                onPhatDung={may.phatDung}
                onTocDo={datTocDo}
                dinh={false}
            />
        </div>
    );
}
