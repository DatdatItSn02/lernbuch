# Mỗi tiếng giao diện một bản dịch đủ và đúng

Viết 27/12/2026, nhánh `work/moi-tieng` (từ `main` `6905593`). Người dùng 27/12 01:35: "WEB MẶC ĐỊNH TIẾNG ANH VÀ CHUYỂN ĐỔI NGÔN NGỮ TỰ CHỌN CHỈ CẦN DỊCH SANG NGÔN NGỮ MẶC ĐỊNH SAO CHO ĐÚNG TỰ NHIÊN CHÍNH XÁC NGHĨA VÀ CÁC NGÔN NGỮ KHÁC CŨNG VẬY, NGOÀI RA TIẾP TỤC THỰC HIỆN CÁC KẾ HOẠCH TIẾP THEO".

Hiểu là: web mặc định tiếng Anh, người học tự đổi tiếng; đang ở tiếng nào thì nghĩa và bản dịch hiện bằng tiếng đó, không lẫn tiếng khác; tiếng Anh đủ trước, rồi tiếng Việt; bản dịch nào cũng phải đúng nghĩa và tự nhiên. Các việc còn lại của `docs/viec-hoan-thien-a1-a2.md` làm tiếp theo thứ tự dưới đây.

## Các bước

| Bước | Việc | Trạng thái |
| --- | --- | --- |
| 1 | Tiếng của nghĩa mặc định đi theo tiếng giao diện (trước đó: bật cả ba tiếng) | xong trên nhánh 27/12 |
| 2 | Tiếng Anh cho 1.339 câu ví dụ thêm hôm 26/12 (đang chỉ có bản tiếng Việt); vừa dịch vừa soát lại nghĩa tiếng Anh của 1.399 từ đó | xong trên nhánh 27/12 |
| 3 | Tiếng Việt cho 953 từ và 33 mẫu giới từ còn thiếu của A1, A2 (nghĩa và một câu ví dụ); vừa dịch vừa soát nghĩa tiếng Anh | xong trên nhánh 27/12 |
| 4 | Tên chương, tên phần, tên chủ đề tiếng Việt | xong trên nhánh 27/12 |
| 5 | Tiếng Việt cho bài học và bài tập A1, A2 (chặng 4 của `docs/viec-hoan-thien-a1-a2.md`) | xong trên nhánh 27/12 |

Lên `main`, chạy `ghi` trên web thật: hỏi người dùng.

## Bước 1: luật hiện tiếng

- Chưa chọn gì ở Cài đặt: chỉ bật tiếng giao diện (`UserSetting::macDinh()` ở máy chủ, `macDinhTheoTieng()` ở app). Đổi tiếng giao diện thì nghĩa đổi theo. Ai đã tự bật tắt tiếng ở Cài đặt, mục Nghĩa hiện trên thẻ, thì giữ lựa chọn đó.
- Nội dung chưa có bản dịch ở tiếng đang bật thì hiện một bản ở tiếng khác (có `lang` đúng), không để trống: nghĩa (`cacNghiaHien`, `nghiaChinh`), câu ví dụ (`cacBanDich`, `dichCau`), bảng tra chữ, bài ngữ pháp (`CacTieng`).

## Bước 2 và 3: thẻ từ

- `database/data/lernweb-vi/tu-a1.jsonl`, `tu-a2.jsonl` nay đủ 2.385 thẻ của A1, A2 (2.352 từ, 33 mẫu giới từ). `vd` nhận thêm `en`; khoá mới `cau` gắn bản tiếng Việt vào câu đang có ở thẻ. Tiếng Anh viết theo chính tả Anh (Anh), như phần còn lại của dữ liệu.
- Soát nghĩa tiếng Anh của cả 2.352 từ trong lúc dịch: 77 từ sửa ở `database/data/lernweb-tu-sua.json` (nghĩa thiếu, như "eng": tight; narrow; dạng chia nằm lẫn trong nghĩa, như "to work out (hat geklappt)": dạng chia đã có ở bảng động từ; số chỉ ghi "1", nay "one (1)"; nữ giới ghi "(f.)"), kèm 4 câu ví dụ không khớp từ (vd "die Elektrikerin" có câu về "einen Elektriker") và 4 bản tiếng Anh chưa tự nhiên. 3 thẻ mẫu giới từ có ghi chú tiếng Việt lẫn trong dữ liệu tiếng Anh: viết lại bằng tiếng Anh.
- Quét cả dữ liệu gốc: mọi câu ví dụ của mọi cấp có bản tiếng Anh; ngoài ba ghi chú trên không còn chuỗi tiếng Việt nào hiện ra ở giao diện tiếng Anh.

## Bước 4 và 5: tên và nội dung khoá học

**Cách làm.** Nội dung khoá học viết bằng tiếng Anh, giữ nguyên trong database. Bản dịch tiếng Việt nằm ở bảng `content_translations` có sẵn (`lang = 'vi'`), khoá là băm của **chữ gốc tiếng Anh**, dịch theo từng mảnh, nên một câu lặp lại ở nhiều bài chỉ dịch một lần. `App\Support\BanDichAnh` tách và ghép: một dòng markdown (bỏ dấu đầu dòng, đầu mục), tên của điểm ngữ pháp `**1. Tên.**` tách riêng với phần sau, cả hàng của bảng (`a | b | c`) hoặc từng ô, còn "tiếng Đức — tiếng Anh" thì dịch phần sau gạch cuối. Giao diện tiếng Anh nhận nguyên văn, không tra gì.

**Dữ liệu** ở `database/data/ban-dich/vi/*.jsonl` (6.910 mảnh; luật viết ở `docs/nhap-noi-dung.md`, gói `ban-dich`):

| File | Nội dung |
| --- | --- |
| `ten.jsonl` | 595 tên chương, bài, chủ đề, bộ từ (tên bộ từ chỉ có tiếng Đức cũng được thêm tên tiếng Anh, `bo` ở `lernweb-tu-sua.json`) |
| `khoa-k01…k24.jsonl` | bài học, hội thoại, ngữ pháp, bài tập của 24 chương A1, A2 |
| `bang-tu.jsonl`, `the.jsonl` | hàng của bảng từ vựng; ghi chú cách dùng của thẻ |
| `khoa-them*.jsonl`, `goi-y.jsonl`, `lua-chon.jsonl` | phần soát lại lần hai: dòng còn sót, gợi ý ở chỗ trống, lựa chọn trắc nghiệm viết bằng tiếng Anh |

**Bài tập vẫn chấm trên chữ gốc.** Đáp án, lựa chọn, mảnh câu không đổi. Câu trắc nghiệm có lựa chọn viết bằng tiếng Anh ("under the table") thì API thêm `options_text` cùng thứ tự với `options`: app hiện chữ ở `options_text` (`chuLuaChon` ở `lib/baiTap.ts`), gửi và chấm bằng `options`.

**Bẫy.** Dòng "… — tiếng Anh" không có bản dịch của cả dòng thì chỉ phần sau gạch cuối được dịch: dòng tiếng Anh có hai gạch sẽ thành nửa Anh nửa Việt. Dịch một dòng thì gắn khoá là cả dòng. Đầu cột của bảng từ phải giữ "Deutsch", bảng hội thoại giữ "Wer" (app nhận ra bảng bằng hai chữ đó); nhãn giống viết đủ "giống đực", "giống cái", "giống trung" thì mới có màu.

**Trang ngữ pháp công khai** (`/vi/grammatik`): tên bài A1, A2 thành tiếng Việt, nên ô tìm, tám chủ đề (`MucLucNguPhap::CHU_DE`, `DONG_NGHIA`) và chỗ bỏ ghi chú soạn bài (`ThanBai::boGhiChu`) nhận thêm chữ Việt; đã so từng ý của 72 tên bài, bản Việt vào đúng các chủ đề như bản Anh. Đặt tên bài mới thì so lại.

**Đã kiểm.** `lernweb-thu` nhập toàn bộ dữ liệu thật hai lần (lần hai 0 tạo, 0 sửa). Quét 24 chương sau khi áp bản dịch: chữ còn lại đều là tiếng Đức, trừ một câu hỏi phát âm cố ý giữ từ tiếng Anh "church". Xem màn bài học, ngữ pháp, từ vựng ở điện thoại và máy tính.

Phần khi đó chưa có tiếng Việt (bài học B1 đến C2, câu luyện nói, bảng từ của bài đọc): xem bước 7.

## Đã lên web thật 27/12/2026

Bản `1cbd3ae` (người dùng đồng ý 11:33). Đã nhập đủ sáu gói, chạy thử trước, không lỗi: 77 thẻ sửa nghĩa tiếng Anh, 986 nghĩa tiếng Việt mới, 2.364 câu ví dụ có đủ hai tiếng, 159 mẹo mới, tên 72 chương, 6.910 mảnh dịch. `app:soat-cap`: A1 1.217/1.217 và A2 1.168/1.168 thẻ có nghĩa và câu ví dụ tiếng Việt, tiếng Anh; 24/24 chương có tên tiếng Việt. Đã xem ở vai khách: bài K05.S02 tiếng Anh, `/vi/grammatik` và bài K05B hai tiếng.

Đọc báo cáo nhập: `git fetch origin ci-results` rồi `git show FETCH_HEAD:latest-nhap-lernweb-nhap-lernweb.txt` (bản sao repo chỉ theo một nhánh thì `origin/ci-results` là bản cũ).

## Bước 6: 935 động từ (lên `main` 28/12, bản `7ad5fdba`; đã ghi vào web thật 29/12)

Trang Bảng động từ có tiếng Việt cho mọi động từ: nghĩa, câu ví dụ, ghi chú ngữ pháp, nghĩa của mẫu giới từ. Tìm được bằng nghĩa tiếng Việt, không cần dấu.

- Nghĩa và câu ví dụ: `database/data/lernweb-vi/dong-tu.jsonl` (dạng file ở đầu lớp `DocDongTuVi`), gói `cum-tu` đọc và ghi vào `verbs.meanings.vi`, `verbs.extra.example.vi`. Trường `note` thay ghi chú tiếng Anh gốc (một chỗ gốc lẫn chữ Việt: `nehmen`).
- Ghi chú và nghĩa mẫu giới từ: dịch theo chuỗi, `database/data/ban-dich/vi/dong-tu.jsonl` (329 mảnh; gói `ban-dich` nay 7.239 mảnh).
- API `dong-tu`: `example` có thêm `vi`; `note`, `patterns[].meaning` theo tiếng giao diện. Bài ngữ pháp: `prev`, `next` có thêm `title_de`, `title_local`, nên link Bài trước, Bài sau ở trang công khai tiếng Việt là tên tiếng Việt.
- **Trên web thật sau khi lên `main`:** `cum-tu` (935 động từ sửa) rồi `ban-dich` (329 mảnh mới).

## Bước 7: phần còn lại của dữ liệu (người dùng 28/12 10:21: dịch hết câu và từ tiếng Đức còn thiếu, tự nhiên như người bản xứ)

**7a, Nói, Viết, Đọc** (xong 28/12 trên nhánh):

- Dữ liệu: `database/data/ban-dich/vi/{noi,dich-cau,noi-viet-doc,tu-doc,tu-doc-chon}.jsonl`: 7.000 câu đọc theo, 3.000 câu dịch, 4.178 từ trong bảng từ của 100 bài đọc, mục tiêu, bài mẫu, ghi chú, chủ đề, mô tả mức điểm.
- `BanDichAnh::cay($mang, $truong)`: dịch các trường chữ của mảng sắp trả cho app, ở mọi tầng, một truy vấn; trường `en` cạnh `de` hay `text` dịch theo cặp. Controller của Đọc, Viết, Nói, Câu đọc theo, Bộ đề nói gọi hàm này.
- Câu từ vựng của bài đọc (lựa chọn viết bằng tiếng Anh) có `options_text`; máy chủ vẫn chấm theo chữ gốc. Hai lựa chọn dịch ra giống nhau thì hiện chữ gốc (cả ở bài tập khoá học).
- Bộ dịch sang tiếng Đức hiện ở mọi giao diện (`needs_base_lang` trống; trước chỉ giao diện tiếng Anh); tên bộ hết là mã (`daily_actions` thành "Daily actions", "Việc thường ngày").
- Trên web thật: `ban-dich` trước, rồi `viet`.

**7b, thẻ từ B1 đến C2** (xong 28/12 trên nhánh): `database/data/lernweb-vi/tu-*.jsonl` nay có nghĩa và một câu ví dụ tiếng Việt cho cả 16.064 thẻ (từ của khoá học, từ theo chủ đề, mẫu câu, mẫu giới từ), gói `tu-vi`.

**7c, ghi chú cách dùng trên thẻ B1 đến C2** (xong 28/12 trên nhánh): 1.076 ghi chú ở `the-b1-c2.jsonl`. Khoá là cặp chữ gốc và chữ `note` (`{"de": "chữ gốc", "en": "note", "vi": "…"}`, `BanDichAnh::GHI_CHU`), vì ghi chú có khi trùng chữ với một nghĩa hay một câu.

**7d, bài học B1 đến C2** (K25 đến K72, xong 28/12 trên nhánh):

- `khoa-k25…k72.jsonl` (mục tiêu, hội thoại, giải thích ngữ pháp, đề bài), `khoa-b-them.jsonl` (dòng sót khi quét lại), `bang-tu-b.jsonl` (5.460 hàng của bảng từ vựng, nghĩa lấy từ 7b nên bảng và thẻ khớp nhau), `ten-bai-a.jsonl`, `ten-bai-b.jsonl` (tên bài ngữ pháp). Gói `ban-dich` nay 34.326 mảnh.
- Từ B2, nhiều đoạn (văn hoá, phát âm, ngữ pháp C1, C2) viết hẳn bằng tiếng Đức ở bản gốc: giữ tiếng Đức ở mọi giao diện, chỉ dịch chữ tiếng Anh chú trong ngoặc.
- Ghi chú soạn bài viết đúng hai mẫu `[phần mở rộng]`, `[chỉ cần hiểu]`: trang công khai bỏ hai mẫu này (`ThanBai::GHI_CHU`).
- `MucLucNguPhap::CHU_DE`, `DONG_NGHIA` thêm chữ Việt của tên bài B1; so từng ý của 144 tên bài có chữ Anh, bản Anh và bản Việt vào cùng chủ đề.

**Đã kiểm.** Nhập `ban-dich`, `khoa-hoc` ở máy thử không lỗi; quét mọi chuỗi của 72 chương sau khi áp bản dịch: không còn dòng tiếng Anh; đếm trong database: 16.064 thẻ, 18.513 câu ví dụ, 935 động từ đều có tiếng Việt. Bài ngữ pháp không có `title_vi` là bài đặt tên hẳn bằng tiếng Đức.

**Sửa một câu tiếng Đức sai** của dữ liệu gốc ("Im Tierhandlung" thành "In der Tierhandlung", thẻ `lw-s-c8dc…`): `lernweb-tu-sua.json` nay sửa được cả thẻ của gói `tu-chu-de`.

**Lên `main` 28/12 (bản `2bcb64a0`); sáu gói đã ghi vào database của web thật 29/12** (thẻ: 13.679 nghĩa mới, 16.091 câu ví dụ; kho bản dịch: 27.416 mảnh mới; 935 động từ; 51 tên bài; 60 bộ dịch); 30/12 bản `e203488f` vá Livewire 4.4.14 (GHSA-cj62-77f8-5j8p), email-validator, nette, và bốn tên bài A1, A2 còn sót: `tu-chu-de` (một câu), `cum-tu`, `tu-vi`, `khoa-hoc` (tên bài), `ban-dich`, `viet`.

## Cách nhập lại trên web thật (hỏi người dùng)

`nhap-lernweb` lần lượt `tu-vung`, `tu-chu-de`, `cum-tu`, `tu-vi`, `khoa-hoc`, `ban-dich`, `viet`, mỗi gói `chay-thu` rồi `ghi`.
