import { CircleHelp, MessageSquareText } from 'lucide-react';
import { ngonNgu, t } from '../../i18n';
import { coBoGiong } from '../../lib/giongDoc';
import { DongLink, OMuc } from './khung';

/** Nhóm Trợ giúp: câu hỏi thường gặp, liên hệ và góp ý; nói rõ giọng đọc do máy tạo (giấy phép của Supertonic 3 đòi). */
export function TroGiup() {
    return (
        <OMuc ten={t('hoTro.troGiup')} anTen>
            <DongLink to="/tro-giup" icon={CircleHelp}>
                {t('hoTro.faq')}
            </DongLink>
            <DongLink to="/lien-he" icon={MessageSquareText}>
                {t('hoTro.lienHe')}
            </DongLink>
            {coBoGiong() && (
                <p className="mt-3 border-t border-line pt-3 text-label text-ink-2">
                    {t('hoTro.giongMay')}{' '}
                    <a href={`/${ngonNgu() === 'vi' ? 'vi' : 'en'}/quellen`} className="font-semibold underline underline-offset-2 hover:text-ink">
                        {t('hoTro.nguon')}
                    </a>
                </p>
            )}
        </OMuc>
    );
}
