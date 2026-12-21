# Giao diện L, đợt 16: gộp Tiến độ vào cuối màn Hôm nay

Làm 21/12/2026 (Opus), nhánh `work/giao-dien-l`.

**Người dùng 21/12 (12:43):** "tại trang hôm nay tôi muốn khi kéo xuống sẽ là trang tiến độ. hãy gộp 2 trang này lại thay vì tách ra làm 2 trang".

## Đã làm

- `screens/ThanhTich.tsx`: phần thân tách thành `KhoiTienDo` (khung 720px, `id="tien-do"`, tiêu đề h2 "Tiến độ", phần tiến độ học `TienDoHoc`, chuỗi và đóng băng, xu khi `HIEN_XU`, huy hiệu). Ở giao diện L, `/thanh-tich` chuyển về `/hom-nay#tien-do`; giao diện cũ vẫn là trang Thành tích như trước (kể cả lúc đang tải không có tiêu đề).
- `screens/HomNayL.tsx`: đặt `KhoiTienDo` dưới phần Hôm nay; đường có `#tien-do` thì cuộn tới khối (sau khi Hôm nay có dữ liệu; trình duyệt không có `scrollIntoView` thì thôi). Link "Xem tiến độ" trỏ `#tien-do`.
- `components/ShellL.tsx`: mục Tiến độ của ô Tài khoản trỏ `/hom-nay#tien-do`.
- `components/HomNayChung.tsx`: `ThemHomNay` có `coKhoaHoc`; khối Tiến độ trong Hôm nay không lặp dòng khoá học (đã có thẻ Lộ trình học hay link khoá học ở trên).
- Không bỏ chức năng nào: mọi phần của màn Tiến độ cũ còn nguyên, link cũ tới `/thanh-tich` (huy hiệu mới ở màn Xong phiên, dòng nhắc) vẫn tới đúng chỗ qua chuyển hướng.
- Test: `HomNayL.test.tsx` (khối Tiến độ ở cuối, h1 duy nhất, không lặp link khoá học, `/thanh-tich` cuộn tới khối, Tiến độ lỗi thì Hôm nay vẫn dùng được), `TienDoL.test.tsx`, `ShellL.test.tsx`; e2e `giao-dien-l.spec.ts` (đường cũ chuyển về `/hom-nay#tien-do`, tiêu đề Tiến độ trong khung nhìn).

## Ghi chú

- Tiêu đề các phần bên trong khối (Đường lên đỉnh, Chuỗi, Huy hiệu) giữ h2 như cũ, ngang hàng với h2 "Tiến độ", để không vỡ các e2e và trình đọc màn hình vẫn nhảy theo tiêu đề được.
