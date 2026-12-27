import { ArrowRight, Mic } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { DauKetQua, DauLon, NutLon, TenBai, XuongDauLon } from '../../components/thuVien/DauLon';
import { Song } from '../../components/thuVien/Song';
import { TrangThuVien, type KieuRieng } from '../../components/thuVien/TrangThuVien';
import { bia } from '../../lib/bia';
import type { DangHoc } from '../../lib/capXem';
import { useDuongNay } from '../../lib/duongVe';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { chuThoiLuong, type DeNoiTomTat } from '../../lib/noi';
import { so, t } from '../../i18n';

/** "Tối đa 30 giây" của đề ngắn; đề nói dài (Đức–Anh đợt 6): "3–4 phút". */
function giayDe(d: Pick<DeNoiTomTat, 'max_seconds' | 'seconds'>): string {
    return d.seconds ? chuThoiLuong(d.seconds[0], d.seconds[1]) : t('baiNoi.soGiay', { n: d.max_seconds });
}

const LUOI = 'gap-3 md:grid-cols-2 md:gap-4 min-[56rem]:grid-cols-3 min-[56rem]:gap-5';
/** Lời nói: góc dưới bên trái nhọn, nơi giọng phát ra. */
const BONG = 'rounded-lg rounded-bl-[3px]';

/** Kiểu riêng của trang Nói (27/12): mỗi đề là một lời nói có dải sóng; gợi ý hiện ngay dưới chủ đề để biết sẽ nói gì. */
function loiNoi(cua: Map<number | string, DeNoiTomTat>): KieuRieng {
    // Đề luyện thi dùng chung một dàn ý: dàn ý lặp lại ở nhiều đề thì không nói thêm gì về đề, bỏ khỏi thẻ
    const lap = new Map<string, number>();
    for (const d of cua.values()) lap.set(String(d.points), (lap.get(String(d.points)) ?? 0) + 1);
    return {
        luoi: LUOI,
        khoiDau: ({ ds, i, hetBai, tu }) => {
            const d = i >= 0 ? cua.get(ds[i].id) : undefined;
            return (
                <DauLon anh={bia('lt-noi')}>
                    <div className={`border border-line bg-sheet p-4 shadow-raised md:p-7 ${BONG}`}>
                        {d ? (
                            <>
                                <h2 lang="de" className="font-display text-headline leading-tight font-bold break-words hyphens-auto">
                                    {d.title}
                                </h2>
                                <span className="mt-2.5 flex items-center gap-3">
                                    <Song hat={d.id} n={42} xong={1} className="h-8 min-w-0 flex-1" />
                                    <span className="shrink-0 text-label font-bold text-ink-2 tabular-nums">{giayDe(d)}</span>
                                </span>
                                {d.points && d.points.length > 0 && (
                                    <ul lang="de" data-goi-y className="mt-3.5 flex flex-wrap gap-1.5">
                                        {d.points.map((x) => (
                                            <li key={x} className="rounded-sm bg-tim-tint px-2.5 py-1 text-label font-semibold">
                                                {x}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                                <NutLon to={ds[i].to} chu={t('thuVien.noiBai')} nhan={`${t('thuVien.noiBai')}: ${d.title}`} tu={tu} Hinh={Mic} />
                            </>
                        ) : (
                            hetBai
                        )}
                    </div>
                </DauLon>
            );
        },
        ve: (b, { doc, tu }) => {
            const y = cua.get(b.id)?.points ?? [];
            return (
                <Link
                    to={b.to}
                    state={{ tu }}
                    title={b.phu || undefined}
                    className={`flex h-full flex-col border border-line bg-sheet p-4 shadow-sheet transition-[translate,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-line-strong motion-reduce:transition-none ${BONG} ${b.khoa ? 'text-ink-2' : ''}`}
                >
                    <TenBai b={b} doc={doc} className="font-display text-title" />
                    {y.length > 0 && lap.get(String(y)) === 1 && (
                        <span aria-hidden="true" data-goi-y className="mt-1 block truncate text-label text-ink-2">
                            {y.join(', ')}
                        </span>
                    )}
                    <span className="mt-auto flex h-10 items-end gap-3 pt-3">
                        <Song hat={Number(b.id)} n={44} xong={b.xong ? 1 : 0} className="h-6 min-w-0 flex-1" />
                        <DauKetQua b={b} />
                    </span>
                </Link>
            );
        },
    };
}

/** Lối vào một cách luyện nói khác: nền tối để không lẫn với đề nói. */
function LoiVao({ to, ten, tu, children }: { to: string; ten: string; tu: string; children: ReactNode }) {
    return (
        <Link
            to={to}
            state={{ tu }}
            className="flex min-h-24 flex-col justify-between gap-3 rounded-md bg-box p-3.5 text-on-box transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-raised motion-reduce:transition-none md:flex-row md:items-center md:px-5"
        >
            <span aria-hidden="true" className="block w-24 shrink-0 md:order-2 md:w-32">
                {children}
            </span>
            <span className="flex items-center justify-between gap-2 font-display text-title leading-tight font-bold md:justify-start">
                {ten}
                <ArrowRight size={20} aria-hidden="true" className="shrink-0 text-nhan max-[22rem]:hidden" />
            </span>
        </Link>
    );
}

/** Hình của Đọc theo: các dòng chữ, dòng đang đọc sáng lên. */
const HinhDocTheo = () => (
    <span className="grid gap-1.5">
        <i className="h-2 w-4/5 rounded-sm bg-on-box/25" />
        <i className="h-2 w-full rounded-sm bg-nhan" />
        <i className="h-2 w-3/5 rounded-sm bg-on-box/25" />
    </span>
);

/** Hình của Bộ đề nói: hai người đối đáp. */
const HinhDoiDap = () => (
    <span className="grid gap-1.5">
        <i className="h-3.5 w-3/5 rounded-[7px] rounded-bl-[1px] bg-on-box/25" />
        <i className="h-3.5 w-3/5 justify-self-end rounded-[7px] rounded-br-[1px] bg-nhan" />
    </span>
);

/** Bài nói (G5 tuần 7, giao diện đợt 27i): đề của trình độ đang học, đề nên nói tiếp ở đầu; hai lối vào Đọc theo và Bộ đề nói. */
export function DanhSachNoi() {
    useTitle(t('baiNoi.tieuDe'));
    const tai = useApi<{ data: DeNoiTomTat[]; extra?: { sentences: boolean; sets: boolean }; meta?: { current?: DangHoc | null } }>('/noi');
    const co = tai.duLieu?.extra;
    const tu = useDuongNay();
    const theoMa = new Map<number | string, DeNoiTomTat>((tai.duLieu?.data ?? []).map((d) => [d.id, d]));
    const loiVao: { to: string; hinh: ReactNode; ten: string }[] = [
        ...(co?.sentences ? [{ to: '/noi/doc-theo', hinh: <HinhDocTheo />, ten: t('docTheo.tieuDe') }] : []),
        ...(co?.sets ? [{ to: '/noi/bo-de', hinh: <HinhDoiDap />, ten: t('boDeNoi.tieuDe') }] : []),
    ];

    return (
        <TrangThuVien
            rieng={loiNoi(theoMa)}
            xuong={<XuongDauLon luoi={LUOI} cao="h-28" n={6} />}
            ten={t('baiNoi.tieuDe')}
            anh="lt-noi"
            tai={tai}
            ds={(tai.duLieu?.data ?? []).map((d) => ({
                id: d.id,
                ten: d.title,
                to: `/noi/${d.id}`,
                level: d.level,
                khoa: d.locked === true,
                xong: d.last !== null,
                tiLe: d.last ? d.last.overall / 100 : null,
                ketQua: d.last ? t('thuVien.diem', { x: so(d.last.overall), n: so(100) }) : null,
                docKetQua: d.last ? t('baiNoi.daNoi', { n: d.attempts, x: so(d.last.overall) }) : null,
                phu: [d.level, giayDe(d)].filter(Boolean).join(' · '),
            }))}
            nut={t('thuVien.noiBai')}
            trong={t('baiNoi.trong')}
            canMang={t('baiNoi.canMang')}
            them={
                loiVao.length > 0 && (
                    <div className={`mt-4 grid gap-3 md:gap-4 min-[56rem]:mt-5 min-[56rem]:gap-5 ${loiVao.length > 1 ? 'grid-cols-2' : ''}`}>
                        {loiVao.map((x) => (
                            <LoiVao key={x.to} to={x.to} ten={x.ten} tu={tu}>
                                {x.hinh}
                            </LoiVao>
                        ))}
                    </div>
                )
            }
        />
    );
}
