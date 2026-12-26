// Giao diện L, đợt 27f: nút ba chấm của thẻ từ. Việc ít dùng (thêm vào bộ, tạm ngưng, báo lỗi, sửa thẻ tự viết) nằm trong một phiếu,
// chọn việc nào thì phiếu đổi sang nội dung của việc đó.
import { FolderPlus, Flag, PauseCircle, PencilLine, PlayCircle } from 'lucide-react';
import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import { t } from '../../i18n';
import type { LoaiMuc } from '../../lib/hoTro';
import type { TheChiTiet } from '../../lib/noiDung';
import { rung } from '../../lib/rung';
import { TuDuc } from '../Article';
import { DongPhieu } from '../DongPhieu';
import { SuaTheRieng } from '../FormTheRieng';
import { FormBaoLoi } from '../NutBaoLoi';
import { Phieu, useDongPhieu } from '../Phieu';
import { CacBo } from '../ThemVaoBo';
import { DaGuiBaoLoi } from './PhieuBaoLoi';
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
                        <DongPhieu Hinh={PencilLine} chu={t('boThe.suaThe')} onClick={() => setViec('sua')} />
                    ) : (
                        <DongPhieu Hinh={FolderPlus} chu={t('boThe.themVaoBo')} onClick={() => setViec('bo')} />
                    )}
                    <DongPhieu
                        Hinh={ngung ? PlayCircle : PauseCircle}
                        chu={t(ngung ? 'theTu.hocLaiThe' : 'theTu.tamNgungThe')}
                        phu={ngung ? undefined : t('theTu.tamNgungMoTa')}
                        khoa={dangGui}
                        onClick={() => {
                            rung('chon');
                            void doi().then((xong) => xong && dong());
                        }}
                    />
                    {!the.own && <DongPhieu Hinh={Flag} chu={t('hoTro.baoLoi')} onClick={() => setViec('loi')} />}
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

/** Báo lỗi: chọn lỗi ở từ, ở câu ví dụ nào hay ở lời giải thích AI (trước đợt 27 mỗi câu có một nút Báo lỗi riêng), rồi lý do. */
function BaoLoi({ the, dong }: { the: TheChiTiet; dong: () => void }) {
    const id = useId();
    const cho: { loai: LoaiMuc; ma: number; chu: string; duc?: true }[] = [
        { loai: 'card', ma: the.id, chu: t('theTu.loiCaThe') },
        ...the.examples.flatMap((x) => (x.id !== undefined ? [{ loai: 'card_example' as const, ma: x.id, chu: x.sentence, duc: true as const }] : [])),
        ...(the.ai_explain ? [{ loai: 'card_ai' as const, ma: the.ai_explain.id, chu: t('theTu.loiGiaiThichAi') }] : []),
    ];
    const [chon, setChon] = useState(0);
    const [daGui, setDaGui] = useState(false);
    if (daGui) return <DaGuiBaoLoi />;
    return (
        <>
            {cho.length > 1 && (
                <fieldset className="mb-4">
                    <legend className="text-label font-semibold">{t('theTu.loiODau')}</legend>
                    <div className="mt-2 space-y-1.5">
                        {cho.map((x, i) => (
                            <label
                                key={`${x.loai}-${x.ma}`}
                                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md border border-line px-3 py-1.5 has-checked:border-ink has-checked:bg-tim-tint has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus"
                            >
                                <input type="radio" name={`${id}-dau`} checked={chon === i} onChange={() => setChon(i)} className="size-5 shrink-0 accent-tim" />
                                <span lang={x.duc ? 'de' : undefined} className="min-w-0 break-words">
                                    {x.chu}
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
            )}
            <FormBaoLoi tuDau={cho.length === 1} loai={cho[chon].loai} ma={cho[chon].ma} onXong={() => setDaGui(true)} onHuy={dong} />
        </>
    );
}
