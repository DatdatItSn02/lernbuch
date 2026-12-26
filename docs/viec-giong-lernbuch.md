# Giọng Lernbuch: một giọng đọc tạo sẵn cho cả web

Viết và làm 26/12/2026, nhánh `work/giong-doc`. Thay quyết định 18/12 "ưu tiên giọng có sẵn, chưa tạo file" (`docs/viec-nghe-thu-giong.md`). File `docs/viec-giong-doc.md` là việc khác của G3 (giọng trình duyệt), đừng nhầm.

## 1. Người dùng yêu cầu gì, kiểm ra gì

- 26/12, 12:27: "bạn kiểm tra giọng đọc của artifact sau … tôi muốn sử dụng giọng đọc này cho toàn hệ thống lernbuch".
- Artifact đó phát file tạo sẵn bằng **Supertonic 3** của Supertone: giọng nữ F4 đọc từ và câu, giọng nam M4 cho người nói là nam, tốc độ 0,85, 8 bước khử nhiễu. Không phải giọng của trình duyệt.
- Trước việc này web đọc bằng giọng tiếng Đức có sẵn trên máy người học: mỗi máy một giọng, máy không có giọng Đức thì không nghe được, hội thoại hai người vẫn một giọng.

## 2. Giọng và giấy phép

| | |
| --- | --- |
| Mô hình | Supertonic 3 (`Supertone/supertonic-3`), chạy bằng `sherpa-onnx` 2.0.4 trên CPU; địa chỉ tải và mã kiểm ở `tools/giong/mo-hinh.json` |
| Giấy phép | Mã nguồn MIT; mô hình BigScience Open RAIL-M: dùng cho sản phẩm bán được, phải nói rõ giọng do máy tạo. Đã ghi ở Trợ giúp trong app, trang `/nguon`, và trong từng file MP3 |
| Giọng | Mã `st3-` cộng tên giọng. Nữ theo thứ tự F4 (giọng chính), F1, F3, F5, F2; nam M4, M1, M3, M5, M2 |
| File | MP3 24 kHz, một kênh, 48 kbps, độ to −19 LUFS, cắt lặng hai đầu; khoảng 20 KB mỗi câu |

Supertone đã dừng dự án gốc nên mô hình được ghim theo mã sha256; file đã tạo dùng mãi, không cần mạng của ai.

## 3. App chọn file thế nào

- Tên file tính từ chữ: `/audio/<giọng>/<2 ký tự đầu>/<mã>.mp3`, `<mã>` là `sha1("<giọng>|normal|<chữ>")`, chữ đã chuẩn NFC và gộp khoảng trắng. Ba nơi cùng luật: `App\Support\AmThanh`, `lib/giongDoc.ts`, `tools/audio/giong.py`; bảng thử chung `tests/chung/audio-hash.json`. Nhờ vậy màn nào cũng nghe được mà máy chủ không phải gửi địa chỉ.
- `nghe(chữ)` (`lib/amThanh.ts`): file trước, không có thì giọng của máy. Máy chủ trả 404 thì nhớ, lần sau đọc bằng giọng của máy ngay; mạng yếu quá 5 giây cũng vậy.
- `mayGiongMay()` (`lib/mayGiongMay.ts`): bài nghe, hội thoại, phần Nghe của đề thi. `chiaGiong()` cho mỗi người một giọng, đoán nam nữ theo tên (`gioiNguoiNoi`, danh sách tên ở `data/tenNguoi.ts`), tải trước câu kế.
- **Công tắc**: có file `bo-giong.json` trong thư mục audio thì trang app có `<meta name="giong-doc">` và app mới dùng bộ giọng. Chưa có file đó thì mọi thứ như trước. `AUDIO_BO_GIONG` trong `.env` (true, false) thắng file đánh dấu.
- Chữ không có file: thẻ người học tự viết, lời của AI, chữ người học gõ. Các chữ đó đọc bằng giọng của máy.
- Gói tải về học không mạng có cả giọng đọc từ và câu ví dụ. iPhone chỉ cho tự phát sau cú chạm đầu tiên: `batDauNghe()` mở khoá loa ở cú chạm đó.
- Màn mới cần đọc tiếng Đức: gọi `nghe()` hay `mayGiongMay()`, đừng gọi thẳng `speak()`.

## 4. Chữ hiện và chữ để đọc

Tên file theo chữ hiện trong app; đọc thế nào do `tools/giong/doc_chu.py` quyết định: số, giờ, ngày, giá tiền, số điện thoại, đơn vị, chữ viết tắt ("z. B.", "jdn."), chữ viết hoa đánh vần ("PR" đọc "Peh-Err"), ký hiệu ngữ pháp ("+ Akk." không đọc), ngoặc, gạch chéo, mũi tên. Xem cách đọc: `python3 tools/giong/doc_chu.py "Der 27. Januar"`.

Từ giọng máy đọc sai thì ghi vào `tools/giong/cach-doc.json`:

- `tu`: một từ và cách viết để đọc đúng, thay ở mọi câu có nó. `"Toast-"` là mọi từ bắt đầu bằng Toast, `"-verben"` là mọi từ kết thúc bằng verben. Chủ yếu là từ gốc nước ngoài: "Croissant" bị đọc "Kreusant", viết "Kroassong"; "Verben" bị đọc "Färben", viết "Werben"; "Theater" bị đọc "Täter", viết "Te-ater". Từ ghép thì máy tự thử gạch nối (mục 5), ít khi phải ghi tay.
- `chu`: cách đọc của cả một câu.

Kinh nghiệm viết: âm "ai" viết "ei" ("Inseider"); chữ V đọc như W thì viết W ("Wokabel"); "-age" viết "-ahsche" ("Etahsche"); nguyên âm dài thêm h ("Tühmian"); đuôi "-chen" sau s, z, nn hay bị đọc thành "schen" thì tách ra ("Klötz-chen"); chữ qu đứng đầu đọc thiếu thì viết "kw" ("Kwer-Flöte").

Thử cách viết mới: `python3 tools/giong/thu_doc.py --mo-hinh <thư mục mô hình> "der Toast" "der Tohst"` in lời hai máy nghe chép được; cách nào ra đúng từ cần đọc ở hầu hết các lần thì dùng. Sửa xong thì tạo lại các chữ có từ đó: `tao` với ô `lam_lai` ghi từ vừa sửa (`Toast|Verben`), rồi `chep`.

## 5. Đọc từng khúc, máy nghe soát từng khúc

- **Chia khúc.** Bản đầu đọc cả đoạn một lần: chữ dài hơn 100 ký tự hay bị lặp từ ("eine eine alte"), chèn vài từ, có lần lặng gần hai giây. Nay mỗi khúc là một hay vài câu liền nhau, không quá 90 ký tự; giữa hai khúc nghỉ khoảng nửa giây.
- **Soát.** Mỗi khúc cho máy nghe thứ nhất (Parakeet v3) chép lại rồi so với chữ định đọc (`kiem.py`) theo hai cách: cả khúc (từng chữ cái và mã âm tiếng Đức, vì máy nghe hay viết "der Teich" cho "der Teig"), và từng từ (từ nào nghe thành một từ đọc khác hẳn). Chưa đúng thì hỏi máy nghe thứ hai (Canary 180M). Vẫn chưa đúng, dài ngắn bất thường hay lặng lâu giữa chừng thì đọc lại, tối đa năm lần, giữ lần tốt nhất.
- **Từ ghép.** Từ ghép nghe thành từ khác thường là do giọng máy ngắt sai chỗ: "Abfalleimer" nghe ra "Apfelleimer", "Trinkgeld" ra "trinkelt". Lần đọc lại viết có gạch nối ("Abfall-Eimer"), chỗ tách lấy từ kho từ của chính nội dung (`tu_ghep.py`), nên không phải ghi tay từng từ.
- **Câu nền.** Khúc ngắn được ghép sau câu "Das deutsche Wort heißt:" khi cho máy nghe (chỉ khi nghe, không có trong file). Từ đứng lẻ thì máy nghe hay đoán thành tiếng Anh ("vorn" ra "Fawn", "basteln" ra "Boston"): hơn nửa số chữ bị báo lệch ở bản đầu là do vậy.
- **Soát sau khi tạo.** `giong-doc/ket-qua/nghi.jsonl` ở nhánh `ci-results` là các chữ còn lệch, lệch nhiều đứng trước. `python3 tools/giong/soat.py manifest.jsonl` xếp theo từ: từ nào hay bị nghe thành từ khác. Phần lớn là máy nghe không quen tên riêng ("Linh" luôn ra "Lin") hay viết khác chính tả; từ nào đọc sai thật, thường là từ gốc nước ngoài, thì sửa ở mục 4.

## 6. Những chữ nào có file

`php artisan app:giong-xuat` (chỉ đọc) xuất nội dung đang xuất bản: thẻ, câu ví dụ, từ trên ảnh mỗi ngày, động từ, bài ngữ pháp, khối của khoá học, lời thoại bài nghe và đề thi, câu đọc theo, bài mẫu của phần Nói. `lib/gomGiong.ts` đổi nội dung đó thành đúng những chữ mà nút nghe của từng màn đọc, bằng chính các hàm của màn; `gomGiong.test.tsx` dựng màn thật và giữ hai bên khớp nhau. Màn mới lấy chữ từ nội dung mà gom chưa thấy thì thêm vào `gomGiong.ts`.

Bảy dòng giải thích bằng tiếng Anh trong bài ngữ pháp trước đây bị coi là câu ví dụ tiếng Đức (có nút nghe) nay là chữ thường (`laTiengAnh` ở `lib/soanMd.ts`).

## 7. Workflow `giong-doc`

| `che_do` | Làm gì | Đụng web thật |
| --- | --- | --- |
| `dem` | Gom danh sách, đếm | `nguon=may-chu` thì đọc database |
| `tao` | Tạo phần còn thiếu trên nhiều máy của GitHub (khoảng 2.400 chữ mỗi máy, tối đa 18 máy), soát, báo cáo. File nằm trong artifact của lượt chạy, giữ 90 ngày | như trên |
| `chep` | Chép file của các lượt ở ô `cac_run` lên `~/lernbuch/shared/audio`, kiểm đủ file đúng cỡ, ghi `media_assets` | **ghi** |
| `bat`, `tat` | Đặt, bỏ file đánh dấu | **ghi** |

- `nguon=dien-tap` dựng database từ dữ liệu trong kho (thiếu gói `noi`, vì gói đó chỉ có trên máy chủ); `may-chu` đọc nội dung thật và bỏ qua file đã có trên máy chủ. Ô `cac_run` khi `tao`: các lượt đã tạo rồi thì không tạo lại (trừ chữ đã đổi cách đọc). Ô `lam_lai`: chữ khớp mẫu này thì tạo lại dù đã có file.
- Ba việc ghi nằm trong `tools/giong/len-web.sh`; `may-ao-thu` chạy đúng script đó trên máy thử (chép thiếu thì không ghi database, chạy lại không nhân đôi, bật, tắt).
- `chep`, `bat`, `tat` chỉ chạy bằng tay và **phải có người dùng đồng ý**.
- Kho này công khai, ai cũng tải được artifact, mà nội dung trên máy chủ có phần không nằm trong kho. Với `may-chu`, danh sách chữ, manifest và file tiếng trong artifact đều được khoá (`tools/giong/khoa.sh`, mật khẩu suy từ secret `MAY_AO_SSH_KEY`), báo cáo ở `ci-results` chỉ có số đếm và chữ cần soát cắt còn 60 ký tự.
- Workflow chưa có trên `main` thì chạy `dem`, `tao` bằng cách sửa `tools/giong/chay.json` rồi đẩy nhánh `work/giong-doc`.

**Khi thêm nội dung mới** (nhập gói, xuất bản bài): chữ mới chưa có file thì đọc bằng giọng của máy, không hỏng gì. Làm đủ giọng: `tao` với `nguon=may-chu` (chỉ tạo phần thiếu), xem báo cáo, rồi `chep` lượt đó.

```bash
gh workflow run giong-doc.yml --ref main -f che_do=tao -f nguon=may-chu
git fetch -q origin ci-results && git show origin/ci-results:latest-giong-doc-tao.txt
gh workflow run giong-doc.yml --ref main -f che_do=chep -f cac_run="<mã lượt tao>"
```

`xoa-noi-dung` xoá audio thì bỏ luôn file đánh dấu, web về giọng của máy.

## 8. Số liệu

Bộ đang có (26/12/2026, nội dung trong kho, `nguon=dien-tap`): **39.902 chữ, 26,5 giờ tiếng, 599 MB**. Giọng nữ chính F4 đọc 37.384 chữ, giọng nam chính M4 1.057, tám giọng còn lại 1.461 (hội thoại nhiều người).

| Lượt `tao` | Làm gì | Số file | Mất |
| --- | --- | ---: | ---: |
| `51929182372` | Tạo đủ bộ | 39.902 | 48 phút |
| `51936738661` | Tạo lại chữ có từ nghe thành từ khác (soát từng từ, tự tách từ ghép) | 2.050 | 15 phút |
| `51940508096` | Tạo lại sau khi thêm cách đọc cho 170 từ | 1.243 | 14 phút |

- `chep` phải ghi **đủ ba mã theo đúng thứ tự trên** (lượt sau đè lượt trước): `cac_run="51929182372 51936738661 51940508096"`. Artifact giữ tới 26/03/2027.
- Lời máy nghe chép so với chữ định đọc: 46 chữ (0,1%) còn lệch cả khúc, 605 chữ (1,5%) còn một từ nghe thành từ khác. Đọc qua danh sách 605 chữ đó: phần lớn là máy nghe viết khác ("Frisör" ra "Friseur", "Pils" ra "Pilz", "leihe" ra "leih") hay không quen tên riêng (60 chữ, "Linh", "Minh"); vài chục chữ đọc chưa gọn thật, mỗi chữ một lần. Người học báo chữ nào thì sửa chữ đó (mục 4).
- Bản đầu (đọc cả đoạn một lần) có hơn 2.000 chữ có từ nghe sai và nhiều chỗ lặp từ, lặng dài; file của các lượt trước `51929182372` bỏ, đừng dùng.

## 9. Còn lại

- **Chờ người dùng đồng ý**: đưa `work/giong-doc` lên `main`; `chep` ba lượt trên lên máy chủ (khoảng 600 MB, máy chủ còn 23 GB) và ghi `media_assets`; `tao` với `nguon=may-chu` rồi `chep` cho phần chỉ có trên máy chủ (gói Nói, khoảng 3.000 chữ); `bat`.
- Sau khi bật: xem `kiem` của `may-ao` (dung lượng), mở web ở vai khách (chỉ GET), nghe thử một thẻ, một hội thoại, một bài nghe.
- Ngoài phạm vi: file giọng chậm (nút chậm đang phát file thường ở tốc độ 0,75, giữ cao độ); đọc lời của AI và thẻ tự viết bằng giọng này (cần máy chủ tạo tiếng ngay lúc đó).
- Đường ống cũ `audio.yml` (Piper) vẫn để đó, không dùng; bỏ thì hỏi người dùng.
