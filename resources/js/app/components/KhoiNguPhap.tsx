import { Fragment, type ReactNode } from 'react';
import { BangMd } from './nguPhap/BangMd';
import { DongViDu, KhungViDu } from './nguPhap/DongViDu';
import { HopGhiChu } from './nguPhap/HopGhiChu';
import { KhungVua } from './nguPhap/KhungVua';
import { TieuDeSo } from './nguPhap/TieuDeSo';
import type { Khoi, Nghia } from '../lib/baiTap';
import { thuTuTieng } from '../lib/luyen';
import { chuanBang, giongTheoDay, loaiDai } from '../lib/mauNguPhap';
import { cacDong, canNho, chuKhoiViDu, maPhan, tachNhan, tachTieng, tieuDeNho, tieuDePhan } from '../lib/nguPhap';
import type { NgonNguNghia } from '../lib/noiDung';
import { dauDong, mauCua, soanMd, THU_TU_MAU, type MauBai } from '../lib/soanMd';
import { VanBanMd } from './VanBanMd';

type Langs = Record<NgonNguNghia, boolean>;

/** Phần lớn (tiêu đề h2) của bài, để làm mục lục. */
export type Phan = { id: string; chu: string; /** Tiêu đề chưa dịch, còn tiếng Việt trong giao diện tiếng khác. */ lang?: 'vi' };

export function cacPhan(khoi: Khoi[], tu = 0): Phan[] {
    const ds: Phan[] = [];
    for (const k of khoi) {
        if (k.t === 'h2') {
            const chu = tieuDePhan(k.x);
            ds.push({ id: maPhan(chu, tu + ds.length), chu, ...(k.vi ? { lang: 'vi' as const } : {}) });
        }
    }
    return ds;
}

/** Chữ có phần cần nhớ tô đậm. */
function Dam({ chu }: { chu: string }) {
    return (
        <>
            {canNho(chu).map((m, i) =>
                m.dam ? (
                    <strong key={i} className="font-semibold">
                        {m.chu}
                    </strong>
                ) : (
                    <Fragment key={i}>{m.chu}</Fragment>
                ),
            )}
        </>
    );
}

/** Đoạn tách thành dòng (mỗi câu một dòng); dòng đầu "Nhãn: …" thì nhãn đậm. */
function CacDong({ chu }: { chu: string }) {
    return (
        <>
            {cacDong(chu).map((d, i) => {
                const { nhan, chu: con } = i === 0 ? tachNhan(d) : { nhan: null, chu: d };
                return (
                    <span key={i} className="block">
                        {nhan && <span className="font-semibold">{`${nhan}: `}</span>}
                        <Dam chu={con} />
                    </span>
                );
            })}
        </>
    );
}

/** Cùng một ý theo các thứ tiếng người học bật trong Cài đặt, tiếng giao diện đứng đầu; tắt hết thì hiện thứ tiếng đầu tiên có. */
export function CacTieng({ o, langs, dong = false, phu = false }: { o: Nghia; langs: Langs; dong?: boolean; phu?: boolean }) {
    const thu = thuTuTieng();
    const bat = thu.filter((l) => langs[l] && o[l]);
    const hien = bat.length > 0 ? bat : thu.filter((l) => o[l]).slice(0, 1);
    return (
        <>
            {hien.map((l, i) => (
                <span key={l} lang={l} className={`block ${phu || i > 0 ? 'text-ink-2' : ''} ${l === 'zh' ? 'font-zh' : ''}`}>
                    {dong ? <CacDong chu={o[l] ?? ''} /> : o[l]}
                </span>
            ))}
        </>
    );
}

/** Chữ của khối: một thứ tiếng thì tách dòng; nhiều thứ tiếng (EN · 中 · VI) thì theo thứ tiếng người học bật. */
function Chu({ chu, langs }: { chu: string; langs: Langs }) {
    const o = tachTieng(chu);
    return o.main !== undefined ? <CacDong chu={o.main} /> : <CacTieng o={o} langs={langs} dong />;
}

type RowsBang = Extract<Khoi, { t: 'tbl' }>['rows'];

/** Bảng thường (một hàng tiêu đề, không gộp ô, mọi hàng bằng nhau) thì vẽ như bảng Markdown, có màu theo cột; bảng khác trả null. */
function bangThuong(rows: RowsBang) {
    const [dau, ...than] = rows;
    if (!dau || than.length === 0 || rows.some((h) => h.length !== dau.length || h.some(([, gop]) => gop > 1))) return null;
    if (!dau.every(([chu, , kieu]) => kieu === 1 || String(chu) === '') || than.some((h) => h.some(([, , kieu]) => kieu === 1))) return null;
    const chu = (h: RowsBang[number]) => h.map(([o]) => String(o));
    return chuanBang({ dau: chu(dau), hang: than.map(chu) });
}

/** Bảng: ô [chữ, số cột gộp, kiểu]: kiểu 1 tiêu đề cột, 2 tiêu đề hàng, 0 ô thường. */
function Bang({ rows, lang }: { rows: RowsBang; lang?: string }) {
    const b = bangThuong(rows);
    if (b) return <BangMd b={b} mau lang={lang} veChu={(o) => <Dam chu={o} />} />;
    return (
        <KhungVua lang={lang}>
            <table className="w-full border-collapse text-left">
                <tbody>
                    {rows.map((hang, i) => (
                        <tr key={i} className="border-t border-line first:border-t-0">
                            {hang.map(([chu, gop, kieu], j) => {
                                const o = { colSpan: gop > 1 ? gop : undefined, 'data-dai': loaiDai(String(chu).length) };
                                const O = 'py-2.5 align-top';
                                return kieu === 1 ? (
                                    <th key={j} scope="col" {...o} className={`${O} bg-tim-tint text-label leading-snug font-bold`}>
                                        <Dam chu={String(chu)} />
                                    </th>
                                ) : kieu === 2 ? (
                                    <th key={j} scope="row" {...o} className={`${O} font-semibold text-ink-2`}>
                                        <Dam chu={String(chu)} />
                                    </th>
                                ) : (
                                    <td key={j} {...o} className={O}>
                                        <Dam chu={String(chu)} />
                                    </td>
                                );
                            })}
                        </tr>
                    ))}
                </tbody>
            </table>
        </KhungVua>
    );
}

const MAU_GIONG = { der: 'bg-der-nen text-der', die: 'bg-die-nen text-die', das: 'bg-das-nen text-das' } as const;
const LA_DONG_TU = /verb|haben|sein(?!\p{L})|werden|infinitiv|partizip|position 2|động từ/iu;

/** Công thức ("Subjekt + haben/sein + … + Partizip II", "der (m) · die (f) · das (n)"): mỗi thành phần một ô, ô động từ và ô theo giống có màu. */
function CongThuc({ chu, phu }: { chu: string; phu?: ReactNode }) {
    const dau = chu.includes(' + ') ? ' + ' : ' · ';
    const phan = chu.split(dau).map((x) => x.trim());
    const giong = giongTheoDay(phan.map((x) => x.replace(/\(.*\)/, '')));
    return (
        <div className="mt-3.5 first:mt-0" data-cong-thuc>
            <p lang="de" className="flex flex-wrap items-center gap-1.5 text-title font-bold">
                {phan.map((x, i) => (
                    <Fragment key={i}>
                        {i > 0 && <span className={dau === ' + ' ? 'text-ink-2' : 'sr-only'}>{dau.trim()}</span>}
                        <span
                            className={`rounded-sm px-3 py-2 leading-snug break-words ${
                                giong[i] ? MAU_GIONG[giong[i]] : phan.length > 1 && LA_DONG_TU.test(x) ? 'bg-gp-verb-nen text-gp-verb' : 'bg-sunken'
                            }`}
                        >
                            {x}
                        </span>
                    </Fragment>
                ))}
            </p>
            {phu && <div className="mt-2">{phu}</div>}
        </div>
    );
}

/** Nhãn đứng trước câu ví dụ (ngôi, giống): ô nhỏ; nhãn là một giống thì có màu của giống đó. */
function NhanViDu({ chu }: { chu: string }) {
    const g = chu === 'der' || chu === 'die' || chu === 'das' ? MAU_GIONG[chu] : 'bg-sheet text-ink-2';
    return <span className={`mr-2 rounded-sm px-1.5 py-0.5 text-label font-semibold ${g}`}>{chu}</span>;
}

/** Các màu bài dùng, cho dòng chú giải ở đầu bài. */
export function mauCuaBai(khoi: Khoi[]): MauBai[] {
    const co = new Set<MauBai>();
    for (const k of khoi) {
        if (k.t === 'md') mauCua(soanMd(k.x, true)).forEach((m) => co.add(m));
        if (k.t === 'tbl') {
            const b = bangThuong(k.rows);
            if (b) mauCua([{ kieu: 'bang', bang: b }]).forEach((m) => co.add(m));
        }
        if (k.t === 'fm' && giongTheoDay(k.x.split(' · ').map((x) => x.replace(/\(.*\)/, ''))).some(Boolean)) (['der', 'die', 'das'] as const).forEach((m) => co.add(m));
    }
    return THU_TU_MAU.filter((m) => co.has(m));
}

/**
 * Nội dung bài ngữ pháp từ các khối (Lernbuch renderBlocks; giao diện L đợt 27: có màu, tiêu đề có số): tiêu đề, đoạn, danh sách, cặp khoá–giải thích,
 * công thức, ví dụ (câu tiếng Đức và bản dịch theo thứ tiếng người học bật), mẹo, nhắc lại, chú ý, bảng, Markdown của khoá học.
 * bocTieuDe: bọc mỗi tiêu đề h2 (thêm nút Hỏi AI về phần này), số phần đếm từ 0 như DoanNguPhap ở máy chủ.
 */
export function KhoiNguPhap({ khoi, tu = 0, langs, bocTieuDe }: { khoi: Khoi[]; /** Số phần đứng trước, khi bài được chia thành nhiều thẻ. */ tu?: number; langs: Langs; bocTieuDe?: (soPhan: number, ten: string, tieuDe: ReactNode) => ReactNode }) {
    const phan = cacPhan(khoi, tu);
    const ra: ReactNode[] = [];
    let soPhan = tu;

    for (let i = 0; i < khoi.length; i++) {
        const k = khoi[i];
        // Khối còn chữ tiếng Việt chưa dịch (giao diện khác tiếng Việt): gắn lang="vi" cho trình đọc màn hình
        const lang = k.vi ? 'vi' : undefined;
        if (k.t === 'li' || k.t === 'kv' || k.t === 'ex') {
            // Gom các dòng liền nhau cùng kiểu thành một danh sách
            let j = i;
            while (j < khoi.length && khoi[j].t === k.t) j++;
            ra.push(<Nhom key={i} loai={k.t} nhom={khoi.slice(i, j)} langs={langs} />);
            i = j - 1;
            continue;
        }

        switch (k.t) {
            case 'h2': {
                const so = soPhan++;
                const p = phan[so - tu];
                const tieuDe = (
                    <TieuDeSo so={so + 1} id={p.id} lang={lang}>
                        {p.chu.replace(/^\d+\.\s+/, '').replace(/:$/, '')}
                    </TieuDeSo>
                );
                ra.push(
                    <div key={i} className="mt-9 first:mt-0">
                        {bocTieuDe ? bocTieuDe(so, p.chu, tieuDe) : tieuDe}
                    </div>,
                );
                break;
            }
            case 'h3': {
                const o = tachTieng(tieuDeNho(k.x));
                ra.push(
                    <h3 key={i} lang={lang} className="mt-6 text-body font-bold">
                        {o.main !== undefined ? o.main : <CacTieng o={o} langs={langs} />}
                    </h3>,
                );
                break;
            }
            case 'p':
                ra.push(
                    <div key={i} lang={lang} className="mt-3 first:mt-0">
                        <Chu chu={k.x} langs={langs} />
                    </div>,
                );
                break;
            case 'tip':
            case 'recap':
            case 'note':
                ra.push(
                    <HopGhiChu key={i} loai={k.t === 'tip' ? 'meo' : k.t === 'recap' ? 'nhac-lai' : 'chu-y'} lang={lang}>
                        <Chu chu={k.x} langs={langs} />
                    </HopGhiChu>,
                );
                break;
            case 'fm':
                ra.push(<CongThuc key={i} chu={k.x} phu={k.L ? <CacTieng o={k.L} langs={langs} phu /> : undefined} />);
                break;
            case 'tipl':
                ra.push(
                    <HopGhiChu key={i} loai="meo">
                        {k.L && <CacTieng o={k.L} langs={langs} dong />}
                    </HopGhiChu>,
                );
                break;
            case 'tbl':
                ra.push(<Bang key={i} rows={k.rows} lang={lang} />);
                break;
            case 'md':
                // Chữ đứng ngay dưới tiêu đề là phần nối của tên điểm ngữ pháp: viết hoa lại đầu dòng
                ra.push(<VanBanMd key={i} chu={khoi[i - 1]?.t === 'h2' ? dauDong(k.x) : k.x} lang={lang} nguPhap className="mt-3.5 first:mt-0" />);
                break;
            default:
                break;
        }
    }

    return <>{ra}</>;
}

/** Các khối liền nhau cùng kiểu: danh sách, cặp khoá–giải thích, câu ví dụ. */
function Nhom({ loai, nhom, langs }: { loai: 'li' | 'kv' | 'ex'; nhom: Khoi[]; langs: Langs }) {
    if (loai === 'li') {
        return (
            <ul className="mt-3.5 space-y-2 first:mt-0">
                {nhom.map((x, n) => (
                    <li key={n} lang={x.vi ? 'vi' : undefined} className="relative pl-4.5 before:absolute before:top-[0.62em] before:left-0.5 before:size-[7px] before:rounded-[2px] before:bg-nhan-strong">
                        {'x' in x && <Chu chu={x.x} langs={langs} />}
                    </li>
                ))}
            </ul>
        );
    }
    if (loai === 'kv') {
        return (
            <dl className="mt-3.5 divide-y divide-line rounded-md border border-line bg-sheet px-4 first:mt-0">
                {nhom.map((x, n) => {
                    if (x.t !== 'kv') return null;
                    const khoa = tachTieng(x.k ?? '');
                    return (
                        <div key={n} lang={x.vi ? 'vi' : undefined} className="py-2.5 sm:grid sm:grid-cols-[minmax(0,12rem)_1fr] sm:gap-x-5">
                            <dt className="font-bold break-words">{khoa.main ?? khoa.en ?? khoa.zh}</dt>
                            <dd>
                                <Chu chu={x.x} langs={langs} />
                            </dd>
                        </div>
                    );
                })}
            </dl>
        );
    }
    return (
        <KhungViDu>
            {nhom.map((k, n) => {
                if (k.t !== 'ex') return null;
                const tr = k.L ? null : k.tr ? tachTieng(k.tr) : null;
                const dich: ReactNode = k.L ? (
                    <CacTieng o={k.L} langs={langs} />
                ) : tr?.main !== undefined ? (
                    <span lang={k.vi ? 'vi' : undefined} className="block">
                        {tr.main}
                    </span>
                ) : tr ? (
                    <CacTieng o={tr} langs={langs} />
                ) : null;
                return (
                    <DongViDu key={n} chu={chuKhoiViDu(k.x)} phu={dich}>
                        {k.x.split('\n').map((d, m) => (
                            <span key={m} className="block">
                                {m === 0 && k.who && <NhanViDu chu={k.who} />}
                                {d}
                            </span>
                        ))}
                    </DongViDu>
                );
            })}
        </KhungViDu>
    );
}
