import { Star } from 'lucide-react';
import { useState } from 'react';

/** Ngôi sao đánh dấu từ (đợt 27k): bật thì tô vàng và nảy một nhịp; mở màn đã có sẵn sao thì đứng yên. */
export function HinhSao({ bat, co = 20, lop = 'fill-nhan text-pen' }: { bat: boolean; co?: number; lop?: string }) {
    const [truoc, setTruoc] = useState(bat);
    const [nay, setNay] = useState(false);
    if (truoc !== bat) {
        setTruoc(bat);
        setNay(bat);
    }
    return <Star size={co} aria-hidden="true" className={bat ? `${lop} ${nay ? 'lb-nay' : ''}` : ''} />;
}
