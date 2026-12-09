# Báo cáo G4: thương mại (Lernbuch Online)

Ngày 09/12/2026. Kết quả chi tiết từng mục: `docs/tu-kiem-g4.json`, chấm bằng:

```
python3 tools/tu-kiem/tu_kiem_g4.py --ci <ci-results> --tay docs/tu-kiem-g4-tay.json --out docs/tu-kiem-g4.json
```

Kết quả đo có ngày trước 09/12 không được tính (chưa có code cổng mở bán). Phần thử tay ở `docs/tu-kiem-g4-tay.json`.

## Tóm tắt

- G4 tuần 1 đến 4 và đợt 1 của cổng mở bán đã lên `main` 09/12 (bản `fc5e04e`, sửa công cụ đo ở `b8dbf7a`; `/up` trả 200; migration của tuần 4 chạy sau khi máy chủ tự sao lưu; máy chủ 456 MB nhà cộng 54 MB database = 50% của 1 GB).
- Web thật **chưa bán gì**: trạng thái bán vẫn tắt, công tắc "mở đủ chức năng" vẫn bật. Người học thấy: bản điều khoản `2026-12-10` (một dải mời đồng ý lại ở Hôm nay, không chặn học); trang `/vi/preise`, `/en/preise` có bảng Free và Premium và câu "sắp mở bán", chưa có giá.
- Tự kiểm 18 mục: **13 đạt, 2 đạt một phần, 1 chưa đạt, 2 chưa chạy**.
  - Chưa đạt: Lighthouse `/app/hom-nay` P 88 vì xô lệch bố cục (CLS 0,21), **đã có từ cổng G5**, không do G4; 20 trang khác đạt, có `/vi/preise` (P 100) và `/app/goi` (P 97).
  - Đạt một phần: sao lưu ngoài (chờ bạn đặt mật khẩu, việc 47); bảo mật (còn HTTP chưa chuyển sang HTTPS, việc 22).
  - Chưa chạy: mục 17, 18 là phần bạn làm với SePay (việc 43, 48).

## 18 mục tự kiểm

| # | Mục | Kết quả | Bằng chứng, ghi chú |
| --- | --- | --- | --- |
| 1 | Quyền lợi theo gói ở máy chủ và quản trị (tuần 1) | đạt | 7 file test |
| 2 | Quyền lợi trong app (tuần 2) | đạt | 4 file test, `g4-tuan2.spec.ts` |
| 3 | Đơn, mã QR, webhook, mở gói, thư (tuần 3) | đạt | 8 file test, `g4-tuan3.spec.ts` |
| 4 | Quản trị bán hàng, hoàn tiền, mã giảm giá, dùng thử, nhắc gia hạn (tuần 4) | đạt | 8 file test, `g4-tuan4.spec.ts` |
| 5 | Bán tắt thì không ai tạo được đơn; công tắc bật thì không ai bị khoá | đạt | `DonApiTest`, `KiemGoiTest` |
| 6 | Tắt công tắc chỉ khi đủ ba điều kiện | đạt | `MoDuChucNangTest` (từng điều kiện thiếu thì từ chối đúng câu; bật lại luôn được), `QuyenLoiG5Test` |
| 7 | Điều khoản mua bán, hoàn tiền, quyền riêng tư; người bán | đạt | `PhapLyMuaBanTest`, `CaiDatThanhToanTest`, `DonThuTest`, `DonApiTest`, `Don.test.tsx` |
| 8 | Trang bảng giá công khai | đạt | `BangGiaCongKhaiTest`, `cong-mo-ban.spec.ts` (hai tiếng, axe, không tràn ngang) |
| 9 | Báo trước: dải, thư, quà beta | đạt | `BaoMoBanTest`, `MoDuChucNangTest`, `HomNay.test.tsx`, `Goi.test.tsx`, `cong-mo-ban.spec.ts` |
| 10 | Đối soát SePay ở ba chế độ | đạt | `DoiSoatTest` (12 test, `Http::fake`), `SePayWebhookTest` |
| 11 | Sao lưu ra ngoài, khôi phục được | đạt một phần | sao lưu ngoài chưa chạy (chưa có mật khẩu); khôi phục 09/12 đạt, 41 giây |
| 12 | Bảo mật đường thanh toán | đạt một phần | `ThanhToanRaSoatTest` 7 test; ZAP 09/12 đạt (0 High, 0 Medium chưa có lý do, gitleaks 0); kiểm từ ngoài: xem mục Số đo |
| 13 | Dữ liệu người học | đạt | `ThanhToanRaSoatTest`, `BangNguoiHocTest`, `XuatDuLieuTest` |
| 14 | Hiệu năng | **chưa đạt** | `HieuNangG4Test` đạt (mục Số đo); Lighthouse 20/21 trang, `/app/hom-nay` P 88 (có từ cổng G5) |
| 15 | Trợ năng và giao diện | đạt | axe WCAG 2.2 AA mọi test Playwright; Impeccable 0 lỗi trên 240 trang |
| 16 | 5 loại database và Windows | đạt | `nightly` 5/5, `windows` (commit `cac3295`) |
| 17 | Chạy thử Test mode của SePay | chưa chạy | việc 43 của bạn |
| 18 | Một đơn thật, một lần hoàn thật | chưa chạy | việc 48 của bạn |

## Số đo

| Số đo | Kết quả |
| --- | --- |
| `HieuNangG4Test` (10.000 đơn, 10.000 giao dịch), p95 | `GET goi` 17 ms, `POST don` 6 ms, webhook khớp đơn 8 ms, doanh thu tháng 37 ms |
| Số truy vấn ít đơn / 10.000 đơn | `GET goi` 26 / 27, `POST don` 13 / 11, webhook 15 / 15, doanh thu 6 / 6 |
| Lighthouse (điện thoại, 21 trang) | 20/21 đạt; `/vi/preise` P 100, `/app/goi` P 97; `/app/hom-nay` P 88 |
| ZAP | baseline (thụ động, web thật) và chủ động (bản dựng trong máy thử) đạt |
| Kiểm từ ngoài | 16/17 (lần đầu 15/17, lỗi ở công cụ đo, đã sửa); còn HTTP chưa chuyển sang HTTPS (việc 22); webhook không chữ ký trả 503 vì web thật chưa có khoá SePay (đúng) |
| Impeccable | 0 lỗi, 240 trang |
| Máy chủ | 50% của 1 GB (deploy 09/12) |

## Rà soát, tìm ra và đã sửa

- Kiểm từ ngoài coi `GET /api/v1/don/<mã>` trả 404 là lộ đơn vì thân lỗi cũng có khoá `code`: sửa công cụ chỉ coi là lộ khi thân có mã đơn `LB` + 10 số, có test.
- Quà beta: người có gói lúc bấm lần đầu, gói hết sau đó, thì lần bấm sau vẫn nhận một lần (đúng luật "không có gói đang chạy lúc bấm"); test ghi rõ.
- Hai lỗi phân tích tĩnh ở `BaoMoBan` và một lỗi định dạng: sửa trước khi lên `main`.

## Đã giao

- Người bán (tên, địa chỉ, mã số thuế, điện thoại, link Bộ Công Thương) ở trang Thanh toán; hiện ở Điều khoản, bảng giá, biên nhận, thư. Mở bán cần có tên và địa chỉ người bán.
- Điều khoản `2026-12-10`: "Mua gói Premium", "Hoàn tiền" (7 ngày, số lấy từ cấu hình); Quyền riêng tư có SePay.
- Trang bảng giá công khai hai tiếng, có trong sitemap, link từ trang chủ và chân trang công khai.
- Trang Mở đủ chức năng: ngày dự định tắt, danh sách điều kiện, nút Gửi thư báo trước, Tặng gói cho người beta; nút tắt chỉ hiện khi đủ điều kiện.
- Dải báo trước ở Hôm nay, câu "Miễn phí tới hết ngày …" và câu đồng ý khi mua ở màn Gói.
- Đối soát SePay (Tắt, Chỉ báo, Tự nhận) mỗi 30 phút; mặc định tắt.
- Sao lưu ra ngoài alwaysdata (mã hoá, giữ 30 ngày), chạy khi bạn đặt mật khẩu.

## Chưa làm, cần bạn

1. `/app/hom-nay` xô lệch bố cục khi tải (có từ cổng G5): đề xuất xem cùng việc làm lại giao diện.
2. Bật "Force HTTPS" ở alwaysdata (việc 22).

## Trước ngày tắt công tắc

Việc trong `docs/viec-cua-nguoi-dung.md`, làm theo thứ tự:

1. Việc 47: đọc điều khoản bản mới; điền người bán; đặt `BACKUP_PASSPHRASE`; tạo API Token SePay, đặt `SEPAY_API_TOKEN` rồi nhắn Claude deploy lại. **Chưa làm.**
2. Việc 48: một đơn thật, một lần hoàn thật (sau việc 43). **Chưa làm.**
3. Việc 49: mở bán. **Chưa làm.**
4. Việc 50: đặt ngày tắt, gửi thư báo trước, tặng quà nếu muốn. **Chưa làm.**
5. Việc 51: hỏi người có chuyên môn (Bộ Công Thương, hộ kinh doanh, thuế, gói trọn đời). **Chưa làm.**
6. Việc 52: tới ngày, tắt công tắc. **Chưa làm.**
