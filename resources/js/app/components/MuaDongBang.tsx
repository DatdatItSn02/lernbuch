import { useState } from 'react';
import { api, LoiApi } from '../lib/api';
import type { ThanhTich } from '../lib/thanhTich';
import { quenDaTai } from '../lib/useApi';
import { so, t } from '../i18n';

/** Nút mua một lượt đóng băng chuỗi bằng xu (chỉ hiện khi HIEN_XU). Đủ lượt hay thiếu xu thì khoá nút và nói lý do. */
export function MuaDongBang({ d, onMua }: { d: ThanhTich; onMua: (moi: { data: ThanhTich }) => void }) {
    const [bao, setBao] = useState<{ chu: string; loi: boolean } | null>(null);
    const [dangMua, setDangMua] = useState(false);
    const s = d.streak;
    const day = s.freezes >= s.freeze_max;
    const thieu = d.coins.balance < s.freeze_price;

    const mua = async () => {
        setDangMua(true);
        setBao(null);
        try {
            const r = await api.gui<{ data: ThanhTich }>('/thanh-tich/dong-bang', {});
            onMua(r);
            quenDaTai();
            setBao({ chu: t('thanhTich.daMua'), loi: false });
        } catch (e) {
            const ma = e instanceof LoiApi ? e.ma : null;
            setBao({ chu: ma === 'khong_du_xu' ? t('thanhTich.khongDuXu') : ma === 'dong_bang_day' ? t('thanhTich.daDay') : e instanceof Error ? e.message : '', loi: true });
        } finally {
            setDangMua(false);
        }
    };

    return (
        <>
            <div className="mt-3">
                <button
                    type="button"
                    onClick={() => void mua()}
                    disabled={day || thieu || dangMua}
                    aria-describedby={day || thieu ? 'tt-ly-do' : undefined}
                    className="min-h-11 rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-2"
                >
                    {t('thanhTich.mua', { gia: so(s.freeze_price) })}
                </button>
                {(day || thieu) && (
                    <p id="tt-ly-do" className="mt-1 text-label text-ink-2">
                        {day ? t('thanhTich.daDay') : t('thanhTich.khongDuXu')}
                    </p>
                )}
            </div>
            <p role="status" className={`mt-2 min-h-6 text-label ${bao?.loi ? 'font-semibold text-danger' : ''}`}>
                {bao?.chu ?? ''}
            </p>
        </>
    );
}
