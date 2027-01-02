// Chữ nào trong câu bấm vào thì có nghĩa (GET /tra-chu/co-nghia). Các câu xin cùng lúc gộp chung một lần gọi; kết quả nhớ tới khi tải lại app.
import { useEffect, useState } from 'react';
import { api } from './api';
import { tachChu } from './tachChu';

export type ChuCoNghia = ReadonlySet<number>;

/** Giới hạn của máy chủ: số câu một lần, số ký tự một câu. */
const CAU_MOT_LAN = 12;
const DAI_MOT_CAU = 600;
/** Địa chỉ dài quá 8 KB thì Apache từ chối: dừng sớm hơn. */
const DAI_DIA_CHI = 6000;
const GIU_TOI_DA = 500;

const nho = new Map<string, ChuCoNghia>();
const dangXin = new Map<string, Promise<ChuCoNghia | null>>();
let hang: { chu: string; xong: (ds: number[] | null) => void }[] = [];

/** Test gọi để bắt đầu sạch. */
export function quenCoNghia(): void {
    nho.clear();
    dangXin.clear();
    hang = [];
}

/** Cắt đoạn dài thành các khúc máy chủ nhận được, không cắt giữa chữ. truoc: số chữ đứng trước khúc đó. */
export function catKhuc(cau: string, dai = DAI_MOT_CAU): { chu: string; truoc: number }[] {
    const ra: { chu: string; truoc: number }[] = [];
    let so = 0;
    for (const p of tachChu(cau)) {
        const cuoi = ra.at(-1);
        if (!p.laTu) {
            if (cuoi && cuoi.chu.length + p.chu.length <= dai) cuoi.chu += p.chu;
            continue;
        }
        // Khúc kế luôn mở bằng một chữ; khoảng trắng không vừa khúc trước thì bỏ
        if (cuoi && /[^\p{L}\p{M}\p{N}]$/u.test(cuoi.chu) && cuoi.chu.length + p.chu.length <= dai) cuoi.chu += p.chu;
        else ra.push({ chu: p.chu, truoc: so });
        so++;
    }
    return ra;
}

function gui() {
    while (hang.length > 0) {
        let n = 0;
        let dai = 0;
        while (n < hang.length && n < CAU_MOT_LAN) {
            dai += encodeURIComponent(hang[n].chu).length + 12;
            if (n > 0 && dai > DAI_DIA_CHI) break;
            n++;
        }
        const lo = hang.splice(0, n);
        api.lay<{ data: number[][] }>(`/tra-chu/co-nghia?${lo.map((x) => `cau[]=${encodeURIComponent(x.chu)}`).join('&')}`).then(
            (r) => lo.forEach((x, i) => x.xong(r.data[i] ?? [])),
            () => lo.forEach((x) => x.xong(null)),
        );
    }
}

const xinKhuc = (chu: string) =>
    new Promise<number[] | null>((xong) => {
        if (hang.length === 0) setTimeout(gui, 0);
        hang.push({ chu, xong });
    });

/** Xin trước cho các câu sắp hiện. Lỗi mạng thì trả null và không nhớ, lần sau xin lại. */
export function xinCoNghia(cau: string): Promise<ChuCoNghia | null> {
    const san = nho.get(cau);
    if (san) return Promise.resolve(san);
    const cho = dangXin.get(cau);
    if (cho) return cho;
    const khuc = catKhuc(cau);
    const viec = Promise.all(khuc.map((k) => xinKhuc(k.chu))).then((ds) => {
        dangXin.delete(cau);
        if (ds.includes(null)) return null;
        const kq = new Set(ds.flatMap((d, i) => d!.map((x) => x + khuc[i].truoc)));
        nho.set(cau, kq);
        if (nho.size > GIU_TOI_DA) nho.delete(nho.keys().next().value!);
        return kq;
    });
    dangXin.set(cau, viec);
    return viec;
}

/** Thứ tự các chữ (đếm theo tachChu, chỉ tính chữ) bấm vào thì có nghĩa; chưa biết hay không tải được thì undefined. */
export function useCoNghia(cau: string): ChuCoNghia | undefined {
    const [ve, datVe] = useState<{ cau: string; co: ChuCoNghia } | null>(null);
    useEffect(() => {
        if (nho.has(cau)) return;
        let bo = false;
        void xinCoNghia(cau).then((co) => {
            if (!bo && co) datVe({ cau, co });
        });
        return () => {
            bo = true;
        };
    }, [cau]);
    return nho.get(cau) ?? (ve?.cau === cau ? ve.co : undefined);
}
