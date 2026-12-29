// Câu hỏi thường gặp: mỗi câu một khối details/summary (mở, đóng bằng bàn phím sẵn có), câu trả lời là chữ thường.
import { Link } from 'react-router';
import { AnhPhu } from '../../components/AnhPhu';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { t } from '../../i18n';
import type { CauHoiThuongGap } from '../../lib/hoTro';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';

export default function TroGiup() {
    const faq = useApi<{ data: { title: string; items: CauHoiThuongGap[] } }>('/tro-giup/faq');
    useTitle(faq.duLieu?.data.title ?? t('hoTro.faq'));
    const ds = faq.duLieu?.data.items;

    return (
        <Sheet className="overflow-hidden px-5 pb-6 md:px-8">
            <AnhPhu ten="ch-24" className="-mx-5 mb-6 h-40 max-w-none !w-[calc(100%+2.5rem)] md:-mx-8 md:h-52 md:!w-[calc(100%+4rem)]" />
            <h1 className="text-headline font-bold">{faq.duLieu?.data.title ?? t('hoTro.faq')}</h1>
            {faq.loi && !faq.duLieu ? (
                faq.loi.trangThai === 404 ? (
                    <p className="mt-4 text-ink-2">{t('hoTro.khongCoFaq')}</p>
                ) : (
                    <LoiTai loi={faq.loi} taiLai={faq.taiLai} className="mt-4" />
                )
            ) : !ds ? (
                <DangTai className="mt-4" />
            ) : (
                <div className="mt-4 items-start gap-x-10 border-t border-line lg:grid lg:grid-cols-2 [&>details]:border-b [&>details]:border-line">
                    {ds.map((c, i) => (
                        <details key={i} className="group py-1">
                            <summary className="lb-gap flex min-h-12 cursor-pointer items-center py-2 font-semibold">{c.q}</summary>
                            <p className="pb-4 whitespace-pre-line text-ink-2">{c.a}</p>
                        </details>
                    ))}
                </div>
            )}
            <p className="mt-8">
                {t('hoTro.chuaThay')}{' '}
                <Link to="/lien-he" className="font-semibold text-tim underline underline-offset-2">
                    {t('hoTro.guiOLienHe')}
                </Link>
            </p>
        </Sheet>
    );
}
