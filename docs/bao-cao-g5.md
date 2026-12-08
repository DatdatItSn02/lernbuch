# Báo cáo G5: bốn kỹ năng và lộ trình học (Lernbuch Online)

Bản nháp 09/12/2026, trước khi cổng G5 lên `main`. Kết quả chi tiết từng mục: `docs/tu-kiem-g5.json`, chấm bằng:

```
python3 tools/tu-kiem/tu_kiem_g5.py --ci <ci-results> --tay docs/tu-kiem-g5-tay.json --out docs/tu-kiem-g5.json
```

Kết quả đo có ngày trước 08/12 không được tính (chưa có code G5). Phần thử tay ở `docs/tu-kiem-g5-tay.json`.

## Tóm tắt

- G5 (việc lẻ 0, tuần 1 đến 9) đã lên `main`; cổng G5 thêm đo chi phí AI bằng model thật, Azure nhận chữ, lệnh `app:chi-phi-ai`, đo web cho trang G5, test quyền lợi, bảng người học, hiệu năng, điều khoản bản mới.
- Tự kiểm 23 mục: **16 đạt, 1 đạt một phần, 3 chưa đạt, 3 chưa chạy**.
  - Chưa đạt: 13 (Gemini trả 503 vì quá tải; mọi lượt có trả lời đều đúng khuôn), 17 và 21 (`composer audit`, chờ bạn đồng ý cập nhật gói).
  - Chưa chạy: 14, 15, 16 (đo trên web thật, sau khi cổng G5 lên `main`; 15 cần việc 32). Đạt một phần: 18 (khôi phục cần việc 33).
- CI (commit `d9cb28f`): php 20/21 bước (chỉ `composer audit` hỏng; 1.725 dòng kết quả Pest), web 11/11 bước (1.215 dòng Vitest và Playwright).
- Impeccable 207 trang, hai cỡ: 0 lỗi.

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
| 13 | AI thật, Azure nhận chữ | **chưa đạt** | Gemini 3.1 Flash-Lite: 9/12 đúng khuôn; 3 lượt hỏng đều là HTTP 503 của Google (quá tải), không có lượt nào trả sai khuôn; bài có lỗi cố ý 5/5 được nêu lỗi; chấm lại cùng bài lệch 1/40 (lần chạy trước). Azure nhận chữ không câu mẫu: khớp 80% và 94% |
| 14 | Chi phí theo gói | chưa chạy | cần cổng G5 trên `main` (lệnh `app:chi-phi-ai` chạy trên máy chủ). Số ước tính ở mục "Số cho G4" |
| 15 | Tải | chưa chạy | cần việc 32 |
| 16 | Lighthouse 20 trang | chưa chạy | sau khi lên `main` |
| 17 | Bảo mật | **chưa đạt** | đầu bảo mật, `bao-mat.spec.ts`, `npm audit` đạt; `composer audit` hỏng (3 gói passkey); ZAP, kiểm từ ngoài chạy sau khi lên `main` |
| 18 | Khôi phục, migration | đạt một phần | diễn tập đạt ở cả 7 nhánh G5 có migration (tuần 3 đến 9); khôi phục cần việc 33 |
| 19 | Hiệu năng, dung lượng | đạt | `HieuNangG5Test`: 6 đường G5 p95 dưới 200 ms (54 module, 200 bài nghe, 100 bài đọc, 30 đề, 2.000 thẻ); máy chủ 502 MB = 49% |
| 20 | Trợ năng, giao diện | đạt | axe WCAG 2.2 AA mọi test Playwright; Impeccable 0 lỗi trên 207 trang |
| 21 | 5 database, Windows | **chưa đạt** | `windows` đạt; `nightly` chỉ hỏng ở `composer audit` |
| 22 | Điều khoản bản mới | đạt | `PhapLyTest`: ý mới ở hai trang, hai tiếng; người cũ được hỏi lại đúng một lần |
| 23 | Không còn lỗi mức cao | đạt | `RouteBaoVeTest`, `SoLoiTest`; Sổ lỗi web thật: 0 lỗi server đang mở (diễn tập 08/12) |

## Số đo

| Số đo | Cổng beta 04/12 | Cổng G5 |
| --- | --- | --- |
| Tải bậc 2, API đọc p95 | 604 ms | chưa đo (việc 32) |
| Lighthouse, Performance thấp nhất | 95 (10 trang) | chưa đo (20 trang) |
| Khôi phục | 49 giây | chưa đo (việc 33) |
| Máy chủ | 49% của 1 GB | 49% (deploy 05/12) |
| Impeccable | 0 lỗi, 152 trang | 0 lỗi, 207 trang |

## Rà soát, tìm ra và đã sửa

- 3 lỗi Impeccable (khung lồng khung) ở bài đọc, nghe hiểu và bài nói: đã sửa.
- `app:ai-thu` văng lỗi khi lượt chấm lại bị Gemini trả 503: đã sửa, có test.
- `app:phat-am-thu` cần database chỉ để ghi một dấu lỗi cấu hình: nay dùng cache trong bộ nhớ.

## Số cho G4

Chưa có người học thật; các số dưới đây tính từ chi phí đo trên mẫu và hạn mức của gói.

Chi phí một lượt (Gemini 3.1 Flash-Lite, giá 08/12; `ai-thu` 09/12; USD):

| Chức năng | Trung vị | Lớn nhất |
| --- | --- | --- |
| Chép lời thoại (10 phút video) | 0,021 | |
| Rút từ (extract) | 0,00169 | 0,00183 |
| Chấm viết | 0,00114 | 0,00126 |
| Chấm nói | 0,00107 | 0,00132 |
| Bài học AI | 0,00099 | 0,00118 |
| Soạn câu hỏi đọc | 0,00086 | 0,00123 |
| Tra từ AI, dịch, giải thích từ, ngữ pháp, trò chuyện, hỏi AI | 0,00019 đến 0,00041 | 0,00041 |

Chi phí một người một tháng (USD; giây Azure trong ngoặc). **Ước tính** bằng công thức của `app:chi-phi-ai`; số chính thức thay vào khi việc `chi-phi-ai` chạy trên web thật:

| Gói | Trần | Đều | Nhẹ |
| --- | --- | --- | --- |
| Free | 0,72 (2.100 giây) | 0,47 (1.300 giây) | 0,19 (520 giây) |
| Premium | 4,22 (21.000 giây) | 1,05 (4.200 giây) | 0,20 (560 giây) |

- Chép lời thoại video là phần đắt nhất: một lượt bằng khoảng 77 lượt AI chữ, chiếm 75% chi phí mức Trần của Premium.
- Một người Premium dùng hết mọi hạn mức mỗi ngày tốn khoảng 4,2 USD mỗi tháng tiền AI và 21.000 giây Azure, hơn cả 18.000 giây miễn phí của gói F0.
- Với 18.000 giây Azure miễn phí, khoảng 4 người Premium dùng mức Đều là hết.

## Chưa làm, cần bạn

1. "đồng ý deps": cập nhật 3 gói passkey (mục 17, 21).
2. "đồng ý deploy": đưa cổng G5 lên `main` (điều khoản bản mới, người học được hỏi đồng ý lại). Sau đó mình chạy ZAP, kiểm từ ngoài, Lighthouse, chi phí trên web thật.
3. Việc 32 (đo tải), 33 (khôi phục), 34 (đọc điều khoản), 35 (đọc mục này) trong `docs/viec-cua-nguoi-dung.md`.
