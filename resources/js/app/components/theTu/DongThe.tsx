import { Volume2 } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { nghiaChinh } from '../../lib/luyen';
import type { TheTomTat } from '../../lib/noiDung';
import { useNghe } from '../../lib/useNghe';
import { useStore } from '../../state/store';
import { t } from '../../i18n';
import { DauMienPhi, moTaMienPhi } from '../ai/DauMienPhi';
import { AnhNho } from '../AnhTu';
import { tenSacThai, TuDuc } from '../Article';
import { LOP_NGHIA, LOP_TU, PHU_O, VachThuoc } from '../chuDe/OTu';
import { HinhSao } from '../HinhSao';
import { KhungXuong, Xuong } from '../KhungXuong';
import { LinkThe } from '../LinkThe';

const NUT = 'relative z-[1] grid size-11 shrink-0 place-items-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-sunken hover:text-ink';

type Props = {
    the: TheTomTat;
    onMo?: () => void;
    /** Nhãn nhỏ dưới nghĩa ("Thẻ tự viết"); phần tử rỗng thì bỏ qua. */
    nhan?: ReactNode[];
    /** Phần thêm dưới nghĩa: ghi chú riêng, câu hỏi lại trước khi xoá. */
    children?: ReactNode;
    /** Các nút cuối dòng, sau nút nghe. Nút phải có z-[1] để nằm trên phần bấm của cả ô. */
    sau?: ReactNode;
    /** false: điện thoại không bày nút nghe (dòng đã có nhiều nút khác; mở thẻ ra vẫn nghe được). */
    ngheHep?: boolean;
};

/**
 * Một thẻ từ trong danh sách tra cứu (đợt 27i): Tra từ, Sổ tay, Bộ thẻ. Cùng dáng với ô từ của trang chủ đề (OTu): bấm chỗ nào cũng
 * mở thẻ, ảnh và nút nghe ở cuối; thêm nút sao hay nút bỏ khỏi bộ sau cùng.
 */
export function DongThe({ the, onMo, nhan = [], children, sau, ngheHep = true }: Props) {
    const { settings } = useStore();
    const { dang, phat, loi } = useNghe();
    const uid = useId();
    const nghia = nghiaChinh(the, settings.langs);
    const tieng = (['vi', 'en', 'zh'] as const).find((l) => the.meanings[l] === nghia);
    const cacNhan = [tenSacThai(the), ...nhan].filter(Boolean);
    return (
        <li className="relative flex min-h-[4.25rem] items-center gap-1 rounded-md transition-colors duration-200 has-[[data-phu]:active]:bg-sunken">
            <div className="min-w-0 flex-1 py-2 pr-1.5">
                <LinkThe id={the.id} data-phu onClick={onMo} aria-describedby={moTaMienPhi(the, `${uid}-ai`, `${uid}-nghia`)} className={`lb-yen ${LOP_TU} ${PHU_O}`}>
                    <span id={`the-${the.id}`}>
                        <TuDuc the={the} />
                    </span>
                    <DauMienPhi the={the} id={`${uid}-ai`} />
                </LinkThe>
                <span id={`${uid}-nghia`} lang={tieng} className={`${LOP_NGHIA} ${tieng === 'zh' ? 'font-zh' : ''}`}>
                    {nghia}
                </span>
                {cacNhan.length > 0 && (
                    <span className="mt-1 flex flex-wrap gap-1.5">
                        {cacNhan.map((x, i) => (
                            <span key={i} className="text-label font-semibold text-pen">
                                {x}
                            </span>
                        ))}
                    </span>
                )}
                {!!the.box && <VachThuoc muc={the.box} />}
                {children}
                {loi && (
                    <p role="status" className="mt-1 text-label text-danger-ink">
                        {loi}
                    </p>
                )}
            </div>
            <AnhNho the={the} className="mr-0.5 rounded-sm" />
            <NutNgheThe the={the} dang={dang !== null} onNghe={() => void phat(the.front, { url: the.audio })} className={ngheHep ? '' : 'max-sm:hidden'} />
            {sau}
        </li>
    );
}

/** Nút nghe của một thẻ trong danh sách. */
export function NutNgheThe({ the, dang, onNghe, className = '' }: { the: Pick<TheTomTat, 'front'>; dang: boolean; onNghe: () => void; className?: string }) {
    return (
        <button type="button" onClick={onNghe} aria-busy={dang} aria-label={t('chuDeL.nghe', { tu: the.front })} className={`${NUT} ${className}`}>
            <Volume2 size={20} aria-hidden="true" className={dang ? 'animate-pulse text-ink' : ''} />
        </button>
    );
}

/** Nút sao ở cuối dòng: thêm vào sổ tay hay bỏ ra. */
export function NutSaoThe({ bat, nhan, onBam }: { bat: boolean; nhan: string; onBam: () => void }) {
    return (
        <button type="button" aria-pressed={bat} aria-label={nhan} onClick={onBam} className={NUT}>
            <HinhSao bat={bat} />
        </button>
    );
}

/** Khung chờ của danh sách thẻ. */
export function XuongDongThe({ so = 6 }: { so?: number }) {
    return (
        <KhungXuong>
            <div className="grid gap-1.5 md:grid-cols-2">
                {Array.from({ length: so }, (_, i) => (
                    <Xuong key={i} className="h-[4.25rem]" />
                ))}
            </div>
        </KhungXuong>
    );
}

export { NUT as NUT_CUOI_DONG };
