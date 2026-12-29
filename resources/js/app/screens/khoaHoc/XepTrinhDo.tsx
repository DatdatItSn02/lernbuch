// Lộ trình học đợt 4 (docs/viec-lo-trinh-hoc-dot-4.md mục 3.2): bài kiểm tra xếp trình độ. Câu trắc nghiệm của bài tự kiểm đi từ
// cấp thấp nhất lên; mỗi cấp một vòng, dừng ở cấp chưa vững và gợi ý cấp bắt đầu. Chấm ở máy, không gửi kết quả, chỉ lưu trình độ.
import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { api, LoiApi } from '../../lib/api';
import { chamCau, chuLuaChon, tachDe, type CauBaiTap } from '../../lib/baiTap';
import { datTrinhDo, type CauXepTrinhDo } from '../../lib/khoaHoc';
import { TEN_CAP } from '../../lib/noiDung';
import { useTitle } from '../../lib/useTitle';
import { capGoiY, capKe, trangThaiVong, type Vong } from '../../lib/xepTrinhDo';
import { useTaiKhoan } from '../../state/taiKhoan';
import { so, t, type Khoa } from '../../i18n';
import { LOP_NUT_CHINH, LOP_NUT_PHU, NutLink } from '../luyenTap/chung';
import { ThanhDoan } from '../../components/ThanhDoan';

const KHUNG = 'mx-auto w-full max-w-xl px-5 lg:max-w-4xl';
const LINK = 'inline-flex min-h-11 items-center font-semibold underline underline-offset-2';

type DangLam = { level: number; cau: CauBaiTap[]; need: number; vt: number; dung: number; sai: number };

export function XepTrinhDo() {
    useTitle(t('xepTrinhDo.tieuDe'));
    const navigate = useNavigate();
    const { toi } = useTaiKhoan();
    const khach = toi?.guest === true;
    const [buoc, datBuoc] = useState<'mo-dau' | 'dang-tai' | 'cau' | 'ket-qua' | 'chua-co'>('mo-dau');
    const [loi, datLoi] = useState<{ loi: LoiApi; cap: number } | null>(null);
    const [levels, datLevels] = useState<number[]>([]);
    const [locked, datLocked] = useState<number[]>([]);
    const [vong, datVong] = useState<Vong[]>([]);
    const [dang, datDang] = useState<DangLam | null>(null);
    const [chon, datChon] = useState<string | null>(null);
    const [dangGui, datDangGui] = useState(false);
    const [loiLuu, datLoiLuu] = useState(false);
    const de = useRef<HTMLLegendElement>(null);
    const h1 = useRef<HTMLHeadingElement>(null);
    const uid = useId();

    // Sang câu kế thì focus vào đề; sang kết quả thì focus vào tiêu đề
    useEffect(() => {
        if (buoc === 'cau') de.current?.focus();
        if (buoc === 'ket-qua') h1.current?.focus();
    }, [buoc, dang?.vt, dang?.level]);

    const ketThuc = (ds: Vong[]) => {
        datVong(ds);
        datDang(null);
        datBuoc('ket-qua');
    };

    const tai = async (cap: number, ds: Vong[]) => {
        datBuoc('dang-tai');
        datLoi(null);
        try {
            const r = await api.lay<CauXepTrinhDo>(`/khoa-hoc/xep-trinh-do?cap=${cap}`);
            datLevels(r.meta.levels);
            datLocked(r.meta.locked);
            if (r.data.questions.length === 0) {
                // Cấp đầu không có câu: không kiểm tra được; cấp sau không có câu: gợi ý chính cấp đó
                if (ds.length === 0) datBuoc('chua-co');
                else ketThuc([...ds, { level: cap, dung: 0, daLam: 0, tong: 0, need: 0, dat: false }]);
                return;
            }
            datVong(ds);
            datDang({ level: cap, cau: r.data.questions, need: r.meta.need, vt: 0, dung: 0, sai: 0 });
            datChon(null);
            datBuoc('cau');
        } catch (e) {
            const le = e instanceof LoiApi ? e : new LoiApi(0, 'mat_mang');
            if (ds.length === 0 && (le.trangThai === 422 || le.trangThai === 404)) {
                datBuoc('chua-co');
                return;
            }
            datLoi({ loi: le, cap });
        }
    };

    const batDau = () => {
        datVong([]);
        void tai(levels.length > 0 ? Math.min(...levels) : 1, []);
    };

    const traLoi = (traLoiChu: string | null) => {
        if (!dang) return;
        const c = dang.cau[dang.vt];
        const dung = traLoiChu !== null && chamCau(c, traLoiChu) === 2;
        const moi = { ...dang, vt: dang.vt + 1, dung: dang.dung + (dung ? 1 : 0), sai: dang.sai + (dung ? 0 : 1) };
        const tt = trangThaiVong(moi.dung, moi.sai, moi.cau.length, moi.need);
        datChon(null);
        if (tt === 'tiep') {
            datDang(moi);
            return;
        }
        const ds = [...vong, { level: moi.level, dung: moi.dung, daLam: moi.dung + moi.sai, tong: moi.cau.length, need: moi.need, dat: tt === 'dat' }];
        const ke = tt === 'dat' ? capKe(moi.level, levels) : null;
        if (ke === null) ketThuc(ds);
        else void tai(ke, ds);
    };

    const goiY = capGoiY(vong);
    const tenCap = (l: number) => TEN_CAP[l] ?? String(l);

    const luu = async () => {
        if (goiY === null) return;
        datDangGui(true);
        datLoiLuu(false);
        try {
            await datTrinhDo(goiY);
            navigate('/khoa-hoc');
        } catch {
            datLoiLuu(true);
            datDangGui(false);
        }
    };

    const thanh =
        dang && levels.length > 0 ? (
            <ThanhDoan
                xong={levels.map((l) => vong.some((v) => v.level === l && v.dat))}
                dang={levels.indexOf(dang.level)}
                nhan={t('xepTrinhDo.thanh', { cap: tenCap(dang.level) })}
                cao="h-2"
            />
        ) : null;

    const c = dang && buoc === 'cau' ? dang.cau[dang.vt] : null;

    return (
        <div className="flex min-h-dvh flex-col bg-paper">
            <header className={`${KHUNG} pt-3`}>
                <div className="flex items-center gap-3">
                    <Link
                        to="/khoa-hoc"
                        aria-label={t('xepTrinhDo.thoat')}
                        className="-ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink"
                    >
                        <X size={22} aria-hidden="true" />
                    </Link>
                    <div className="min-w-0 flex-1">{buoc === 'cau' && thanh}</div>
                </div>
                {c && dang && <p className="mt-1 text-label text-ink-2">{t('xepTrinhDo.viTri', { cap: tenCap(dang.level), i: so(dang.vt + 1), n: so(dang.cau.length) })}</p>}
            </header>

            <main className={`${KHUNG} flex-1 pt-3 pb-8 lg:flex lg:flex-col lg:justify-center lg:text-[1.125rem]`}>
                {buoc === 'mo-dau' && (
                    <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
                        <div aria-hidden="true" className="mb-5 h-40 rounded-lg bg-sunken bg-cover bg-center lg:mb-0 lg:h-[min(28rem,56dvh)]" style={{ backgroundImage: 'url(/img/chang/2-1600.jpg)' }} />
                        <div>
                        <h1 className="text-headline font-bold">{t('xepTrinhDo.tieuDe')}</h1>
                        <p className="mt-2">{t('xepTrinhDo.moTa')}</p>
                        <ul className="mt-3 list-disc space-y-1 pl-5 text-ink-2">
                            <li>{t('xepTrinhDo.luuY1')}</li>
                            <li>{t('xepTrinhDo.luuY2')}</li>
                            <li>{t('xepTrinhDo.luuY3')}</li>
                        </ul>
                        <div className="mt-6 flex flex-wrap items-center gap-3">
                            <button type="button" onClick={batDau} className={LOP_NUT_CHINH}>
                                {t('xepTrinhDo.batDau')}
                            </button>
                            <Link to="/khoa-hoc" className={LINK}>
                                {t('xepTrinhDo.tuChon')}
                            </Link>
                        </div>
                        </div>
                    </div>
                )}

                {buoc === 'dang-tai' && (loi ? <LoiTai loi={loi.loi} taiLai={() => void tai(loi.cap, vong)} /> : <DangTai />)}

                {buoc === 'chua-co' && (
                    <>
                        <h1 className="text-headline font-bold">{t('xepTrinhDo.tieuDe')}</h1>
                        <p className="mt-2">{t('xepTrinhDo.chuaCo')}</p>
                        <Link to="/khoa-hoc" className={`${LINK} mt-2`}>
                            {t('xepTrinhDo.tuChon')}
                        </Link>
                    </>
                )}

                {c && (
                    <form
                        id={`${uid}-cau`}
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (chon !== null) traLoi(chon);
                        }}
                    >
                        {c.instr && (
                            <p lang="de" className="mb-1 text-label text-ink-2">
                                {c.instr}
                            </p>
                        )}
                        <fieldset>
                            <legend ref={de} tabIndex={-1} lang="de" className="text-title font-bold break-words outline-none lg:text-[2.125rem] lg:leading-tight">
                                {tachDe(c.prompt).map((m, i) =>
                                    m.kieu === 'dam' ? (
                                        <strong key={i}>{m.chu}</strong>
                                    ) : m.kieu === 'trong' ? (
                                        <span key={i}>
                                            <span aria-hidden="true">____</span>
                                            <span className="sr-only">{t('xepTrinhDo.choTrong')}</span>
                                        </span>
                                    ) : (
                                        <span key={i}>{m.chu}</span>
                                    ),
                                )}
                            </legend>
                            <div className="mt-4 grid gap-2 lg:mt-8 lg:grid-cols-2 lg:gap-3">
                                {(c.options ?? []).map((o) => (
                                    <label
                                        key={o}
                                        className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md border-[1.5px] bg-sheet px-4 py-3 font-semibold transition-colors duration-200 lg:min-h-16 ${chon === o ? 'border-ink bg-tim-tint' : 'border-line hover:border-line-strong'}`}
                                    >
                                        <input
                                            type="radio"
                                            name={`${uid}-lc`}
                                            value={o}
                                            checked={chon === o}
                                            onChange={() => datChon(o)}
                                            className="size-5 shrink-0"
                                        />
                                        <span lang={c.options_text ? undefined : 'de'} className="min-w-0 break-words">
                                            {chuLuaChon(c, o)}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                    </form>
                )}

                {buoc === 'ket-qua' && goiY !== null && (
                    <>
                        <h1 ref={h1} tabIndex={-1} className="text-headline font-bold outline-none">
                            {t('xepTrinhDo.ketQua', { cap: tenCap(goiY) })}
                        </h1>
                        <p className="mt-1 font-semibold">{t(`khoaHoc.capTen.${goiY}` as Khoa)}</p>
                        <p className="text-ink-2">{t(`khoaHoc.capMoTa.${goiY}` as Khoa)}</p>
                        {locked.includes(goiY) && (
                            <p className="mt-2 inline-flex items-center gap-1 font-semibold">
                                <DauKhoa />
                                {t('khoaHoc.capCanGoi')}
                            </p>
                        )}
                        {vong.every((v) => v.dat) && <p className="mt-2">{t('xepTrinhDo.vungHet')}</p>}
                        <ul className="mt-4 space-y-1">
                            {vong.map((v) => (
                                <li key={v.level}>
                                    {v.tong === 0
                                        ? t('xepTrinhDo.dongTrong', { cap: tenCap(v.level) })
                                        : t('xepTrinhDo.dongVong', {
                                              cap: tenCap(v.level),
                                              x: so(v.dung),
                                              n: so(v.daLam),
                                              nhan: v.dat ? t('xepTrinhDo.vung') : t('xepTrinhDo.chuaVung'),
                                          })}
                                </li>
                            ))}
                        </ul>
                        {loiLuu && (
                            <p role="alert" className="mt-3 font-semibold">
                                {t('khoaHoc.khongLuuDuoc')}
                            </p>
                        )}
                        <div className="mt-6 flex flex-col gap-2">
                            {khach ? (
                                <NutLink chinh to={`/khoa-hoc?cap=${tenCap(goiY)}`}>
                                    {t('xepTrinhDo.batDauO', { cap: tenCap(goiY) })}
                                </NutLink>
                            ) : (
                                <button type="button" disabled={dangGui} onClick={() => void luu()} className={LOP_NUT_CHINH}>
                                    {t('xepTrinhDo.batDauO', { cap: tenCap(goiY) })}
                                </button>
                            )}
                            <NutLink to="/khoa-hoc">{t('xepTrinhDo.tuChon')}</NutLink>
                            <button
                                type="button"
                                onClick={() => {
                                    datVong([]);
                                    datBuoc('mo-dau');
                                }}
                                className={LOP_NUT_PHU}
                            >
                                {t('xepTrinhDo.lamLai')}
                            </button>
                        </div>
                    </>
                )}
            </main>

            {c && (
                <footer className="sticky bottom-0 border-t border-line bg-sheet pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
                    <div className={`${KHUNG} flex items-center gap-2`}>
                        <button type="button" onClick={() => traLoi(null)} className={`${LOP_NUT_PHU} shrink-0`}>
                            {t('xepTrinhDo.chuaBiet')}
                        </button>
                        <button type="submit" form={`${uid}-cau`} disabled={chon === null} className={`${LOP_NUT_CHINH} min-w-0 flex-1`}>
                            {t('xepTrinhDo.tiep')}
                        </button>
                    </div>
                </footer>
            )}
        </div>
    );
}
