import { RotateCw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { t } from '../i18n';
import { baoLoiMay, laLoiTaiChunk } from '../lib/baoLoiMay';

/** Lần tự tải lại vì lỗi tải chunk gần nhất (sessionStorage): trong 10 phút không tự tải lại lần nữa, để không lặp. */
export const KHOA_TAI_LAI_CHUNK = 'lernbuch.tai-lai-chunk';
const TAI_LAI_CACH_MS = 10 * 60 * 1000;

/** Test thay hàm này. */
export const taiLaiTrang = { chay: () => window.location.reload() };

function thuTaiLaiMotLan(): boolean {
    try {
        const truoc = Number(window.sessionStorage.getItem(KHOA_TAI_LAI_CHUNK) ?? 0);
        if (Date.now() - truoc < TAI_LAI_CACH_MS) return false;
        window.sessionStorage.setItem(KHOA_TAI_LAI_CHUNK, String(Date.now()));
    } catch {
        return false;
    }
    taiLaiTrang.chay();
    return true;
}

type Props = { children: ReactNode };
type State = { loi: unknown; dangTaiLai: boolean };

/**
 * Ranh giới lỗi (G3 tuần 9): một màn hình ném lỗi thì hiện lời báo thay vì trang trắng, và gửi lỗi về Sổ lỗi.
 * Bọc nội dung trong khung (đặt key theo đường dẫn: chuyển trang là hết lỗi) và bọc ngoài cùng cả app.
 * Lỗi tải chunk (bản build cũ sau khi deploy): tự tải lại trang một lần.
 */
export class RanhGioiLoi extends Component<Props, State> {
    state: State = { loi: null, dangTaiLai: false };

    static getDerivedStateFromError(loi: unknown): Partial<State> {
        return { loi: loi ?? new Error('unknown') };
    }

    componentDidCatch(loi: unknown, info: ErrorInfo): void {
        if (laLoiTaiChunk(loi) && thuTaiLaiMotLan()) {
            this.setState({ dangTaiLai: true });
            return;
        }
        baoLoiMay(loi, 'react', info.componentStack ?? null);
    }

    render(): ReactNode {
        if (!this.state.loi) return this.props.children;
        if (this.state.dangTaiLai) return null;
        return (
            <div role="alert" className="mx-auto max-w-xl px-5 py-12 md:px-8">
                <h1 className="text-headline font-bold">{t('loiMay.tieuDe')}</h1>
                <p className="mt-3 text-ink-2">{t('loiMay.moTa')}</p>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                    <button
                        type="button"
                        onClick={() => taiLaiTrang.chay()}
                        className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken"
                    >
                        <RotateCw size={18} aria-hidden="true" />
                        {t('loiMay.taiLai')}
                    </button>
                    <a href="/app/hom-nay" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">
                        {t('loiMay.veHomNay')}
                    </a>
                </div>
            </div>
        );
    }
}
