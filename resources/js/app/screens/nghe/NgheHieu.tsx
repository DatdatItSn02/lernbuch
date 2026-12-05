import { ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { CauHoiTracNghiem } from '../../components/CauHoiTracNghiem';
import { DaiDeLuyen } from '../../components/DaiDeLuyen';
import { TrinhPhat } from '../../components/nghe/TrinhPhat';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { thanDe, useThamSoDe } from '../../lib/deLuyen';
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

    return (
        <Sheet>
            <DaiDeLuyen d={de} ghi={ghi} />
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/nghe" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('nghe.veNghe')}
                </Link>
                <h1 className="text-headline font-bold break-words">
                    {tGhep('nghe.hieuTieuDe', { ten: <span lang="de">{bai.title}</span> })}
                </h1>
                <p className="mt-1 text-ink-2">{t('nghe.hieuMoTa')}</p>
            </div>
            {daGo || cauHoi.length === 0 ? (
                <p role={daGo ? 'alert' : undefined} className={`border-t border-line ${LE} py-5`}>
                    {t('nghe.hieuKhongCo')}
                </p>
            ) : (
                <>
                    <div className={`flex flex-col gap-4 border-t border-line ${LE} py-5`}>
                        <TrinhPhat bai={{ ...bai, timed: false }} onMay={() => {}} onTrangThai={setTrangThai} />
                        {trangThai === 'loi' && (
                            <p role="alert" className="text-danger-ink">
                                {t('nghe.videoLoi')}
                            </p>
                        )}
                    </div>
                    <CauHoiTracNghiem
                        cauHoi={cauHoi}
                        lanTruoc={null}
                        nop={async (answers) => (await apiNghe.traLoi(bai.id, answers, thanDe(de))).data}
                        khiGo={() => setDaGo(true)}
                        khiNop={(kq) => {
                            if (kq.exam) setGhi(kq.exam.recorded);
                        }}
                    />
                </>
            )}
        </Sheet>
    );
}
