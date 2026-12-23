import { CircleHelp, MessageSquareText } from 'lucide-react';
import { t } from '../../i18n';
import { DongLink, OMuc } from './khung';

/** Nhóm Trợ giúp: câu hỏi thường gặp, liên hệ và góp ý. */
export function TroGiup() {
    return (
        <OMuc ten={t('hoTro.troGiup')} anTen>
            <DongLink to="/tro-giup" icon={CircleHelp}>
                {t('hoTro.faq')}
            </DongLink>
            <DongLink to="/lien-he" icon={MessageSquareText}>
                {t('hoTro.lienHe')}
            </DongLink>
        </OMuc>
    );
}
