# Giọng Lernbuch: một giọng đọc tạo sẵn cho cả web

Viết và làm 26/12/2026, nhánh `work/giong-doc`. **Đã lên `main` và web thật, đã chép đủ file và bật cùng ngày lúc 20:41** (người dùng đồng ý 19:11; bản `462422c`). Thay quyết định 18/12 "ưu tiên giọng có sẵn, chưa tạo file" (`docs/viec-nghe-thu-giong.md`). File `docs/viec-giong-doc.md` là việc khác của G3 (giọng trình duyệt), đừng nhầm.

## 1. Người dùng yêu cầu gì, kiểm ra gì

- 26/12, 12:27: "bạn kiểm tra giọng đọc của artifact sau … tôi muốn sử dụng giọng đọc này cho toàn hệ thống lernbuch".
- Artifact đó phát file tạo sẵn bằng **Supertonic 3** của Supertone: giọng nữ F4 đọc từ và câu, giọng nam M4 cho người nói là nam, tốc độ 0,85, 8 bước khử nhiễu. Không phải giọng của trình duyệt.
- Trước việc này web đọc bằng giọng tiếng Đức có sẵn trên máy người học: mỗi máy một giọng, máy không có giọng Đức thì không nghe được, hội thoại hai người vẫn một giọng.

## 2. Giọng và giấy phép

| | |
| --- | --- |
| Mô hình | Supertonic 3 (`Supertone/supertonic-3`), chạy bằng `sherpa-onnx` 2.0.4 trên CPU; địa chỉ tải và mã kiểm ở `tools/giong/mo-hinh.json` |
| Giấy phép | Mã nguồn MIT; mô hình BigScience Open RAIL-M: dùng cho sản phẩm bán được, phải nói rõ giọng do máy tạo. Đã ghi ở Trợ giúp trong app, trang Nguồn (`/vi/quellen`), và trong từng file MP3 |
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

Trên máy chủ từ 26/12/2026: **48.724 chữ, 39,6 giờ tiếng, 888 MB** (thư mục audio 1.005 MB kể cả file cũ, ổ đĩa còn 22 GB). Giọng nữ chính F4 đọc 46.206 chữ, giọng nam chính M4 1.057, tám giọng còn lại 1.461 (hội thoại nhiều người). Trong đó 39.902 chữ là nội dung trong kho (`nguon=dien-tap`), 8.822 chữ chỉ có trên máy chủ (phần lớn là 7.000 câu đọc theo của gói Nói).

| Lượt `tao` | Làm gì | Số file | Mất |
| --- | --- | ---: | ---: |
| `51929182372` | Tạo đủ bộ | 39.902 | 48 phút |
| `51936738661` | Tạo lại chữ có từ nghe thành từ khác (soát từng từ, tự tách từ ghép) | 2.050 | 15 phút |
| `51940508096` | Tạo lại sau khi thêm cách đọc cho 170 từ | 1.243 | 14 phút |
| `51950753212` | Phần chỉ có trên máy chủ (`nguon=may-chu`, artifact khoá) | 8.822 | 43 phút |
| `52676330982` | 30/12: chữ của các nút nghe mới và chữ còn lệch (artifact mở) | 10.263 | 21 phút |
| `52684723624` | 30/12: sau khi sửa cách đọc và bỏ cột nghĩa tiếng Anh (artifact mở) | 812 | 25 phút |
| `52703050682` | 30/12: phần chỉ có trên máy chủ (`nguon=may-chu`, artifact khoá) | 14.789 | 43 phút |

- Chép lại từ đầu (đổi máy chủ, xoá nhầm): `chep` với **đủ bốn mã theo đúng thứ tự trên** (lượt sau đè lượt trước): `cac_run="51929182372 51936738661 51940508096 51950753212"`. Artifact giữ tới 26/03/2027; sau đó thì chép từ máy chủ cũ sang, hoặc tạo lại (khoảng 90 phút). Lượt cuối khoá bằng secret `MAY_AO_SSH_KEY`: đổi secret đó thì không mở được nữa, phải tạo lại phần này.
- Lời máy nghe chép so với chữ định đọc: 46 chữ (0,1%) còn lệch cả khúc, 605 chữ (1,5%) còn một từ nghe thành từ khác. Đọc qua danh sách 605 chữ đó: phần lớn là máy nghe viết khác ("Frisör" ra "Friseur", "Pils" ra "Pilz", "leihe" ra "leih") hay không quen tên riêng (60 chữ, "Linh", "Minh"); vài chục chữ đọc chưa gọn thật, mỗi chữ một lần. Người học báo chữ nào thì sửa chữ đó (mục 4).
- Bản đầu (đọc cả đoạn một lần) có hơn 2.000 chữ có từ nghe sai và nhiều chỗ lặp từ, lặng dài; file của các lượt trước `51929182372` bỏ, đừng dùng.

### Đợt 30/12: nghe được ở mọi chỗ có tiếng Đức

- Chỗ mới có nút nghe: bài đọc (nghe cả bài, tô câu đang đọc, tự lật trang, máy phát ở đáy: `components/nghe/NgheCaBai.tsx`), đoạn văn của khoá học, bài viết mẫu, câu mẫu ở Viết lại câu, "Nghe câu đúng" sau khi trả lời bài tập (phím P). Các nút thêm từ 28/12 (mục tiêu, câu của Überblick, lưới chữ cái và bảng âm, từ của bài đọc) trước đó chưa có file nên đọc bằng giọng của máy; nay bộ gom (`lib/gomGiong.ts`) lấy đủ.
- Cắt câu dùng chung ở `lib/vanBanDoc.ts` (không cắt sau chữ viết tắt, số thứ tự). `cauDeNghe` là câu đúng hoàn chỉnh của một câu bài tập; "der Tisch → die ____" đọc cả cặp.
- Bảng phát âm chỉ thành ô bấm nghe khi cột cuối là ví dụ (`laBangAm`): cột "Meaning", "Stress" để nguyên bảng, tránh đọc tiếng Anh bằng giọng Đức.
- `doc_chu.py` đọc đúng thêm: ngày "04.06.1998", "18.30 bis 20 Uhr", "1.234,50 €", mã bưu chính, địa chỉ email, ghi chú trong ngoặc vuông, mũi tên ngữ điệu.
- Kho dữ liệu cần 49.527 chữ; máy nghe còn chép lệch 35 chữ (0,07%), đọc qua thì phần lớn là máy nghe viết khác ("Giulia" ra "Julia", "der Franc" ra "der Frank").
- **Đã lên web thật 30/12** (bản `3840e61`; `chep` lượt `52709622797`, người dùng đồng ý 13:34): máy chủ có **73.173 file**, thư mục audio 1,5 GB, ổ đĩa còn 21 GB. Chép lại từ đầu thì thêm ba mã `52676330982 52684723624 52703050682` vào sau bốn mã cũ, đúng thứ tự.

## 9. Còn lại

- Sau khi bật đã kiểm ở vai khách trên web thật (chỉ GET): nút nghe ở trang chủ đề phát file F4; bài nghe "Guten Tag!" ba người ba giọng (F4, F1, M4), câu sau tải trước nên nối nhau ngay; 100 trên 100 câu của một nhóm đọc theo có file; Trợ giúp và trang Nguồn có dòng giọng do máy tạo.
- Người học báo chữ đọc sai: thử cách viết (`thu_doc.py`), ghi vào `cach-doc.json`, `tao` với `lam_lai`, rồi `chep` (hỏi người dùng trước).
- Ngoài phạm vi: file giọng chậm (nút chậm đang phát file thường ở tốc độ 0,75, giữ cao độ); đọc lời của AI và thẻ tự viết bằng giọng này (cần máy chủ tạo tiếng ngay lúc đó).
- Đường ống cũ `audio.yml` (Piper) và 8.466 file Piper trên máy chủ vẫn để đó, không dùng khi giọng Lernbuch đang bật; bỏ thì hỏi người dùng.

## 10. Các câu đọc của trang không đăng nhập (`public/am-thanh`)

Trang giới thiệu có tám câu tiếng Đức bấm nghe được (sáu câu của sáu chặng ở `app/Support/Chang.php`, câu và từ mẫu của phần Kỹ năng). Trang này không dùng thư mục audio của máy chủ, nên tám file nằm thẳng trong kho: `public/am-thanh/<mã>.mp3`, giọng F4, tên tính từ chữ như mọi file của bộ giọng (`AmThanh::hash`). Không có file thì trang tự bỏ nút nghe; `ChangTest` báo câu thiếu file và file thừa.

Đổi một câu:

```bash
# Mô hình (khoảng 400 MB, một lần): thư mục đích là tham số đầu, đừng gọi kèm --help
python3 tools/giong/tai_mo_hinh.py ~/mo-hinh
# can.jsonl, mỗi dòng: {"giong": "st3-f4", "chu": "Einen Kaffee, bitte!", "ma": "<AmThanh::hash('st3-f4', chữ)>"}
python3 tools/giong/tao.py --vao can.jsonl --ra ra --mo-hinh ~/mo-hinh --tien-trinh 1 --luong 2
```

Xem cột `chep`, `lech` trong `ra/manifest-*.jsonl` (lời máy nghe chép được, 0 là nghe đúng), chép file MP3 vào `public/am-thanh`, xoá file của câu cũ. Câu "Ich nehme eine Zimtschnecke und einen Kaffee." còn có mốc bắt đầu của từng từ (mili giây) ở `$tuMon` trong `resources/views/trang-chu-l.blade.php`: đổi file đó thì đo lại mốc, không thì chữ hiện lệch với giọng đọc.
