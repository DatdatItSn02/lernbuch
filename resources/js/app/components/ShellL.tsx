import { ChartNoAxesColumn, CircleUserRound, CloudOff, Dumbbell, Library, MessageCircleQuestion, MessageSquareText, Route, Search, Settings, Star, Sunrise } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigationType } from 'react-router';
import { ChoGui } from './ChoGui';
import { LuaChuoi } from './LuaChuoi';
import { coTabAi } from '../lib/ai';
import { cungMan } from '../lib/huongMan';
import { khopMan, MAN_RONG } from '../lib/khopMan';
import { useCoMang } from '../lib/mang';
import { rung } from '../lib/rung';
import { useTaiKhoan } from '../state/taiKhoan';
import { t, type Khoa } from '../i18n';

// Khung app của giao diện L (đợt 2, docs/viec-giao-dien-l-dot-2.md): thanh trên nền ngà với 4 mục và ô Tài khoản;
// điện thoại có thanh dưới 4 mục. Khung cũ ở Shell.tsx; Shell chọn khung theo <html data-skin="l">.

type Muc = { to: string; khoa: Khoa; icon: typeof Sunrise; cung?: string[]; ai?: boolean };

const NAV_L: Muc[] = [
    { to: '/hom-nay', khoa: 'khung.homNay', icon: Sunrise, cung: ['/lo-trinh', '/anh-hom-nay'] },
    // Lộ trình học đợt 1: lộ trình là chức năng chủ đạo
    { to: '/khoa-hoc', khoa: 'khung.loTrinh', icon: Route },
    { to: '/chu-de', khoa: 'khung.chuDe', icon: Library, cung: ['/giao-tiep', '/tu/'] },
    { to: '/bai-tap', khoa: 'khung.luyenTap', icon: Dumbbell, cung: ['/ngu-phap', '/dong-tu', '/so-nhieu', '/nghe', '/doc', '/viet', '/noi', '/de-luyen'] },
    { to: '/tra-tu', khoa: 'khung.traTu', icon: Search },
];

const MUC_TAI_KHOAN: Muc[] = [
    { to: '/so-tay', khoa: 'khung.soTay', icon: Star, cung: ['/bo-the'] },
    { to: '/hoi-ai', khoa: 'khung.hoiAi', icon: MessageCircleQuestion, ai: true },
    // Đợt 16: Tiến độ nằm cuối màn Hôm nay
    { to: '/hom-nay#tien-do', khoa: 'khung.tienDo', icon: ChartNoAxesColumn },
    { to: '/cai-dat', khoa: 'khung.caiDat', icon: Settings, cung: ['/goi', '/don/'] },
    { to: '/lien-he', khoa: 'khung.gopY', icon: MessageSquareText, cung: ['/tro-giup'] },
];

const dangMo = (m: Muc, duong: string) => duong === m.to || duong.startsWith(`${m.to}/`) || (m.cung ?? []).some((p) => duong.startsWith(p));

/** Thứ tự của mục chính chứa đường dẫn này (0–4), -1 khi không thuộc mục nào. Dùng cho hướng chuyển màn (lib/huongMan.ts). */
export const viTriMuc = (duong: string): number => NAV_L.findIndex((m) => dangMo(m, duong));

function OTaiKhoan({ coAi }: { coAi: boolean }) {
    const { pathname } = useLocation();
    const [mo, setMo] = useState(false);
    const nutRef = useRef<HTMLButtonElement>(null);
    const vungRef = useRef<HTMLDivElement>(null);
    const muc = MUC_TAI_KHOAN.filter((m) => !m.ai || coAi);
    const trongO = muc.some((m) => dangMo(m, pathname));

    // Đổi đường dẫn (bấm một mục, hay đi bằng cách khác) thì đóng: chỉnh ngay lúc vẽ, không qua effect
    const [duongTruoc, setDuongTruoc] = useState(pathname);
    if (duongTruoc !== pathname) {
        setDuongTruoc(pathname);
        setMo(false);
    }

    useEffect(() => {
        if (!mo) return;
        const ngoai = (e: PointerEvent) => {
            if (!vungRef.current?.contains(e.target as Node)) setMo(false);
        };
        const phim = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            setMo(false);
            nutRef.current?.focus();
        };
        document.addEventListener('pointerdown', ngoai);
        document.addEventListener('keydown', phim);
        return () => {
            document.removeEventListener('pointerdown', ngoai);
            document.removeEventListener('keydown', phim);
        };
    }, [mo]);

    return (
        <div ref={vungRef} className="md:relative">
            <button
                ref={nutRef}
                type="button"
                aria-expanded={mo}
                aria-controls="o-tai-khoan"
                aria-label={t('khung.taiKhoan')}
                onClick={() => setMo((x) => !x)}
                className={`flex min-h-11 items-center gap-2 rounded-md border border-line px-3 text-label font-semibold text-ink transition-colors duration-200 hover:bg-sunken ${trongO ? 'bg-tim-tint' : 'bg-sheet'}`}
            >
                <CircleUserRound size={20} aria-hidden="true" />
                <span className="hidden whitespace-nowrap lg:inline">{t('khung.taiKhoan')}</span>
            </button>
            {mo && (
                <nav id="o-tai-khoan" aria-label={t('khung.taiKhoan')} className="lb-bung absolute top-full right-4 mt-2 w-64 rounded-lg border border-line bg-sheet p-2 shadow-raised md:right-0">
                    <ul>
                        {muc.map((m) => {
                            const on = dangMo(m, pathname);
                            const Icon = m.icon;
                            return (
                                <li key={m.to}>
                                    <Link
                                        to={m.to}
                                        aria-current={on ? 'page' : undefined}
                                        onClick={() => setMo(false)}
                                        className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-body text-ink ${on ? 'bg-tim-tint font-semibold' : 'hover:bg-sunken'}`}
                                    >
                                        <Icon size={18} aria-hidden="true" className="shrink-0 text-ink-2" />
                                        {t(m.khoa)}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>
            )}
        </div>
    );
}

export function ShellL({ children }: { children: ReactNode }) {
    const { pathname } = useLocation();
    const mainRef = useRef<HTMLElement>(null);
    const kieu = useNavigationType();
    const duongCu = useRef<string | null>(null);
    const coMang = useCoMang();
    const coAi = coTabAi(useTaiKhoan().toi?.ai);
    const iMuc = viTriMuc(pathname);

    // Chuyển màn hình: lên đầu trang và đặt tiêu điểm vào nội dung mới (lần mở trang đầu thì để nguyên). Đợt 27e: lùi lại màn
    // trước thì không lên đầu trang, trình duyệt trả lại đúng chỗ đang xem; từ màn toàn màn hình (trình học, phiên học) sang
    // thì khung này vừa dựng, vẫn phải lên đầu trang.
    useEffect(() => {
        const vuaDung = duongCu.current === null;
        const cung = duongCu.current !== null && cungMan(duongCu.current, pathname, khopMan(MAN_RONG));
        duongCu.current = pathname;
        if (cung) return;
        if (vuaDung && kieu !== 'PUSH') return;
        if (kieu !== 'POP') window.scrollTo(0, 0);
        mainRef.current?.focus({ preventScroll: true });
    }, [pathname, kieu]);

    return (
        // overflow-x-clip (không phải hidden: thanh trên đang sticky): màn mới trượt vào và ảnh phủ ngang không làm trang rộng ra
        <div className="min-h-dvh overflow-x-clip bg-paper text-ink">
            <a href="#noi-dung" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-sheet focus:px-4 focus:py-2">
                {t('khung.boQua')}
            </a>
            <header className="lb-bo-cu sticky top-0 z-20 border-b border-line bg-paper print:hidden">
                <div className="relative mx-auto flex h-14 max-w-[var(--sheet-max)] items-center gap-3 px-4 md:h-16 md:gap-6 md:px-6">
                    <span className="flex items-center gap-2">
                        <NavLink to="/hom-nay" className="lb-logo text-title text-ink">
                            {t('chung.tenApp')}
                        </NavLink>
                        <span className="rounded-sm border border-line-strong px-1.5 text-[calc(0.75rem*var(--type-scale))] leading-5 font-semibold text-ink-2 max-[22.5rem]:hidden">{t('khung.beta')}</span>
                    </span>
                    <nav aria-label={t('khung.dieuHuong')} className="hidden items-center gap-1 md:flex">
                        {NAV_L.map((m) => {
                            const on = dangMo(m, pathname);
                            const Icon = m.icon;
                            return (
                                <Link
                                    key={m.to}
                                    to={m.to}
                                    aria-current={on ? 'page' : undefined}
                                    className={`flex min-h-11 items-center gap-2 rounded-pill px-4 text-label font-semibold whitespace-nowrap transition-colors duration-200 ${
                                        on ? 'bg-tim-tint text-ink' : 'text-ink-2 hover:bg-sunken hover:text-ink'
                                    }`}
                                >
                                    <Icon size={18} aria-hidden="true" className="hidden lg:block" />
                                    {t(m.khoa)}
                                </Link>
                            );
                        })}
                    </nav>
                    <span className="ml-auto flex items-center gap-1">
                        <ChoGui />
                        <LuaChuoi />
                        <OTaiKhoan coAi={coAi} />
                    </span>
                </div>
            </header>
            {!coMang && (
                <p role="status" className="border-b border-line bg-sunken">
                    <span className="mx-auto flex max-w-[var(--sheet-max)] items-start gap-2 px-5 py-2 text-label md:px-6">
                        <CloudOff size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
                        {t('khung.matMang')}
                    </span>
                </p>
            )}

            <main ref={mainRef} id="noi-dung" tabIndex={-1} className="mx-auto max-w-[var(--sheet-max)] pb-24 md:px-6 md:pt-6 md:pb-12">
                {children}
            </main>

            <nav data-an-khi-go aria-label={t('khung.dieuHuong')} className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
                {/* Đợt 27k: một viên nền duy nhất, trượt tới mục đang mở */}
                <span
                    aria-hidden="true"
                    data-vien
                    className="lb-vien pointer-events-none absolute top-2 h-7 w-14 rounded-pill bg-tim-tint"
                    style={{ '--i': Math.max(0, iMuc), opacity: iMuc < 0 ? 0 : 1 } as CSSProperties}
                />
                <ul className="relative grid grid-cols-5">
                    {NAV_L.map((m) => {
                        const on = dangMo(m, pathname);
                        const Icon = m.icon;
                        return (
                            <li key={m.to}>
                                <Link
                                    to={m.to}
                                    aria-current={on ? 'page' : undefined}
                                    onClick={() => rung('cham')}
                                    className={`group flex min-h-16 flex-col items-center gap-1 pt-2 pb-1.5 text-center text-[calc(0.75rem*var(--type-scale))] leading-tight ${on ? 'font-semibold text-ink' : 'text-ink-2'}`}
                                >
                                    <span className="flex h-7 w-14 items-center justify-center transition-transform duration-200 group-active:scale-90 motion-reduce:transition-none">
                                        <Icon size={22} aria-hidden="true" />
                                    </span>
                                    {t(m.khoa)}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </nav>
        </div>
    );
}
