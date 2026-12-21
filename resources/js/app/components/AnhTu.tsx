// Giao diện L, đợt 14 (docs/viec-giao-dien-l-dot-14.md): ảnh chụp thật của thẻ từ. Mọi ảnh đã cắt sẵn về một khung (4:3 và
// vuông), nên khung giữ chỗ trước khi ảnh tải xong và màn không nhảy. Thẻ không có ảnh, hay ảnh lỗi (mất mạng), thì không có ô.
// Ảnh là phần trang trí cạnh từ đã viết ra (alt rỗng).
import { useState } from 'react';
import type { TheTomTat } from '../lib/noiDung';

/** Ảnh thẻ 4:3 rộng hết khung (thẻ học Flashcard, đầu màn thẻ từ). */
export function AnhThe({ the, className = '' }: { the: Pick<TheTomTat, 'image_url'>; className?: string }) {
    const [loi, setLoi] = useState(false);
    if (!the.image_url || loi) return null;
    return (
        <div data-anh-the className={`aspect-[4/3] w-full overflow-hidden rounded-md bg-sunken ${className}`}>
            <img src={the.image_url} width={640} height={480} alt="" decoding="async" onError={() => setLoi(true)} className="block size-full object-cover" />
        </div>
    );
}

/** Ảnh nhỏ vuông 48px ở cuối dòng danh sách. */
export function AnhNho({ the, className = '' }: { the: Pick<TheTomTat, 'image_thumb'>; className?: string }) {
    const [loi, setLoi] = useState(false);
    if (!the.image_thumb || loi) return null;
    return (
        <img
            data-anh-nho
            src={the.image_thumb}
            width={48}
            height={48}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setLoi(true)}
            className={`size-12 shrink-0 rounded-sm bg-sunken object-cover ${className}`}
        />
    );
}
