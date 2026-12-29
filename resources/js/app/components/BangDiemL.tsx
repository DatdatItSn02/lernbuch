/** Phần đạt được trong chữ điểm ("C · 7,5/10", "82/100"); không đọc được thì null. */
const phanDiem = (d: string): number | null => {
    const m = /(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/.exec(d);
    if (!m) return null;
    const [x, n] = [m[1], m[2]].map((v) => Number(v.replace(',', '.')));
    return n > 0 ? Math.min(1, x / n) : null;
};
const MAU = (p: number) => (p >= 0.7 ? 'bg-success-ink' : p >= 0.4 ? 'bg-nhan-strong' : 'bg-pen');

/** Giao diện L: điểm theo tiêu chí. 29/12: mỗi tiêu chí một ô (tên, điểm, thanh, nhận xét), chỗ rộng thì hai cột, thay cho bảng ba cột. */
export function BangDiemL({
    nhan,
    cot,
    dong,
}: {
    nhan: string;
    cot: [ten: string, diem: string, nhanXet: string];
    dong: { ma: string; ten: string; diem: string; mo?: boolean; nhanXet: string }[];
}) {
    return (
        <div role="table" aria-label={nhan} className="@container">
            <div role="rowgroup" className="sr-only">
                <div role="row">
                    {cot.map((c) => (
                        <span key={c} role="columnheader">
                            {c}
                        </span>
                    ))}
                </div>
            </div>
            <div role="rowgroup" className="grid gap-2.5 @xl:grid-cols-2">
                {dong.map((d) => {
                    const p = phanDiem(d.diem);
                    return (
                        <div key={d.ma} role="row" className="relative grid grid-cols-[minmax(0,1fr)_auto] content-start gap-x-3 overflow-hidden rounded-md bg-sunken px-4 pt-3 pb-4">
                            <span role="rowheader" className="font-bold break-words">
                                {d.ten}
                            </span>
                            <span role="cell" data-mo={d.mo ? '' : undefined} className={`font-display tabular-nums ${d.mo ? 'text-ink-2' : 'font-extrabold'}`}>
                                {d.diem}
                            </span>
                            <span role="cell" className="col-span-full mt-1 text-label leading-snug break-words text-ink-2 empty:hidden">
                                {d.nhanXet}
                            </span>
                            {p !== null && (
                                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 block h-1.5 bg-line">
                                    <span className={`block h-full ${MAU(p)}`} style={{ width: `${p * 100}%` }} />
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
