import { Mic, UsersRound, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { TrangThuVien } from '../../components/thuVien/TrangThuVien';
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

/** Bài nói (G5 tuần 7, giao diện đợt 27i): đề của trình độ đang học, đề nên nói tiếp ở đầu; hai lối vào Đọc theo và Bộ đề nói. */
export function DanhSachNoi() {
    useTitle(t('baiNoi.tieuDe'));
    const tai = useApi<{ data: DeNoiTomTat[]; extra?: { sentences: boolean; sets: boolean }; meta?: { current?: DangHoc | null } }>('/noi');
    const co = tai.duLieu?.extra;
    const tu = useDuongNay();
    const loiVao: { to: string; Hinh: LucideIcon; ten: string }[] = [
        ...(co?.sentences ? [{ to: '/noi/doc-theo', Hinh: Mic, ten: t('docTheo.tieuDe') }] : []),
        ...(co?.sets ? [{ to: '/noi/bo-de', Hinh: UsersRound, ten: t('boDeNoi.tieuDe') }] : []),
    ];

    return (
        <TrangThuVien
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
                ketQua: d.last ? t('thuVien.diem', { x: so(d.last.overall), n: so(100) }) : null,
                docKetQua: d.last ? t('baiNoi.daNoi', { n: d.attempts, x: so(d.last.overall) }) : null,
                phu: [d.level, giayDe(d)].filter(Boolean).join(' · '),
            }))}
            nut={t('thuVien.noiBai')}
            trong={t('baiNoi.trong')}
            canMang={t('baiNoi.canMang')}
            them={
                loiVao.length > 0 && (
                    <div className={`grid gap-2.5 ${loiVao.length > 1 ? 'grid-cols-2' : ''}`}>
                        {loiVao.map((x) => (
                            <Link key={x.to} to={x.to} state={{ tu }} className="flex min-h-14 items-center gap-2.5 rounded-md border border-line bg-sheet px-3 leading-tight font-bold transition-colors duration-200 hover:border-line-strong">
                                <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-tim-tint">
                                    <x.Hinh size={20} aria-hidden="true" />
                                </span>
                                {x.ten}
                            </Link>
                        ))}
                    </div>
                )
            }
        />
    );
}
