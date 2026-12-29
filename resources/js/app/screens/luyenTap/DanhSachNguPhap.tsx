// Danh sách bài ngữ pháp (giao diện L, đợt 27i): mỗi lúc một chương như trang Chủ đề, mở sẵn chương đang học; tìm thì tìm trong mọi cấp.
import { PencilLine, Search, Table2, Tally5, X, type LucideIcon } from 'lucide-react';
import { useDeferredValue, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useSearchParams } from 'react-router';
import { DongMuc } from '../../components/chuDe/DongMuc';
import { luoiDong, XemChuong, XuongXemChuong } from '../../components/chuDe/XemChuong';
import { TaiChuong } from '../../components/TaiChuong';
import { LoiTai } from '../../components/TaiNoiDung';
import { ChonCapXem } from '../../components/thuVien/ChonCapXem';
import { DauThuVien } from '../../components/thuVien/DauThuVien';
import { OTim } from '../../components/thuVien/OTim';
import { KHUNG_THU_VIEN } from '../../components/thuVien/TrangThuVien';
import type { BaiNguPhapTomTat, DanhSachBaiTap, DanhSachNguPhap } from '../../lib/baiTap';
import { cacCapCo, useCapXem, type DangHoc } from '../../lib/capXem';
import { useDuongNay } from '../../lib/duongVe';
import { fold } from '../../lib/luyen';
import { chuTimBai } from '../../lib/nguPhap';
import { chuBaiNguPhap, mucMoSan, mucNguPhap, type MucKyNang } from '../../lib/theoChuong';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

type Tai = { data: DanhSachNguPhap; meta?: { read?: string[]; current?: DangHoc | null } };

export function NguPhap() {
    useTitle(t('khung.nguPhap'));
    const [params] = useSearchParams();
    const { duLieu, loi, taiLai } = useApi<Tai>('/ngu-phap');
    const dangHoc = duLieu?.meta?.current;
    const daDoc = useMemo(() => new Set(duLieu?.meta?.read ?? []), [duLieu]);
    const muc = useMemo(() => (duLieu ? mucNguPhap(duLieu.data, daDoc, { traCuu: t('nguPhap.traCuu'), chuyenDe: t('nguPhap.chuyenDe') }) : []), [duLieu, daDoc]);
    const cacCap = cacCapCo(muc);
    const [capSan, datCap] = useCapXem(cacCap, dangHoc);
    // ?chuong= đã nói luôn cấp của nó (link quay lại từ một bài)
    const hoi = muc.find((m) => m.ma === params.get('chuong'));
    const moiCap = params.get('cap') === 'tat-ca';
    const cap = moiCap ? '' : (hoi?.level ?? capSan);
    const ds = muc.filter((m) => cap === '' || m.level === cap || m.level === null);

    const [mo, setMo] = useState(false);
    const [tim, setTim] = useState('');
    const timTre = useDeferredValue(tim);
    const oTim = useRef<HTMLInputElement>(null);
    const nutTim = useRef<HTMLButtonElement>(null);
    const dongTim = () => {
        flushSync(() => {
            setMo(false);
            setTim('');
        });
        nutTim.current?.focus();
    };

    return (
        <div className={KHUNG_THU_VIEN}>
            <DauThuVien ten={t('khung.nguPhap')}>
                {muc.length > 0 && (
                    <>
                        <OTim nhan={t('nguPhap.timBai')} value={tim} onChange={setTim} className="hidden w-72 min-[56rem]:block" />
                        <button
                            ref={nutTim}
                            type="button"
                            aria-expanded={mo}
                            aria-label={t(mo ? 'nguPhap.dongTim' : 'nguPhap.moTim')}
                            onClick={() => {
                                if (mo) return dongTim();
                                // Mở ô rồi đưa tiêu điểm ngay trong lần chạm, bàn phím điện thoại mới bật lên
                                flushSync(() => setMo(true));
                                oTim.current?.focus();
                            }}
                            className="grid size-11 place-items-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink min-[56rem]:hidden"
                        >
                            {mo ? <X size={22} aria-hidden="true" /> : <Search size={22} aria-hidden="true" />}
                        </button>
                        <ChonCapXem cac={cacCap} cap={cap} onChon={datCap} dangHoc={dangHoc?.level} dem={(c) => t('nguPhap.soBai', { n: duLieu?.data.lessons.filter((b) => b.level === c).length ?? 0 })} an={timTre.trim() !== ''} />
                    </>
                )}
            </DauThuVien>
            {mo && <OTim oRef={oTim} nhan={t('nguPhap.timBai')} value={tim} onChange={setTim} onThoat={dongTim} className="lb-doi mt-2 min-[56rem]:hidden" />}
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} />
                ) : (
                    <XuongXemChuong />
                )
            ) : muc.length === 0 ? (
                <p className="mt-6 text-ink-2">{t('nguPhap.chuaCo')}</p>
            ) : timTre.trim() ? (
                <KetQuaTim ds={duLieu.data.lessons} chu={timTre} daDoc={daDoc} />
            ) : (
                <>
                    <XemChuong
                        key={cap}
                        ds={ds}
                        viTri={hoi ? ds.indexOf(hoi) : mucMoSan(ds, dangHoc?.chapter)}
                        laChuong
                        thamSo={(ma) => ({ ...(moiCap ? { cap: 'tat-ca' } : {}), chuong: ma })}
                        dem={(m) => ({ chu: t('nguPhap.vongBai', { x: so(m.daHoc), n: so(m.tong) }), doc: t('nguPhap.daDocSo', { n: so(m.daHoc), tong: so(m.tong) }) })}
                        cuoi={(k) => !ds[k].ma.endsWith('-tra-cuu') && <TaiChuong key={ds[k].ma} code={ds[k].ma} />}
                    >
                        {(k, tu) => <CacBai muc={ds[k]} nhom={duLieu.data.chapters.find((c) => c.code === ds[k].ma)?.subgroups ?? []} daDoc={daDoc} tu={tu} />}
                    </XemChuong>
                    <TraLai />
                </>
            )}
        </div>
    );
}

const phuDe = (chu: string | null) => chu && <span className="mt-0.5 block text-label leading-snug break-words text-ink-2">{chu}</span>;

/** Bài của một chương; chương có nhóm con thì chia theo nhóm, bài không nhóm hiện sau cùng. Bài đầu chưa đọc có nút học. */
function CacBai({ muc, nhom, daDoc, tu }: { muc: MucKyNang<BaiNguPhapTomTat>; nhom: { code: string; name: string }[]; daDoc: Set<string>; tu: string }) {
    const ma = new Set(nhom.map((g) => g.code));
    const xep = [...nhom.map((g) => ({ ten: g.name, bai: muc.bai.filter((b) => b.subgroup === g.code) })), { ten: null, bai: muc.bai.filter((b) => !b.subgroup || !ma.has(b.subgroup)) }].filter((x) => x.bai.length > 0);
    const thuTu = xep.flatMap((x) => x.bai);
    const tiep = thuTu.find((b) => !b.locked && !daDoc.has(b.slug));
    return (
        <>
            {xep.map((x) => (
                <div key={x.ten ?? '-'} className="not-first:mt-4">
                    {x.ten && <h3 className="mb-1.5 text-label font-bold text-ink-2">{x.ten}</h3>}
                    <ul className={luoiDong(x.bai.length)}>
                        {x.bai.map((b) => {
                            const chu = chuBaiNguPhap(b);
                            const den = `/ngu-phap/${b.slug}`;
                            return (
                                <DongMuc
                                    key={b.slug}
                                    data-bai={b.slug}
                                    chu={chu.chu || thuTu.indexOf(b) + 1}
                                    ten={chu.ten}
                                    langTen={chu.duc ? 'de' : undefined}
                                    doc={[b.locked ? t('goi.khoa') : null, daDoc.has(b.slug) ? t('nguPhap.daDoc') : null].filter(Boolean).join(', ') || undefined}
                                    duoi={phuDe(chu.phu)}
                                    to={den}
                                    state={{ tu }}
                                    kieu={b.locked ? 'khoa' : daDoc.has(b.slug) ? 'xong' : b === tiep ? 'tiep' : 'thuong'}
                                    nut={b === tiep ? { to: den, chu: t('chuDeL.hoc'), nhan: `${t('chuDeL.hoc')}: ${chu.ten}` } : undefined}
                                />
                            );
                        })}
                    </ul>
                </div>
            ))}
        </>
    );
}

/** Kết quả tìm trong mọi cấp: điểm ngữ pháp khớp chữ đang tìm lên làm tên dòng; ô đầu dòng là số chương và chữ của bài ("5A"). */
function KetQuaTim({ ds, chu, daDoc }: { ds: BaiNguPhapTomTat[]; chu: string; daDoc: Set<string> }) {
    const tu = useDuongNay();
    const f = fold(chu.trim());
    const khop = ds.filter((b) => fold(chuTimBai(b)).includes(f));
    const nhom = [...cacCapCo(khop), null].map((cap) => ({ cap, bai: khop.filter((b) => b.level === cap) })).filter((x) => x.bai.length > 0);
    return (
        <section aria-label={t('nguPhap.timBai')} className="mt-4">
            <p role="status" className="text-label font-semibold text-ink-2">
                {khop.length === 0 ? t('nguPhap.khongKhop') : t('nguPhap.timThay', { n: khop.length })}
            </p>
            {nhom.map((x) => (
                <div key={x.cap ?? '-'} className="mt-4">
                    <h2 className="mb-2 font-bold">{x.cap ?? t('nguPhap.chuyenDe')}</h2>
                    <ul className="grid gap-1.5 md:grid-cols-2">
                        {x.bai.map((b, i) => {
                            const c = chuBaiNguPhap(b, (diem) => fold(diem).includes(f));
                            return (
                                <DongMuc
                                    key={b.slug}
                                    data-bai={b.slug}
                                    chu={<span className={c.chuong ? 'text-label' : ''}>{c.chuong ? `${Number(c.chuong.slice(1))}${c.chu}` : i + 1}</span>}
                                    ten={c.ten}
                                    langTen={c.duc ? 'de' : undefined}
                                    doc={[b.locked ? t('goi.khoa') : null, daDoc.has(b.slug) ? t('nguPhap.daDoc') : null].filter(Boolean).join(', ') || undefined}
                                    duoi={phuDe(c.phu)}
                                    to={`/ngu-phap/${b.slug}`}
                                    state={{ tu }}
                                    kieu={b.locked ? 'khoa' : daDoc.has(b.slug) ? 'xong' : 'thuong'}
                                />
                            );
                        })}
                    </ul>
                </div>
            ))}
        </section>
    );
}

/** Ba chỗ tra và luyện thêm; Số nhiều và Bài tập theo chương chỉ có khi có dữ liệu, như ở màn Kỹ năng. */
function TraLai() {
    const { duLieu } = useApi<{ data: DanhSachBaiTap }>('/bai-tap');
    const bo = duLieu?.data.sets ?? [];
    const o: { to: string; Hinh: LucideIcon; ten: string }[] = [
        { to: '/dong-tu', Hinh: Table2, ten: t('nguPhap.bangDongTu') },
        ...(bo.some((s) => s.section === 'plural') ? [{ to: '/so-nhieu', Hinh: Tally5, ten: t('nguPhap.soNhieu') }] : []),
        ...(bo.length > 0 ? [{ to: '/bai-tap/bo', Hinh: PencilLine, ten: t('nguPhap.baiTap') }] : []),
    ];
    return (
        <ul data-o-nhanh className="mt-6 grid gap-2 border-t border-line pt-5 sm:grid-cols-3 min-[56rem]:mt-9">
            {o.map((x) => (
                <li key={x.to}>
                    <Link to={x.to} className="flex min-h-14 items-center gap-3 rounded-md border border-line bg-sheet px-3 leading-tight font-bold transition-colors duration-200 hover:border-line-strong">
                        <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-tim-tint">
                            <x.Hinh size={20} aria-hidden="true" />
                        </span>
                        {x.ten}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
