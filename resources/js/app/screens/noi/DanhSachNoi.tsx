import { ArrowRight, Mic } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { DauLon, NutLon, XuongDauLon } from '../../components/thuVien/DauLon';
import { CacY, DongBai, LUOI_DONG } from '../../components/thuVien/DongBai';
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

/** Kiểu riêng của trang Nói: khối đầu là đề nên nói lúc này với các gợi ý, dưới là các đề, mỗi đề một dòng (28/12: bỏ dải sóng). */
function dongNoi(cua: Map<number | string, DeNoiTomTat>): KieuRieng {
    // Đề luyện thi dùng chung một dàn ý: dàn ý lặp lại ở nhiều đề thì không nói thêm gì về đề, bỏ khỏi dòng
    const lap = new Map<string, number>();
    for (const d of cua.values()) lap.set(String(d.points), (lap.get(String(d.points)) ?? 0) + 1);
    return {
        luoi: LUOI_DONG,
        khoiDau: ({ ds, i, hetBai, tu }) => {
            const d = i >= 0 ? cua.get(ds[i].id) : undefined;
            return (
                <DauLon anh={bia('lt-noi')}>
                    <div className="rounded-lg border border-line bg-sheet p-4 shadow-raised md:p-6">
                        {d ? (
                            <>
                                <h2 lang="de" className="font-display text-headline leading-tight font-bold break-words hyphens-auto">
                                    {d.title}
                                </h2>
                                <span className="mt-1 block text-label font-semibold text-ink-2 tabular-nums">{giayDe(d)}</span>
                                <CacY ds={d.points ?? []} className="mt-3" />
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
            const d = cua.get(b.id)!;
            const y = d.points ?? [];
            return <DongBai b={b} doc={doc} tu={tu} y={lap.get(String(y)) === 1 ? y.join(', ') : ''} dai={giayDe(d)} />;
        },
    };
}

/** Lối vào một cách luyện nói khác: nền tối để không lẫn với đề nói. */
function LoiVao({ to, ten, tu, children }: { to: string; ten: string; tu: string; children: ReactNode }) {
    return (
        <Link
            to={to}
            state={{ tu }}
            className="flex min-h-20 flex-col justify-between gap-3 rounded-md bg-box p-3.5 text-on-box transition-[translate,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:shadow-raised motion-reduce:transition-none md:flex-row md:items-center md:px-5"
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
            rieng={dongNoi(theoMa)}
            xuong={<XuongDauLon luoi={`gap-y-1.5 ${LUOI_DONG}`} cao="h-16" />}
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
