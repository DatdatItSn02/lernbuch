import { CircleHelp, MessageSquareText } from 'lucide-react';
import { ngonNgu, t } from '../../i18n';
import { coBoGiong } from '../../lib/giongDoc';
import { DongLink, OMuc } from './khung';

/**
 * Nhóm Trợ giúp: câu hỏi thường gặp, liên hệ và góp ý; link tới trang Nguồn và giấy phép luôn có, vì đây là chỗ ghi công duy nhất trong app
 * (phiên âm lấy từ Wiktionary); web đã bật giọng Lernbuch thì nói rõ giọng đọc do máy tạo (giấy phép của Supertonic 3 đòi).
 */
export function TroGiup() {
    return (
        <OMuc ten={t('hoTro.troGiup')} anTen>
            <DongLink to="/tro-giup" icon={CircleHelp}>
                {t('hoTro.faq')}
            </DongLink>
            <DongLink to="/lien-he" icon={MessageSquareText}>
                {t('hoTro.lienHe')}
            </DongLink>
            <p className="mt-3 border-t border-line pt-3 text-label text-ink-2">
                {coBoGiong() && `${t('hoTro.giongMay')} `}
                <a href={`/${ngonNgu() === 'vi' ? 'vi' : 'en'}/quellen`} className="font-semibold underline underline-offset-2 hover:text-ink">
                    {t('hoTro.nguon')}
                </a>
            </p>
        </OMuc>
    );
}
