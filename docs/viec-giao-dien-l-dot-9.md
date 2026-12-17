# Giao diện L, đợt 9: bỏ giao diện cũ

Viết 17/12/2026 sau khi người dùng quyết định bỏ giao diện cũ ("bỏ giao diện cũ", 17/12). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md`, `docs/phoi-hop.md` trước. Đây là việc **bỏ một chức năng** (công tắc giao diện, giao diện cũ): người dùng đã đồng ý; không hỏi lại.

**Xong đợt này thì có gì:** chỉ còn một giao diện (L). Không còn công tắc, cookie xem thử, trang quản trị "Giao diện website", lệnh và workflow `giao-dien`; code không còn nhánh `laGiaoDienL()`; CSS không còn bảng màu cũ; test không còn đặt `data-skin`.

**Đã đo (nhánh thử `work/bo-giao-dien-cu`, run 50006181518, 17/12):** cho `GiaoDien::chung()` luôn trả L thì vỡ **39 test PHP** và **26 test trình duyệt** (mỗi test ở cả máy tính và điện thoại, 52 lần). Danh sách:

- PHP: `GiaoDienTest` (6), `GiaoDienLenhTest` (4), `ManifestTest` (3), `ThuGiaoDienTest` (3), `TrangLoiTest` (1), `TrangChuLTest` (2), `TrangChuTest` (2), `NgonNguTest` (6), `BanDichMayChuTest` (1), `CongKhaiTuTest` (2), còn lại xem log run trên. Phần lớn là test kiểm giao diện cũ hoặc kiểm chữ của trang chủ cũ (`welcome.blade.php`).
- Trình duyệt: `app.spec.ts:103` (phông), `chu.spec.ts:74, 80, 94` (phông Be Vietnam Pro, Patrick Hand của giao diện cũ), `g4-tuan2:96`, `g4-tuan4:51`, `g5-tuan1:57`, `g5-tuan3:55`, `g5-tuan4:49, 88`, `g5-tuan5:52`, `g5-tuan6:43`, `g5-tuan7:40`, `g5-tuan8:53`, `g5-tuan9:47`, `giao-dien-l:143, 511`, `hoi-ai:35`, `noi-dung:150`, `tieng-anh:49`, `trang-chu:16`, `tu-nghe-doc:86`, `tuan5:30`, `tuan6:27`, `tuan7:27`. Phần lớn tìm nút, link theo đường đi của giao diện cũ (thanh điều hướng 8 mục, trang chủ cũ).

## Các bước (mỗi bước một lần đẩy, CI xanh rồi mới sang bước sau; lên `main` ở cuối)

### 9a. Chỉ còn L ở máy chủ
- `GiaoDien::chung()` và `cuaRequest()` luôn trả `L`; bỏ cookie xem thử (route `/giao-dien/{ma}`, `GiaoDien::cookie`), trang quản trị `TrangGiaoDien`, lệnh `app:giao-dien`, workflow `giao-dien.yml`, `GiaoDienLenhTest`. **Không xoá dòng `he_thong.giao_dien` trong `settings`** (dữ liệu, để yên).
- `welcome.blade.php` (trang chủ cũ) bỏ; `/` luôn là `trang-chu-l`. Chữ và số liệu mà `TrangChuTest`, `BanDichMayChuTest` kiểm ở trang cũ: chuyển kiểm sang trang L nếu trang L có, không thì bỏ kiểm đó (ghi lại ở mục 5).
- Sửa 39 test PHP theo đúng hành vi mới (giữ trường hợp lỗi: cookie lạ, dòng settings lạ thì vẫn L).

### 9b. Test trình duyệt
- Sửa 26 test ở trên cho giao diện L: đường đi qua thanh 4 mục (Hôm nay, Chủ đề, Luyện tập, Tra từ) và ô tài khoản; phông Wix Madefor (`chu.spec.ts`). Không xoá test chỉ vì khó sửa; test kiểm riêng giao diện cũ thì bỏ.
- Bỏ mọi `dataset.skin = 'l'` trong `tests/e2e/*.ts`.

### 9c. Dọn code giao diện cũ
- 46 chỗ `laGiaoDienL()` trong 34 file: giữ nhánh L, bỏ nhánh cũ; bỏ hàm `laGiaoDienL` khi hết chỗ dùng. Component chỉ dùng cho giao diện cũ (vd `Shell.tsx` nếu `ShellL.tsx` thay hết) thì xoá.
- `design/tokens.css`: đưa giá trị của khối `[data-skin="l"]` lên `:root` (sáng, tối, tương phản cao), bỏ khối cũ; `resources/css/app.css`: bỏ tiền tố `[data-skin="l"]`, bỏ lớp chỉ dùng cho giao diện cũ (`lb-le`, `lb-vo`, bộ màu theo mùa...). Chạy `design/palette_check.py` sau khi đổi.
- Thẻ `<html data-skin="l">` trong Blade bỏ; `GiaoDien::mauThanh`, `mauNen` chỉ còn màu L; `Thu::moi()` luôn dùng theme `lernbuch-l`.
- Trang quản trị Filament đổi `MauQuanTri` sang màu L (xanh mực) nếu còn thời gian; không thì ghi vào mục 5.

### Kiểm và lên `main`
- CI xanh cả hai job; `tests/e2e/giao-dien-l.spec.ts` (`kiemMan`: axe và tràn ngang) phải còn chạy trên mọi màn.
- Lên `main` theo luật thường; sau deploy kiểm `/`, `/dang-nhap`, `/vi/preise` không còn `data-skin` mà vẫn đúng màu L.
- Ghi vào `docs/huong-dan-lam-viec.md`: không còn công tắc giao diện; các đoạn "Có thêm từ đợt …" nói về công tắc thì sửa cho đúng.

## 5. Ghi chú khi làm

- 17/12, lượt 1 (9a + 9b + phần CSS của 9c):
  - `GiaoDien` chỉ còn L (`chung()`, `cuaRequest()` luôn trả L); đã bỏ `XemThuGiaoDienController` và route `/giao-dien/{ma}`, `TrangGiaoDien` và view, lệnh `GiaoDienLenh`, workflow `giao-dien.yml`, `GiaoDienLenhTest`, trang chủ cũ `welcome.blade.php`, cookie `giao_dien` khỏi danh sách không mã hoá. Dòng `he_thong.giao_dien` trong `settings` để yên.
  - **Thẻ `<html>` vẫn mang `data-skin="l"`**: app học còn đọc nó (`laGiaoDienL()`) cho tới khi gỡ nhánh cũ trong 34 file (bước 9c phần app, lượt sau). Vì vậy test PHP kiểm `<html lang="vi"` không đóng ngoặc.
  - CSS: giá trị của bốn khối `[data-skin="l"…]` thành giá trị gốc trong `@theme`, `:root`, `[data-theme="dark"]`, hai khối tương phản cao; bỏ mọi tiền tố `[data-skin="l"]` ở `app.css`. `palette_check.py` bỏ phần kiểm riêng giao diện L (bảng gốc giờ là L): 98/98 và 98/98 cặp đạt.
  - Trang kiểm chữ dùng Wix Madefor Text, Display (có sẵn ẞ, không cần font dự phòng); manifest mẫu mang màu L.
  - Sửa 26 test trình duyệt theo đường đi của L: Tiến độ (`/app/thanh-tich`) thay Hôm nay cho lộ trình, câu sai, chuỗi, huy hiệu; ô Tài khoản cho Hỏi AI, Sổ tay, Cài đặt; nút "Đổi chế độ", "Viết thẻ mới", "Thêm đường dẫn"; ô lọc bấm thay ô chọn; dòng thư viện là một link (tên + dòng phụ + kết quả).
- Lượt 1 lên `main` 17/12. CI: lỗi chập chờn đã biết (`HieuNangAiTest`, `HieuNangHocTest`, `quan-tri.spec.ts` nền tối) chạy lại thì đạt. Thêm: chữ nghiêng tiếng Việt dùng Be Vietnam Pro (Wix nghiêng thiếu chữ có dấu).
- **Còn lại (lượt 2)**: cho `laGiaoDienL()` luôn đúng rồi gỡ nhánh cũ trong 34 file; đo trước: 85 test Vitest vỡ (phần lớn là test kiểm giao diện cũ: bỏ; test của màn Hôm nay, Gói, Thành tích, Tuần 5, 6, 7 cũ: chuyển sang màn L tương ứng). Sau đó bỏ `data-skin` khỏi Blade và các test PHP, e2e còn đặt nó.
