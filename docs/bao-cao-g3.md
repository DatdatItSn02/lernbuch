# Báo cáo G3: học lâu dài và cổng beta (Lernbuch Online)

Ngày 09/12/2026. Kết quả chi tiết từng mục: `docs/tu-kiem-g3.json`, chấm bằng `tools/tu-kiem/tu_kiem_g3.py`:

```
python3 tools/tu-kiem/tu_kiem_g3.py --ci <ci-results> --tay docs/tu-kiem-g3-tay.json --out docs/tu-kiem-g3.json
```

Công cụ đọc nhánh `ci-results`: bảng kết quả từng test (Pest, Vitest, Playwright), log CI, `nightly`, `windows`, log deploy và diễn tập, kết quả các việc của workflow `cong-beta`. Phần thử tay ở `docs/tu-kiem-g3-tay.json`, mỗi dòng ghi nguồn. Báo cáo này làm cùng đợt với cổng G5 (`docs/viec-cong-g5.md`, đợt 0): hai báo cáo dùng chung một lần đo.

## Tóm tắt

- Xong 9 tuần G3 (đã lên `main` từ 05/12) và đợt 1, 2 của cổng beta: trang chủ, trần đăng ký, sao lưu hằng ngày, giám sát, đo tải, Lighthouse, ZAP, kiểm từ ngoài, khôi phục ra máy khác.
- Tự kiểm 22 mục: **20 đạt, 0 đạt một phần, 2 chưa đạt**. Cả hai mục chưa đạt (15 bảo mật, 18 năm loại database) cùng một nguyên nhân: `composer audit` báo lỗ hổng mới (04 và 05/12) ở ba gói của đăng nhập bằng khoá (passkey). Bản sửa đã có; cập nhật gói chờ bạn đồng ý. Mục 15 còn thiếu chuyển HTTP sang HTTPS (việc 22 của bạn).
- Lần chạy CI chấm tự kiểm (commit `6d32f31`, run 48118662450): php 20/21 bước (chỉ `composer audit` hỏng; 1.725 dòng kết quả Pest), web 11/11 bước (1.215 dòng Vitest và Playwright, hai cỡ màn hình).
- Bộ dò Impeccable trên 207 trang, hai cỡ: 0 lỗi (trước khi rà: 3 lỗi khung lồng khung ở màn G5).
- Máy chủ: 451 MB thư mục nhà cộng 51 MB database = 49% của 1 GB; dự báo sau 90 ngày beta: 607 MB = 59%.

## 22 mục tự kiểm

| # | Mục | Kết quả | Bằng chứng, ghi chú |
| --- | --- | --- | --- |
| 1 | Nền dữ liệu gói 29/11, ngữ pháp sắp lại | đạt | 7 file test (Pest, Vitest, Playwright `luyen-tap.spec.ts`) đều đạt |
| 2 | Mặc định tiếng Anh, không chữ Việt viết cứng | đạt | 9 file test, gồm `chuVietThang`, `i18n`, `tieng-anh.spec.ts` |
| 3 | Bản dịch máy có nhãn tới khi duyệt | đạt | 7 file test (dịch máy, kho bản dịch, quản trị duyệt) |
| 4 | FSRS: không mất thẻ, thẻ đến hạn vẫn đến hạn | đạt | 9 file test (FSRS 53 + 62 test, chuyển lịch, học offline) |
| 5 | Hôm nay, Cài đặt, sổ tay câu sai, tạm ngưng | đạt | 9 file test, `tuan5.spec.ts` |
| 6 | Thẻ từ và tra từ mở rộng | đạt | 7 file test, `tuan6.spec.ts` |
| 7 | Mục tiêu ngày, chuỗi, huy hiệu, nhắc học | đạt | 10 file test, gồm push và service worker |
| 8 | Google, tải dữ liệu, xoá tài khoản, điều khoản | đạt | 7 file test, `tuan8.spec.ts` |
| 9 | Cổng duyệt, sổ giấy phép, đo việc học | đạt | `QuanTriNoiDungTest`, `DoViecHocTest` |
| 10 | Học khi mất mạng đầy đủ | đạt | 7 file test, `tuan9.spec.ts` (8 test) |
| 11 | Sổ lỗi | đạt | 4 file test |
| 12 | Tiến độ, sổ tay, lịch sử ôn không đổi qua migration | đạt | diễn tập trên bản sao dữ liệu thật đạt ở tuần 5, 7, 8, 9 (tuần 1 đến 4 diễn tập trước khi có log) |
| 13 | Tải bậc 1 và 2 | đạt | 04/12: bậc 1 trang p95 251 ms, API đọc 366 ms; bậc 2 trang 438 ms, API đọc 604 ms |
| 14 | Lighthouse điện thoại | đạt | 04/12: 10/10 trang đạt, Performance thấp nhất 95 |
| 15 | Bảo mật | **chưa đạt** | đạt: `DauBaoMatTest` 11 test, `bao-mat.spec.ts`, ZAP (gitleaks 0, baseline, chủ động trên bản thử), `npm audit`, kiểm từ ngoài 12/13. Hỏng: `composer audit` (14 cảnh báo ở `spomky-labs/cbor-php` 3.4.2, `spomky-labs/pki-framework` 1.6.3, `web-auth/webauthn-lib` 5.3.17; bản sửa 3.4.3, 1.6.4, 5.3.18). Thiếu: HTTP chưa tự chuyển sang HTTPS |
| 16 | Khôi phục ra máy khác | đạt | file 4,6 MB, 49 giây từ lúc sao lưu tới lúc web chạy lại |
| 17 | Trợ năng và giao diện | đạt | 65/65 test Playwright có axe WCAG 2.2 AA đạt; Impeccable 0 lỗi, 3.635 lưu ý trên 207 trang (`docs/impeccable-g5.json`) |
| 18 | 5 loại database và Windows | **chưa đạt** | `windows` đạt; `nightly` trên cả 5 database chỉ hỏng ở `composer audit` (cùng nguyên nhân mục 15), các bước test đều đạt |
| 19 | Dung lượng | đạt | hiện tại 49%; dự báo 90 ngày 607 MB = 59% (cách tính trong `docs/tu-kiem-g3-tay.json`) |
| 20 | Đo tỉ lệ quay lại sau 7 ngày | đạt | `app:do-viec-hoc` chạy trên web thật 04/12, chỉ in số tổng |
| 21 | Không còn lỗi mức cao | đạt | `RouteBaoVeTest`, `DuLieuNguoiKhacTest`, `SoLoiTest`; Sổ lỗi web thật: 0 lỗi server đang mở (diễn tập 08/12) |
| 22 | Sẵn mở beta | đạt | trần đăng ký, sao lưu, nhịp, trang chủ, dọn khách; `giam-sat` chạy theo lịch từ 06/12 (4/5 lần gần nhất đạt) |

Migration mới qua đủ 6 bước database của G0 (commit `6d32f31`).

## Rà soát, tìm ra và đã sửa

- **3 lỗi Impeccable (khung lồng khung)** ở bài đọc G5 tuần 5, 7 và nghe hiểu tuần 8: câu hỏi trắc nghiệm, ô giải thích câu bấm được và ba phiên bản của bài nói đều là khung trong khung. Nay chia bằng đường kẻ; chạy lại: 0 lỗi.
- **Sổ lỗi:** 0 lỗi server đang mở trên bản sao database thật (08/12).
- **Route và dữ liệu người khác:** đã có test từ đợt 1 (`RouteBaoVeTest`, `DuLieuNguoiKhacTest`).
- **Thư:** SPF và DMARC của tên miền gửi thư đạt; DKIM cần tên selector của máy chủ thư dùng chung (`docs/huong-dan-alwaysdata.md`, mục thư), không tự sửa.
- **`composer audit`** hỏng từ 05/12 trên `main` và mọi nhánh vì lỗ hổng mới công bố ở thư viện passkey; chưa cập nhật vì cần bạn đồng ý (cập nhật gói chỉ qua workflow `deps`).

## Số đo cho quyết định gói máy chủ

| Số đo | Giá trị | Mức |
| --- | --- | --- |
| Dung lượng hiện tại | 502 MB (49% của 1 GB) | dưới 80% |
| Dự báo 90 ngày, 50 người | 607 MB (59%) | dưới 80% |
| Tải bậc 2, API đọc p95 | 604 ms | đạt mức bậc 2 |
| Khôi phục | 49 giây | |
| Database thử sau diễn tập | 50,6 MB, sao lưu nén 4,4 MB | |

Gói 1 GB hiện tại đủ cho beta 90 ngày. Nên xem lại khi số người vượt 50 hoặc sau khi có bài nghe, bài đọc do người học tự thêm (G5).

## Chưa làm, cần bạn

1. **Đồng ý cập nhật ba gói passkey** (trả lời "đồng ý deps"): mình đẩy nhánh `deps/cong-g5-audit`, CI kiểm, rồi gộp vào `work/cong-g5`. Sau đó mục 15 và 18 chạy lại.
2. **Bật "Force HTTPS"** ở alwaysdata (việc 22 trong `docs/viec-cua-nguoi-dung.md`).
3. DKIM: chỉ cần khi dùng tên miền gửi thư riêng.
