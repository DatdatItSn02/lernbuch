// Đầu màn chung của ba cách luyện một bài nghe (giao diện L, đợt 27i): Lời thoại, Chép chính tả, Câu hỏi. Trước đây mỗi màn nối sang
// màn kia bằng một dòng link chữ; nay là một hàng tab giống nhau ở cả ba.
import { Ellipsis, PencilLine, Sparkles, type LucideIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { coTabAi } from '../../lib/ai';
import { bia } from '../../lib/bia';
import { kemVe, useVe } from '../../lib/duongVe';
import type { BaiNgheChiTiet } from '../../lib/nghe';
import { docMaBai, tenBaiNghe } from '../../lib/theoChuong';
import { useTaiKhoan } from '../../state/taiKhoan';
import { t } from '../../i18n';
import { CanhBai } from '../CanhBai';
import { NutVe } from '../NutVe';
import { Phieu, useDongPhieu } from '../Phieu';

/** Rút từ cần chừng này câu trở lên. */
const DU_CAU = 3;

export type CachNghe = 'loi-thoai' | 'chep' | 'cau-hoi';

type Props = {
    bai: BaiNgheChiTiet;
    nay: CachNghe;
    /** Đang làm trong một đề thi: không có tab (lời thoại là đáp án), không có nút quay lại. */
    trongDe?: boolean;
    /** Máy phát nối liền ngay dưới; điện thoại bỏ dải ảnh (xem CanhBai). */
    gon?: boolean;
    /** Bài của mình: sửa lời thoại (chỉ ở Chép chính tả). */
    onSua?: () => void;
};

/** Ảnh của bài: bìa chương; bài lẻ hay chương chưa có bìa thì ảnh tai nghe. */
const anhCua = (title: string) => {
    const chuong = docMaBai(title)?.chuong.toLowerCase();
    return chuong && bia(chuong) ? chuong : 'lt-nghe';
};

export function DauNghe({ bai, nay, trongDe = false, gon = false, onSua }: Props) {
    const { toi } = useTaiKhoan();
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    const ten = tenBaiNghe(bai.title);
    const rutTu = toi?.guest !== true && coTabAi(toi?.ai) && bai.segments.length >= DU_CAU;
    const coMenu = !trongDe && (rutTu || onSua !== undefined);
    return (
        <CanhBai ten={anhCua(bai.title)} rong gon={gon} dau={!trongDe && <NutVe tren="canh" macDinh="/nghe" nhan={t('nghe.veNghe')} />}>
            <div className="flex items-start justify-between gap-2">
                <h1 lang="de" className={`min-w-0 leading-tight font-bold break-words ${gon ? 'text-title md:text-headline' : 'text-headline'}`}>
                    {ten}
                </h1>
                {coMenu && (
                    <button
                        ref={nut}
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={t('theTu.them')}
                        onClick={() => setMo(true)}
                        className="-mt-1 -mr-2.5 grid size-11 shrink-0 place-items-center rounded-md text-on-box-2 hover:bg-box-2 hover:text-on-box"
                    >
                        <Ellipsis size={22} aria-hidden="true" />
                    </button>
                )}
            </div>
            {!trongDe && <TabNghe bai={bai} nay={nay} />}
            {mo && (
                <Phieu tieuDe={ten} langTieuDe="de" onDong={() => setMo(false)} nut={nut}>
                    <ViecThem id={bai.id} rutTu={rutTu} onSua={onSua} />
                </Phieu>
            )}
        </CanhBai>
    );
}

/** Đổi tab thì thay màn trong lịch sử: nút quay lại vẫn về nơi đã mở bài. */
function TabNghe({ bai, nay }: { bai: BaiNgheChiTiet; nay: CachNghe }) {
    const ve = useVe();
    const { state } = useLocation();
    const cac: { ma: CachNghe; duong: string; ten: string }[] = [
        { ma: 'loi-thoai', duong: `/nghe/${bai.id}/loi-thoai`, ten: t('nghe.loiThoai') },
        { ma: 'chep', duong: `/nghe/${bai.id}`, ten: t('nghe.chep') },
        ...((bai.questions?.length ?? 0) > 0 ? [{ ma: 'cau-hoi' as const, duong: `/nghe/${bai.id}/cau-hoi`, ten: t('nghe.cauHoi') }] : []),
    ];
    return (
        <nav aria-label={t('baiTap.cachLuyen')} className="mt-3 max-w-[26rem]">
            <ul className="flex gap-0.5 rounded-md bg-on-box/10 p-0.5">
                {cac.map((x) => (
                    <li key={x.ma} className="min-w-0 flex-auto">
                        <Link
                            to={kemVe(x.duong, ve)}
                            replace
                            state={state as unknown}
                            aria-current={x.ma === nay ? 'page' : undefined}
                            className={`flex min-h-11 items-center justify-center rounded-[10px] px-2 text-center text-label leading-tight font-bold transition-colors duration-200 ${x.ma === nay ? 'bg-on-box text-box' : 'text-on-box-2 hover:text-on-box'}`}
                        >
                            {x.ten}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

// Dòng của phiếu, cùng dáng với phiếu ba chấm của thẻ từ
const LOP_DONG = 'lb-hang flex min-h-14 w-full items-center gap-3 rounded-md px-2 py-2 text-left font-bold transition-colors duration-200 hover:bg-sunken';
const O_HINH = (Hinh: LucideIcon) => (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-md bg-sunken">
        <Hinh size={20} />
    </span>
);

function ViecThem({ id, rutTu, onSua }: { id: number; rutTu: boolean; onSua?: () => void }) {
    const dong = useDongPhieu();
    const ve = useVe();
    return (
        <ul className="-mx-2">
            {rutTu && (
                <li>
                    <Link to={kemVe(`/nghe/${id}/tu-vung`, ve)} className={LOP_DONG}>
                        {O_HINH(Sparkles)}
                        {t('nghe.rutTu')}
                    </Link>
                </li>
            )}
            {onSua && (
                <li>
                    <button
                        type="button"
                        onClick={() => {
                            onSua();
                            dong();
                        }}
                        className={LOP_DONG}
                    >
                        {O_HINH(PencilLine)}
                        {t('nghe.suaLoiThoai')}
                    </button>
                </li>
            )}
        </ul>
    );
}
