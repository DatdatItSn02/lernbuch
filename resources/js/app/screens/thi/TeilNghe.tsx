// Chế độ thi (đề thi thử đợt 26): phần Nghe. Bài nghe tự phát, đúng số lần của kỳ thi, không dừng, không tua, không nghe lại,
// không lời thoại. Dải máy nghe chỉ có một nút bắt đầu; đang nghe thì cho biết đoạn nào, lần thứ mấy.
import { Check, Play } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { SPEAK_MESSAGES } from '../../lib/speech';
import { tenDoan } from '../../lib/thi/cauLenh';
import { cauCuaDoan, type PhanNghe } from '../../lib/thi/deThi';
import { nguonGiongMay, phatTeil, type NguonDoc } from '../../lib/thi/mayNgheThi';
import type { NgheTT } from '../../lib/thi/trangThai';
import { t } from '../../i18n';
import { CauThi } from './CauThi';
import { NUT_THI_CHINH } from './KhungThi';
import { CauLenh, DauTeil, ToGiay } from './ToDe';

type LoiNghe = 'ngat' | 'no-voice' | 'unsupported' | 'error';

/** Chữ báo khi giọng đọc dừng giữa chừng. */
const chuLoi = (l: LoiNghe) => (l === 'ngat' ? t('thi.nghe.biNgat') : SPEAK_MESSAGES[l]);

/**
 * tt: trạng thái nghe của Teil (lưu trong bài thi); onTienDo ghi lại mỗi khi sang đoạn hay lần phát mới. Rời Teil thì máy tự
 * im (nơi gọi quyết định Teil đó tính là đã nghe xong hay chờ nghe tiếp). taoNguon: thay giọng của máy trong test.
 */
export function TeilNghe({
    p,
    tl,
    tt,
    onChon,
    onTienDo,
    tieuDe,
    taoNguon = nguonGiongMay,
}: {
    p: PhanNghe;
    tl: Record<string, string>;
    tt: NgheTT;
    onChon: (cau: number, o: string) => void;
    onTienDo: (tt: NgheTT) => void;
    tieuDe: RefObject<HTMLHeadingElement | null>;
    taoNguon?: () => NguonDoc;
}) {
    const [nghi, setNghi] = useState(false);
    const [chay, setChay] = useState(false);
    const [loi, setLoi] = useState<LoiNghe | null>(null);
    const dung = useRef<(() => void) | null>(null);
    const bao = useRef(onTienDo);
    useEffect(() => {
        bao.current = onTienDo;
    });
    // Rời Teil (sang phần khác, rời phòng thi): máy im
    useEffect(
        () => () => {
            dung.current?.();
            dung.current = null;
        },
        [],
    );

    const dangPhat = tt.tt === 'dang' && chay;
    const nghe = () => {
        if (dung.current) return;
        setLoi(null);
        setNghi(false);
        setChay(true);
        dung.current = phatTeil(p.doan, p.lan, tt, taoNguon(), (s) => {
            setNghi(s.nghi);
            if (s.tt !== 'dang') {
                dung.current = null;
                setChay(false);
            }
            if (s.loi) setLoi(s.loi);
            bao.current({ tt: s.tt, i: s.i, l: s.l });
        });
    };

    const doan = p.doan[Math.min(tt.i, p.doan.length - 1)];
    const tiep = tt.tt === 'cho' && (tt.i > 0 || tt.l > 1);
    const dangNghe = new Set(dangPhat ? cauCuaDoan(p, tt.i) : []);
    const tenNay = doan?.so != null ? tenDoan(doan.so) : (p.teil ?? p.ten);

    return (
        <div className="flex flex-1 flex-col min-[60rem]:mx-auto min-[60rem]:w-full min-[60rem]:max-w-[47.5rem] min-[60rem]:flex-none min-[60rem]:gap-4 min-[60rem]:px-4 min-[60rem]:pb-[5.5rem]">
            <div
                data-may-nghe
                data-o={tt.tt === 'xong' ? 'xong' : dangPhat ? 'dang' : 'cho'}
                className="sticky top-16 z-[15] grid min-h-[68px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 bg-box-2 pt-2.5 pr-3 pb-3 pl-4 min-[60rem]:top-[4.75rem] min-[60rem]:rounded-[16px] min-[60rem]:py-3.5 min-[60rem]:pr-4 min-[60rem]:pl-5 min-[60rem]:shadow-[0_0_0_16px_var(--color-box)]"
            >
                {tt.tt === 'xong' ? (
                    <>
                        <p className="inline-flex items-center gap-2 text-[0.9375rem] font-semibold text-on-box-2">
                            <Check size={20} aria-hidden="true" />
                            {t('thi.nghe.daXong', { teil: p.teil ?? p.ten })}
                        </p>
                        <span />
                    </>
                ) : dangPhat ? (
                    <>
                        <div role="status">
                            <b lang="de" className="block font-display text-[1.15rem] leading-tight font-extrabold">
                                {tenNay}
                            </b>
                            <p className="text-label text-on-box-2">{p.lan > 1 ? t('thi.nghe.lan', { l: tt.l, n: p.lan }) : t('thi.nghe.motLan')}</p>
                        </div>
                        <div role="img" aria-label={t('thi.nghe.dangPhat')} data-nghi={nghi ? '' : undefined} className="lb-thi-song flex h-[26px] items-end gap-[3px] px-1.5">
                            <i />
                            <i />
                            <i />
                            <i />
                            <i />
                        </div>
                    </>
                ) : (
                    <>
                        <div>
                            <b className="block font-display text-[1.15rem] leading-tight font-extrabold">
                                {tiep ? (doan?.so != null ? t('thi.nghe.dungO', { ten: tenDoan(doan.so) }) : t('thi.nghe.dungGiua')) : t('thi.nghe.soDoan', { n: p.doan.length })}
                            </b>
                            <p className="text-label text-on-box-2">{p.lan > 1 ? t('thi.nghe.moiDoanHai') : t('thi.nghe.moiDoanMot')}</p>
                        </div>
                        <button type="button" onClick={nghe} className={`${NUT_THI_CHINH} min-h-12 px-[18px]`}>
                            <Play size={20} aria-hidden="true" />
                            {tiep ? t('thi.nghe.ngheTiep') : t('thi.nghe.nghe')}
                        </button>
                    </>
                )}
                <div aria-hidden="true" className="col-span-full mt-1 flex gap-[3px]">
                    {p.doan.map((_, k) => (
                        <i key={k} className={`block h-[5px] flex-1 rounded-[2px] ${tt.tt === 'xong' || k < tt.i ? 'bg-on-box-2' : dangPhat && k === tt.i ? 'lb-thi-nhay bg-nhan' : 'bg-on-box/20'}`} />
                    ))}
                </div>
                {loi && !dangPhat && tt.tt !== 'xong' && (
                    <p role="alert" className="col-span-full text-label font-semibold">
                        {chuLoi(loi)}
                    </p>
                )}
            </div>
            <ToGiay>
                <DauTeil p={p} tieuDe={tieuDe} />
                <CauLenh>{p.lenh}</CauLenh>
                <ol className="mt-[22px] grid gap-[22px]">
                    {p.cau.map((c) => (
                        <CauThi key={c.id} c={c} chon={tl[c.id]} onChon={(o) => onChon(c.id, o)} dangNghe={dangNghe.has(c.id)} />
                    ))}
                </ol>
            </ToGiay>
        </div>
    );
}
