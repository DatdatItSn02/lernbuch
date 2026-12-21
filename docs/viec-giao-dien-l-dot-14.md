# Giao diện L, đợt 14: hiện ảnh chụp thật của thẻ từ

Viết và làm 21/12/2026 (Opus), nhánh `work/giao-dien-l`. Người dùng 21/12 (23:45): "duyệt cách hiện ảnh, viết file việc và làm đợt 14".

Dữ liệu ảnh do phiên Ảnh thẻ từ làm (`docs/ke-hoach-anh-tu-vung.md`, lệnh `app:nap-anh-tu`, workflow `nap-anh-tu`): thẻ có ảnh lưu `cards.image = p-<mã>`; mỗi ảnh hai file cùng khung cho mọi thẻ, `/anh-tu/<mã>.jpg` 640 × 480 (4:3) và `/anh-tu/<mã>-v.jpg` 96 × 96 (`KhoAnhTu::url`). Lô A1 có 260 ảnh. Đợt này chỉ là phần hiện ảnh; chưa nạp ảnh trên web thật thì màn hình không đổi gì.

## 1. Cách hiện (đề xuất của Fable 19/12, người dùng duyệt 21/12; chỉnh theo dữ liệu đã có)

1. **Không bao giờ có ô trống** hay hình thay thế: thẻ không ảnh, hay ảnh tải lỗi (mất mạng, file thiếu) thì không có ô.
2. **Danh sách từ**: ảnh nhỏ vuông 48px ở cuối dòng (Chủ đề: cuối ô nghĩa; Tra từ, Sổ tay, Bộ thẻ: cuối dòng). Chủ đề đang che cột tiếng Việt thì ảnh ẩn theo, vì ảnh lộ nghĩa.
3. **Thẻ học Flashcard**: có ảnh thì khung 4:3 rộng hết thẻ ở nửa trên, từ ở dưới. Khung giữ chỗ trước khi ảnh tải (ảnh đã cắt sẵn một khung) nên màn không nhảy. Các chế độ đoán (Quiz, Nghe, Gõ, Ghép cặp, Hỗn hợp, Câu) **không** hiện ảnh vì ảnh lộ đáp án.
4. **Trang một thẻ** (`/tu/{id}`): khung 4:3 đầu trang, trên tên từ.
5. Ảnh là trang trí cạnh chữ đã viết (`alt=""`), ảnh nhỏ tải lười (`loading="lazy"`).
6. Không làm ở đợt này (ghi lại để người dùng biết): thẻ không ảnh vẫn giữ bố cục hiện tại (không đổi cỡ chữ hay thêm câu ví dụ); ô "Học tiếp" và bìa chủ đề vẫn dùng ảnh bìa có sẵn.

## 2. Code

- Máy chủ: `NoiDung::tomTat` trả thêm `image_url`, `image_thumb` khi `image` là `p-…` (mã OpenMoji cũ hay không ảnh thì không có hai khoá). Mọi API trả thẻ (chủ đề, thẻ từ, tra từ, sổ tay, bộ thẻ, phiên học) đi qua hàm này.
- App: `components/AnhTu.tsx` (`AnhThe` khung 4:3, `AnhNho` 48px); `lib/noiDung.ts` thêm hai khoá tuỳ chọn; dùng ở `screens/hoc/CardL.tsx`, `screens/TheTu.tsx` (đầu trang giao diện L), `screens/ChuDe.tsx`, `TraTu.tsx`, `SoTay.tsx`, `BoTheChiTiet.tsx`.
- Test: `tests/Feature/AnhTheApiTest.php`, `components/AnhTu.test.tsx`, thêm ca ở `CardL.test.tsx`, `ChuDe.test.tsx`; thẻ mẫu `das Brötchen` trong `resources/js/test/noiDungGia.ts` có ảnh.

## 3. Thứ tự

- [x] Code, test, CI xanh trên nhánh.
- [x] Lên `main` 22/12 (người dùng đồng ý 03:18).
- [ ] Việc của người dùng: chạy workflow `nap-anh-tu` (phiên Ảnh thẻ từ) để gắn 260 ảnh A1 trên web thật nếu chưa chạy; rồi mở một chủ đề A1 trên điện thoại xem ảnh nhỏ và thẻ học.
