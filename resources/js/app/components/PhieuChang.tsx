import { X } from 'lucide-react';
import { useEffect, useId, useRef, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { TuDuc } from './Article';
import { LoiTai } from './TaiNoiDung';
import { LinkThe } from './LinkThe';
import { anhChang, CHANG, moTaChang, tenChang } from '../lib/chang';
import { nghiaChinh } from '../lib/luyen';
import type { TheTomTat } from '../lib/noiDung';
import { useApi } from '../lib/useApi';
import { useStore } from '../state/store';
import { so, t } from '../i18n';

type DuLieuChang = { level: number; total: number; due: number; cards: TheTomTat[] };

/**
 * Phiếu một chặng leo núi (giao diện L, đợt 5c): ảnh thật của chặng, tên, độ cao, tới 12 từ đang ở chặng, nút ôn các từ đó.
 * Điện thoại phủ kín màn; từ md là hộp giữa màn, bấm nền mờ để đóng. Esc đóng; mở thì tiêu điểm vào nút Đóng.
 */
export function PhieuChang({ muc, onDong }: { muc: number; onDong: () => void }) {
    const c = CHANG[muc];
    const id = useId();
    const nutDong = useRef<HTMLButtonElement>(null);
    const { settings } = useStore();
    const { duLieu, loi, taiLai } = useApi<{ data: DuLieuChang }>(`/tien-do/chang/${muc}`);
    const d = duLieu?.data;

    useEffect(() => nutDong.current?.focus(), []);

    const phim = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            onDong();
        }
    };

    const ids = d?.cards.map((x) => x.id) ?? [];

    return (
        <div className="fixed inset-0 z-50 flex items-stretch justify-center md:items-center md:p-6" onKeyDown={phim}>
            <div aria-hidden="true" className="absolute inset-0 hidden bg-black/50 md:block" onClick={onDong} />
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={id}
                data-phieu-chang
                className="lb-reveal relative flex w-full flex-col overflow-y-auto bg-sheet md:max-h-[90vh] md:max-w-lg md:rounded-lg md:shadow-raised"
            >
                <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-sunken md:rounded-t-lg">
                    <img
                        src={anhChang(muc, 800)}
                        srcSet={`${anhChang(muc, 800)} 800w, ${anhChang(muc, 1600)} 1600w`}
                        sizes="(min-width: 768px) 512px, 100vw"
                        alt=""
                        className="absolute inset-0 size-full object-cover"
                        style={{ objectPosition: c.tam }}
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                        <h2 id={id} className="text-headline font-bold">
                            {tenChang(muc)}
                        </h2>
                        <p className="text-label">
                            <span lang="de">{c.duc}</span> · {t('chang.doCao', { cao: so(c.cao) })}
                        </p>
                    </div>
                    <button
                        ref={nutDong}
                        type="button"
                        onClick={onDong}
                        aria-label={t('chang.dong')}
                        className="absolute top-3 right-3 grid size-11 place-items-center rounded-pill bg-black/55 text-white hover:bg-black/70"
                    >
                        <X size={22} aria-hidden="true" />
                    </button>
                </div>

                <div className="flex-1 p-5">
                    <p className="text-ink-2">{moTaChang(muc)}</p>
                    {!d ? (
                        loi ? (
                            <LoiTai loi={loi} taiLai={taiLai} className="mt-4" />
                        ) : (
                            <div aria-hidden="true" className="mt-4 h-40 animate-pulse rounded-md bg-sunken motion-reduce:animate-none" />
                        )
                    ) : (
                        <>
                            <p className="mt-3 text-label font-semibold tabular-nums">
                                {t('chang.soTu', { n: d.total })}
                                {d.due > 0 && ` · ${t('tienDo.denHanN', { n: d.due })}`}
                            </p>
                            {d.cards.length === 0 ? (
                                <p className="mt-3 text-ink-2">{t('chang.trong')}</p>
                            ) : (
                                <>
                                    <ul className="mt-3 divide-y divide-line">
                                        {d.cards.map((x) => (
                                            <li key={x.id} className="flex min-h-11 items-baseline justify-between gap-3 py-2">
                                                <LinkThe id={x.id} className="font-semibold text-ink hover:underline">
                                                    <TuDuc the={x} />
                                                </LinkThe>
                                                <span className="min-w-0 truncate text-right text-label text-ink-2">{nghiaChinh(x, settings.langs)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                    {d.total > d.cards.length && <p className="mt-2 text-label text-ink-2">{t('chang.vaKhac', { n: d.total - d.cards.length })}</p>}
                                    <Link
                                        to={`/hoc?the=${ids.join(',')}`}
                                        className="mt-5 flex min-h-13 w-full items-center justify-center rounded-md bg-tim px-5 text-title font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong"
                                    >
                                        {t(muc === 0 ? 'chang.hocCacTu' : 'chang.onCacTu', { n: ids.length })}
                                    </Link>
                                </>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
