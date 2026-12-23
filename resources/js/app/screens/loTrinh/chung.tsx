import { ngonNgu } from '../../i18n';

/** Thanh tiến độ có tên (aria-label), 0–100. */
export function ThanhTienDo({ p, nhan }: { p: number; nhan: string }) {
    const gt = Math.max(0, Math.min(100, Math.round(p)));
    return (
        <div role="progressbar" aria-label={nhan} aria-valuemin={0} aria-valuemax={100} aria-valuenow={gt} className="mt-2 h-2 overflow-hidden rounded-sm bg-line">
            <div className="h-full bg-nhan-strong" style={{ width: `${gt}%` }} />
        </div>
    );
}

/** lang cho tên module khi tên không cùng tiếng với giao diện. */
export function langTen(titleLang: 'vi' | 'en'): string | undefined {
    return titleLang === ngonNgu() ? undefined : titleLang;
}
