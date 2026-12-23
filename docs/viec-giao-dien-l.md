# Làm lại giao diện theo mẫu L mới: lộ trình

Người dùng duyệt 11/12/2026. Kế hoạch đầy đủ và mẫu vẽ nằm ở hai tài liệu của người dùng trên claude.ai ("Kế hoạch thiết kế lại giao diện Lernbuch theo mẫu L mới" và canvas "Lernbuch: các hướng thiết kế lại", trang "L mới"); file này ghi phần Claude cần khi code. Nhánh `work/giao-dien-l`. Luật chung: `docs/huong-dan-lam-viec.md`; phối hợp với phiên kia: `docs/phoi-hop.md`.

## Quyết định đã chốt

1. **Giao diện mới nằm sau một công tắc** (`<html data-skin="l">`). Web thật giữ giao diện cũ cho tới đợt 6; test và bộ ảnh chụp cũ chạy ở giao diện cũ.
2. Mẫu L: nền ngà sáng, chữ xanh mực, màu mơ làm màu nhấn; phông Wix Madefor Text và Display; ảnh chụp thật; mỗi màn một việc chính và một nút chính.
3. Thanh điều hướng 4 mục: Hôm nay, Chủ đề, Luyện tập (gộp Ngữ pháp, Bài tập, Nghe, Nói, Đọc, Viết, Đề luyện), Tra từ. Sổ tay, Hỏi AI, Tiến độ, Cài đặt vào ô tài khoản. Đường dẫn các màn giữ nguyên.
4. Hôm nay chỉ giữ lời chào, thẻ chính (ảnh mỗi ngày, số thẻ, nút Bắt đầu học), mục tiêu ngày. Lịch 14 ngày, sáu mức thẻ, chuỗi, huy hiệu, câu sai sang màn Tiến độ; số từ mới mỗi lượt sang Cài đặt.
5. Giao diện tối giữ. Bộ màu theo mùa bỏ ở giao diện L.
6. Ảnh mỗi ngày: một ảnh chung mỗi ngày cho mọi người, đổi lúc 0 giờ theo múi giờ người học, tối đa 3 từ mỗi ảnh (từ lưu chữ của chính nó, nối với thẻ theo chữ lúc đọc); ba bảng mới `daily_photos`, `daily_photo_words`, `daily_photo_days`; trang quản trị thêm, sửa ảnh và lịch 14 ngày. Không hiện nguồn, tác giả, giấy phép; form không bắt nhập (chỉ có ô ghi chú nguồn cho quản trị). Bộ đầu 100 ảnh miễn phí kèm từ, chỉ lấy ảnh không buộc ghi tên tác giả.
7. Logo: người dùng giao Claude tự vẽ (17/12): dấu "L." (nền xanh mực, chữ L ngà, chấm mơ) và chữ Lernbuch bằng Wix Madefor Display 800, ở `design/logo/` (`ve.py` sinh `dau.svg`, `logo.svg`, `logo-toi.svg` và `public/logo/dau.svg`).
8. Database chỉ thêm (migration mới, thêm vào cuối `schema.sql`); không đổi, không xoá cột cũ.

## Các đợt

| Đợt | Việc | File việc | Tình trạng |
| --- | --- | --- | --- |
| 0 | Vẽ nốt các màn còn lại trên canvas, người dùng duyệt | (không code) | đang làm, không chặn đợt 1 |
| 1 | Nền: công tắc giao diện, bảng màu L (sáng, tối, tương phản cao), phông, bo góc, bóng | `docs/viec-giao-dien-l-dot-1.md` | xong, lên `main` 11/12 (công tắc tắt) |
| 2 | Khung và trang chủ: thanh trên có logo, thanh dưới 4 mục, ô tài khoản; trang chủ ảnh nền | `docs/viec-giao-dien-l-dot-2.md` | xong, lên `main` 11/12 (công tắc tắt) |
| 3 | Ảnh mỗi ngày: bảng, lịch, kho file, API, quản trị, lệnh nạp, ảnh nền trang chủ L | `docs/viec-giao-dien-l-dot-3.md` | xong, lên `main` 12/12 (công tắc tắt) |
| 3b | Tìm và nạp 100 ảnh mẫu kèm từ vựng | `database/data/anh-ngay.json` | xong, lên `main` 17/12: 99 ảnh CC0 từ Wikimedia Commons (phần lớn là ảnh gốc Unsplash thời CC0) cộng ảnh có sẵn; tìm bằng workflow `tim-anh` (`tools/anh-ngay/`), nạp bằng workflow `nap-anh`; **đã nạp và bật trên web thật 17/12** (run 50021930531: tạo mới 99, kho 69,3 trên 200 MB). Lịch 14 ngày đã xếp sẵn trước đó vẫn là ảnh cũ: muốn đổi sớm thì vào quản trị Ảnh mỗi ngày → Lịch ảnh → Bốc lại từng ngày |
| 4 | Hôm nay mới (ảnh của ngày, đổi chế độ), màn Ảnh hôm nay, Tiến độ, số từ mới sang Cài đặt | `docs/viec-giao-dien-l-dot-4.md` | xong, lên `main` 12/12 (công tắc tắt) |
| 4b | Phiên học theo mẫu mới: khung thẻ phẳng, Flashcard, đáp án của sáu chế độ luyện | `docs/viec-giao-dien-l-dot-4b.md` | xong, lên `main` 12/12 (công tắc tắt) |
| 5a | Một ảnh mẫu lên web thật (workflow `nap-anh`); đầu trang Thẻ từ, cây Chủ đề, mục lục Cài đặt | `docs/viec-giao-dien-l-dot-5a.md` | xong, lên `main` 12/12 (công tắc tắt) |
| 5b | Ô chọn và nút sao bo tròn; học chủ đề, bộ thẻ gọn lại; bỏ ô trùng ở Cài đặt | `docs/viec-giao-dien-l-dot-5b.md` | xong, lên `main` 12/12 (công tắc tắt) |
| 5c | Trang Tiến độ theo chủ đề leo núi Alps: sáu chặng thay hình cây, phiếu chặng có ảnh thật, lịch 14 ngày thành biểu đồ cột | `docs/viec-giao-dien-l-dot-5c.md` | xong, lên `main` 12/12 (công tắc tắt) |
| 5d | Luyện tập chia hai nhóm; thư viện Nghe, Đọc, Viết, Nói, Đề luyện theo một kiểu (ô lọc bo tròn, dòng bấm được, kết quả trong ô nhỏ); form thêm đường dẫn sau nút | `docs/viec-giao-dien-l-dot-5d.md` | xong, lên `main` 16/12 (công tắc tắt) |
| 5e | Gói của tôi trên điện thoại (bảng so sánh xếp lại, gói bán thành ô, đơn thành dòng); Lộ trình (ô bấm chọn nhánh, nút Học tiếp, dòng bấm được); mũi tên cho khối gập | `docs/viec-giao-dien-l-dot-5e.md` | xong, lên `main` 16/12 (công tắc tắt) |
| 5f | Bảng điểm Viết và Nói xếp lại trên điện thoại; nút AI có biểu tượng không dính chữ (cả hai giao diện); đường quay lại ở Hỏi AI. Hỏi AI và các màn làm bài đã chụp 16/12, không cần sửa gì thêm | `docs/viec-giao-dien-l-dot-5f.md` | xong, lên `main` 16/12 (công tắc tắt) |
| 5g | Thư (email) theo giao diện L (theme `lernbuch-l`, tạo thư qua `Thu::moi()`); manifest thành route, `theme_color` và `background_color` theo công tắc chung | `docs/viec-giao-dien-l-dot-5g.md` | xong, lên `main` 17/12 (kèm nâng các gói PHP có lỗ hổng 16/12) |
| 6 | Cổng bật công tắc: lệnh `app:giao-dien` và workflow `giao-dien`, test trình duyệt cho trang công khai ở L, rồi bật giao diện L trên web thật | `docs/viec-giao-dien-l-dot-6.md` | xong, lên `main` 16/12; **giao diện L đang bật trên web thật** (kiểm bằng workflow `giao-dien` 16/12) |
| 8 | Logo Lernbuch (người dùng giao Claude tự vẽ 17/12): dấu "L." cạnh chữ Lernbuch ở mọi đầu trang giao diện L, vẽ bằng `design/logo/ve.py` | (không có file việc riêng) | xong, lên `main` 17/12 |
| 10 | Người dùng báo 19/12: sửa nhãn ảnh mỗi ngày hiện hai lần ở điện thoại, đổi chữ trồng cây sang leo núi (màn Xong phiên, tên huy hiệu); thiết kế lại trang Chủ đề cho ít chữ (chọn một nhóm, mục gập mở, vòng tiến độ, bỏ trang Cấp độ) và trang một chủ đề (nút phụ chỉ còn biểu tượng, bộ lọc sau nút Lọc) | `docs/viec-giao-dien-l-dot-10.md` | đã lên `main` 19/12 (bước 1 `d096bad`, bước 2, 3 `dc7a162`) |
| 11 | Người dùng báo 19/12 (09:15): Luyện tập còn rối, ẩn xu, Chủ đề nhiều hình tròn và lỗi bản tối, muốn nhiều ảnh hơn chữ. Luyện tập thành lưới ô ảnh và hàng Luyện nhanh, danh sách bộ bài sang `/bai-tap/bo`; trang con có banner ảnh, tab cấp, dòng chỉ còn tên và kết quả; Chủ đề thành lưới ô ảnh bìa chương (A1 có ảnh), `?muc=`; `HIEN_XU`; ô Học tiếp dùng `box` | `docs/viec-giao-dien-l-dot-11.md` | đã lên `main` 19/12 (bước 1 `a6aaedd`, bước 2 đến 4 `5308c76`) |
| 12 | Người dùng 20/12 (23:56): xem lại giao diện mới, cải thiện UX, nhất là hiệu ứng khi học xong. Màn Xong phiên và tổng kết bài tập có ảnh, giấy rơi, số đếm lên, thanh tiến độ chủ đề, chuỗi 7 ngày (`MungXong`); ảnh ô hiện nhanh hơn; tab nhóm tên ngắn; Ngữ pháp, Nghe gọn; ví dụ ở bảng Động từ | `docs/viec-giao-dien-l-dot-12.md`, bản mẫu `design/mau/xong-phien.html` | xong 21/12: bước 1 lên `main` (`adf5e05`), bước 2 lên `main` cùng ngày |
| 13 | Ảnh bìa cho 60 chương A2 đến C2 (Fable tìm bằng `tim-bia`, chọn vào `bia-chon.json`; Opus chỉ chép ảnh và thêm vào `lib/bia.ts`) | chưa viết | chờ |
| 15 | Người dùng 21/12 (08:22): thiết kế lại nội dung trang giới thiệu cho bắt mắt. Câu trả lời tiếng Đức tự gõ ở đầu trang, thẻ lật từ ảnh của ngày, dải ảnh 12 chương và sáu chặng, lưới ô kỹ năng, khối kết ảnh đỉnh núi; số liệu thật từ database | `docs/viec-giao-dien-l-dot-15.md`, bản mẫu `design/mau/trang-gioi-thieu.html` | xong, lên `main` 21/12 |
| 16 | Người dùng 21/12 (12:43): gộp Tiến độ vào cuối màn Hôm nay (kéo xuống là Tiến độ); `/thanh-tich` chuyển về `/hom-nay#tien-do` | `docs/viec-giao-dien-l-dot-16.md` | lên `main` 21/12 (người dùng đồng ý 16:04) |
| 17 | Người dùng 21/12 (13:29): làm lại các trang gói, thanh toán, mã QR, biên nhận và thư; biên nhận không có tên, địa chỉ, số điện thoại người bán. Ba đợt: 17a (Gói, khối khoá, trang giá), 17b (Đơn ba trạng thái, bản in), 17c (thư biên lai và ba thư về gói) | `docs/viec-giao-dien-l-dot-17.md`, bản mẫu `design/mau/goi-thanh-toan.html` | đã có kế hoạch và bản mẫu 21/12 (thêm đếm ngược, logo ngân hàng trên mã QR; logo 12 ngân hàng đã ở `public/anh/ngan-hang/`), 17b (màn Đơn, đếm ngược, logo trên mã QR) lên `main` 21/12; 17a (màn Gói, khối khoá, trang giá) lên `main` 21/12; 17c (thư biên lai, ba thư về gói) lên `main` 21/12 (người dùng đồng ý trước khi làm, 22:08) |
| 18 | Làm lại các màn luyện tập (người dùng 22/12): nút chính và phím ä ö ü ß nằm trên bàn phím, bài nghe có dòng đang đọc, bài đọc trả lời từng câu và hai cột trên màn rộng, tra chữ gộp trùng và nhận dạng bất quy tắc, micro ở mọi màn Nói, rà ba cỡ màn | `docs/viec-giao-dien-l-dot-18.md`, bản mẫu `design/mau/luyen-tap.html` | kế hoạch và bản mẫu 22/12 (Fable), chia 18a đến 18f; bản mẫu lượt 2 cùng ngày (người dùng: chức năng đúng, giao diện nhàm chán; thêm cảnh ảnh, màn nghe tối kiểu lời bài hát, mục 2b), lượt 3 (chữ không nằm trên ảnh); **người dùng duyệt 22/12, 07:14**; 18a đến 18f lên `main` và web thật 22/12, bản `e3ffa96`; đo tra chữ ở `docs/do-tra-chu.md`; còn việc 67 của người dùng (thử bàn phím trên máy thật) |
| 19 | Người dùng 22/12 (13:15): menu Luyện tập giống Lộ trình; chọn cách 1: đổi thành "Kỹ năng" (Nghe, Đọc, Viết, Nói, thi thử, luyện nhanh), Ngữ pháp và Bài tập theo chương chỉ còn là liên kết cuối trang. Bản mẫu `design/mau/ky-nang.html` | `docs/viec-giao-dien-l-dot-19.md` | lên `main` và web thật 22/12 (bản `5efae00`); đề thi: người dùng chọn soạn đề mới theo định dạng kỳ thi, không nhập đề trong thư mục "Luyện thi" (mục 6) |
| 20 | Đề thi thử tự soạn, đề đầu tiên Goethe-Format A1; làm đề thì không lộ đáp án từng câu | `docs/viec-de-thi-a1.md` | lên `main` và web thật 22/12 (bản `db9de0d`), đề đã xuất bản |
| 21 đến 26 | Đề thi thử, phần tiếp: màn làm đề (tự chấm khi không có AI, đi liền các phần, danh sách theo nhóm), rồi B1, B2, C1, telc. Bản mẫu `design/mau/lam-de.html` | lộ trình `docs/lo-trinh-de-thi.md`; `docs/viec-de-thi-dot-21.md`, `docs/viec-de-thi-dot-22.md` | kế hoạch viết 22/12, chưa làm |
| 27 | Người dùng yêu cầu 23/12: dọn chỗ thừa (trang chủ, Hôm nay, Lộ trình, thẻ từ, Cài đặt), lửa chuỗi lên thanh trên, ảnh hôm nay phủ ngang, hai khối việc ở Hôm nay, lộ trình và đầu chương hai cột, bài ngữ pháp có màu, mốc tốc độ nghe, quay về đúng bài đang học, thẻ từ không phải kéo, Chủ đề và Cài đặt làm lại, rà các màn khác. Bản mẫu `design/mau/dot-27/`. Kèm `docs/prompt-tim-anh-hom-nay.md` (prompt cho AI khác tìm ảnh hôm nay) | `docs/viec-giao-dien-l-dot-27.md` | bản mẫu và file việc xong 23/12 (Fable); sửa lần 2 cùng ngày theo góp ý (Chủ đề gọn một chương mỗi lúc, bỏ dãy A1 … C2, lớp cảm giác khi chạm: bước 27k); **chờ người dùng duyệt**; chưa sửa code app |
| 9 | Bỏ giao diện cũ (người dùng quyết định 17/12): chỉ còn L ở máy chủ, sửa test, dọn code và CSS cũ | `docs/viec-giao-dien-l-dot-9.md` | lượt 1 lên `main` 17/12: máy chủ, CSS, test chỉ còn L; còn gỡ nhánh cũ trong code app (46 chỗ, 34 file) và 85 test Vitest kiểm nhánh cũ |
| 7 | Dọn dấu vết giao diện cũ: icon app và favicon theo L (bản tạm tới khi có logo), trang lỗi của web (404, 419, 500...) có khung Lernbuch và hai tiếng, trang chờ mạng của service worker theo màu L | `docs/viec-giao-dien-l-dot-7.md` | xong, lên `main` 17/12 |

Mỗi đợt: làm trên nhánh, CI xanh, báo người dùng, hỏi rồi mới đưa lên `main`.

## Còn lại sau đợt 7 (ghi 17/12)

- **Logo**: người dùng giao Claude tự vẽ (17/12), xong ở đợt 8.
- **Gỡ giao diện cũ khỏi code**: người dùng quyết định bỏ (17/12); kế hoạch ở `docs/viec-giao-dien-l-dot-9.md`.
- **Trang quản trị** (Filament) vẫn màu tím của giao diện cũ; chỉ nhân viên thấy, chưa có yêu cầu đổi.
- **Đợt 14, ảnh thật cho từ vựng** (trước 19/12 gọi là đợt 11, trước 21/12 gọi là đợt 13; người dùng chốt dùng ảnh thật 19/12; người dùng duyệt cách hiện 21/12, 23:45; file việc `docs/viec-giao-dien-l-dot-14.md`, làm xong 21/12, lên `main` 22/12; dữ liệu ảnh do phiên Ảnh thẻ từ nạp). Cách hiện Fable đề xuất 19/12 (đã gửi ảnh xem thử; phần đã làm và phần chưa làm ghi ở file việc):
  - Không bao giờ có ô trống, biểu tượng hay hình thay thế cho từ không có ảnh.
  - Danh sách từ: ảnh nhỏ 48px ở **cuối dòng**; từ không có ảnh thì dòng chỉ có chữ; cột ảnh chỉ có khi trang có ít nhất một ảnh.
  - Thẻ học: có ảnh thì ảnh ở nửa trên, từ ở dưới; không có ảnh thì từ to hơn, nằm giữa thẻ, kèm một câu ví dụ làm ngữ cảnh. Khung thẻ và vị trí nút như nhau ở hai dạng.
  - Ô "Học tiếp" và bìa chủ đề lấy ảnh của một từ trong chủ đề nếu có.
  - Chỉ gắn ảnh khi ảnh cho thấy rõ nghĩa (danh từ cụ thể trước); từ trừu tượng để không ảnh. Bảng `cards` đã có cột `image`, `image_quality`; API tóm tắt thẻ đã trả `image`.
  - Nguồn: Wikimedia Commons, chỉ CC0 hoặc phạm vi công cộng, tìm bằng cách của `tools/anh-ngay/tim.py`, Fable xem từng ảnh. Đề xuất thử 100 đến 200 danh từ A1 trước.
