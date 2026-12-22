# Giao diện L, đợt 19: menu "Luyện tập" thành "Kỹ năng"

Fable viết 22/12 (13:40). Người làm: Opus. Nhánh `work/giao-dien-l`.

## 1. Vì sao

Người dùng 22/12 (13:15): menu Luyện tập khá giống nội dung trong Lộ trình. Đã rà:

- Trùng với Lộ trình: bài tập theo chương (làm ngay trong trình học), bài ngữ pháp (trình học dẫn tới từng bài), 288 bài nghe (lấy từ hội thoại của khoá học).
- Chỉ vào được từ Luyện tập: 100 bài đọc, 90 đề viết, Nói (60 bộ đề, đọc theo, nói dài), Đề luyện, bảng động từ, các bài luyện nhanh.

Người dùng chọn **cách 1** (13:18): giữ mục menu, đổi thành "Kỹ năng", chỉ còn Nghe, Đọc, Viết, Nói và thi thử. Bản mẫu: `design/mau/ky-nang.html` (người dùng duyệt 22/12, 14:08).

## 2. Đọc gì trước

Chỉ đọc: file này; bảng "Ai đang giữ gì" của `docs/phoi-hop.md` trên `origin/main`; `design/mau/ky-nang.html`; `screens/luyenTap/BaiTap.tsx` (hàm `LuyenTap`, dòng 245 đến 315); `components/ShellL.tsx` dòng 15 đến 22. Không đọc lại file việc các đợt trước.

## 3. Việc

Không đổi máy chủ, không migration, không xoá route nào.

1. **Tên mục menu.** Giữ khoá `khung.luyenTap`, đổi giá trị: `vi.ts` "Kỹ năng", `en.ts` "Skills". Giữ `to: '/bai-tap'` và danh sách `cung` trong `NAV_L`. Icon đổi `PencilLine` thành `Dumbbell` (lucide).
2. **Màn `/bai-tap`** (hàm `LuyenTap` trong `BaiTap.tsx`) theo bản mẫu:
   - `h1` hiện ra ("Kỹ năng"), một dòng phụ.
   - Lưới ô kỹ năng: Nghe, Đọc, rồi Viết, Nói khi `coTabAi` (như hiện nay). Điện thoại 2 cột, từ `md` 4 cột. Mỗi ô: ảnh ở trên (không chữ trên ảnh, `alt=""`), dải nền `sheet` ở dưới có chữ Đức lớn (`Hören`, `Lesen`, `Schreiben`, `Sprechen`, `lang="de"`, hằng trong code, không vào i18n) và tên theo ngôn ngữ giao diện (`luyenTapL.nghe`…). Tên truy cập của liên kết là tên theo ngôn ngữ giao diện. Ô nghiêng ±1,2 độ, rê chuột thì thẳng lại và nhấc lên (như thẻ ở `KhoiNoi`, đợt 18e); `prefers-reduced-motion` thì không chuyển động.
   - Viết component mới `OKyNang` (trong `screens/luyenTap/`), **không sửa `OAnh`** (các màn khác đang dùng).
   - Nhãn "Nên luyện": gọi `useApi('/hom-nay')`, nếu có `skill_tip` (`lib/hoc.ts` dòng 95) thì ô của kỹ năng đó có nhãn. Lỗi hoặc không có thì không nhãn, không báo lỗi. Bản đồ: `listen` Nghe, `read` Đọc, `write` Viết, `speak` Nói.
   - Ô thi thử: nền `box`, chữ Đức `Prüfung`, dòng phụ, nút vàng; ảnh `lt-de` nằm bên phải, không chữ trên ảnh. Dẫn tới `/de-luyen`. Cả ô là một liên kết.
   - Luyện nhanh: giữ đủ sáu ô và điều kiện hiện như bây giờ (Trộn câu, Điền câu, Động từ, Số nhiều, Viết câu, Câu sai). Điện thoại 3 cột. Ô Câu sai nền `danger-tint`.
   - Cuối trang một dòng nhỏ: "Cần tra lại?" rồi hai liên kết `/ngu-phap` và `/bai-tap/bo` (chỉ khi `coBo`). Hai ô ảnh Ngữ pháp và Bài tập bỏ khỏi lưới; hai màn đó giữ nguyên.
   - Từ `lg`: ô thi thử và Luyện nhanh nằm cạnh nhau như bản mẫu.
3. **Chữ mới** vào `luyenTapL` của `vi.ts` và `en.ts` (thêm ở cuối khối): `phu`, `nenLuyen`, `thiThuPhu`, `vaoThiThu`, `traLai`, `baiTapChuong`. Không viết chữ Việt trong code React.
4. Banner các thư viện (`BannerTrang … tenVe={t('khung.luyenTap')}`) tự thành "Về Kỹ năng": chỉ sửa test.

Bẫy Tailwind: không có `bg-white`, `text-xl`, `border-black`, `rounded-full`; không hình tròn.

## 4. Test (viết rồi chạy trước khi giao)

- `LuyenTap.test.tsx`: có AI thì 4 ô kỹ năng, không AI thì 2; không còn ô Ngữ pháp, Bài tập trong lưới nhưng có hai liên kết cuối trang; `/hom-nay` trả `skill_tip` thì đúng ô có nhãn; `/hom-nay` lỗi thì không nhãn và màn vẫn hiện; `/bai-tap` không có bộ nào thì không có Trộn câu và không có liên kết Bài tập theo chương; `sai = 0` thì không có ô Câu sai.
- `ShellL.test.tsx` dòng 62, 69; `tests/e2e/giao-dien-l.spec.ts` dòng 209 đến 224 và 460 đến 484; `tests/e2e/noi-dung.spec.ts` dòng 166: đổi "Luyện tập" thành "Kỹ năng". Chuỗi "Luyện tập bài này" (`luyen-tap.spec.ts` dòng 58) là chữ khác, giữ nguyên.
- `tools/xem-thu/chup.mjs`: cảnh màn Kỹ năng ở bốn cỡ, axe và kiểm tràn ngang đạt.
- Đẩy nhánh với `[anh]` để có ảnh `app-luyen-tap-*` mới trên `ci-results`.

## 5. Tài liệu và giao

- `docs/huong-dan-lam-viec.md`: một đoạn "Có thêm từ đợt 19 của giao diện L". `docs/viec-giao-dien-l.md` dòng 19. `docs/phoi-hop.md`: ghi file đang giữ lúc bắt đầu, nhả lúc xong.
- Xong trên nhánh, CI xanh thì báo người dùng. **Không đẩy `main` khi chưa được người dùng đồng ý.**

## 6. Người dùng đã quyết (22/12, 14:08)

1. Duyệt bản mẫu, làm đợt 19.
2. **Đề thi trong thư mục "Luyện thi"** (người dùng mở thư mục 22/12 và bảo thêm vào web): chưa nhập. Thư mục có đề mẫu và đề luyện của Goethe (A1 đến C1) và telc (A1 đến B2) kèm âm thanh, cùng hai cuốn luyện nghe B1 của nhà xuất bản. Các file đều ghi rõ giữ bản quyền (telc: "Alle Prüfungsmaterialien, auch einzelne Teile, sind urheberrechtlich geschützt"; Goethe: © Goethe-Institut; hai cuốn B1 có ISBN). Cổng xuất bản của Lernbuch cũng đòi nguồn `allowed` có giấy phép. Ba hướng đã nêu với người dùng: (a) xin phép bằng văn bản rồi mới nhập; (b) soạn đề mới theo đúng định dạng từng kỳ thi (số phần, số câu, thời gian, thang điểm), nội dung tự viết, phần nghe đọc bằng giọng máy (`tts`); (c) trang "Đề chính thức" chỉ dẫn link tới trang tải của Goethe và telc, kèm đồng hồ và phiếu trả lời trống. **Người dùng chọn (b)**: soạn đề mới. File việc riêng, chưa viết; không chép câu, bài đọc, lời thoại hay hình từ các file trong thư mục "Luyện thi".

## 7. Khác với kế hoạch

- Tên truy cập của ô kỹ năng là "Hören Nghe" (chữ thấy được phải nằm trong tên, WCAG 2.5.3), không chỉ "Nghe".
- Dòng phụ của ô thi thử là "Làm đề có giờ, xem điểm từng phần.": không phải đề nào cũng quy đổi theo thang của kỳ thi nên không ghi như bản mẫu.
- Màn hẹp hơn 360px thì ẩn mũi tên để "Schreiben", "Sprechen" không bị ngắt.
