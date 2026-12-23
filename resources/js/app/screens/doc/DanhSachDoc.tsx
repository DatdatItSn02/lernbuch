import { useState } from 'react';
import { DayLoc, NhomLoc } from '../../components/DayLoc';
import { TrangThuVien } from '../../components/thuVien/TrangThuVien';
import type { DangHoc } from '../../lib/capXem';
import type { BaiDocTomTat, KieuBaiDoc } from '../../lib/doc';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

export function tenKieu(k: KieuBaiDoc): string {
    return k === 'news' ? t('doc.tin') : t('doc.truyen');
}

/** Dòng phụ của một bài: "A1 · Truyện · 68 từ". */
export function dongPhu(b: Pick<BaiDocTomTat, 'level' | 'kind' | 'words'>): string {
    return [b.level, tenKieu(b.kind), t('doc.soTu', { n: b.words })].filter(Boolean).join(' · ');
}

/** Bài đọc (G5 tuần 5, giao diện đợt 27i): bài của trình độ đang học, bài nên đọc tiếp ở đầu. Cấp có cả truyện và tin thì có hàng lọc kiểu. */
export function DanhSachDoc() {
    useTitle(t('doc.tieuDe'));
    const tai = useApi<{ data: BaiDocTomTat[]; meta?: { current?: DangHoc | null } }>('/doc');
    const [kieu, setKieu] = useState<'' | KieuBaiDoc>('');
    const ds = tai.duLieu?.data ?? [];
    const kieuCua = new Map<number | string, KieuBaiDoc>(ds.map((b) => [b.id, b.kind]));

    return (
        <TrangThuVien
            ten={t('doc.tieuDe')}
            anh="lt-doc"
            tai={tai}
            ds={ds.map((b) => ({
                id: b.id,
                ten: b.title,
                to: `/doc/${b.id}`,
                level: b.level,
                khoa: b.locked === true,
                xong: b.read || b.quiz !== null,
                ketQua: b.quiz ? t('thuVien.diem', { x: so(b.quiz.correct), n: so(b.quiz.total) }) : null,
                docKetQua: b.quiz ? t('doc.diem', { x: so(b.quiz.correct), n: so(b.quiz.total) }) : b.read ? t('doc.daDoc') : null,
                phu: dongPhu(b),
            }))}
            nut={t('thuVien.docBai')}
            trong={t('doc.trong')}
            canMang={t('doc.canMang')}
            khongKhop={t('doc.khongKhop')}
            loc={(cuaCap) =>
                new Set(cuaCap.map((b) => kieuCua.get(b.id))).size > 1 && (
                    <DayLoc className="mt-3">
                        <NhomLoc
                            ten={t('doc.locKieu')}
                            name="doc-kieu"
                            value={kieu}
                            onChange={setKieu}
                            options={[
                                { value: '', label: t('doc.moiKieu') },
                                { value: 'story', label: t('doc.truyen') },
                                { value: 'news', label: t('doc.tin') },
                            ]}
                        />
                    </DayLoc>
                )
            }
            hop={(id) => kieu === '' || kieuCua.get(id) === kieu}
        />
    );
}
