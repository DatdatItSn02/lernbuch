import { daHocHet } from '../../lib/cayChuDe';
import { duongHocChuDe } from '../../lib/cheDoGanNhat';
import { tachTen, type ChuDeNho } from '../../lib/noiDung';
import { useTaiKhoan } from '../../state/taiKhoan';
import { t } from '../../i18n';
import { DongMuc } from './DongMuc';

/**
 * Một chủ đề nhỏ trong chương đang chọn (đợt 27g): cả dòng mở trang chủ đề. tiep: chủ đề nên học lúc này, viền đậm và có nút học vào
 * thẳng phiên thẻ (nút chính duy nhất của trang). Chủ đề cần gói thì có ổ khoá, bấm tới màn Gói. tu: đường quay lại đúng chương này.
 */
export function DongChuDe({ cd, chu, tiep, thap, gon = false, tu, laCau }: { cd: ChuDeNho; chu: string; tiep: boolean; thap: boolean; gon?: boolean; tu: string; laCau: boolean }) {
    const { toi } = useTaiKhoan();
    const [ten, sau] = tachTen(cd.name, '—');
    const kieu = tiep ? 'tiep' : cd.locked ? 'khoa' : daHocHet(cd) ? 'xong' : 'thuong';
    const hoc = t(laCau ? 'chuDeL.hocCau' : 'chuDeL.hocTu');
    return (
        <DongMuc
            data-chu-de={kieu}
            chu={chu}
            ten={ten}
            langTen={sau ? 'de' : undefined}
            title={sau ?? undefined}
            doc={cd.locked ? t('goi.khoa') : t(laCau ? 'chuDeL.daHocCauSr' : 'chuDeL.daHocSr', { x: cd.learned_count, n: cd.card_count })}
            to={cd.locked ? '/goi?vi=topic' : `/chu-de/${cd.slug}`}
            state={{ tu }}
            kieu={kieu}
            thap={thap}
            gon={gon}
            tienDo={cd.card_count > 0 ? cd.learned_count / cd.card_count : 0}
            cuoi={kieu === 'xong' ? undefined : `${cd.learned_count}/${cd.card_count}`}
            nut={tiep ? { to: duongHocChuDe(toi, cd.slug), chu: gon ? t('chuDeL.hoc') : hoc, nhan: `${hoc}: ${ten}` } : undefined}
        />
    );
}
