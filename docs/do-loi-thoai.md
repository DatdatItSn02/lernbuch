# Đo Gemini chép lời thoại video (G5 tuần 4, phần B)

Đo ngày 05/12/2026 trên máy chủ thật (`do-loi-thoai`, chế độ `do`), model `gemini-3.1-flash-lite`, fps mặc định. Lượt chạy: 47485582230 (đủ video), 47485591001 (cắt ở giây 60). Tổng chi phí quy đổi theo giá trả tiền: 0,128 USD.

**Số đối chiếu là độ khớp với phụ đề có sẵn của video (lấy qua Supadata), không phải với lời thoại chuẩn.** Ba trong bốn video mẫu chỉ có phụ đề không dấu câu (nhiều khả năng do YouTube tự tạo), nên "từ sai" ở đó gồm cả lỗi của chính phụ đề.

## Số từng video

| Video | Dài | Chờ (giây) | Token vào | Token âm thanh | Token ra | Chi phí (USD) | Câu AI | Từ sai | Lệch mốc trung vị | Lệch mốc 90% | Phụ đề: mảnh → câu, câu có dấu câu, câu dài nhất |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `-qAuGimugds` (DW, Nicos Weg 4) | 1:24 | 5,4 | 10.031 | 0 | 768 | 0,0037 | 26 | 13,2% | 0,3 giây | 0,8 giây | 23 → 21, 21/21, 36 ký tự |
| `ZqCevnsyMAQ` (Easy German 234) | 13:00 | 17,4 | 73.001 | 0 | 5.669 | 0,0268 | 172 | 12,7% | 0,9 giây | 2,8 giây | 209 → 84, 0/84, 100 ký tự |
| `r8HiWsBe5ko` (Easy German, 100 Words) | 14:25 | 23,9 | 79.462 | 0 | 9.467 | 0,0341 | 332 | 12,6% | 0,4 giây | 1,3 giây | 234 → 90, 0/90, 90 ký tự |
| `D-QK9g4Tz40` (tagesschau Einfache Sprache) | 6:58 | 10,4 | 39.420 | 0 | 3.162 | 0,0146 | 88 | 4,3% | 0,9 giây | 3,0 giây | 134 → 68, 0/68, 98 ký tự |
| Bài 1 của thư viện (`4EtXW3nnfPI`, đối chiếu với lời thoại của bài) | 20:43 | 30,1 | 113.955 | 0 | 10.796 | 0,0447 | 298 | 0,8% | 0,8 giây | 1,8 giây | (lời thoại quản trị đã duyệt, 220 câu) |
| `D-QK9g4Tz40`, cắt ở giây 60 | 1:00 | 2,5 | 5.569 | 0 | 391 | 0,0020 | 11 | 9,7% (với 8 câu đầu) | 0,8 giây | 2,5 giây | mốc cuối 0:56 |

Khoảng 93 đến 99 token vào mỗi giây video; Gemini không tính token âm thanh riêng cho link YouTube. Không lượt nào lỗi hay `json_hong`.

## Nhận xét

1. So với lời thoại đã duyệt (bài 1 của thư viện), Gemini chép gần đúng hoàn toàn (0,8% từ sai) và mốc lệch dưới 2 giây ở 90% câu. Con số "12–13%" ở ba video Easy German, DW chủ yếu đo độ lệch với phụ đề tự tạo không dấu câu.
2. Chờ nhanh: video 14 phút chỉ 24 giây, video 20 phút 30 giây. Chi phí khoảng 0,0021 USD mỗi phút video (theo giá trả tiền).
3. Cắt bằng `ketThucGiay` có tác dụng: tới giây 60 thì mốc cuối 0:56, token vào giảm từ 39.420 còn 5.569.

## Kết luận theo ngưỡng (`viec-g5-tuan-4.md` mục 1B bước 4, 5)

| Ngưỡng | Số đo | Đạt |
| --- | --- | --- |
| Trung vị từ sai ≤ 12% (bốn video mẫu) | 12,65% | sát ngưỡng, không đạt 0,65 điểm |
| Lệch mốc trung vị ≤ 1.500 ms | lớn nhất 900 ms | đạt |
| Lệch mốc 90% ≤ 4.000 ms | lớn nhất 3.000 ms | đạt |
| Video ≤ 10 phút chờ ≤ 180 giây | lớn nhất 10,4 giây | đạt |
| Không lượt nào `json_hong` | 0 | đạt |
| Cắt ở giây 60: mốc cuối ≤ 75.000 ms, token vào giảm rõ | 56.000 ms; giảm 86% | đạt |

**Đề nghị:** bật "Cho người học nhờ AI chép lời thoại" trong lúc AI còn chỉ mở cho danh sách thử, giữ "Số phút tối đa" là 10. Lý do: ngưỡng từ sai trượt nhẹ nhưng phép so là với phụ đề tự tạo không dấu câu; với lời thoại đã duyệt, Gemini chỉ sai 0,8%. Người dùng quyết; Opus không tự bật.

Tách câu: ba video có phụ đề không dấu câu, câu ghép dài nhất 100 ký tự (dưới 180), video có dấu câu thì 21/21 câu kết bằng dấu câu. Không cần đổi hằng số.
