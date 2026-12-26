# Đức–Anh đợt 1: nền tiếng Anh và từ vựng

Viết 17/12/2026 cho Opus; người dùng đã duyệt lộ trình `docs/lo-trinh-de-en.md` cùng ngày. Nhánh `work/du-lieu-de-en`. **Không đưa lên `main` khi người dùng chưa đồng ý.**

## 0. Cách làm cho ít tốn token

1. Chỉ đọc: file này, mục 1 và 2 của `docs/huong-dan-lam-viec.md`, bảng "Ai đang giữ gì" và mục "Yêu cầu" của `docs/phoi-hop.md` trên `origin/main`. **Không đọc lại lộ trình** (quyết định cần cho đợt này đã chép ở đây). **Không mở thư mục dữ liệu của người dùng**: hình dạng dữ liệu ghi ở mục C2.
2. Mỗi bước chỉ mở file ghi ở cột "Sửa" và "Đọc làm mẫu" của bảng việc, và chỉ đoạn quanh số dòng đã ghi (số dòng theo `main` ngày 17/12, lệch thì `grep`). `BoNhapLernbuch.php` dài 1.047 dòng: chỉ đọc các hàm được nêu tên.
3. Đẩy ba lần: sau bước 3, sau bước 5, sau bước 7. Trong lúc CI chạy thì làm bước kế. Đọc CI bằng `python3 tools/ci/xem_ci.py --cho`.
4. Đợt này **không có migration**: dữ liệu mới của thẻ nằm trong `cards.extra` (JSON, đã có).
5. Thiếu chi tiết thì chọn cách giống code đang có và ghi một dòng vào mục 8. Không hỏi người dùng, trừ việc đưa lên `main`.

### Bảng việc

| # | Việc | Sửa | Đọc làm mẫu | Test |
| --- | --- | --- | --- | --- |
| 0 | Sửa dòng của mình trong `docs/phoi-hop.md` (file đang giữ thật). Xem phiên Giao diện L đã nhả 8 file ở mục "Yêu cầu" chưa: chưa thì bước 6 để lại | `docs/phoi-hop.md` | | |
| 1 | A1: bài ngữ pháp, bộ bài tập `base_lang = en` hiện ở thư viện | `app/Support/LuyenTap/BaiTap.php` (dòng 28, 76), `NguPhap.php` (dòng 49, và đoạn gắn cờ `vi` quanh dòng 211), `NguPhapResource`, `BoBaiTapResource` | | `tests/Feature/NoiDungTiengAnhTest.php` (mới) |
| 2 | A2 máy chủ: nghĩa chính theo tiếng giao diện; form thẻ nhận thẻ chỉ có nghĩa Anh | `app/Support/NoiDung.php` (hàm mới cạnh `tenTheoNgonNgu`, dòng 154), `Hoc/PhienHoc.php` (dòng 577), `Api/V1/AiController.php` (dòng 210), `Thes/TheResource.php` (dòng 101), `Thes/Pages/EditThe.php` | | `tests/Feature/PhienHocNghiaAnhTest.php` (mới); thêm ca vào `TheGiaiThichTest.php` |
| 3 | C: lệnh `app:nhap-lernweb tu-vung`, nguồn mặc định, mẫu test, workflow, tài liệu. **Đẩy lần 1** | `app/Console/Commands/NhapLernweb.php`, `app/Support/NhapLernweb/{NhapLernweb,GoiTuVung,NguonMacDinh}.php`, `tests/fixtures/lernweb/**`, `.github/workflows/nhap-lernweb.yml`, `docs/nhap-noi-dung.md` (tất cả mới, trừ file tài liệu) | `app/Console/Commands/NhapLernbuch.php` (119 dòng); trong `BoNhapLernbuch.php` chỉ `chay`, `ghiChuDe`, `upsertChuDe`, `ghiLoThe`; `.github/workflows/xoa-noi-dung.yml` (63 dòng); cách ghi nhật ký từ lệnh: `XoaNoiDung.php` quanh dòng 199 | `tests/Feature/NhapLernwebTuVungTest.php` (mới; khung chép từ `NhapLernbuchTest.php`) |
| 4 | B1, B3: `tomTat` trả `ipa`; quản trị sửa IPA và cụm từ | `NoiDung.php` (`tomTat`, dòng 198), `TheResource.php`, `EditThe.php` | | thêm ca vào `TheMoRongTest.php` |
| 5 | D: trang ghi nguồn `/{tieng}/quellen`. **Đẩy lần 2** | `CongKhaiController.php` (hàm mới cạnh `gia`, dòng 69), route cạnh route `cong-khai.gia`, view mới cạnh view bảng giá, `lang/{vi,en}/nguon.php` (mới), `phap-ly/{vi,en}/dieu-khoan.blade.php` (một câu) | hàm `gia` và view của nó, `lang/en/gia.php` | `tests/Feature/TrangNguonTest.php` (mới; khung chép từ `BangGiaCongKhaiTest.php`) |
| 6 | A2 app và B2: ba màn dùng `nghiaChinh`; IPA, cụm từ, mẫu giới từ trên thẻ (cần 8 file đã được nhả) | `screens/ChuDe.tsx` (dòng 369), `SoTay.tsx` (177), `luyenTap/VietCau.tsx` (99), `TheTu.tsx` (dòng 123 là từ, 336 là nghĩa), `Hoc.tsx`, `hoc/CardL.tsx` (dòng 46), `hoc/PhienLuyen.tsx` (`DapAnThe`, dòng 201), `i18n/vi.ts`, `en.ts`, `lib/noiDung.ts` (kiểu) | `lib/luyen.ts` hàm `nghiaChinh` (dòng 95) | vitest của từng màn; một test trình duyệt (mục 5) |
| 7 | Kiểm chung và tài liệu (mục 5). **Đẩy lần 3**, báo người dùng (mục 7) | | | |

**Không làm đợt này:** bảng khoá học, bài tập, ngữ pháp, đọc, viết, nói, nghe (đợt 2 trở đi); file `lernbuch-import` nhận tiếng Anh (đợt 1b); dịch sang tiếng Việt; đổi giao diện mặc định (đã là tiếng Anh từ G3 tuần 2).

## 1. Phần A. Nội dung gốc tiếng Anh hiện đúng

Hiện code coi tiếng Việt là tiếng gốc của nội dung (`BaiTap::BASE_LANG = 'vi'`). Dữ liệu mới có `base_lang = 'en'` và thẻ chỉ có nghĩa tiếng Anh. Luật chung: chỗ nào chưa có bản tiếng Việt thì giao diện tiếng Việt hiện bản tiếng Anh, không báo gì thêm. Trang quản trị vẫn tiếng Việt.

### A1. Bài ngữ pháp và bộ bài tập có `base_lang = en`

- Thư viện lấy cả `vi` và `en` (hằng mới `BaiTap::TIENG_GOC = ['vi', 'en']`). Giữ `BASE_LANG = 'vi'` với nghĩa "tiếng được dịch máy sang tiếng Anh"; `DichMay/NguonDich.php` không đổi.
- Bài và bộ `base_lang = en`: không gắn cờ "còn tiếng Việt", không tra bản dịch máy, hiện nguyên văn ở mọi tiếng giao diện. API của bài ngữ pháp và bộ bài trả thêm `base_lang`.
- `needs_base_lang` giữ nghĩa cũ (so với tiếng giao diện).
- Quản trị Ngữ pháp, Bộ bài tập: ô chọn "Tiếng giải thích" (`vi`, `en`; tạo mới mặc định `en`) và một cột trong bảng.
- Test: bài và bộ `en` hiện ở thư viện với giao diện `en` và `vi`; không có cờ tiếng Việt, không gọi bản dịch; bài `vi` cũ vẫn như trước (có cờ khi giao diện `en` và chưa có bản dịch); hai bài cùng slug khác `base_lang` không lẫn nhau.

### A2. Thẻ chỉ có nghĩa tiếng Anh

Luật chọn nghĩa chính đã có ở app (`nghiaChinh`: tiếng giao diện, rồi `vi`, `en`, `zh`; chỉ tiếng đang bật; tắt hết thì nghĩa đầu tiên có) và ở trang công khai (`CongKhai::THU_TU_NGHIA`). Còn các chỗ viết cứng `vi`:

| Chỗ | Sửa |
| --- | --- |
| `PhienHoc.php` dòng 577 (chọn đáp án nhiễu, so `['vi']`) | Hàm mới `NoiDung::nghiaChinh(array $nghia, ?string $tieng = null): string` (tiếng giao diện → `en` → `vi` → nghĩa đầu tiên có); so theo hàm này |
| `AiController.php` dòng 210 (`$nghia['vi'] ?? '?'`) | `NoiDung::nghiaChinh` |
| `ChuDe.tsx` 369, `SoTay.tsx` 177, `VietCau.tsx` 99 | `nghiaChinh(the, langs)` |
| `TheTu.tsx` 336: thẻ không có nghĩa ở tiếng nào đang bật | Hiện nghĩa chính, không để trống |
| `TheResource.php` 101: ô `nghia_vi` bắt buộc | Bắt buộc ít nhất một trong `nghia_vi`, `nghia_en` (lỗi báo ở `nghia_en`); `EditThe` không tạo dòng `vi` rỗng |
| `ChuDeResource`: `name_vi` bắt buộc | Giữ (cột NOT NULL); thêm dòng chữ nhỏ "Chưa có tên Việt thì ghi tên Anh" |

- Sau khi sửa chạy `grep -rn "meanings\.vi\|\['vi'\]" app resources/js/app`: mỗi chỗ còn lại phải là dữ liệu tiếng Việt thật (bộ nhập cũ, khoá `vi` trong câu trả lời của AI, quản trị); ghi số chỗ còn lại vào mục 8, không liệt kê.
- Test PHP: phiên Quiz của chủ đề chỉ có nghĩa `en` có đủ 4 đáp án khác nhau ở giao diện `vi` và `en`; chủ đề lẫn thẻ `vi` và `en`; form thẻ thiếu cả hai nghĩa thì lỗi, chỉ có `en` thì lưu được. Vitest: thẻ chỉ có `en` hiện nghĩa `en` khi giao diện `vi` ở ba màn và ở Thẻ từ.

## 2. Phần B. Thẻ có IPA, cụm từ, mẫu giới từ

### B1. Dữ liệu trong `cards.extra`

| Khoá | Kiểu | Ví dụ |
| --- | --- | --- |
| `ipa` | chuỗi ≤ 120, không có dấu `/` hay `[]` | `tɪʃ` |
| `collocations` | danh sách ≤ 6 chuỗi ≤ 120 | `["am Tisch sitzen"]` |
| `patterns` | danh sách ≤ 6 mục `{pattern, question?, meaning?, example?}` | `{"pattern": "sprechen mit + Dat. über + Akk.", "question": "Mit wem? / Worüber?", "meaning": "to talk with ... about", "example": "Ich muss heute mit meinem Chef über den Urlaub sprechen."}` |
| `article_variants` | danh sách | `["der", "die"]` |
| `ipa_source` | mã nguồn phát âm | `dewiktionary` |

Khoá `register` đã có giữ nguyên. API chi tiết thẻ đã trả cả `extra`. `NoiDung::tomTat` trả thêm `ipa` khi có (phiên học, gói offline).

### B2. App (bước 6)

- `TheTu.tsx`: dưới từ, dòng IPA dạng `/tɪʃ/` (`lang="de-fonipa"`, `aria-label` "Phiên âm: …"); khối "Cụm từ thường gặp" (danh sách `lang="de"`); khối "Đi với giới từ" (mỗi mẫu: mẫu in đậm, câu hỏi, nghĩa, câu ví dụ có nút nghe). Dưới khối IPA, khi `extra.ipa_source` là `dewiktionary`: dòng nhỏ "Phiên âm: Wiktionary, CC BY-SA 4.0" có link tới trang ghi nguồn (phần D).
- Mặt sau Flashcard (`Hoc.tsx`, `hoc/CardL.tsx`) và `DapAnThe` trong `PhienLuyen.tsx`: IPA nhỏ cạnh từ khi có.
- Chỉ thêm, không đổi bố cục đã làm ở giao diện L; dùng lớp và token sẵn có; chạy được ở cả hai giao diện.
- Chữ mới thêm cuối nhóm chứa chữ của màn Thẻ từ ở `vi.ts`, `en.ts`: `phienAm`, `cumTu`, `mauGioiTu`, `nguonPhienAm`.
- Vitest: Thẻ từ có và không có từng khối; IPA ở mặt sau Flashcard; thẻ không có `extra` không đổi gì.

### B3. Quản trị (bước 4)

`TheResource`: mục "Phát âm và cụm từ" (ô IPA; `TagsInput` cụm từ tối đa 6). Mẫu giới từ chỉ hiện để đọc. `EditThe` đọc và ghi vào `extra`, giữ nguyên các khoá khác.

## 3. Phần C. Lệnh `app:nhap-lernweb tu-vung`

### C1. Chữ ký và nguồn mặc định

```
php artisan app:nhap-lernweb {goi} {nguon} {--ghi} {--ban-nhap} {--nguon-ma=} {--json=}
```

- `goi`: đợt này chỉ có `tu-vung`; gói lạ thì in các gói đang có, mã thoát 2. Khung để đợt sau thêm gói: `NhapLernweb` (chọn gói, báo cáo chung, tạo nguồn), mỗi gói một lớp (`GoiTuVung`).
- `nguon`: thư mục gói Lộ trình (có `raw_v7/`) hoặc chính `raw_v7/`.
- Không `--ghi`: chỉ đọc, kiểm, in báo cáo, không tạo cả nguồn.
- **Mặc định xuất bản luôn** (người dùng quyết định 17/12: nội dung nhập xong phải hiện trên web). `--ban-nhap`: ghi nháp.
- **Nguồn mặc định**, tạo khi `--ghi` và chưa có dòng cùng `code` (dòng đã có, kể cả đã bị người dùng sửa, thì không ghi đè; dòng đã xoá mềm thì khôi phục). Khai trong `NguonMacDinh::DS`:

| `code` | `name` | `license` | `commercial_use` | `attribution`, `url` |
| --- | --- | --- | --- | --- |
| `lernweb-kurs` | `Lernweb Deutsch A1–C2` | `tự soạn` | `allowed` | trống |
| `wiktionary-de` | `German Wiktionary (Kaikki, Wiktextract), ipa-dict` | `CC BY-SA 4.0` | `allowed` | `Pronunciations (IPA) and word data: German Wiktionary contributors, CC BY-SA 4.0, via Kaikki.org (Wiktextract). Additional pronunciations: ipa-dict (MIT).`; `https://de.wiktionary.org/` |

  Ô `notes` của cả hai: `Tạo tự động bởi app:nhap-lernweb; người dùng quyết định xuất bản 17/12/2026.` Các mã `lernweb-lesen`, `lernweb-schreiben`, `lernweb-sprechen` thêm vào `DS` ở đợt của gói đó.
- Gói `tu-vung` dùng `lernweb-kurs`, đồng thời bảo đảm có dòng `wiktionary-de`. `--nguon-ma=<mã>` dùng một dòng khác đã có (mã lạ: mã thoát 2).
- Nguồn đang dùng có `commercial_use` ngoài `BaiDoc::QUYEN_DUOC` (người dùng đã đổi): vẫn nhập nhưng ghi nháp và in một dòng cảnh báo.
- Mã thoát như lệnh cũ: 0 đạt; 1 có lỗi dữ liệu (không ghi gì); 2 không đọc được nguồn hoặc tham số sai; 3 database từ chối giữa lúc ghi.

### C2. Dữ liệu đọc

`raw_v7/vocabulary_forms.json`: 19 MB, một mảng 8.495 bản ghi, in thụt một dấu cách (mỗi bản ghi bắt đầu bằng dòng ` {`, kết thúc bằng dòng ` }` hoặc ` },`). **Đọc từng dòng, gom từng bản ghi rồi `json_decode` bản ghi đó; không `json_decode` cả file** (máy chủ có 256 MB). `raw_v7/chapters/K01.json` … `K72.json` (95 đến 260 KB mỗi file): chỉ lấy `meta` (`id`, `title_de`, `title_en`, `level` dạng `A1.1`) và `sections[].title`.

Một bản ghi có khoảng 60 khoá; chỉ dùng các khoá sau, bỏ qua mọi khoá khác (`*_original`, `*_history_*`, `*_status`, `master_v3_link`…):

```json
{"form_id": "vocab.00188.1", "occurrence_id": "vocab.00188", "level": "A1", "chapter_or_level": "K03",
 "lesson_or_theme": "K03A", "display_de": "der Tisch, -e", "lemma": "Tisch", "article": "der", "plural_display": "-e",
 "ipa": "tɪʃ", "pos": "noun_or_nominalized", "english": "table",
 "example_de": "Wir haben einen Tisch für zwei Personen reserviert.", "example_en": "We have reserved a table for two.",
 "combination_display_de": ["am Tisch sitzen"], "register": null, "article_variants": null, "ipa_status": "dewiktionary",
 "preposition_patterns": [{"id": "G-0007", "pattern_de": "…", "question_de": "…", "meaning_en": "…", "example_de": "…"}]}
```

- 7.700 bản ghi thuộc bài (`form_id` bắt đầu `vocab.`, `lesson_or_theme` dạng `K03A`, `chapter_or_level` dạng `K03`; 72 chương, 216 bài). 795 bản ghi là gói từ thêm (`form_id` bắt đầu `vocab_extra.`, `chapter_or_level` là cấp `A1`…`C2`, `lesson_or_theme` là tên chủ đề như "Haus und Stadt"; 48 chủ đề, có tên bắt đầu bằng chữ K nên **phân biệt bằng tiền tố `form_id`**).
- `article`: `der`, `die`, `das`, `der/die` (18 mục, kèm `article_variants`) hoặc null. `plural_display`: `-e`, `¨-e`, `-`, `(Pl.)`… hoặc null.
- `example_en` chỉ có ở 548 mục; `preposition_patterns` ở 126 mục; `combination_display_de` tối đa 4; `ipa` luôn có.
- 29 chữ `display_de` lặp ở chương khác nhau: giữ thành thẻ riêng, không gộp. Dài nhất: `display_de` 77, `english` 84, `example_de` 170 ký tự.
- Tiêu đề phần của bài trong file chương: `K01A · Guten Tag! — Greeting and introducing yourself`. Các phần khác (`Überblick · Overview`, `Aussprache · Pronunciation`…) không dùng ở đợt này.

### C3. Cây chủ đề (tạo hoặc cập nhật theo `code`)

| Tầng | `code` | `slug` | Tên (`name_en`, và chép sang `name_vi` vì cột bắt buộc) |
| --- | --- | --- | --- |
| 1: cấp | `lw-a1` … `lw-c2` | `lw-a1` | `A1` … `C2` |
| 2: chương | `lw-k01` | `lw-k01-hallo` (từ `title_de`) | `Hallo! · Hello!` |
| 3: bài | `lw-k01a` | `lw-k01a-guten-tag` | phần sau `K01A · ` của tiêu đề phần bắt đầu bằng đúng mã bài |
| 2: gói từ thêm của cấp | `lw-x-a1` | `lw-x-a1` | `Extra vocabulary A1` |
| 3: chủ đề từ thêm | `lw-x-a1-01` (đánh số theo thứ tự gặp trong file) | `lw-x-a1-haus-und-stadt` | `Haus und Stadt` |

`collection` của mọi chủ đề nhỏ là `vocab` (đã chốt: cụm và câu chào cũng vào `vocab`). `sort` theo số chương, chữ bài. `status` theo cờ như thẻ. `access_tier` mặc định như form (2). Chương có trong từ vựng mà thiếu file chương hoặc thiếu phần của bài: lỗi, không ghi.

### C4. Thẻ (so khớp theo `card_key`, thẻ hệ thống)

| Cột | Giá trị |
| --- | --- |
| `card_key` | `lw-v-00188-1` (từ `vocab.00188.1`), `lw-x-00012-1` (từ `vocab_extra.00012.1`) |
| `collection` | `vocab` |
| `front` | có `article`: `{article} {lemma}` (`der Tisch`, `der/die Jugendliche`, `die USA`); không có: `display_de` |
| `article` | như dữ liệu; `der/die` giữ nguyên chuỗi |
| `gender` | `der` → `m`, `die` → `f`, `das` → `n`; `plural_display = (Pl.)` → `p`; `der/die` → null |
| `forms` | `plural_display` nguyên văn (`-e`, `¨-e`); `(Pl.)` thì null |
| `pos` | bảng dưới |
| `level`, `level_min`, `level_max` | `A1` → 1 … `C2` → 6 |
| `lektion` | `K03A`; gói từ thêm: null |
| `source_topic` | `chapter_or_level` |
| `topic_id` | chủ đề nhỏ ở C3 |
| `extra` | `ipa`; `collocations` (= `combination_display_de`); `patterns` (đổi khoá `pattern_de` → `pattern`, `question_de` → `question`, `meaning_en` → `meaning`, `example_de` → `example`); `register`; `article_variants`; `ipa_source` (= `ipa_status`); bỏ khoá rỗng |
| `search_text` | `NoiDung::chuTim` |
| `status` | `published` kèm `published_at`; `draft` khi `--ban-nhap` hoặc nguồn không được phép |
| `source_id` | nguồn ở C1 |

- `card_translations`: một dòng `lang = en`, `meaning = english`, `is_verified = 0`. Không tạo dòng `vi`.
- `card_examples`: một dòng `sort = 0`, `sentence = example_de`, `translations = {"en": example_en}` hoặc null.
- `word_forms`: một dòng `kind = lemma` (lemma viết thường). Không dựng dạng số nhiều từ ký hiệu `-e`.
- `pos` (dùng đúng các giá trị `AnhXa::the` đang ghi; loại lạ thành `other` và đếm vào cảnh báo):

| Dữ liệu | Lernbuch |
| --- | --- |
| `noun_or_nominalized`, `noun`, `proper_noun`, `language_name`, `nominalized_adjective`, `abbreviation` | `noun` |
| `verb` | `verb` |
| `adjective_or_adverb`, `adjective` | `adj` |
| `adverb`, `interrogative_adverb`, `adverb_or_conjunction` | `adv` |
| `expression`, `verb_phrase`, `greeting`, `farewell`, `formula`, `discourse_marker` | `phrase` |
| còn lại (`preposition`, `conjunction`, `numeral`, `pronoun`, `particle`…) | `other`, không tính là loại lạ |

- Lỗi (không ghi gì, báo `form_id`): thiếu `form_id`, `display_de`, `english`, `level`; `front` hoặc `english` quá 500; `example_de` quá 600; hai bản ghi cùng `form_id`.
- Chạy lại: thẻ không đổi thì đếm "giữ nguyên"; có đổi thì cập nhật (tăng `version`); thẻ `lw-*` trong database mà không còn trong file thì chỉ đếm và báo. Thẻ đã xuất bản không bị kéo về nháp khi chạy lại với `--ban-nhap`; thẻ nháp thành xuất bản khi chạy lại không có `--ban-nhap`.
- Ghi theo lô 500, transaction từng lô; cuối cùng đếm lại `topics.card_count`; một dòng nhật ký `noi_dung.nhap_lernweb` (gói, số tạo, sửa, giữ nguyên).
- Báo cáo: số bản ghi đọc được; thẻ theo cấp; chủ đề theo tầng (tạo, sửa); thẻ tạo, sửa, giữ nguyên, không còn trong file; nguồn (tạo mới hay đã có, quyền dùng); cảnh báo; lỗi.

### C5. Mẫu để test

Tự soạn `tests/fixtures/lernweb/raw_v7/vocabulary_forms.json` (cùng cách in thụt một dấu cách) và `chapters/K01.json`, `K03.json` (chỉ `meta` và `sections[].title`): khoảng 14 bản ghi **tự viết, không chép dữ liệu thật**, đủ các ca: ba giống, `(Pl.)`, `der/die`, động từ có `preposition_patterns`, cụm (`expression`), có và không có `example_en`, gói từ thêm (hai chủ đề, một tên bắt đầu bằng K), loại từ lạ, hai chương. Thêm vài khoá thừa (`ipa_history_v12`, `master_v3_link`) để chắc lệnh bỏ qua.

Test: chạy thử không ghi dòng nào (kể cả nguồn); `--ghi` tạo hai nguồn mặc định, cây ba tầng, thẻ đã xuất bản, nghĩa `en`, câu ví dụ, `extra`, `word_forms`, `card_count`; `--ban-nhap` thì nháp; nguồn `lernweb-kurs` có sẵn với `commercial_use = unknown` thì không bị ghi đè, thẻ là nháp và có cảnh báo; chạy lần hai: 0 tạo, tất cả giữ nguyên, nguồn không nhân đôi; đổi một nghĩa trong file thì đúng một thẻ sửa; một bản ghi hỏng: mã 1, không ghi gì; `--nguon-ma` lạ, thư mục sai, gói lạ: mã 2; bản ghi cuối không có dấu phẩy và file có BOM vẫn đọc được; thẻ nhập xong mở được phiên Quiz (nối với test A2).

### C6. Workflow và tài liệu

- `.github/workflows/nhap-lernweb.yml` (chép khung `xoa-noi-dung.yml`): ô `goi`, `che_do` (`chay-thu`, `ghi`), `ban_nhap` (không, có). Chạy `php ~/lernbuch/current/artisan app:nhap-lernweb <goi> ~/lernbuch/shared/lernweb/lo-trinh -n` trên máy chủ. Thư mục chưa có thì in cách tải lên và dừng với mã lỗi. Ghi log lên `ci-results` bằng `report.sh`.
- `docs/nhap-noi-dung.md`, mục mới "Nhập dữ liệu Lernweb (Đức–Anh)": tải lên một lần từ PowerShell:

```powershell
scp -i "$env:USERPROFILE\.ssh\lernbuch_deploy" -r "<…>\DU LIEU WEB\lo trinh hoc\raw_v7" lernbuch@ssh-lernbuch.alwaysdata.net:lernbuch/shared/lernweb/lo-trinh/raw_v7
```

  rồi workflow `nhap-lernweb` chế độ `chay-thu`, đọc báo cáo, chạy `ghi`; sau đó workflow `audio` (`tao-het`). Ghi thêm: nguồn mặc định là gì, đổi quyền dùng ở trang Nguồn thì lần nhập sau ghi nháp; chạy trên máy mình bằng `php artisan app:nhap-lernweb tu-vung "F:\…\lo trinh hoc" --ghi`; thử trên bản sao bằng `dien-tap` (`-f lenh="app:nhap-lernweb tu-vung … --ghi"`) khi dữ liệu đã ở máy chủ.

## 4. Phần D. Trang ghi nguồn

IPA lấy từ Wiktionary (CC BY-SA 4.0): phải ghi công ở chỗ người học thấy.

**Sửa 26/12/2026** (người dùng: "bỏ phần nguồn ở cuối"): Thẻ từ không còn dòng "Phiên âm: Wiktionary, CC BY-SA 4.0"; ghi công ở trang dưới đây, link ở Cài đặt, Trợ giúp và ở Điều khoản.

- Trang công khai `/{tieng}/quellen` (route `cong-khai.nguon`): liệt kê mọi dòng `content_sources` chưa xoá có ô `attribution` khác trống. Mỗi dòng: tên, giấy phép, lời ghi công, link. Không có dòng nào thì trang vẫn 200 với một câu. Hai tiếng. Luôn 200 như bảng giá, không theo công tắc trang công khai.
- Link tới trang: một câu trong `phap-ly/{vi,en}/dieu-khoan.blade.php` (không đổi phiên bản điều khoản), và dòng dưới khối IPA ở Thẻ từ (B2).
- Không sửa `layouts/*.blade.php` (phiên Giao diện L giữ).
- Test: có và không có dòng; hai tiếng; nguồn không có ghi công không hiện; nguồn đã xoá không hiện.

## 5. Kiểm chung (bước 7)

- `php -l` mọi file PHP; `eslint`, `tsc`, `vitest`; CI xanh.
- Trình duyệt (chỉ khi bước 6 làm được): thêm một test vào spec sẵn có của màn Thẻ từ (`tests/e2e/tuan6.spec.ts` hoặc `g5-tuan6.spec.ts`, xem spec nào mở Thẻ từ): một thẻ mẫu có `extra.ipa`, `collocations` (`NoiDungThuSeeder` thêm cho một thẻ đã có, chỉ khi `extra` đang trống) hiện đúng, đạt axe ở hai nền, không tràn ngang. Không cần tài khoản thử mới, không cần `[anh]`.
- `nightly` không cần (không có migration). `dien-tap` cho lệnh nhập chỉ chạy được sau khi người dùng tải dữ liệu lên: ghi vào báo cáo.
- Tài liệu: một khối "Có thêm từ Đức–Anh đợt 1" ở bảng bản đồ code của `docs/huong-dan-lam-viec.md`; `docs/viec-cua-nguoi-dung.md` (việc 55: tải dữ liệu lên, chạy `nhap-lernweb` rồi `audio`); bảng đợt trong `docs/lo-trinh-de-en.md`; `docs/phoi-hop.md`; dòng "Việc đang làm" của `CLAUDE.md`.

## 6. Thứ tự làm

- [x] 0. Phối hợp.
- [x] 1. A1.
- [x] 2. A2 máy chủ.
- [x] 3. C. Đẩy lần 1.
- [x] 4. B1, B3.
- [x] 5. D. Đẩy lần 2.
- [x] 6. A2 app, B2 (khi 8 file đã được nhả).
- [x] 7. Kiểm chung, tài liệu. Đẩy lần 3.

Mỗi bước xong thì commit và tích ô.

## 7. Báo người dùng khi xong (tối đa 7 dòng)

- Làm được gì; CI thế nào; phần nào chưa làm vì file chưa được nhả.
- Việc của người dùng: tải `raw_v7` lên máy chủ, chạy `nhap-lernweb` (chạy thử rồi ghi), rồi `audio`.
- Hỏi đưa lên `main`.

## 8. Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- **Bước 6 làm 17/12** sau khi Giao diện L nhả file: `PhienHoc.php` so đáp án nhiễu theo `NoiDung::nghiaChinh` (bỏ cả đáp án nhiễu không có nghĩa nào, so không phân biệt hoa thường); `components/MoRongThe.tsx` (`docMoRong`, `PhienAm`, `NguonPhienAm`, `KhoiMoRong`); dòng ghi công hiện khi `ipa_source` có chữ `wiktionary` (dữ liệu thật có `dewiktionary` và `enwiktionary_full_match`); Flashcard dùng `cacNghiaHien` (lib/luyen.ts) nên thẻ chỉ có nghĩa Anh không còn báo "đang tắt nghĩa". Test: `PhienHocNghiaAnhTest.php`, `components/MoRongThe.test.tsx`. **Chưa làm**: test trình duyệt ở mục 5 (Vitest đã phủ các khối; Thẻ từ có dữ liệu thật trên web để xem).
- `base_lang` ở quản trị Ngữ pháp và Bộ bài tập chỉ để xem (ô khoá): hai trang đó không có nút tạo, bài và bộ đến từ lệnh nhập.
- Còn 30 chỗ `['vi']` trong `app/` (đếm bằng grep): phần lớn là khoá tên ở bộ nhập cũ, tên tiếng, dữ liệu Nghe; chỗ chọn nghĩa cho người học chỉ còn `PhienHoc.php` 577.
- Bộ nhập cũ `app:nhap-lernbuch` không lưu trữ chủ đề `lw-…` và thẻ `lw-…` (nếu không, nhập lại Lernbuch sẽ ẩn hết từ Đức–Anh).
- Nguồn mặc định chỉ được tạo khi file sạch và có `--ghi` (chạy thử báo "sẽ tạo").
- Thêm `BaiTap::idTheoSlug`: phiên luyện theo slug lấy một bộ theo tiếng giao diện, không trộn hai bộ cùng slug.
- Câu của bộ `en` không qua kho bản dịch (`mt` = false, `vi` = []), như khối của bài ngữ pháp `en`.
- Việc 55 làm 17/12 theo lời người dùng: dữ liệu `raw_v7` lấy từ thư mục DU LIEU WEB đã kết nối, nén thành `raw_v7.tar.gz` đẩy lên nhánh `work/raw-lernweb` (nhánh chỉ có file này, không chạy CI); workflow `nhap-lernweb` thêm bước chép từ nhánh đó. Chạy thử rồi ghi trên web thật: 6 cấp, 78 chương và gói từ, 264 bài, 8.495 thẻ mới, hai nguồn vừa tạo, không lỗi. Rồi chạy `audio` `tao-het` giọng `de_DE-kerstin-low` (giọng của lần trước).
