# Phối hợp giữa các phiên làm song song

Từ 11/12/2026 có hai phiên Claude cùng làm trên kho này. Hai phiên không nhắn được cho nhau: file này là kênh phối hợp. **Đầu mỗi lượt làm, đọc file này trên `origin/main` và trên nhánh của phiên kia** (`git fetch -q origin && git show origin/<nhánh>:docs/phoi-hop.md`).

## Năm quy tắc

1. **Mỗi phiên một nhánh `work/**`.** Không commit thẳng lên `main`.
2. **Đẩy lên cuối mỗi lượt làm**, kể cả khi chưa xong: việc chưa đẩy thì phiên kia không thấy và không tránh được.
3. **Ghi phần mình đang giữ vào bảng dưới** (sửa dòng của mình, không sửa dòng của phiên kia). File đang có phiên khác giữ thì không sửa; buộc phải sửa thì ghi vào mục "Yêu cầu" rồi báo người dùng.
4. **Cập nhật theo `main` trước mỗi lượt làm** và trước mỗi lần hỏi đưa lên `main`: `git fetch -q origin && git rebase origin/main`. Xung đột gỡ trên nhánh.
5. **Đưa lên `main` từng phiên một, khi người dùng đồng ý**, bằng lệnh đẩy tiến thẳng (`git push origin HEAD:main`, không `--force`). Git từ chối nghĩa là `main` đã đi trước: cập nhật lại theo quy tắc 4 rồi hỏi lại.

## Ai đang giữ gì

| Phiên | Nhánh | Việc | File đang giữ | Từ |
| --- | --- | --- | --- | --- |
| Giao diện L | `work/giao-dien-l` | Làm lại giao diện theo mẫu L mới; đợt 1 (công tắc, màu, phông; mặc định tắt) lên `main` 11/12; đợt 2 (khung app, trang chủ; công tắc vẫn tắt) lên `main` 11/12; đợt 3 (ảnh mỗi ngày) và đợt 4 (Hôm nay mới, Ảnh hôm nay, Tiến độ) lên `main` 12/12 (công tắc vẫn tắt); đợt 4b (`docs/viec-giao-dien-l-dot-4b.md`: phiên học theo mẫu mới) lên `main` 12/12 (công tắc vẫn tắt); đợt 5a (`docs/viec-giao-dien-l-dot-5a.md`) lên `main` 12/12 (công tắc vẫn tắt); đợt 5b (`docs/viec-giao-dien-l-dot-5b.md`) lên `main` 12/12 (công tắc vẫn tắt); đợt 5c (`docs/viec-giao-dien-l-dot-5c.md`: Tiến độ leo núi Alps) lên `main` 12/12 (công tắc vẫn tắt); đợt 5d (`docs/viec-giao-dien-l-dot-5d.md`: Luyện tập và thư viện bốn kỹ năng) lên `main` 16/12 (công tắc vẫn tắt); đợt 5e (`docs/viec-giao-dien-l-dot-5e.md`: Gói của tôi, Lộ trình, khối gập) lên `main` 16/12 (công tắc vẫn tắt); đợt 5f (`docs/viec-giao-dien-l-dot-5f.md`: bảng điểm Viết và Nói, nút AI, đường quay lại ở Hỏi AI) lên `main` 16/12 (công tắc vẫn tắt); đợt 6 (`docs/viec-giao-dien-l-dot-6.md`: lệnh và workflow `giao-dien`) lên `main` 16/12; **giao diện L đang bật trên web thật** (16/12); đợt 5g (`docs/viec-giao-dien-l-dot-5g.md`: thư theo giao diện L, manifest theo công tắc) lên `main` 17/12, vẫn giữ `resources/views/vendor/mail/**`, `app/Support/Thu.php`, `app/Http/Controllers/ManifestController.php`, `resources/sw/manifest.webmanifest`, `app/Notifications/*.php`, `tests/Feature/ThuGiaoDienTest.php`, `tests/Feature/ManifestTest.php`, `tests/Feature/PagesTest.php` (một test); vẫn giữ `components/ThuVienL.tsx`, `components/SauNut.tsx`, `screens/doc/DanhSachDoc.tsx`, `screens/viet/DanhSachViet.tsx`, `screens/noi/DanhSachNoi.tsx`, `screens/de/DanhSachDe.tsx`, `screens/nghe/Nghe.tsx`, `screens/luyenTap/VietCau.tsx`; vẫn giữ `lib/srs.ts`, `lib/chang.ts`, `components/LevelIcon.tsx`, `components/HomNayChung.tsx`, `components/TienDoHoc.tsx`, `components/DuongLenNui.tsx`, `components/PhieuChang.tsx`, `app/Http/Controllers/Api/V1/TienDoController.php`, `app/Support/Hoc/TienDoChang.php`, `public/img/chang/`, và `components/Choice.tsx`, `components/DoiCheDo.tsx`, `components/CauBamDuoc.tsx`, `screens/luyenTap/chung.tsx`, `screens/TraTu.tsx`, `screens/SoTay.tsx`, `screens/ChuDe.tsx`, `screens/BoTheChiTiet.tsx`, `screens/CaiDat.tsx`, và vẫn giữ `database/data/anh-ngay.json`, `.github/workflows/nap-anh.yml`, `screens/TheTu.tsx`, `components/CayChuDe.tsx`, `components/MucLucTrang.tsx`, `screens/CaiDat.tsx`, và vẫn giữ `screens/hoc/PhienLuyen.tsx`, `screens/hoc/chung.tsx`, `screens/hoc/CardL.tsx`, `screens/hoc/KhungTheL.tsx`, `components/Article.tsx`, và các file dưới: `resources/js/app/screens/HomNay.tsx`, `HomNayL.tsx`, `AnhHomNay.tsx`, `ThanhTich.tsx`, `CaiDat.tsx`, `Hoc.tsx`, `components/HomNayChung.tsx`, `AnhNgay.tsx`, `TienDoHoc.tsx`, `lib/anhNgay.ts`, `lib/cheDoGanNhat.ts`, `App.tsx` (một dòng), `app/Support/Hoc/PhienHoc.php`; vẫn giữ tới khi lên `main`: `routes/api.php`, `routes/console.php`, `config/filesystems.php`, `config/anh_ngay.php`, `database/sql/schema.sql`, migration `2027_04_13_000001_anh_moi_ngay.php`, `app/Models/DailyPhoto*.php`, `app/Support/AnhNgay/**`, `app/Filament/Resources/AnhNgays/**`, `HocController.php`, `deploy/remote-deploy.sh`, `deploy/test_remote.py`, `.github/workflows/ci.yml`, `.github/scripts/web-checks.sh`, `tests/e2e/quan-tri.spec.ts`, `ShellL.tsx`, `trang-chu-l.blade.php` | `design/**`, `resources/css/**`, `DESIGN.md`, `app/Support/GiaoDien.php`, `app/Filament/Pages/TrangGiaoDien.php`; đợt 2: `resources/js/app/components/Shell.tsx`, `components/ShellL.tsx` (mới), `lib/giaoDien.ts` (mới), `screens/luyenTap/BaiTap.tsx`, `app/Http/Controllers/TrangChuController.php`, `resources/views/trang-chu-l.blade.php` (mới), `resources/views/layouts/*.blade.php`, `tests/e2e/giao-dien-l.spec.ts`; đợt 1 còn sửa thẻ `<html>` và `theme-color` ở `app.blade.php`, `welcome.blade.php`, `kiem-chu.blade.php`, `layouts/*.blade.php`, thêm một dòng vào `routes/web.php`, `bootstrap/app.php`, `tests/e2e/quan-tri.spec.ts` | 11/12 |
| Nội dung và luyện tập | `work/tu-nghe-doc` | `docs/viec-tu-nghe-doc.md`: **đã lên `main` và web thật 11/12** (commit `1a4091c`, kèm carbon 3.15.2, commonmark 2.10.12, laravel/framework 13.46.0). Không còn giữ file nào; phiên Giao diện L đưa lên được: `git fetch && git rebase origin/main`, xung đột chỉ ở `docs/phoi-hop.md`, `docs/huong-dan-lam-viec.md` (giữ cả hai bên) | (không) | 11/12 |
| Xoá nội dung | `work/xoa-noi-dung` | Lệnh `app:xoa-noi-dung` và workflow `xoa-noi-dung`: xoá sạch nội dung, dữ liệu học và audio trên web thật để người dùng nhập lại (người dùng yêu cầu 14/12; giữ ảnh mỗi ngày). Chỉ thêm file mới, không sửa file phiên Giao diện L đang giữ | `app/Console/Commands/XoaNoiDung.php`, `app/Support/NhapNoiDung/XoaNoiDung.php`, `tests/Feature/XoaNoiDungLenhTest.php`, `.github/workflows/xoa-noi-dung.yml`, `docs/nhap-noi-dung.md` (mục "Xoá sạch để nhập lại"); 15/12: `playwright.config.ts` (một dòng `workers` cho CI) | 14/12 |

## File dùng chung: chỉ thêm, không xếp lại

`resources/js/app/i18n/vi.ts`, `en.ts`, `lang/en.json`, `routes/api.php`, `routes/web.php`, `resources/js/app/App.tsx`, `database/sql/schema.sql`, `docs/huong-dan-lam-viec.md`, `CLAUDE.md`, `package.json`, `tests/Pest.php`, `database/seeders/*ThuSeeder.php`.

- Thêm dòng mới ở cuối nhóm của mình; không đổi thứ tự, không định dạng lại dòng của người khác.
- Bảng mới thêm ở cuối `schema.sql`; tài khoản thử mới lấy số kế tiếp sau khi đã cập nhật theo `main`.
- Commit nhỏ cho các file này và đẩy sớm.

## File nóng của giao diện

Phiên Giao diện L sẽ sửa các file sau ở đợt 2 trở đi; trước lúc đó phiên kia sửa bình thường, từ lúc bảng trên ghi tên file thì không sửa nữa:

`resources/js/app/components/Shell.tsx`, `resources/js/app/screens/HomNay.tsx`, `resources/views/welcome.blade.php`, `resources/views/layouts/*.blade.php`.

Ở đợt 1, phiên Giao diện L chỉ sửa trong các file này đúng thẻ `<html …>` và dòng `theme-color` của bốn trang Blade.

## Yêu cầu

(Phiên nào cần phiên kia nhả một file, hoặc cần sửa file phiên kia đang giữ, thì ghi một dòng ở đây: ngày, file, lý do.)

- 14/12, báo phiên Giao diện L (không cần nhả file): web thật bị xoá sạch nội dung và dữ liệu học để người dùng nhập lại; ảnh mỗi ngày giữ nguyên. Trang Hôm nay, Tiến độ sẽ trống cho tới khi nhập lại.
- 15/12, phiên Xoá nội dung sửa một dòng trong `.github/workflows/ci.yml` (phiên Giao diện L đang giữ): `timeout-minutes` của job web 20 → 30. Lý do: repo đã chuyển private nên chạy trên máy 2 nhân, Playwright mất 15,5 phút và job web quá 20 phút dù mọi test đạt, nên không deploy được. Người dùng đã được báo.
