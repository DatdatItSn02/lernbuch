import { Link } from 'react-router';
import { KhoiCoAnh } from '../components/AnhPhu';
import { useTitle } from '../lib/useTitle';
import { t } from '../i18n';

type Props = { title?: string; message?: string; back?: { to: string; label: string } };

/** Trang báo không tìm thấy: đường dẫn sai, từ hay chủ đề không có. */
export function KhongThay({
    title = t('khongThay.tieuDe'),
    message = t('khongThay.loiNhan'),
    back = { to: '/hom-nay', label: t('chung.veHomNay') },
}: Props) {
    useTitle(title);
    return (
        <KhoiCoAnh ten="ch-25" className="mx-5 mt-6 max-w-[60rem] shadow-sheet lg:mx-auto lg:w-full">
            <h1 className="text-headline font-bold">{title}</h1>
            <p className="mt-2 text-ink-2">{message}</p>
            <Link to={back.to} className="mt-6 inline-flex min-h-12 items-center rounded-md border border-line-strong px-5 font-semibold hover:bg-sunken">
                {back.label}
            </Link>
        </KhoiCoAnh>
    );
}
