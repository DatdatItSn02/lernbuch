import { Link } from 'react-router';
import { DauKhoa } from './Goi';
import { CAC_CHE_DO, XU } from '../lib/hoc';
import { HIEN_XU } from '../lib/xu';
import { truyVan } from '../lib/noiDung';
import { t } from '../i18n';
import { coCheDo } from '../lib/goi';
import { useTaiKhoan } from '../state/taiKhoan';

/**
 * Ô chọn chế độ học như Lernbuch: mỗi ô mở một phiên bằng chế độ đó (trong chủ đề này nếu có), ghi số xu mỗi thẻ.
 * Flashcard là chế độ mặc định nên đường dẫn không ghi chế độ. Chế độ ngoài gói có dấu khoá (G4 tuần 2); link giữ nguyên.
 */
export function ChonCheDo({ chuDe, nhan }: { chuDe?: string; nhan: string }) {
    const { toi } = useTaiKhoan();
    return (
        <nav aria-label={nhan}>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                {CAC_CHE_DO.map((m) => (
                    <li key={m}>
                        <Link
                            to={`/hoc${truyVan({ 'chu-de': chuDe, 'che-do': m === 'flashcard' ? null : m })}`}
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
