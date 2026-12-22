# Báo cáo soát nội dung A1, A2

Kế hoạch: `docs/viec-hoan-thien-a1-a2.md`. Phần 1 do máy đếm, phần 2 do người đọc từng chương (chặng 2, chưa làm). Danh sách đầy đủ của phần 1: `tools/lernweb/soat/may.json`; chạy lại bằng `python3 -I tools/lernweb/soat_a1_a2.py <raw_v7> tools/lernweb/soat database/data/anh-tu.json`.

## Phần 1. Soát bằng máy (22/12/2026)

### 1.1 Kết luận

- **Không có bài hỏng về cấu trúc**: 805 bộ, 3.447 câu đều có đề và đáp án; đáp án trắc nghiệm đều nằm trong lựa chọn; không lựa chọn trùng; câu điền đều có chỗ trống; mảnh câu xếp đều ghép ra đáp án; mọi lời dặn có tiếng Anh. Máy **không** biết đáp án có đúng tiếng Đức hay không: việc đó là chặng 2.
- **Khung lộ trình đủ**: 24 chương, chương nào cũng có 3 bài (mục tiêu, từ vựng, hội thoại, ngữ pháp, bài tập), Phát âm, Văn hoá, Bốn kỹ năng, Tự kiểm.
- **Tiếng Việt: chưa có gì** (0 nghĩa, 0 ví dụ, 0 tên chương). Tiếng Anh đủ 100% ở thẻ từ và ví dụ.

### 1.2 Mục cần xem

| Loại | Số | Ý nghĩa, việc làm |
| --- | --- | --- |
| `tu_kiem_lap_bai_tap` | 45 | Câu tự kiểm chép nguyên câu đã có ở bài tập của chương (K01 1, K05 1, K07 5, K08 3, K09 4, K10 2, K11 1, K12 2, K13 4, K15 1, K16 2, K17 3, K18 3, K19 4, K20 1, K22 4, K23 3, K24 1). Người học nhớ đáp án nên điểm tự kiểm cao hơn thật. Chặng 2: quyết giữ hay đổi câu |
| `cau_trung` | 2 | Trùng ngoài phần tự kiểm: `K01.S03.B04.Ü13.05`, `K11.S06.B01.S2.04` |
| `the_tranh_chi_co_chu` | 9 | Đề nói theo "thẻ tranh" của kỳ thi, ở đây thẻ chỉ có chữ: `K04.S06.B04.S5`, `K06.S06.B04.S5`, `K07.S06.B04.S5`, `K08.S06.B04.S6`, `K09.S06.B04.S5`, `K10.S06.B04.S5`, `K11.S06.B04.S5`, `K12.S02.B04.Ü17`, `K12.S06.B04.S6`. Làm được, nhưng lời dặn nhắc tới tranh |
| `order_khong_co_manh` | 5 | Bài xếp theo bảng chữ cái `K12.S02.B04.Ü13`: app hiện thành ô gõ chữ tự chấm |
| `nhieu_tu_la` | 36 | Câu có từ hai từ chưa gặp tới chương đó (K01 8, K02 5, K03 5, K04 4, K05 3, K08 5, K09 1, K10 2, K18 2, K20 1). Nhiều câu chỉ là tên riêng; đáng xem nhất là phần Phát âm, Văn hoá, Tự kiểm của A1 (đề viết về ngữ pháp bằng tiếng Đức: Silbe, Betonung, Wortstellung) |
| `tu_trung_trong_cap` | 23 | Cùng một từ có hai thẻ trong một cấp, 10 cặp ghi cùng nghĩa: người học gặp hai lần |
| `danh_tu_thieu_mao_tu` | 2 | Weihnachten, Ostern: đúng tiếng Đức, không phải lỗi |
| `phan_khong_khoi` | 1 | `K18.S08` Mini-Test A2.1: chỉ có bảng tự chấm điểm, không có bài |
| `cau_co_tieng_anh` | 182 | Tiếng Anh nằm **trong câu hỏi hay lựa chọn** (vd gợi ý "(me)", lựa chọn "never"): không dịch thì người không biết tiếng Anh không làm được. Dịch ở chặng 4 (ít nhất; máy có thể sót) |

### 1.3 Bài tự chấm

Viết và Nói (`write`, `say`) chiếm 17 đến 26% số bộ mỗi chương; thêm dạng viết lại câu (máy so với đáp án mẫu, lệch thì người học tự chấm) là 31 đến 41%, cao nhất ở K20 đến K23. Không cần sửa, nhưng chặng 2 nên xem dạng viết lại câu có đủ các đáp án đúng khác không.

### 1.4 Theo chương

| Chương | Phần | Bài | Khối | Bộ | Câu | Bộ tự chấm (viết, nói) | Kể cả viết lại câu | Từ của bài |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| K01 (A1) | 8 | 3 | 23 | 25 | 114 | 5 (20%) | 9 (36%) | 100 |
| K02 (A1) | 8 | 3 | 23 | 26 | 129 | 5 (19%) | 9 (34%) | 99 |
| K03 (A1) | 8 | 3 | 23 | 26 | 126 | 5 (19%) | 10 (38%) | 91 |
| K04 (A1) | 8 | 3 | 23 | 28 | 124 | 6 (21%) | 9 (32%) | 120 |
| K05 (A1) | 8 | 3 | 23 | 28 | 122 | 5 (17%) | 9 (32%) | 115 |
| K06 (A1) | 8 | 3 | 23 | 29 | 124 | 6 (20%) | 10 (34%) | 92 |
| K07 (A1) | 8 | 3 | 23 | 29 | 122 | 6 (20%) | 9 (31%) | 83 |
| K08 (A1) | 8 | 3 | 23 | 31 | 126 | 7 (22%) | 10 (32%) | 87 |
| K09 (A1) | 8 | 3 | 23 | 30 | 130 | 7 (23%) | 10 (33%) | 66 |
| K10 (A1) | 8 | 3 | 23 | 29 | 114 | 7 (24%) | 11 (37%) | 84 |
| K11 (A1) | 8 | 3 | 23 | 31 | 128 | 7 (22%) | 10 (32%) | 105 |
| K12 (A1) | 8 | 3 | 23 | 35 | 165 | 9 (25%) | 13 (37%) | 101 |
| K13 (A2) | 8 | 3 | 23 | 33 | 147 | 8 (24%) | 12 (36%) | 120 |
| K14 (A2) | 8 | 3 | 23 | 35 | 156 | 7 (20%) | 11 (31%) | 99 |
| K15 (A2) | 8 | 3 | 23 | 37 | 164 | 7 (18%) | 12 (32%) | 102 |
| K16 (A2) | 8 | 3 | 23 | 33 | 132 | 8 (24%) | 12 (36%) | 95 |
| K17 (A2) | 8 | 3 | 23 | 34 | 147 | 7 (20%) | 12 (35%) | 93 |
| K18 (A2) | 9 | 3 | 23 | 34 | 135 | 9 (26%) | 13 (38%) | 80 |
| K19 (A2) | 8 | 3 | 23 | 34 | 134 | 8 (23%) | 11 (32%) | 88 |
| K20 (A2) | 8 | 3 | 23 | 34 | 133 | 8 (23%) | 14 (41%) | 66 |
| K21 (A2) | 8 | 3 | 23 | 45 | 189 | 10 (22%) | 18 (40%) | 103 |
| K22 (A2) | 8 | 3 | 23 | 45 | 184 | 10 (22%) | 18 (40%) | 83 |
| K23 (A2) | 8 | 3 | 23 | 45 | 189 | 10 (22%) | 18 (40%) | 76 |
| K24 (A2) | 8 | 3 | 23 | 49 | 213 | 10 (20%) | 19 (38%) | 56 |

### 1.5 Từ vựng

| Từ vựng | A1 | A2 |
| --- | --- | --- |
| Từ | 1208 | 1144 |
| Có IPA | 841 | 791 |
| Danh từ | 593 | 602 |
| Có ảnh (lô đã có) | 260 | 0 |
| Danh từ chưa có ảnh (kể cả trừu tượng) | 333 | 602 |

### 1.6 Trên web (bản sao database thật, `app:soat-cap`, run 50937387381)

| | A1 | A2 |
| --- | --- | --- |
| Thẻ từ (kể cả mẫu đi với giới từ) | 1.217 | 1.168 |
| Có nghĩa Anh, có ví dụ, ví dụ có tiếng Anh | đủ | đủ |
| Có nghĩa Việt, ví dụ có tiếng Việt | 0 | 0 |
| Danh từ, đã có ảnh | 619, 260 | 604, 0 |
| Chương, phần, khối | 12, 96, 276 | 12, 97, 276 |
| Bộ (mỗi khối một bộ), câu | 120, 1.524 | 120, 1.923 |
| Khối trống, bộ hết câu | 0 | 0 |

Khớp dữ liệu gốc; không có nội dung nào rơi khi nhập. Số thẻ hơn số từ ở 1.5 là 9 (A1) và 24 (A2) mẫu đi với giới từ của gói `cum-tu`: chặng 3 dịch cả các thẻ này.

## Phần 2. Soát bằng đọc

(chặng 2)
