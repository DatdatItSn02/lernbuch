import type { Ref } from 'react';
import { Link, type LinkProps } from 'react-router';
import { useDuongNay } from '../lib/duongVe';

/** Link mở một thẻ từ, mang theo đường của màn đang đứng để nút quay lại ở thẻ về đúng chỗ này (đợt 27f). */
export function LinkThe({ id, ...con }: { id: number; ref?: Ref<HTMLAnchorElement> } & Omit<LinkProps, 'to' | 'state' | 'id'>) {
    const tu = useDuongNay();
    return <Link {...con} to={`/tu/${id}`} state={{ tu }} />;
}
