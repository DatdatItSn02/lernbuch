import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { mayGiongMay } from '../../lib/mayGiongMay';
import { DocLoiThoai } from './DocLoiThoai';
import type { BaiNgheChiTiet } from '../../lib/nghe';
import { duongNhung, mayFile, mayYouTube, type MayPhat, type TrangThaiPhat } from '../../lib/youtube';
import { t } from '../../i18n';

type Props = {
    bai: Pick<BaiNgheChiTiet, 'kind' | 'audio_url' | 'video_id' | 'title' | 'timed'> & { segments?: BaiNgheChiTiet['segments'] };
    /** Nhận bộ điều khiển khi trình phát có (null khi gỡ). */
    onMay: (may: MayPhat | null) => void;
    onTrangThai: (s: TrangThaiPhat) => void;
    /** Giọng máy: đang đọc câu i, tới ký tự k (đợt 18b). */
    onDoc?: (i: number, kyTu: number | null) => void;
};

/**
 * Trình phát của bài nghe (G5 tuần 3). File: thẻ <audio>. YouTube: chỉ tạo iframe sau khi người học bấm tải
 * (trước đó YouTube không nhận gì); không có lớp nào phủ lên trình phát. Bài không có mốc thì hiện điều khiển của trình phát.
 */
export function TrinhPhat({ bai, onMay, onTrangThai, onDoc }: Props) {
    // Giữ hàm mới nhất mà không dựng lại trình phát mỗi lần cha vẽ lại
    const goi = useRef({ onMay, onTrangThai, onDoc });
    useEffect(() => {
        goi.current = { onMay, onTrangThai, onDoc };
    });
    const bao = (s: TrangThaiPhat) => goi.current.onTrangThai(s);

    const audio = useRef<HTMLAudioElement>(null);
    const iframe = useRef<HTMLIFrameElement>(null);
    const yt = useRef<ReturnType<typeof mayYouTube> | null>(null);
    const daLoad = useRef(false);
    const [taiYT, setTaiYT] = useState(false);

    useEffect(() => {
        if (bai.kind !== 'file' || !audio.current) return;
        const may = mayFile(audio.current, bao);
        goi.current.onMay(may);
        return () => {
            may.huy();
            goi.current.onMay(null);
        };
    }, [bai.kind, bai.audio_url]);

    // Đức–Anh đợt 7b: bài giọng máy đọc từng câu bằng giọng có sẵn của máy
    useEffect(() => {
        if (bai.kind !== 'tts' || !bai.timed) return;
        const may = mayGiongMay(bai.segments ?? [], bao, (i, k) => goi.current.onDoc?.(i, k));
        goi.current.onMay(may);
        return () => {
            may.huy();
            goi.current.onMay(null);
        };
    }, [bai.kind, bai.timed, bai.segments]);

    useEffect(() => {
        if (!taiYT || !iframe.current) return;
        const may = mayYouTube(iframe.current, bao);
        yt.current = may;
        if (daLoad.current) may.batDau();
        goi.current.onMay(may);
        return () => {
            may.huy();
            yt.current = null;
            goi.current.onMay(null);
        };
    }, [taiYT, bai.video_id]);

    if (bai.kind === 'tts') {
        // Màn không điều khiển theo câu (nghe hiểu) thì có nút nghe cả bài
        return bai.timed ? <p className="text-label text-ink-2">{t('nghe.giongMay')}</p> : <DocLoiThoai lines={bai.segments ?? []} />;
    }

    if (bai.kind === 'file') {
        return bai.audio_url ? (
            <audio
                ref={audio}
                src={bai.audio_url}
                preload="metadata"
                controls={!bai.timed}
                aria-label={t('nghe.trinhPhat', { ten: bai.title })}
                className={bai.timed ? 'hidden' : 'w-full'}
            />
        ) : null;
    }

    if (!bai.video_id) return null;
    if (!taiYT) {
        return (
            <div className="rounded-md border border-line p-4">
                <p className="text-ink-2">{t('nghe.baoYouTube')}</p>
                <button
                    type="button"
                    onClick={() => {
                        bao('dang-tai');
                        setTaiYT(true);
                    }}
                    className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken"
                >
                    <Play size={18} aria-hidden="true" />
                    {t('nghe.taiVideo')}
                </button>
            </div>
        );
    }
    return (
        <iframe
            ref={iframe}
            src={duongNhung(bai.video_id, window.location.origin)}
            title={t('nghe.trinhPhat', { ten: bai.title })}
            allow="autoplay; encrypted-media"
            allowFullScreen
            onLoad={() => {
                daLoad.current = true;
                yt.current?.batDau();
            }}
            className="aspect-video min-h-[200px] w-full min-w-[200px] rounded-md border-0 bg-sunken"
        />
    );
}
