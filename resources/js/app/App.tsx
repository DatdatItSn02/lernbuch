import { lazy, Suspense, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router';
import { RanhGioiLoi } from './components/RanhGioiLoi';
import { Sheet, Shell } from './components/Shell';
import { viTriMuc } from './components/ShellL';
import { ThanhNhap } from './components/ThanhNhap';
import { DangTai } from './components/TaiNoiDung';
import { CaiDat } from './screens/caiDat/CaiDat';
import { Don } from './screens/Don';
import { Goi } from './screens/Goi';
import { ChuDe } from './screens/ChuDe';
import { ChuDeIndex } from './screens/ChuDeIndex';
import { Hoc } from './screens/Hoc';
import { HomNay } from './screens/HomNay';
import { AnhHomNay } from './screens/AnhHomNay';
import { KhongThay } from './screens/KhongThay';
import { BaiTap, BaiTapBo, SoNhieu } from './screens/luyenTap/BaiTap';
import { DongTuBang } from './screens/luyenTap/DongTu';
import { ChiaDongTu, DienCau, LamBai } from './screens/luyenTap/LamBai';
import { NguPhap } from './screens/luyenTap/DanhSachNguPhap';
import { BaiNguPhap } from './screens/luyenTap/NguPhap';
import { SoTay } from './screens/SoTay';
import { BoThe } from './screens/BoThe';
import { BoTheChiTiet } from './screens/BoTheChiTiet';
import { ThanhTich } from './screens/ThanhTich';
import { TheTu } from './screens/TheTu';
import { TraTu } from './screens/TraTu';
import { VietCau } from './screens/luyenTap/VietCau';
import { ChepChinhTa } from './screens/nghe/ChepChinhTa';
import { Nghe } from './screens/nghe/Nghe';
import { BaiDoc } from './screens/doc/BaiDoc';
import { DanhSachDe } from './screens/de/DanhSachDe';
import { LoTrinh } from './screens/loTrinh/LoTrinh';
import { ModuleLoTrinh } from './screens/loTrinh/ModuleLoTrinh';
import { ChuongKhoaHoc } from './screens/khoaHoc/ChuongKhoaHoc';
import { KhoaHoc } from './screens/khoaHoc/KhoaHoc';
import { PhanKhoaHoc } from './screens/khoaHoc/PhanKhoaHoc';
import { HocBai } from './screens/khoaHoc/hocBai/HocBai';
import { XepTrinhDo } from './screens/khoaHoc/XepTrinhDo';
import { DeLuyen } from './screens/de/DeLuyen';
import { KetQuaThi } from './screens/de/KetQuaThi';
import { DanhSachDoc } from './screens/doc/DanhSachDoc';
import { DanhSachViet } from './screens/viet/DanhSachViet';
import { DanhSachNoi } from './screens/noi/DanhSachNoi';
import { cungMan, lopVao, type LopVao } from './lib/huongMan';
import { khopMan, MAN_RONG } from './lib/khopMan';
import { StoreProvider } from './state/store';
import { TaiKhoanProvider } from './state/taiKhoan';

// Phần AI tải riêng (gói nhỏ hơn cho người không dùng AI)
const HoiAi = lazy(() => import('./screens/ai/HoiAi'));
const CuocTroChuyen = lazy(() => import('./screens/ai/CuocTroChuyen'));
const TuVungBaiNghe = lazy(() => import('./screens/nghe/TuVungBaiNghe'));
const NgheHieu = lazy(() => import('./screens/nghe/NgheHieu'));
const LoiThoai = lazy(() => import('./screens/nghe/LoiThoai'));
const BaiViet = lazy(() => import('./screens/viet/BaiViet'));
const BaiNoi = lazy(() => import('./screens/noi/BaiNoi'));
const DocTheo = lazy(() => import('./screens/noi/DocTheo'));
const NhomDocTheo = lazy(() => import('./screens/noi/NhomDocTheo'));
const BoDeNoi = lazy(() => import('./screens/noi/BoDeNoi'));
const BoDeNoiChiTiet = lazy(() => import('./screens/noi/BoDeNoiChiTiet'));
const XemBaiHocAi = lazy(() => import('./screens/ai/XemBaiHocAi'));
// Trình thi (đợt 26): chỉ tải khi vào làm đề
const TrinhThi = lazy(() => import('./screens/thi/TrinhThi').then((m) => ({ default: m.TrinhThi })));
// Hỗ trợ: ít người mở, tải riêng
const LienHe = lazy(() => import('./screens/hoTro/LienHe'));
const YeuCau = lazy(() => import('./screens/hoTro/YeuCau'));
const TroGiup = lazy(() => import('./screens/hoTro/TroGiup'));

function Cho({ children }: { children: ReactNode }) {
    return (
        <Suspense
            fallback={
                <Sheet className="px-5 py-6 md:px-8">
                    <DangTai />
                </Sheet>
            }
        >
            {children}
        </Suspense>
    );
}

function ShellLayout() {
    // Chuyển trang là dựng ranh giới mới: lỗi của màn trước không giữ lại
    const { pathname, state } = useLocation();
    // Đợt 27k: màn mới vào từ phía của nó (tính ngay lúc vẽ, lần mở đầu thì không có chuyển động)
    const quayLai = useNavigationType() === 'POP';
    const [man, setMan] = useState<{ duong: string; khoa: string; lop: LopVao }>({ duong: pathname, khoa: pathname, lop: '' });
    if (man.duong !== pathname) {
        const cung = cungMan(man.duong, pathname, khopMan(MAN_RONG));
        setMan({ duong: pathname, khoa: cung ? man.khoa : pathname, lop: cung ? '' : lopVao(man.duong, pathname, quayLai, viTriMuc, (state as { vao?: 'phai' | 'trai' } | null)?.vao) });
    }
    return (
        <Shell>
            <RanhGioiLoi key={man.khoa}>
                <div className={man.lop || undefined}>
                    <Outlet />
                </div>
            </RanhGioiLoi>
        </Shell>
    );
}

/** Mỗi lần mở /hoc (kể cả bấm "Học tiếp" ngay trong trang học) là một phiên mới. */
function HocRoute() {
    const { key } = useLocation();
    return <Hoc key={key} />;
}

/** Mỗi lần mở một lượt làm bài là một lượt mới (kể cả bấm lại cùng đường dẫn). */
function KhoaTheoDuong({ children }: { children: (key: string) => ReactNode }) {
    const { key } = useLocation();
    return children(key);
}

/** Các màn hình của app học; phiên học (/hoc) và lượt làm bài chiếm cả màn hình, không có thanh điều hướng. */
export function AppRoutes() {
    return (
        <>
        <Routes>
            <Route path="hoc" element={<HocRoute />} />
            <Route path="bai-tap/lam" element={<KhoaTheoDuong>{(k) => <LamBai key={k} />}</KhoaTheoDuong>} />
            <Route path="bai-tap/dien-cau" element={<KhoaTheoDuong>{(k) => <DienCau key={k} />}</KhoaTheoDuong>} />
            <Route path="bai-tap/chia-dong-tu" element={<KhoaTheoDuong>{(k) => <ChiaDongTu key={k} />}</KhoaTheoDuong>} />
            <Route path="khoa-hoc/:chuong/:phan/hoc" element={<HocBai />} />
            <Route path="khoa-hoc/xep-trinh-do" element={<XepTrinhDo />} />
            <Route path="de-luyen/:id/thi" element={<Cho><TrinhThi /></Cho>} />
            <Route element={<ShellLayout />}>
                <Route index element={<Navigate to="/hom-nay" replace />} />
                <Route path="hom-nay" element={<HomNay />} />
                <Route path="anh-hom-nay" element={<AnhHomNay />} />
                <Route path="lo-trinh" element={<LoTrinh />} />
                <Route path="lo-trinh/:id" element={<ModuleLoTrinh />} />
                <Route path="khoa-hoc" element={<KhoaHoc />} />
                <Route path="khoa-hoc/:chuong" element={<ChuongKhoaHoc />} />
                <Route path="khoa-hoc/:chuong/:phan" element={<PhanKhoaHoc />} />
                <Route path="chu-de" element={<ChuDeIndex key="chu-de" />} />
                <Route path="cap-do" element={<Navigate to="/chu-de" replace />} />
                <Route path="giao-tiep" element={<ChuDeIndex key="giao-tiep" kieu="giao-tiep" />} />
                <Route path="chu-de/:ma" element={<ChuDe />} />
                <Route path="tu/:ma" element={<TheTu />} />
                <Route path="ngu-phap" element={<NguPhap />} />
                <Route path="ngu-phap/:slug" element={<BaiNguPhap />} />
                <Route path="bai-tap" element={<BaiTap />} />
                <Route path="bai-tap/bo" element={<BaiTapBo />} />
                <Route path="so-nhieu" element={<SoNhieu />} />
                <Route path="nghe" element={<Nghe />} />
                <Route path="nghe/:id" element={<KhoaTheoDuong>{(k) => <ChepChinhTa key={k} />}</KhoaTheoDuong>} />
                <Route path="nghe/:id/tu-vung" element={<Cho><TuVungBaiNghe /></Cho>} />
                <Route path="nghe/:id/cau-hoi" element={<Cho><NgheHieu /></Cho>} />
                <Route path="nghe/:id/loi-thoai" element={<Cho><LoiThoai /></Cho>} />
                <Route path="doc" element={<DanhSachDoc />} />
                <Route path="doc/:id" element={<BaiDoc />} />
                <Route path="viet" element={<DanhSachViet />} />
                <Route path="viet/:id" element={<Cho><BaiViet /></Cho>} />
                <Route path="noi" element={<DanhSachNoi />} />
                <Route path="noi/:id" element={<Cho><BaiNoi /></Cho>} />
                <Route path="noi/doc-theo" element={<Cho><DocTheo /></Cho>} />
                <Route path="noi/doc-theo/:nhom" element={<Cho><NhomDocTheo /></Cho>} />
                <Route path="noi/bo-de" element={<Cho><BoDeNoi /></Cho>} />
                <Route path="noi/bo-de/:ma" element={<Cho><BoDeNoiChiTiet /></Cho>} />
                <Route path="de-luyen" element={<DanhSachDe />} />
                <Route path="de-luyen/:id" element={<DeLuyen />} />
                <Route path="de-luyen/:id/ket-qua/:luot" element={<KetQuaThi />} />
                <Route path="dong-tu" element={<DongTuBang />} />
                <Route path="tra-tu" element={<TraTu />} />
                <Route path="so-tay" element={<SoTay />} />
                <Route path="bo-the" element={<BoThe />} />
                <Route path="bo-the/:id" element={<BoTheChiTiet />} />
                <Route path="thanh-tich" element={<ThanhTich />} />
                <Route path="cai-dat" element={<CaiDat />} />
                <Route path="cai-dat/:nhom" element={<CaiDat />} />
                <Route path="goi" element={<Goi />} />
                <Route path="don/:id" element={<Don />} />
                <Route path="bai-tap/viet-cau" element={<KhoaTheoDuong>{(k) => <VietCau key={k} />}</KhoaTheoDuong>} />
                <Route path="hoi-ai" element={<Cho><HoiAi /></Cho>} />
                <Route path="hoi-ai/tro-chuyen/:ma" element={<Cho><CuocTroChuyen /></Cho>} />
                <Route path="hoi-ai/bai-hoc/:id" element={<Cho><XemBaiHocAi /></Cho>} />
                <Route path="lien-he" element={<Cho><LienHe /></Cho>} />
                <Route path="lien-he/:id" element={<Cho><YeuCau /></Cho>} />
                <Route path="tro-giup" element={<Cho><TroGiup /></Cho>} />
                <Route path="*" element={<KhongThay />} />
            </Route>
        </Routes>
        <ThanhNhap />
        </>
    );
}

export default function App() {
    return (
        <StoreProvider>
            <TaiKhoanProvider>
                <BrowserRouter basename="/app">
                    <AppRoutes />
                </BrowserRouter>
            </TaiKhoanProvider>
        </StoreProvider>
    );
}
