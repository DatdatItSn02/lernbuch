import { Volume2 } from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { ChuMd, Manh } from './ChuMau';
import { nghe } from '../../lib/amThanh';
import { SPEAK_MESSAGES } from '../../lib/speech';
import { butTrongCau, type ViDu } from '../../lib/soanMd';
import { t } from '../../i18n';

/** Khung các dòng ví dụ (đợt 27): một khối nền chìm, mỗi câu một dòng, ngăn bằng kẻ mảnh. */
export function KhungViDu({ children }: { children: ReactNode }) {
    return <ul className="mt-3.5 divide-y divide-line overflow-hidden rounded-[12px] bg-sunken first:mt-0">{children}</ul>;
}

/** Một câu ví dụ: câu tiếng Đức, nghĩa hay lời giải thích nhỏ bên dưới, nút nghe ở cuối dòng. chu là chữ để đọc. */
export function DongViDu({ chu, children, phu }: { chu: string; children: ReactNode; phu?: ReactNode }) {
    const [ban, setBan] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    const lanBam = useRef(0);
    const doc = async () => {
        const lan = ++lanBam.current;
        setBan(true);
        setLoi(null);
        const r = await nghe(chu);
        // Bấm lại khi đang đọc thì lần bấm mới thay lần cũ
        if (lan !== lanBam.current) return;
        setBan(false);
        if (r !== 'ok' && r !== 'interrupted') setLoi(SPEAK_MESSAGES[r]);
    };
    return (
        <li className="flex items-center gap-1 py-1.5 pr-1 pl-3.5" data-vi-du>
            <div className="min-w-0 flex-1 py-1">
                <p lang="de" className="font-semibold break-words">
                    {children}
                </p>
                {phu && <div className="mt-0.5 text-label text-ink-2">{phu}</div>}
                {loi && (
                    <p role="status" className="mt-1 text-label text-danger-ink">
                        {loi}
                    </p>
                )}
            </div>
            <button
                type="button"
                onClick={() => void doc()}
                aria-busy={ban}
                aria-label={t('nguPhap.ngheCau', { cau: chu })}
                className="grid size-11 shrink-0 place-items-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-sheet hover:text-ink"
            >
                <Volume2 size={20} aria-hidden="true" className={ban ? 'animate-pulse text-gp-verb' : ''} />
            </button>
        </li>
    );
}

/** Các câu ví dụ lấy từ Markdown: chỗ in đậm trong câu tô bút dạ quang. */
export function CacViDu({ cau }: { cau: ViDu[] }) {
    return (
        <KhungViDu>
            {cau.map((c, i) => (
                <DongViDu
                    key={i}
                    chu={c.de
                        .map((m) => m.chu)
                        .join('')
                        .trim()}
                    phu={c.nghia ? <ChuMd chu={c.nghia} but="cau" /> : undefined}
                >
                    {/* Câu đứng riêng trong ô ví dụ thì không cần in nghiêng nữa */}
                    <Manh manh={c.de.map((m) => ({ ...m, nghieng: false }))} but={butTrongCau(c.de)} />
                </DongViDu>
            ))}
        </KhungViDu>
    );
}
