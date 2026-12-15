/** Giao diện L: bảng điểm theo tiêu chí. Điện thoại: tên và điểm một dòng, nhận xét bên dưới; từ sm: ba cột. */
export function BangDiemL({
    nhan,
    cot,
    dong,
}: {
    nhan: string;
    cot: [ten: string, diem: string, nhanXet: string];
    dong: { ma: string; ten: string; diem: string; mo?: boolean; nhanXet: string }[];
}) {
    const luoi = 'grid grid-cols-[1fr_auto] gap-x-3 sm:grid-cols-[1.2fr_5rem_2fr]';
    return (
        <div role="table" aria-label={nhan}>
            <div role="rowgroup" className="max-sm:sr-only">
                <div role="row" className={`${luoi} border-b border-line-strong py-2 text-label font-semibold text-ink-2`}>
                    {cot.map((c) => (
                        <span key={c} role="columnheader">
                            {c}
                        </span>
                    ))}
                </div>
            </div>
            <div role="rowgroup" className="max-sm:border-t max-sm:border-line-strong">
                {dong.map((d) => (
                    <div key={d.ma} role="row" className={`${luoi} border-b border-line py-2`}>
                        <span role="rowheader" className="font-semibold break-words">
                            {d.ten}
                        </span>
                        <span
                            role="cell"
                            data-mo={d.mo ? '' : undefined}
                            className={`tabular-nums max-sm:text-right ${d.mo ? 'text-ink-2' : 'max-sm:font-semibold'}`}
                        >
                            {d.diem}
                        </span>
                        <span role="cell" className="col-span-full break-words text-ink-2 max-sm:empty:hidden sm:col-span-1 sm:text-ink">
                            {d.nhanXet}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
