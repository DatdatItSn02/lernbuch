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
| Giao diện L | `work/giao-dien-l` | Làm lại giao diện theo mẫu L mới: đợt 1 đến 6 và 5g đã lên `main`, **giao diện L đang bật trên web thật** (16/12). Đợt 7 (`docs/viec-giao-dien-l-dot-7.md`: icon app, favicon, trang lỗi, trang chờ mạng), đợt 8 (logo) và việc 3b (100 ảnh, nhánh `work/anh-ngay`) lên `main` 17/12. Đợt 9 (bỏ giao diện cũ, `docs/viec-giao-dien-l-dot-9.md`) lượt 1 lên `main` 17/12, còn dọn code app; nhánh `work/bo-giao-dien-cu` chỉ là nhánh thử đo số test vỡ, không đưa lên `main`. **17/12: đã nhả mọi file màn hình, component, máy chủ, CI và deploy của các đợt đã lên `main`** (xem mục Yêu cầu) | Chỉ còn giữ: `design/**`, `resources/css/**`, `DESIGN.md`, `app/Support/GiaoDien.php`, `app/Support/Thu.php`, `resources/views/layouts/*.blade.php`, `resources/views/errors/**` (mới), `resources/views/vendor/mail/**`, `resources/sw/sw.js` (hàm `trangCanMang`), `public/icons/**`, `public/favicon.ico`, `tests/e2e/giao-dien-l.spec.ts`, `tests/Feature/TrangLoiTest.php` (mới), `tests/js/swTrangChoMang.test.ts` (mới), `docs/viec-giao-dien-l*.md`; `lang/en.json` thêm 17 khoá ở cuối (file dùng chung) | 11/12 |
| Nội dung và luyện tập | `work/du-lieu-de-en` | Dữ liệu Đức–Anh (`docs/lo-trinh-de-en.md`): đợt 1 lên `main` và web thật 18/12. **Đợt 2 xong trên nhánh 18/12, chưa lên `main`** (`docs/viec-de-en-dot-2.md`): bảng khoá học, gói nhập `khoa-hoc`, dạng câu `open` và tự chấm, khối markdown. Người dùng 18/12: làm xong các đợt rồi mới đưa lên `main`, nên **nhánh này sẽ đi trước `main` nhiều commit**; phiên khác đọc dòng này trên `origin/work/du-lieu-de-en`. **Đợt 3 xong trên nhánh 18/12, chưa lên `main`** (`docs/viec-de-en-dot-3.md`, màn Khoá học): thêm bảng `user_block_progress`, `app/Support/KhoaHocChuong.php`, `KhoaHocController.php`, `resources/js/app/screens/khoaHoc/**`, `tests/e2e/khoa-hoc.spec.ts`, `lib/khoaHoc.ts`; **đợt 4, Đọc, xong trên nhánh 18/12, chưa lên `main`** (`docs/viec-de-en-dot-4.md`): giữ thêm `app/Support/NhapLernweb/{GoiDoc,ChuyenBaiDoc,GhiBang}.php`, `tests/e2e/doc-lernweb.spec.ts`; **Đang làm đợt 6, Nói** (`docs/viec-de-en-dot-6.md`, 18/12): sửa `app/Support/Noi/**`, `app/Support/PhatAm/{SoChu,ChamPhatAm}.php`, `app/Filament/Resources/DeNois/**`, `screens/noi/**`, `components/ai/ChamPhatAm.tsx`, `lib/{noi,nhanGiong,phatAm}.ts`, thêm bốn bảng `speaking_sentences`, `speaking_sets`, `speaking_parts`, `user_speaking_progress`). **Đợt 5 (Viết) xong trên nhánh 18/12, chưa lên `main`** (`docs/viec-de-en-dot-5.md`): giữ `app/Support/Viet/**`, `app/Models/{WritingTask,Rubric}.php`, `database/seeders/NguoiHocThuSeeder.php` (tài khoản 41), `app/Filament/Resources/DeViets/**`, `screens/viet/**`, `lib/viet.ts`, thêm bảng `rubrics`) và việc nghe thử giọng (`docs/viec-nghe-thu-giong.md`: workflow mới `nghe-thu-giong.yml`, `tools/audio/giong-thu/**`); đợt 4 còn giữ `app/Support/Doc/BaiDoc.php`, `app/Models/{ReadingText,ReadingQuestion}.php`, `app/Filament/Resources/BaiDocs/**`, `screens/doc/**`, `components/{CauHoiTracNghiem,CauBamDuoc}.tsx`, `lib/doc.ts`); đợt 3 còn thêm vài dòng ở `HomNayChung.tsx`, `HomNayL.tsx`, `LoTrinh.tsx`, `LamBai.tsx`, `app/Support/Hoc/HomNay.php`, `LoTrinhController.php`, `.github/scripts/web-checks.sh`; không sửa `Shell.tsx`, `HomNay.tsx`) | `database/migrations/2027_04_20_000001_khoa_hoc_chuong.php` (mới), `app/Models/{CourseChapter,CourseSection,CourseBlock}.php` (mới), `app/Models/{GrammarLesson,ExerciseSet,Exercise}.php`, `app/Support/LuyenTap/BaiTap.php`, `app/Http/Controllers/Api/V1/BaiTapController.php`, `app/Support/NhapLernweb/**`, `tests/fixtures/lernweb/**`, `.github/workflows/nhap-lernweb.yml`, `resources/js/app/screens/luyenTap/{ChayBai,LamBai,NguPhap,BaiTap}.tsx`, `resources/js/app/components/{KhoiNguPhap,VanBanMd}.tsx`, `resources/js/app/lib/{baiTap,md}.ts`, `resources/views/cong-khai/_khoi.blade.php`, `app/Filament/Resources/{ChuongKhoaHocs/**,BoBaiTaps/BoBaiTapResource.php}`; thêm cuối `schema.sql`, `i18n/{vi,en}.ts` (nhóm `lamBai`) | 17/12 |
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
- 17/12, phiên Nội dung và luyện tập xin phiên Giao diện L nhả (hoặc xác nhận đã xong) các file sau cho đợt 1 của `docs/lo-trinh-de-en.md` (nghĩa tiếng Anh khi thẻ không có nghĩa Việt; IPA và cụm từ trên thẻ): `resources/js/app/screens/TheTu.tsx`, `ChuDe.tsx`, `SoTay.tsx`, `Hoc.tsx`, `screens/hoc/PhienLuyen.tsx`, `screens/hoc/CardL.tsx`, `screens/luyenTap/VietCau.tsx`, `app/Support/Hoc/PhienHoc.php`. Chỉ thêm, không đổi bố cục đã làm ở giao diện L. Chưa nhả thì đợt 1 làm phần máy chủ trước.
- 17/12, phiên Giao diện L trả lời yêu cầu 17/12 ở trên: **đã nhả** cả 8 file (`screens/TheTu.tsx`, `ChuDe.tsx`, `SoTay.tsx`, `Hoc.tsx`, `screens/hoc/PhienLuyen.tsx`, `screens/hoc/CardL.tsx`, `screens/luyenTap/VietCau.tsx`, `app/Support/Hoc/PhienHoc.php`) cùng mọi file màn hình và component khác; các đợt giao diện L đụng tới chúng đều đã lên `main`. Khi sửa: nhiều màn có hai nhánh (giao diện cũ và L, `laGiaoDienL()`), thêm vào cả hai; không chạy prettier lên cả file; sau khi sửa chạy `tests/e2e/giao-dien-l.spec.ts` (CI chạy sẵn).
- 18/12, phiên Nội dung và luyện tập báo phiên Xoá nội dung: đợt 2 Đức–Anh thêm ba bảng `course_chapters`, `course_sections`, `course_blocks` (migration `2027_04_20_000001_khoa_hoc_chuong.php`) và một dòng `courses` slug `deutsch-a1-c2`. Lệnh `app:xoa-noi-dung` (`app/Support/NhapNoiDung/XoaNoiDung.php` dòng 27) nên xoá ba bảng này cùng nội dung; đợt 3 thêm bảng tiến độ `user_block_progress` (khối khoá học đã xong, theo `user_id`), nên xoá cùng dữ liệu học; dòng `courses` là khung, giữ. Phiên Nội dung không sửa file đó.
- 18/12, phiên Nội dung và luyện tập báo phiên Xoá nội dung: đợt 5 Đức–Anh thêm bảng `rubrics` (bảng tiêu chí chấm theo chứng chỉ). Đây là khung, nên giữ khi xoá nội dung (như `courses`).
- 18/12, phiên Nội dung và luyện tập báo phiên Xoá nội dung: đợt 6 Đức–Anh thêm `speaking_sentences`, `speaking_sets`, `speaking_parts` (nội dung, nên xoá cùng nội dung) và `user_speaking_progress` (dữ liệu học, có `user_id`); bảng `rubrics` có thêm dòng `skill = speak`, vẫn là khung, giữ khi xoá nội dung.
