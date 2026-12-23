// Giao diện L, đợt 27f: nút ba chấm của thẻ từ. Việc ít dùng (thêm vào bộ, tạm ngưng, báo lỗi, sửa thẻ tự viết) nằm trong một phiếu,
// chọn việc nào thì phiếu đổi sang nội dung của việc đó.
import { CircleCheck, FolderPlus, Flag, PauseCircle, PencilLine, PlayCircle, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { t } from '../../i18n';
import type { LoaiMuc } from '../../lib/hoTro';
import type { TheChiTiet } from '../../lib/noiDung';
import { rung } from '../../lib/rung';
import { TuDuc } from '../Article';
import { SuaTheRieng } from '../FormTheRieng';
import { FormBaoLoi } from '../NutBaoLoi';
import { Phieu, useDongPhieu } from '../Phieu';
import { CacBo } from '../ThemVaoBo';
import type { useTamNgung } from './tamNgung';

type Viec = 'chon' | 'bo' | 'loi' | 'sua';
type Props = { the: TheChiTiet; tamNgung: ReturnType<typeof useTamNgung>; onDong: () => void; onSua: () => void; nut: RefObject<HTMLElement | null> };

export function PhieuCuaThe({ the, tamNgung, onDong, onSua, nut }: Props) {
    const [viec, setViec] = useState<Viec>('chon');
    const tieuDe = { chon: <TuDuc the={the} />, bo: t('boThe.themVaoBo'), loi: t('hoTro.baoLoi'), sua: t('boThe.suaThe') }[viec];
    return (
        <Phieu tieuDe={tieuDe} langTieuDe={viec === 'chon' ? 'de' : undefined} onDong={onDong} nut={nut}>
            <NoiDung key={viec} viec={viec} setViec={setViec} the={the} tamNgung={tamNgung} onSua={onSua} />
        </Phieu>
    );
}

function NoiDung({ viec, setViec, the, tamNgung, onSua }: Omit<Props, 'onDong' | 'nut'> & { viec: Viec; setViec: (v: Viec) => void }) {
    const dong = useDongPhieu();
    const khung = useRef<HTMLDivElement>(null);
    // Đổi việc thì nút vừa bấm biến mất: đưa tiêu điểm vào nội dung mới (form báo lỗi không có phần chọn câu thì tự đưa vào lý do đầu tiên)
    useEffect(() => {
        if (viec !== 'chon' && !khung.current?.contains(document.activeElement)) khung.current?.focus({ preventScroll: true });
    }, [viec]);

    if (viec === 'chon') {
        const { ngung, doi, loi, dangGui } = tamNgung;
        return (
            <>
                <ul className="-mx-2">
                    {the.own ? (
                        <Dong Hinh={PencilLine} chu={t('boThe.suaThe')} onClick={() => setViec('sua')} />
                    ) : (
                        <Dong Hinh={FolderPlus} chu={t('boThe.themVaoBo')} onClick={() => setViec('bo')} />
                    )}
                    <Dong
                        Hinh={ngung ? PlayCircle : PauseCircle}
                        chu={t(ngung ? 'theTu.hocLaiThe' : 'theTu.tamNgungThe')}
                        phu={ngung ? undefined : t('theTu.tamNgungMoTa')}
                        khoa={dangGui}
                        onClick={() => {
                            rung('chon');
                            void doi().then((xong) => xong && dong());
                        }}
                    />
                    {!the.own && <Dong Hinh={Flag} chu={t('hoTro.baoLoi')} onClick={() => setViec('loi')} />}
                </ul>
                {loi && (
                    <p role="alert" className="mt-2 text-label text-danger-ink">
                        {t('theTu.luuLoi')}
                    </p>
                )}
            </>
        );
    }
    return (
        <div ref={khung} tabIndex={-1} className="lb-doi outline-none">
            {viec === 'bo' && <CacBo theId={the.id} />}
            {viec === 'loi' && <BaoLoi the={the} dong={dong} />}
            {viec === 'sua' && (
                <SuaTheRieng
                    theId={the.id}
                    huy={dong}
                    xong={() => {
                        onSua();
                        dong();
                    }}
                />
            )}
        </div>
    );
}

function Dong({ Hinh, chu, phu, khoa = false, onClick }: { Hinh: LucideIcon; chu: string; phu?: string; khoa?: boolean; onClick: () => void }) {
    return (
        <li>
            <button type="button" disabled={khoa} onClick={onClick} className="lb-hang flex min-h-14 w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors duration-200 hover:bg-sunken disabled:opacity-60">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-md bg-sunken">
                    <Hinh size={20} />
                </span>
                <span className="min-w-0">
                    <span className="block leading-tight font-bold">{chu}</span>
                    {phu && <span className="mt-0.5 block text-label text-ink-2">{phu}</span>}
                </span>
            </button>
        </li>
    );
}

/** Báo lỗi: chọn lỗi ở từ hay ở câu ví dụ nào (trước đợt 27 mỗi câu có một nút Báo lỗi riêng), rồi lý do. */
function BaoLoi({ the, dong }: { the: TheChiTiet; dong: () => void }) {
    const id = useId();
    const cau = the.examples.filter((x): x is typeof x & { id: number } => x.id !== undefined);
    const [cauLoi, setCauLoi] = useState<number | null>(null);
    const [daGui, setDaGui] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (daGui) nut.current?.focus();
    }, [daGui]);
    if (daGui) {
        return (
            <div className="py-2">
                <p role="status" className="flex items-center gap-2 font-semibold">
                    <CircleCheck size={20} aria-hidden="true" className="shrink-0 text-success-ink" />
                    {t('hoTro.daGui')}
                </p>
                <button ref={nut} type="button" onClick={dong} className="mt-4 inline-flex min-h-11 items-center rounded-md border border-line-strong px-4 font-semibold hover:bg-sunken">
                    {t('chung.dong')}
                </button>
            </div>
        );
    }
    const muc: { loai: LoaiMuc; ma: number } = cauLoi === null ? { loai: 'card', ma: the.id } : { loai: 'card_example', ma: cauLoi };
    return (
        <>
            {cau.length > 0 && (
                <fieldset className="mb-4">
                    <legend className="text-label font-semibold">{t('theTu.loiODau')}</legend>
                    <div className="mt-2 space-y-1.5">
                        {[{ id: null, chu: t('theTu.loiCaThe') }, ...cau.map((x) => ({ id: x.id, chu: x.sentence }))].map((x) => (
                            <label
                                key={x.id ?? 0}
                                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-line px-3 py-1.5 has-checked:border-ink has-checked:bg-tim-tint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
                            >
                                <input type="radio" name={`${id}-dau`} checked={cauLoi === x.id} onChange={() => setCauLoi(x.id)} className="size-5 shrink-0 accent-tim" />
                                <span lang={x.id === null ? undefined : 'de'} className="min-w-0 break-words">
                                    {x.chu}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
            )}
            <FormBaoLoi tuDau={cau.length === 0} loai={muc.loai} ma={muc.ma} onXong={() => setDaGui(true)} onHuy={dong} />
        </>
    );
}
