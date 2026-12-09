# Báo cáo G5: bốn kỹ năng và lộ trình học (Lernbuch Online)

Ngày 09/12/2026. Kết quả chi tiết từng mục: `docs/tu-kiem-g5.json`, chấm bằng:

```
python3 tools/tu-kiem/tu_kiem_g5.py --ci <ci-results> --tay docs/tu-kiem-g5-tay.json --out docs/tu-kiem-g5.json
```

Kết quả đo có ngày trước 08/12 không được tính (chưa có code G5). Phần thử tay ở `docs/tu-kiem-g5-tay.json`.

## Tóm tắt

- G5 (việc lẻ 0, tuần 1 đến 9) và cổng G5 đã lên `main` (09/12, bản `d9bbb2b`, `/up` trả 200; máy chủ 452 MB nhà cộng 52 MB database = 49%). Cổng G5 thêm: đo chi phí AI bằng model thật, Azure nhận chữ, `app:chi-phi-ai`, đo web cho trang G5, test quyền lợi, bảng người học, hiệu năng, điều khoản bản mới; vá 3 gói passkey (`composer audit` sạch).
- Tự kiểm 23 mục (chấm lại 09/12, sau khi bạn tắt đăng nhập): **20 đạt, 1 đạt một phần, 2 chưa đạt**. Chưa đạt: Lighthouse (`/app/hom-nay` P 88 vì xô lệch bố cục CLS 0,21; 18 trang khác đạt) và Windows (lần chạy cuối là của nhánh G4 trước khi sửa định dạng code, đang chạy lại).
  - Web thật đã bật đăng nhập (`/app` và API trả 302, 401 cho khách), nên ba phép đo dùng phiên khách xem thử không chạy được: Lighthouse (16), đo tải (15), phần so API của khôi phục (18; phần còn lại của khôi phục đạt: 113 bảng khớp số dòng, bản khôi phục chạy, 41 giây).
  - 17 đạt một phần: còn HTTP chưa chuyển sang HTTPS (việc 22).
- CI (commit `d9bbb2b`): php 21/21, web 11/11; `nightly` 5/5 database và `windows` đạt. Impeccable 207 trang, hai cỡ: 0 lỗi.

## 23 mục tự kiểm

| # | Mục | Kết quả | Bằng chứng, ghi chú |
| --- | --- | --- | --- |
| 1 | Nền AI (việc lẻ 0) | đạt | 8 file test |
| 2 | Bộ thẻ tự tạo, thẻ tự viết | đạt | 8 file test, `g5-tuan1.spec.ts` |
| 3 | Trang công khai | đạt | 7 file test, `g5-tuan2.spec.ts` |
| 4 | Nghe 1 | đạt | 11 file test, `g5-tuan3.spec.ts` |
| 5 | Nghe 2 | đạt | 9 file test, `g5-tuan4.spec.ts` |
| 6 | Đọc | đạt | 7 file test, `g5-tuan5.spec.ts` |
| 7 | Viết | đạt | 10 file test, `g5-tuan6.spec.ts` |
| 8 | Nói | đạt | 10 file test, `g5-tuan7.spec.ts` |
| 9 | Đề luyện, kỹ năng yếu | đạt | 10 file test, `g5-tuan8.spec.ts` |
| 10 | Lộ trình học | đạt | 7 file test, `g5-tuan9.spec.ts` |
| 11 | Quyền lợi | đạt | `QuyenLoiG5Test`: 7 quyền lợi, quá hạn mức bị từ chối khi công tắc tắt, qua khi bật |
| 12 | Dữ liệu riêng | đạt | `DuLieuNguoiKhacTest`, `BangNguoiHocTest` (mọi bảng có cột người học đều được xoá, giữ hay xử lý riêng; file tải dữ liệu có đủ phần G5), `XuatDuLieuTest`, `XoaTaiKhoanTest` |
| 13 | AI thật, Azure nhận chữ | đạt | Gemini 3.1 Flash-Lite (09/12): 12/12 đúng khuôn; bài có lỗi cố ý 7/7 được nêu lỗi; chấm lại cùng bài lệch 0/40. Ba lần chạy trước (08/12 tối) có lượt HTTP 503 vì Google quá tải. Azure nhận chữ không câu mẫu: khớp 80% và 94% |
| 14 | Chi phí theo gói | đạt | `app:chi-phi-ai` trên web thật 09/12, cả hai gói, ba mức, không thiếu loại nào (mục "Số cho G4") |
| 15 | Tải | đạt | 09/12: bậc 1 trang p95 207 ms, API đọc 277 ms; bậc 2 trang 263 ms, API đọc 440 ms, API ghi 393 ms; bậc 3 cũng đạt. Đã dọn 2.652 dòng của tài khoản khách sinh ra khi đo |
| 16 | Lighthouse 20 trang | **chưa đạt** | 09/12: 18/19 trang đạt (một trang chi tiết chưa có nội dung); `/app/hom-nay` P 88 vì CLS 0,21 (LCP 2,3 s, TBT 15 ms) |
| 17 | Bảo mật | đạt một phần | ZAP 09/12: 0 High, 0 Medium chưa có lý do (baseline và chủ động trên bản thử), gitleaks 0; `composer audit`, `npm audit` sạch; kiểm từ ngoài 12/13, còn HTTP chuyển sang HTTPS (việc 22) |
| 18 | Khôi phục, migration | đạt | khôi phục 09/12: 113 bảng khớp số dòng, bản khôi phục chạy, số chủ đề qua API khớp, tổng 41 giây. Diễn tập đạt ở cả 7 nhánh G5 có migration |
| 19 | Hiệu năng, dung lượng | đạt | `HieuNangG5Test`: 6 đường G5 p95 dưới 200 ms (54 module, 200 bài nghe, 100 bài đọc, 30 đề, 2.000 thẻ); máy chủ 502 MB = 49% |
| 20 | Trợ năng, giao diện | đạt | axe WCAG 2.2 AA mọi test Playwright; Impeccable 0 lỗi trên 207 trang |
| 21 | 5 database, Windows | đạt | `nightly` 5/5 (commit `d9bbb2b`), `windows` đạt |
| 22 | Điều khoản bản mới | đạt | `PhapLyTest`: ý mới ở hai trang, hai tiếng; người cũ được hỏi lại đúng một lần |
| 23 | Không còn lỗi mức cao | đạt | `RouteBaoVeTest`, `SoLoiTest`; Sổ lỗi web thật: 0 lỗi server đang mở (diễn tập 08/12) |

## Số đo

| Số đo | Cổng beta 04/12 | Cổng G5 |
| --- | --- | --- |
| Tải bậc 2, API đọc p95 | 604 ms | 440 ms |
| Lighthouse, Performance thấp nhất | 95 (10 trang) | 88 (`/app/hom-nay`), các trang khác từ 90 |
| Khôi phục | 49 giây | 41 giây |
| ZAP | đạt | đạt |
| Kiểm từ ngoài | 12/13 | 12/13 (còn HTTPS) |
| Máy chủ | 49% của 1 GB | 49% (deploy 09/12) |
| Impeccable | 0 lỗi, 152 trang | 0 lỗi, 207 trang |

## Rà soát, tìm ra và đã sửa

- 3 lỗi Impeccable (khung lồng khung) ở bài đọc, nghe hiểu và bài nói: đã sửa.
- `app:ai-thu` văng lỗi khi lượt chấm lại bị Gemini trả 503: đã sửa, có test.
- `app:phat-am-thu` cần database chỉ để ghi một dấu lỗi cấu hình: nay dùng cache trong bộ nhớ.
- `composer audit`: 14 cảnh báo ở 3 gói passkey (công bố 04, 05/12); đã cập nhật qua workflow `deps`.
- Công cụ tự kiểm không biết ngày của phép đo ZAP (log không ghi giờ): nay lấy giờ commit trên `ci-results`, có test.

## Số cho G4

Chưa có người học thật; các số dưới đây tính từ chi phí đo trên mẫu và hạn mức của gói.

Chi phí một lượt (Gemini 3.1 Flash-Lite, giá 08/12; `ai-thu` 09/12; USD):

| Chức năng | Trung vị | Lớn nhất |
| --- | --- | --- |
| Chép lời thoại (trung bình lượt thật trong nhật ký AI) | 0,0183 | |
| Rút từ (extract) | 0,00164 | 0,00204 |
| Chấm viết | 0,00106 | 0,00120 |
| Chấm nói | 0,00109 | 0,00160 |
| Bài học AI | 0,00099 | 0,00118 |
| Soạn câu hỏi đọc | 0,00102 | 0,00120 |
| Tra từ AI, dịch, giải thích từ, ngữ pháp, trò chuyện, hỏi AI | 0,00019 đến 0,00041 | 0,00041 |

Chi phí một người một tháng (USD; giây Azure trong ngoặc), `app:chi-phi-ai` trên web thật 09/12 với đơn giá đo bằng `ai-thu`:

| Gói | Trần | Đều | Nhẹ |
| --- | --- | --- | --- |
| Free | 0,64 (2.100 giây) | 0,41 (1.300 giây) | 0,17 (520 giây) |
| Premium | 3,80 (21.000 giây) | 0,94 (4.200 giây) | 0,17 (560 giây) |

- Chép lời thoại video là phần đắt nhất: một lượt bằng khoảng 67 lượt AI chữ, chiếm 72% chi phí mức Trần của Premium.
- Một người Premium dùng hết mọi hạn mức mỗi ngày tốn khoảng 3,8 USD mỗi tháng tiền AI và 21.000 giây Azure, hơn cả 18.000 giây miễn phí của gói F0.
- Với 18.000 giây Azure miễn phí, khoảng 4 người Premium dùng mức Đều là hết.

## Chưa làm, cần bạn

1. Bật "Force HTTPS" ở alwaysdata (việc 22).
2. Việc 34 (đọc điều khoản bản mới) và 35 (đọc mục "Số cho G4") trong `docs/viec-cua-nguoi-dung.md`.
3. `/app/hom-nay` xô lệch bố cục khi tải: chưa tìm ra chỗ gây (không chạy được Lighthouse ở máy của Claude); đề xuất xem cùng việc làm lại giao diện.
