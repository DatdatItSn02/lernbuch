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
| Giao diện L | `work/giao-dien-l` | Làm lại giao diện theo mẫu L mới; đang ở đợt 1 (`docs/viec-giao-dien-l-dot-1.md`) | `design/**`, `resources/css/**`, `DESIGN.md`, `app/Support/GiaoDien.php` (mới), `app/Filament/Pages/TrangGiaoDien.php` (mới) | 11/12 |
| Nội dung và luyện tập | `work/tu-nghe-doc` | `docs/viec-tu-nghe-doc.md`: **code xong, chờ người dùng đồng ý đưa lên `main`** (và cập nhật carbon, commonmark qua `deps/**` cho `composer audit`) | `app/Support/NhapModule/**`, `app/Filament/Concerns/CoNhapJson.php`, `app/Support/Doc/BaiDoc.php`, `app/Models/ReadingQuestion.php`, `resources/js/app/screens/nghe/LoiThoai.tsx`, `ChepChinhTa.tsx`, `components/CauHoiTracNghiem.tsx`, `components/GiaiThich.tsx`, `screens/hoc/PhienLuyen.tsx`, `import/**`, 11 trang `List*.php` của nội dung, bước Đóng gói trong `.github/workflows/ci.yml`; tài khoản thử 38 | 11/12 |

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
