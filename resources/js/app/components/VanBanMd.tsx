import { BangMd, DayChu } from './nguPhap/BangMd';
import { ChuMd } from './nguPhap/ChuMau';
import { CacViDu } from './nguPhap/DongViDu';
import { HopGhiChu } from './nguPhap/HopGhiChu';
import { capCuaBang, LuoiAm, LuoiCap } from './nguPhap/LuoiNghe';
import { OSo, TieuDeSo } from './nguPhap/TieuDeSo';
import { ThuatNguMd } from './nguPhap/ThuatNguMd';
import { soanMd, tiengCua, tiengDich, type KhoiVe } from '../lib/soanMd';

export { ChuMd };

type Kieu = { nguPhap: boolean; cap: 2 | 3; am?: boolean };

function Khoi({ k, nguPhap, cap, am = false }: Kieu & { k: KhoiVe }) {
    const but = nguPhap ? 'cau' : undefined;
    switch (k.kieu) {
        case 'diem':
            return (
                <TieuDeSo so={k.so} cap={cap} lang={tiengCua(k.ten)} className="mt-8 first:mt-0">
                    <ChuMd chu={k.ten} />
                </TieuDeSo>
            );
        case 'doan':
            return (
                <p className="mt-3 break-words first:mt-0">
                    {k.dong.map((d, i) => (
                        <span key={i} lang={nguPhap ? tiengCua(d) : undefined} className="block not-first:mt-1.5">
                            <ChuMd chu={d} but={but} />
                        </span>
                    ))}
                </p>
            );
        case 'vi-du':
            return <CacViDu cau={k.cau} />;
        case 'ds': {
            const Ds = k.so ? 'ol' : 'ul';
            return (
                <Ds className={`mt-3.5 first:mt-0 ${k.so ? 'space-y-2.5' : 'space-y-2'}`}>
                    {k.muc.map((m, i) => (
                        <li key={i} lang={nguPhap ? tiengCua(m.chu) : undefined} className={k.so ? 'flex gap-2.5' : 'relative pl-4.5 before:absolute before:top-[0.62em] before:left-0.5 before:size-[7px] before:rounded-[2px] before:bg-nhan-strong'}>
                            {k.so && <OSo so={i + 1} className="mt-px size-6 rounded-[7px] bg-nhan text-label text-on-nhan" />}
                            <div className="min-w-0 flex-1 break-words">
                                {m.cau ? <CacViDu cau={m.cau} /> : m.phu ? <strong className="font-semibold"><ChuMd chu={m.chu} /></strong> : <ChuMd chu={m.chu} but={but} />}
                                {m.phu && (
                                    <span lang={tiengDich(m.phu)} className="block text-label text-ink-2">
                                        {m.phu}
                                    </span>
                                )}
                            </div>
                        </li>
                    ))}
                </Ds>
            );
        }
        case 'bang': {
            if (am && k.bang.dau?.length === 3) return <LuoiAm b={k.bang} />;
            const cap2 = nguPhap ? capCuaBang(k.bang) : null;
            if (cap2) return <LuoiCap cap={cap2.cap} />;
            return <BangMd b={k.bang} mau={nguPhap} />;
        }
        case 'day-chu':
            return <DayChu cac={k.cac} />;
        case 'thuat-ngu':
            return <ThuatNguMd cac={k.cac} />;
        case 'ghi-chu':
            return (
                <HopGhiChu loai={k.loai}>
                    {k.con.map((c, i) => (
                        <Khoi key={i} k={c} nguPhap={nguPhap} cap={cap} />
                    ))}
                </HopGhiChu>
            );
    }
}

/**
 * Vẽ markdown nhỏ của nội dung khoá học (lib/md.ts, lib/soanMd.ts): đoạn, danh sách, bảng, ô ghi chú. nguPhap (đợt 27): bài ngữ pháp, có màu theo cột,
 * bút dạ quang ở chỗ cần nhớ, câu ví dụ thành dòng có nút nghe, điểm có số thành tiêu đề cấp cap. am: bài phát âm, bảng âm thành các ô nghe. boDiem: tiêu đề của điểm đầu đã hiện ở nơi khác.
 */
export function VanBanMd({ chu, lang, className = '', nguPhap = false, cap = 3, boDiem = false, am = false }: { chu: string; lang?: string; className?: string; boDiem?: boolean } & Partial<Kieu>) {
    const khoi = soanMd(chu, nguPhap);
    const ve = boDiem && khoi[0]?.kieu === 'diem' ? khoi.slice(1) : khoi;
    return (
        <div lang={lang} className={className}>
            {ve.map((k, i) => (
                <Khoi key={i} k={k} nguPhap={nguPhap} cap={cap} am={am} />
            ))}
        </div>
    );
}
