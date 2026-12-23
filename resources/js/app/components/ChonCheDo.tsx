import { ArrowDownUp, Check, Headphones, Keyboard, Layers, Link2, ListChecks, Shuffle, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { DauKhoa } from './Goi';
import { cheDoBatDau } from '../lib/cheDoGanNhat';
import { useDuongNay } from '../lib/duongVe';
import { CAC_CHE_DO, XU, type CheDo } from '../lib/hoc';
import { HIEN_XU } from '../lib/xu';
import { truyVan } from '../lib/noiDung';
import { t } from '../i18n';
import { coCheDo } from '../lib/goi';
import { useTaiKhoan } from '../state/taiKhoan';

const HINH: Record<CheDo, LucideIcon> = {
    flashcard: Layers,
    quiz: ListChecks,
    listening: Headphones,
    typing: Keyboard,
    match: Link2,
    mixed: Shuffle,
    sentence: ArrowDownUp,
};

/**
 * Ô chọn chế độ học như Lernbuch: mỗi ô mở một phiên bằng chế độ đó (trong chủ đề này nếu có), ghi số xu mỗi thẻ.
 * Flashcard là chế độ mặc định nên đường dẫn không ghi chế độ. Chế độ ngoài gói có dấu khoá (G4 tuần 2); link giữ nguyên.
 * hang: xếp thành danh sách một cột trong phiếu (đợt 27), chế độ đang dùng có dấu tích.
 */
export function ChonCheDo({ chuDe, nhan, hang = false }: { chuDe?: string; nhan: string; hang?: boolean }) {
    const { toi } = useTaiKhoan();
    const duongNay = useDuongNay();
    const duong = (m: CheDo) => `/hoc${truyVan({ 'chu-de': chuDe, 'che-do': m === 'flashcard' ? null : m })}`;
    if (hang) {
        const dang = cheDoBatDau(toi);
        return (
            <nav aria-label={nhan} className="-mx-2">
                <ul>
                    {CAC_CHE_DO.map((m) => {
                        const Hinh = HINH[m];
                        return (
                            <li key={m}>
                                <Link to={duong(m)} state={{ tu: duongNay }} aria-current={m === dang ? 'true' : undefined} className={`lb-hang flex min-h-14 items-center gap-3 rounded-md px-2 py-2 ${m === dang ? 'bg-tim-tint' : 'hover:bg-sunken'}`}>
                                    <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-md ${m === dang ? 'bg-tim text-on-tim' : 'bg-sunken'}`}>
                                        <Hinh size={20} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block leading-tight font-bold">
                                            {t(`cheDo.${m}`)}
                                            {!coCheDo(toi, m) && <DauKhoa className="ml-1.5" />}
                                        </span>
                                        <span className="block text-label text-ink-2">{t(`cheDoMoTa.${m}`)}</span>
                                    </span>
                                    {HIEN_XU && <span className="text-label font-semibold tabular-nums text-tim">{t('cheDo.xu', { n: XU[m] })}</span>}
                                    {m === dang && <Check size={20} strokeWidth={3} aria-hidden="true" className="mr-1 shrink-0" />}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        );
    }
    return (
        <nav aria-label={nhan}>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {CAC_CHE_DO.map((m) => (
                    <li key={m}>
                        <Link
                            to={duong(m)}
                            state={{ tu: duongNay }}
                            className="flex h-full min-h-20 flex-col gap-0.5 rounded-md border border-line bg-sheet px-3 py-2.5 transition-colors duration-200 hover:border-tim hover:bg-tim-tint"
                        >
                            <span className="font-bold">
                                {t(`cheDo.${m}`)}
                                {!coCheDo(toi, m) && <DauKhoa className="ml-1.5" />}
                            </span>
                            <span className="text-label text-ink-2">{t(`cheDoMoTa.${m}`)}</span>
                            {HIEN_XU && <span className="mt-auto text-label font-semibold tabular-nums text-tim">{t('cheDo.xu', { n: XU[m] })}</span>}
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
