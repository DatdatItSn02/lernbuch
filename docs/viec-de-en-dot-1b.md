# Đức–Anh đợt 1b: file nhập JSON `lernbuch-import` nhận nội dung chỉ có tiếng Anh

Viết 18/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-de-en.md` (dòng 1b). Nhánh `work/du-lieu-de-en`, làm tiếp trên đợt 7a. **Không đưa lên `main`** (người dùng 18/12: code xong hết các đợt rồi mới đưa lên).

**Vì sao:** nội dung gốc của web giờ là Đức–Anh, nhưng file nhập `lernbuch-import` (trang Quản trị → Nhập nội dung, sáu bước) vẫn bắt mọi mục phải có tiếng Việt. Sau đợt này, người dùng nhờ AI soạn thêm thẻ, bài ngữ pháp, bài tập, động từ **chỉ bằng tiếng Anh** và nhập được bằng đúng quy trình sáu bước cũ. File tiếng Việt cũ không đổi gì.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc" của bảng việc (đúng khoảng dòng). Không đọc lộ trình, không mở dữ liệu của người dùng: đợt này không dùng dữ liệu thật.
2. **Không có migration, không sửa `schema.sql`**: database đã đủ cột (`topics.name_en`, `grammar_chapters.name_en`, `grammar_lessons.base_lang`, `exercise_sets.base_lang`, `card_translations.lang`, `card_examples.translations` JSON, `verbs.meanings` JSON).
3. Bộ kiểm có **hai bản phải giống nhau**: PHP (`KiemTep`) và Python (`import/validate_import.py`), chạy chung ca thử `tests/chung/nhap-kiem-tra.json`. Sửa luật nào thì sửa cả hai, thêm ca vào file chung. Bản Python và Vitest chạy được tại chỗ; PHP chỉ kiểm bằng CI.
4. Bộ kiểm khuôn tự viết của PHP (`KhuonTep`, dòng 19) **chỉ hiểu** `type, const, enum, pattern, minLength, maxLength, minimum, maximum, minItems, maxItems, required, properties, additionalProperties, items, $ref, oneOf`. Không dùng `anyOf`, `minProperties`, `if` trong schema: luật "tiếng gốc phải có" viết bằng code (R7).
5. Hai lần đẩy. Bẫy cũ: Pint (`use` theo chữ cái, dòng trống trước `return` trong closure nhiều dòng), Larastan (không `is_int`, `is_array`, `=== null` thừa), `assertJsonPath` so kiểu chặt, file dùng chung chỉ thêm ở cuối, không chạy prettier lên file cũ.
6. Không sửa: `app/Support/NhapNoiDung/XoaNoiDung.php`, `DienGoi.php`, `app/Support/NhapLernbuch/**` (bộ nhập cũ), `app/Support/NhapModule/BoNhap*.php` (file `lernbuch-module`), `design/**`, `resources/css/**`.

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | ✅ `git fetch -q origin && git rebase origin/main`; sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 1b; file giữ ở mục 7) | `docs/phoi-hop.md` | | |
| 1 | ✅ A: schema và file mẫu tiếng Anh | `import/lernbuch-import.schema.json`, `import/vi-du-a1-essen-en.lernbuch.json` (mới) | schema (194 dòng), 60 dòng đầu của `import/vi-du-a1-essen.lernbuch.json` | |
| 2 | ✅ B: luật R7 ở hai bộ kiểm, ca thử chung | `app/Support/NhapNoiDung/KiemTep.php` (sau R6, dòng 131), `import/validate_import.py`, `tests/chung/nhap-kiem-tra.json`, `tests/Feature/NhapKiemTepTest.php` (dòng 8 đến 90), `import/test_validate_import.py` (137 đến 176) | `KiemTep.php` 113 đến 131 (R6 làm mẫu) | hai file test vừa kể |
| 3 | ✅ C: ánh xạ theo tiếng gốc. **Đẩy lần 1** | `app/Support/NhapNoiDung/AnhXa.php` (`the` 38, `khoi` 101, `bai` 124, `cau` 137, `dongTu` 163) | cả file (181 dòng) | `tests/Unit/AnhXaTiengGocTest.php` (mới) |
| 4 | ✅ D: chạy thử và ghi theo tiếng gốc | `ChayThu.php` (`chuDeVaThe` 121 đến 316, `nguPhap` 318, `baiTap` 375, `dongTu` 452), `GhiNhap.php` (162 đến 230, 320 đến 400, 510) | đúng các khoảng đó | `tests/Feature/NhapTiengAnhTest.php` (mới) |
| 5 | ✅ E: chỗ hiện khi chỉ có tiếng Anh | `resources/js/app/components/KhoiNguPhap.tsx` (`CacTieng` dòng 61), `ChuNguPhap::chonTieng` (`grep -rn "function chonTieng" app`) | hai hàm đó | test Vitest và một ca PHP |
| 6 | ✅ F: hướng dẫn cho AI, tài liệu. **Đẩy lần 2**, báo người dùng | `app/Support/NhapModule/HuongDanAi.php` (`choLernbuchImport` 67), `import/huong-dan-claude.md`, `docs/nhap-noi-dung.md`, tài liệu ở mục 7 | | `HuongDanAiTest.php` |

**Không làm đợt này:** file `lernbuch-module` (bài đọc, nghe, đề viết, nói, đề luyện, lộ trình); lệnh `app:dien-goi`; bộ nhập cũ `app:nhap-lernbuch`; dịch nội dung; đổi chữ trên trang quản trị; tiếng thứ ba; test trình duyệt mới (quy trình sáu bước không đổi giao diện, `tests/e2e/nhap.spec.ts` giữ nguyên).

## 1. Quyết định

1. Gốc file thêm `base_lang`: `"vi"` hoặc `"en"`, **không bắt buộc, vắng thì là `vi`**. `version` vẫn là 1: file cũ hợp lệ y như trước và cho kết quả y như trước.
2. **Luật R7: tiếng gốc phải có, tiếng kia tuỳ.** Với `B` = tiếng gốc của file, các trường sau phải có và không rỗng: `cards[].meanings.B`, `cards[].examples[].B`, `topics[].title_B`, `grammar[].title_B`, khối `example` của bài ngữ pháp `.B`, `verbs[].meanings_B`. Thiếu: lỗi mã `base_lang` ở đúng đường dẫn của trường thiếu (vd `cards/0/meanings/en`), câu báo "file tiếng gốc en: thiếu …". (Lộ trình ghi "ít nhất một trong hai tiếng"; chốt lại chặt hơn để bài ngữ pháp, bộ bài tập có đúng một tiếng gốc.)
3. Trường không bắt buộc lấy theo tiếng gốc, không có thì lấy tiếng kia: `note_vi` / `note_en` của thẻ, `explain_vi` / `explain_en` của câu bài tập.
4. Bài ngữ pháp và bộ bài tập tạo ra có `base_lang = B`. Khoá tìm mục đã có là `(lang, base_lang, slug)`: file `en` không đụng bài, bộ `vi` cùng slug và ngược lại (như đợt 1).
5. Thẻ, chủ đề, động từ dùng chung cho mọi tiếng. So sánh "sửa hay giữ" và khi ghi **chỉ đụng tiếng có trong file**: file `en` không xoá, không báo sửa nghĩa tiếng Việt đang có.
6. Cột `*_vi` bắt buộc của database nhận bản tiếng Anh khi file không có tiếng Việt (quyết định 4 của lộ trình): `topics.name_vi`, `grammar_chapters.name_vi`.

## 2. Schema và file mẫu (bước 1)

Sửa `import/lernbuch-import.schema.json` (giữ `additionalProperties: false` mọi chỗ):

- Gốc: thêm `base_lang` `{"type": "string", "enum": ["vi", "en"]}`, có `description`.
- `card.meanings`: `required` thành `[]`; `vi`, `en` giữ `minItems: 1` (mảng rỗng vẫn là lỗi schema, ca chung "nghĩa tiếng Việt rỗng" không đổi).
- `example`: `required` còn `["de", "origin"]`; thêm `en` (như `vi`, tối đa 250).
- `topic`: `required` còn `["key", "level"]`; thêm `title_en` (tối đa 120).
- `card`: thêm `note_en` (tối đa 300). `exercise`: thêm `explain_en` (tối đa 400).
- `grammar`: `required` bỏ `title_vi`; thêm `title_en` (tối đa 160). Khối `example` (dòng 120): `required` còn `["type", "de"]`, thêm `en`.
- `verb`: `required` bỏ `meanings_vi`; thêm `meanings_en` (như `meanings_vi`).

File mẫu `import/vi-du-a1-essen-en.lernbuch.json`, **tự viết**, nhỏ, chỉ tiếng Anh, `"base_lang": "en"`, `source.code` khác file mẫu cũ, `license` `allowed`, mọi `origin` là `written`: 1 chủ đề, 3 thẻ (một danh từ có giống và số nhiều, một động từ, một cụm từ; mỗi thẻ 1 ví dụ; một thẻ có `explain.en` và `note_en`), 1 bài ngữ pháp (khối `text`, `example`, `table`), 3 câu bài tập cùng một bộ (`choice`, `gap`, `translate`; một câu có `explain_en`), 1 động từ. Khoá khác hẳn file mẫu cũ (để hai file nhập chung một database test không đụng nhau).

## 3. Luật R7 và ca thử chung (bước 2)

- `KiemTep::kiem` và `validate()` của Python: `B = data.base_lang ?? 'vi'`, thêm R7 sau R6, cùng thứ tự duyệt (chủ đề, thẻ, ví dụ của thẻ, bài ngữ pháp, khối, động từ) để hai bản ra cùng danh sách. Chuỗi rỗng sau `trim` cũng tính là thiếu.
- Ca chung: thêm khoá không bắt buộc `"mau": "en"` (bắt đầu từ file mẫu tiếng Anh thay vì file cũ); sửa hai bộ chạy ca (`NhapKiemTepTest.php` dòng 64, `test_validate_import.py` dòng 156) để hiểu khoá này. Thêm ít nhất các ca: file mẫu `en` đạt không cảnh báo; `en` xoá `cards/0/meanings/en` → `base_lang`; `en` thẻ có `meanings.vi` mà không có `en` → `base_lang`; `en` ví dụ chỉ có `vi` → `base_lang` ở `cards/0/examples/0/en`; `en` thiếu `topics/0/title_en`; `en` thiếu `grammar/0/title_en`; `en` khối `example` thiếu `en`; `en` thiếu `verbs/0/meanings_en`; file cũ xoá `cards/0/examples/0/vi` → `base_lang` (trước là `schema`); file cũ xoá `topics/0/title_vi` → `base_lang`; `base_lang` = `"fr"` → `schema`; file cũ thêm `"base_lang": "vi"` → đạt; file cũ có thêm `en` ở mọi chỗ → đạt.
- Ca cũ nào đang chờ `schema` cho một trường tiếng Việt bị thiếu thì đổi thành `base_lang` (chạy bản Python để thấy: `cd import && python3 -m unittest test_validate_import.py`). Không đổi ca nào khác.

## 4. Ánh xạ (bước 3): `AnhXa`

Mỗi hàm nhận thêm tham số tiếng gốc `string $goc = 'vi'` (mặc định giữ nguyên lời gọi cũ).

- `the`: `dich` như cũ (tiếng nào có thì ghi). `vi_du[].translations` = các tiếng có trong ví dụ (`{vi}`, `{en}` hoặc cả hai). `note` = `note_<goc>` ?? tiếng kia ?? null. `search_text` như cũ.
- `khoi`: khối `example` → `'L' => ['vi' => …, 'en' => …]` chỉ gồm tiếng có.
- `bai`: `title` = `title_<goc>`; thêm `'base_lang' => $goc`.
- `cau`: `explanation` = `explain_<goc>` ?? tiếng kia; nhãn câu `translate`: `vi` giữ "Dịch sang tiếng Đức", `en` là "Translate into German"; thêm `'_goc' => $goc`.
- `dongTu`: `meanings` = các tiếng có (`meanings_vi`, `meanings_en`, mỗi tiếng nối bằng `'; '`).
- Thêm `tenChuDe(stdClass $t): array{name_vi: string, name_en: ?string}`: `name_vi` = `title_vi` ?? `title_en`; `name_en` = `title_en` ?? null.

Test đơn vị `AnhXaTiengGocTest`: từng hàm với `vi` (kết quả y như trước: so với mảng viết tay), với `en`, với mục có cả hai tiếng.

## 5. Chạy thử và ghi (bước 4)

`ChayThu` đọc `$goc = $this->data->base_lang ?? 'vi'` một lần, truyền cho `AnhXa`.

- **Chủ đề** (quanh dòng 210, 216, 241): dùng `AnhXa::tenChuDe`. So sánh thêm `name_en` **chỉ khi file có `title_en`** (file cũ không sinh "sửa" giả). `GhiNhap` ghi `name_en` khi tạo, và khi áp dụng sửa nếu mục có khoá đó (danh sách cột ở dòng 324, chỗ tạo dòng 189, 357).
- **Thẻ** (dòng 279 đến 305): `nghia.vi`, `nghia.en` chỉ đưa vào phép so khi file có tiếng đó (hiện `nghia.vi` luôn có; đổi thành theo `$x['con']['dich']`). Ví dụ so theo cặp `[câu, {các tiếng có trong file}]`; bản cũ lấy đúng các tiếng đó. Mục đích: file `en` nhập đè lên thẻ đã có nghĩa Việt → "giữ nguyên" nếu phần tiếng Anh giống, và không bao giờ hiện "nghĩa Việt: … → trống".
- **Áp dụng sửa ví dụ** (`GhiNhap` dòng 387, đang xoá hết rồi ghi lại): trước khi xoá, đọc `translations` cũ theo `sentence`; ví dụ mới có câu trùng thì **gộp** (bản trong file thắng, tiếng khác của bản cũ được giữ). Bản lưu để hoàn tác (`banTruoc`, dòng 320) không đổi.
- **Ngữ pháp** (dòng 327 đến 391): tìm bài đã có theo `base_lang = $goc` (dòng 339, 391). Chương: tìm theo tên như cũ (cột `name_vi`); chương **tạo mới** từ file `en` có `name_vi` = `name_en` = tên chương. Dòng bài có `base_lang` (từ `AnhXa::bai`).
- **Bài tập** (dòng 414 đến 440): bộ tìm theo `base_lang = $goc`; `dong` của bộ thêm `'base_lang' => $goc`.
- **Động từ** (dòng 473 đến 490): so `nghia.<tiếng>` cho từng tiếng có trong file (hiện chỉ `nghia.vi`). `GhiNhap` dòng 411 đã gộp nghĩa cũ với mới: giữ.
- `GhiNhap` lấy tiếng gốc **từ dữ liệu của mục**, không đọc lại file: `$d['base_lang'] ?? 'vi'` (bài, bộ: dòng 202, 207), `$d['_goc'] ?? 'vi'` (câu: dòng 173 khi tìm bài ngữ pháp của câu, 403 và 510 khi tìm bộ). Thiếu khoá nghĩa là lượt nhập cũ đang dở: coi là `vi`. Khoá bắt đầu bằng `_` không phải cột: xem cách `_bo`, `_chuong` đang được bỏ trước khi ghi và làm y vậy.

Test `NhapTiengAnhTest` (đi hết sáu bước bằng các hàm sẵn có trong `tests/Pest.php` dòng 223 đến 245; thêm tham số chọn file mẫu vào `fileMauNhap` nếu cần):

1. File mẫu `en`: chạy thử mọi mục "tạo mới"; nhập và xuất bản → `card_translations` chỉ có dòng `en` (kèm `note` của thẻ có `explain.en`); `card_examples.translations` là `{"en": …}`; `topics.name_vi` = `name_en` = tên tiếng Anh; `grammar_lessons.base_lang = en`, `title` tiếng Anh, khối `ex` có `L.en`; `grammar_chapters.name_en` có; `exercise_sets.base_lang = en`; câu `translate` có nhãn tiếng Anh; `verbs.meanings` là `{"en": …}`.
2. Nhập lại đúng file đó: mọi mục "giữ nguyên".
3. Nhập file mẫu cũ (tiếng Việt) rồi một file `en` tự dựng trong test có **cùng khoá thẻ, cùng câu ví dụ, cùng động từ**: chạy thử không có dòng nào đổi nghĩa Việt thành trống; sau xuất bản, thẻ có cả `vi` và `en`, ví dụ có `{"vi", "en"}`, động từ có cả hai; hoàn tác trả về như trước.
4. Bài ngữ pháp `en` cùng slug với bài `vi` đã có: tạo bài thứ hai, bài `vi` không đổi; bộ bài tập cũng vậy; câu của file `en` vào bộ `en`.
5. File cũ (không có `base_lang`): kết quả chạy thử và ghi **y như trước** (các test `NhapChayThuTest`, `NhapGhiTest`, `NhapHoanTacTest`, `NhapGiaiThichTest` phải xanh mà không sửa; test nào buộc phải sửa thì ghi lý do vào cuối file này).
6. API sau khi nhập file `en`: thẻ hiện nghĩa tiếng Anh với người học giao diện `vi` (`NoiDungTiengAnhTest` có ca mẫu); bài ngữ pháp và bộ hiện ở thư viện.

## 6. Chỗ hiện và hướng dẫn cho AI (bước 5, 6)

- **Hiện khi chỉ có tiếng Anh** (quyết định 1 của lộ trình: chưa có bản tiếng Việt thì hiện bản tiếng Anh, không báo gì): xem `CacTieng` (`KhoiNguPhap.tsx` dòng 61; dùng cho bản dịch câu ví dụ trong bài ngữ pháp và nghĩa của động từ ở `DongTu.tsx` dòng 253) và `ChuNguPhap::chonTieng` (trang công khai, `_khoi.blade.php` dòng 21). Nếu không tiếng nào người học chọn có trong dữ liệu thì hiện `en`, không có `en` thì tiếng đầu tiên có. Đã đúng sẵn thì chỉ thêm test, không sửa. Test: đối tượng `{en}` với người học chọn `['vi']` → hiện chữ tiếng Anh, `lang="en"`; đối tượng `{vi, en}` → như cũ.
- **`HuongDanAi::choLernbuchImport`**: thêm một đoạn ngắn "Tiếng gốc của file" (`base_lang`, luật R7, file tiếng Anh thì bỏ mọi trường `_vi`) và nhắc tên file mẫu tiếng Anh; phần bảng trường sinh từ schema nên tự cập nhật. `HuongDanAiTest`: hướng dẫn có `base_lang`, `title_en`, `meanings_en`.
- **`import/huong-dan-claude.md`**: thêm mục "Soạn bằng tiếng Anh" (4 đến 6 dòng) và sửa quy tắc 3 thành "nghĩa theo tiếng gốc của file". Câu mở đầu "cho người Việt" đổi thành trung tính.

## 7. Tài liệu (bước 6)

- `docs/nhap-noi-dung.md`: dưới đoạn đầu, một đoạn "File tiếng Anh" (đặt `base_lang`, luật, file mẫu, nhập đè không xoá tiếng Việt, bài và bộ tách theo tiếng gốc).
- `docs/huong-dan-lam-viec.md`: đoạn "Có thêm từ Đức–Anh đợt 1b" sau đoạn đợt 7a.
- `docs/lo-trinh-de-en.md` dòng 1b; `CLAUDE.md`; `docs/viec-cua-nguoi-dung.md`: việc 63 (sau khi lên web: tải "Hướng dẫn cho AI" mới ở trang Thẻ, nhờ AI soạn một file nhỏ tiếng Anh, đi thử sáu bước).
- `docs/phoi-hop.md`: dòng của mình giữ thêm `app/Support/NhapNoiDung/{KiemTep,AnhXa,ChayThu,GhiNhap}.php`, `import/**`, `tests/chung/nhap-kiem-tra.json`, `app/Support/NhapModule/HuongDanAi.php`.
- Đánh dấu ✅ các bước; ghi chỗ làm khác vào cuối file này.

## 8. Báo người dùng (ngắn, tiếng Việt)

Đợt 1b xong trên nhánh, CI xanh, chưa lên `main`. Kể: file nhập giờ nhận nội dung chỉ có tiếng Anh, cách bật (`"base_lang": "en"`), file cũ không đổi; nhập đè không xoá tiếng Việt; chỗ làm khác file này. Nhắc: sáu loại nội dung nhập bằng file `lernbuch-module` (bài đọc, nghe, đề…) chưa đổi; việc còn chặn vẫn là nghe thử và chọn giọng (`docs/viec-nghe-thu-giong.md`).

## Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Mục 2: `meanings.en` giữ như cũ (không thêm `minItems`), để file cũ có `"en": []` vẫn hợp lệ; mảng rỗng của tiếng gốc bị R7 bắt.
- Mục 3: R7 coi mảng rỗng và chuỗi chỉ có khoảng trắng là thiếu. Ca chung tăng từ 28 lên 43 (thêm 15 ca); không ca cũ nào đổi kết quả (ca cũ "nghĩa tiếng Việt rỗng" vẫn là lỗi `schema` vì `minItems: 1`).
- Mục 4, 5: thêm luật không có trong file việc: file tiếng Anh không có ghi chú (`note_en`, `note_vi`) thì **giữ ghi chú đang có** của thẻ (không so, không ghi đè; cờ `_giu_note` đặt ở `ChayThu`, không đặt ở `AnhXa` vì `NhapChayThuTest` chèn thẳng dòng của `AnhXa::the` vào bảng). Lý do: cột `cards.note` chỉ có một tiếng, file tiếng Anh nhập đè sẽ xoá ghi chú tiếng Việt.
- Mục 5: tên chủ đề cũng theo luật "chỉ đụng tiếng có trong file": file không có `title_vi` thì không so và không ghi `name_vi` khi áp dụng sửa (cờ `_co_vi`).
- Mục 5: bản dịch ví dụ ở chạy thử giữ dạng cũ (chuỗi tiếng Việt) khi file chỉ có tiếng Việt, để trang xem thay đổi của file cũ không đổi.
- Mục 5: gộp bản dịch ví dụ khi áp dụng sửa cũng áp dụng cho file tiếng Việt: thẻ có ví dụ hai tiếng, nhập lại bằng file tiếng Việt thì bản tiếng Anh của câu trùng được giữ (trước đây mất).
- Mục 6: `CacTieng` và `ChuNguPhap::chonTieng` đã hiện đúng tiếng Anh khi không có tiếng người học chọn: chỉ thêm test, không sửa code.
