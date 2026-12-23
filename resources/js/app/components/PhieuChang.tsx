import type { RefObject } from 'react';
import { Link } from 'react-router';
import { anhChang, CHANG, moTaChang, tenChang } from '../lib/chang';
import { nghiaChinh } from '../lib/luyen';
import type { TheTomTat } from '../lib/noiDung';
import { useApi } from '../lib/useApi';
import { useStore } from '../state/store';
import { so, t } from '../i18n';
import { TuDuc } from './Article';
import { KhungXuong, Xuong } from './KhungXuong';
import { LinkThe } from './LinkThe';
import { Phieu } from './Phieu';
import { LoiTai } from './TaiNoiDung';

type DuLieuChang = { level: number; total: number; due: number; cards: TheTomTat[] };

/**
 * Phiếu một chặng leo núi (đợt 5c; từ 27i dùng Phieu chung, chữ không nằm trên ảnh): ảnh thật của chặng, tên tiếng Đức và độ cao, tới
 * 12 từ đang ở chặng, nút ôn các từ đó.
 */
export function PhieuChang({ muc, onDong, nut }: { muc: number; onDong: () => void; nut: RefObject<HTMLElement | null> }) {
    const c = CHANG[muc];
    const { settings } = useStore();
    const { duLieu, loi, taiLai } = useApi<{ data: DuLieuChang }>(`/tien-do/chang/${muc}`);
    const d = duLieu?.data;
    const ids = d?.cards.map((x) => x.id) ?? [];

    return (
        <Phieu tieuDe={tenChang(muc)} onDong={onDong} nut={nut}>
            <div className="mt-1 aspect-[16/9] w-full overflow-hidden rounded-md bg-sunken">
                <img
                    src={anhChang(muc, 800)}
                    srcSet={`${anhChang(muc, 800)} 800w, ${anhChang(muc, 1600)} 1600w`}
                    sizes="(min-width: 768px) 420px, 100vw"
                    alt=""
                    className="block size-full object-cover"
                    style={{ objectPosition: c.tam }}
                />
            </div>
            <p className="mt-2.5 flex items-baseline justify-between gap-3 font-bold">
                <span lang="de">{c.duc}</span>
                <span className="tabular-nums">{t('chang.doCao', { cao: so(c.cao) })}</span>
            </p>
            <p className="mt-1 text-ink-2">{moTaChang(muc)}</p>
            {!d ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} className="mt-4" />
                ) : (
                    <KhungXuong>
                        <Xuong className="mt-4 h-40" />
                    </KhungXuong>
                )
            ) : d.cards.length === 0 ? (
                <p className="mt-4 font-semibold">{t('chang.trong')}</p>
            ) : (
                <>
                    <Link
                        to={`/hoc?the=${ids.join(',')}`}
                        className="mt-4 flex min-h-12 w-full items-center justify-center rounded-md bg-nhan px-5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                    >
                        {t(muc === 0 ? 'chang.hocCacTu' : 'chang.onCacTu', { n: ids.length })}
                    </Link>
                    <p className="mt-4 font-bold tabular-nums">
                        {t('chang.soTu', { n: d.total })}
                        {d.due > 0 && <span className="font-semibold text-ink-2">{` · ${t('tienDo.denHanN', { n: d.due })}`}</span>}
                    </p>
                    <ul className="mt-1 divide-y divide-line">
                        {d.cards.map((x) => (
                            <li key={x.id} className="relative flex min-h-12 items-center justify-between gap-3 py-2">
                                <LinkThe id={x.id} className="lb-yen min-w-0 font-bold break-words after:absolute after:inset-0 after:content-['']">
                                    <TuDuc the={x} />
                                </LinkThe>
                                <span className="max-w-[55%] shrink-0 truncate text-right text-ink-2">{nghiaChinh(x, settings.langs)}</span>
                            </li>
                        ))}
                    </ul>
                    {d.total > d.cards.length && <p className="mt-2 text-ink-2">{t('chang.vaKhac', { n: d.total - d.cards.length })}</p>}
                </>
            )}
        </Phieu>
    );
}
