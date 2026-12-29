import { AnhNho, AnhThe } from '../../../components/AnhTu';
import { DongDang, TuDuc } from '../../../components/Article';
import { AudioButton } from '../../../components/AudioButton';
import { MeoGiong } from '../../../components/theTu/MeoGiong';
import { ChuMd } from '../../../components/VanBanMd';
import { chuDoc, type TuCuaBai } from '../../../lib/hocBai';
import type { TheHoc } from '../../../lib/hoc';
import { cacNghiaHien, dichCau, nghiaChinh } from '../../../lib/luyen';
import { useStore } from '../../../state/store';
import { useTaiKhoan } from '../../../state/taiKhoan';
import { so, t } from '../../../i18n';
import { useGhiLuot } from '../../hoc/chung';
import { HangThe } from './BuocTuVung';

/**
 * Lộ trình học đợt 3b: bước Từ vựng bằng thẻ thật của bài. "Nhớ rồi" (Tốt) và "Chưa nhớ" (Quên) ở thẻ chưa học (box 0) ghi một
 * lượt chấm qua hàng chờ sẵn có (không gắn phiên, chế độ flashcard): từ vào hàng ôn. Thẻ đã ở hàng ôn, thẻ đã chấm trong lần mở
 * trình học này (daCham giữ ở TrinhHoc, rời bước rồi quay lại không chấm lại) và khách xem thử thì chỉ xem, không ghi.
 */
export function BuocTheTu({
    cards,
    tu,
    daCham,
    onCham,
}: {
    cards: TheHoc[];
    /** Bảng từ của bài: ghi chú của từ ("informal, any time") hiện ở mặt sau thẻ. */
    tu: TuCuaBai[];
    daCham: ReadonlySet<number>;
    onCham: (id: number) => void;
}) {
    const { settings } = useStore();
    const { toi } = useTaiKhoan();
    const khach = toi?.guest === true;
    const { ghi } = useGhiLuot(null, 'flashcard', false);
    const soDaCham = cards.filter((c) => daCham.has(c.id)).length;
    const ghiChu = new Map(tu.filter((x) => x.ghiChu !== '').map((x) => [chuDoc(x.de), x.ghiChu]));
    const daTrongHang = (c: TheHoc) => c.box > 0 || daCham.has(c.id);

    return (
        <HangThe
            ds={cards}
            khoa={(c) => c.id}
            anh={(c, lat) => c.image_url && <AnhThe key={c.id} the={c} className={`aspect-auto! shrink-0 rounded-none! transition-[height] duration-300 motion-reduce:transition-none ${lat ? 'h-32 lg:h-[clamp(7rem,18dvh,12rem)]' : 'h-44 lg:h-[clamp(10rem,36dvh,24rem)]'}`} />}
            matTruoc={(c) => (
                <>
                    <TuDuc the={c} className="block text-study-word font-bold break-words lg:text-[clamp(2.25rem,3.2vw,3.5rem)] lg:leading-tight" />
                    <span className="mt-1 block text-ink-2">
                        <DongDang the={c} />
                    </span>
                </>
            )}
            matSau={(c) => {
                const ngu = cacNghiaHien(c, settings.langs);
                const nghia = ngu.length > 0 ? ngu.map((l) => c.meanings[l]) : [nghiaChinh(c, settings.langs)];
                const dich = dichCau(c.example, settings.langs);
                return (
                    <>
                        {/* Nghĩa chính chữ lớn, tiếng khác nhỏ hơn: như mặt sau Flashcard */}
                        {nghia.map((n, i) => (
                            <span key={i} lang={ngu[i]} className={i === 0 ? 'block text-title font-bold' : 'mt-0.5 block text-ink-2'}>
                                {n}
                            </span>
                        ))}
                        {ghiChu.has(chuDoc(c.front)) && (
                            <span className="mt-1 block text-label text-ink-2">
                                <ChuMd chu={ghiChu.get(chuDoc(c.front)) ?? ''} />
                            </span>
                        )}
                        <MeoGiong the={c} className="mt-3" />
                        {c.example?.sentence && (
                            <span className="mt-3 block leading-snug">
                                <span lang="de" className="block">
                                    {c.example.sentence}
                                </span>
                                {dich && (
                                    <span lang={dich.tieng} className="mt-0.5 block text-label text-ink-2">
                                        {dich.chu}
                                    </span>
                                )}
                            </span>
                        )}
                    </>
                );
            }}
            nghe={(c) => <AudioButton text={c.front} url={c.audio} />}
            dongPhu={khach ? undefined : (c) => (daTrongHang(c) ? t('hocBai.daTrongHangOn') : t('hocBai.seVaoHangOn'))}
            onTraLoi={(c, nho, lucHien) => {
                if (khach || c.box !== 0 || daCham.has(c.id)) return;
                ghi(c, nho ? 'tot' : 'quen', lucHien);
                onCham(c.id);
            }}
            o={(c) => {
                const l = cacNghiaHien(c, settings.langs)[0];
                return { tu: <TuDuc the={c} />, nghia: nghiaChinh(c, settings.langs), lang: l, doc: c.front, url: c.audio, anh: <AnhNho the={c} className="size-10! rounded-[8px]!" /> };
            }}
            hetThem={soDaCham > 0 ? <p className="mt-2">{t('hocBai.daVaoHangOn', { k: so(soDaCham) })}</p> : undefined}
        />
    );
}
