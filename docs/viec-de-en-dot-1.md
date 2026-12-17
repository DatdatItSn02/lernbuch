# Đức–Anh đợt 1: nền tiếng Anh và từ vựng

Viết 17/12/2026 cho Opus. Lộ trình và các quyết định đã chốt: `docs/lo-trinh-de-en.md` (đọc mục "Quyết định đã chốt" trước). Luật chung: `docs/huong-dan-lam-viec.md`. Nhánh `work/du-lieu-de-en`. **Không đưa lên `main` khi người dùng chưa đồng ý.**

## 0. Trước khi làm

1. Đọc `docs/phoi-hop.md` trên `origin/main`, sửa dòng "Nội dung và luyện tập" (nhánh, việc, file đang giữ). Mục "Yêu cầu" ở đó ghi các file phiên Giao diện L đang giữ mà đợt này cần sửa: **chưa thấy phiên đó nhả (hoặc người dùng chưa nói được sửa) thì làm phần A2 máy chủ, B3, C, D trước, để A2 app và B2 lại và báo người dùng.**
2. Thêm một câu vào dòng "Việc đang làm" của `CLAUDE.md`: lộ trình `docs/lo-trinh-de-en.md`, đợt đang làm.
3. Đợt này **không có migration**. Dữ liệu mới của thẻ nằm trong `cards.extra` (JSON, đã có).

**Không làm đợt này:** bảng khoá học, bài tập, ngữ pháp, đọc, viết, nói, nghe (đợt 2 trở đi); file `lernbuch-import` nhận tiếng Anh (đợt 1b); dịch sang tiếng Việt; đổi giao diện mặc định (đã là tiếng Anh).

## 1. Phần A. Nội dung gốc tiếng Anh hiện đúng

Hiện code coi tiếng Việt là tiếng gốc của nội dung (`BaiTap::BASE_LANG = 'vi'`). Dữ liệu mới có `base_lang = 'en'` và thẻ chỉ có nghĩa tiếng Anh.

### A1. Bài ngữ pháp và bộ bài tập có `base_lang = en`

- `app/Support/LuyenTap/BaiTap.php` (dòng lọc `exercise_sets.base_lang`) và `NguPhap.php` (dòng lọc `grammar_lessons.base_lang`): thư viện lấy cả `vi` và `en` (hằng mới `BaiTap::TIENG_GOC = ['vi', 'en']`). Giữ `BASE_LANG = 'vi'` với nghĩa "tiếng được dịch máy sang tiếng Anh"; `DichMay/NguonDich.php` không đổi.
- Bài và bộ `base_lang = en`: không gắn cờ "còn tiếng Việt", không tra bản dịch máy, hiện nguyên văn ở mọi tiếng giao diện. API của bài ngữ pháp và bộ bài trả thêm `base_lang`.
- `needs_base_lang` giữ nghĩa cũ (so với tiếng giao diện).
- Trang quản trị Ngữ pháp, Bộ bài tập: thêm ô chọn "Tiếng giải thích" (`vi`, `en`; mặc định `en` khi tạo mới) và cột trong bảng.
- Test (`tests/Feature/NoiDungTiengAnhTest.php`): bài và bộ `en` hiện ở thư viện với giao diện `en` và `vi`; không có cờ tiếng Việt, không gọi bản dịch; bài `vi` cũ vẫn như trước (có cờ khi giao diện `en` và chưa có bản dịch); hai bài cùng slug khác `base_lang` không lẫn nhau.

### A2. Thẻ chỉ có nghĩa tiếng Anh

Luật chọn nghĩa chính đã có ở app (`nghiaChinh` trong `resources/js/app/lib/luyen.ts`: tiếng giao diện, rồi `vi`, `en`, `zh`, chỉ tiếng đang bật) và ở trang công khai (`CongKhai::THU_TU_NGHIA`). Còn các chỗ viết cứng `vi`:

| Chỗ | Sửa |
| --- | --- |
| `app/Support/Hoc/PhienHoc.php` (đoạn chọn đáp án nhiễu, so `['vi']`) | So theo nghĩa chính của tiếng giao diện: thêm `NoiDung::nghiaChinh(array $nghia, ?string $tieng = null): string` (tiếng giao diện → `en` → `vi` → nghĩa đầu tiên có) và dùng ở đây |
| `app/Http/Controllers/Api/V1/AiController.php` (`$nghia['vi'] ?? '?'`) | `NoiDung::nghiaChinh` |
| `resources/js/app/screens/ChuDe.tsx` (`the.meanings.vi ?? ''`), `SoTay.tsx`, `luyenTap/VietCau.tsx` | `nghiaChinh(the, langs)` |
| `app/Filament/Resources/Thes/TheResource.php`: ô `nghia_vi` bắt buộc | Bắt buộc ít nhất một trong `nghia_vi`, `nghia_en` (lỗi báo ở `nghia_en`); `EditThe` không tạo dòng `vi` rỗng |
| `ChuDeResource`: `name_vi` bắt buộc | Giữ bắt buộc (cột NOT NULL); thêm dòng chữ nhỏ: "Chưa có tên Việt thì ghi tên Anh" |

- Người học đã tắt tiếng `en` trong "Nghĩa hiện" mà thẻ chỉ có `en`: vẫn hiện `en` (luật "tắt hết thì lấy nghĩa đầu tiên có" của `nghiaChinh` đã lo; kiểm lại ở `TheTu.tsx`: thẻ không có nghĩa nào ở các tiếng đang bật thì hiện nghĩa chính, không để trống).
- Chạy `grep -rn "meanings\.vi\|\['vi'\]" app resources/js/app` sau khi sửa: mỗi chỗ còn lại phải là dữ liệu tiếng Việt thật (bộ nhập cũ, AI trả lời bằng tiếng Việt, quản trị), ghi danh sách vào mục 8.
- Test: PHP `PhienHocNghiaAnhTest` (phiên Quiz của chủ đề chỉ có nghĩa `en`: đủ 4 đáp án khác nhau ở giao diện `vi` và `en`; thẻ lẫn `vi` và `en`); vitest cho ba màn (thẻ chỉ có `en` hiện nghĩa `en` khi giao diện `vi`); form thẻ (thiếu cả hai nghĩa thì lỗi, chỉ có `en` thì lưu được).

## 2. Phần B. Thẻ có IPA, cụm từ, mẫu giới từ

### B1. Dữ liệu trong `cards.extra`

| Khoá | Kiểu | Ví dụ |
| --- | --- | --- |
| `ipa` | chuỗi ≤ 120, không có dấu `/` hay `[]` | `tɪʃ` |
| `collocations` | danh sách ≤ 6 chuỗi ≤ 120 | `["am Tisch sitzen"]` |
| `patterns` | danh sách ≤ 6 mục `{pattern, question?, meaning?, example?}` | `{"pattern": "sprechen mit + Dat. über + Akk.", "question": "Mit wem? / Worüber?", "meaning": "to talk with ... about", "example": "Ich muss heute mit meinem Chef über den Urlaub sprechen."}` |
| `article_variants` | danh sách | `["der", "die"]` |
| `ipa_source` | mã nguồn phát âm | `dewiktionary` |

Khoá `register` đã có giữ nguyên. API chi tiết thẻ đã trả cả `extra` (`NoiDungController`); `NoiDung::tomTat` trả thêm `ipa` khi có (phiên học, gói offline).

### B2. App

- `TheTu.tsx`: dưới từ, dòng IPA dạng `/tɪʃ/` (`lang="de-fonipa"`, `aria-label` "Phiên âm: …"); khối "Cụm từ thường gặp" (danh sách, `lang="de"`, bấm được như câu ví dụ nếu `CauBamDuoc` dùng được); khối "Đi với giới từ" (mỗi mẫu: mẫu in đậm, câu hỏi, nghĩa, câu ví dụ có nút nghe).
- Mặt sau Flashcard (`Hoc.tsx`, và `hoc/CardL.tsx` ở giao diện L) và khung đáp án các chế độ (`DapAnThe` trong `PhienLuyen.tsx`): IPA nhỏ cạnh từ khi có.
- Chữ mới ở `vi.ts`, `en.ts` (thêm cuối nhóm `the` hoặc nhóm đang chứa chữ của màn Thẻ từ): `ipa`, `phienAm`, `cumTu`, `mauGioiTu`.
- Vitest: `TheTu.test.tsx` (có và không có từng khối), `Hoc.test.tsx` (IPA ở mặt sau), thẻ không có `extra` không đổi gì.

### B3. Quản trị

`TheResource`: mục "Phát âm và cụm từ" (ô IPA; `TagsInput` cụm từ tối đa 6). Mẫu giới từ chỉ hiện để đọc (sửa bằng nhập lại). `EditThe` đọc và ghi vào `extra`, giữ nguyên các khoá khác. Test trong `tests/Feature/` cạnh test thẻ sẵn có.

## 3. Phần C. Lệnh `app:nhap-lernweb tu-vung`

File mẫu: `app/Console/Commands/NhapLernbuch.php` và `app/Support/NhapLernbuch/BoNhapLernbuch.php` (cách chạy thử, `--ghi`, báo cáo, mã thoát, ghi theo lô 500, đếm `card_count`); workflow mẫu: `.github/workflows/xoa-noi-dung.yml`.

### C1. Chữ ký

```
php artisan app:nhap-lernweb {goi} {nguon} {--nguon-ma=} {--ghi} {--xuat-ban} {--json=}
```

- `goi`: đợt này chỉ có `tu-vung`; gói lạ thì báo các gói đang có, mã thoát 2. Viết khung để đợt sau thêm gói: lớp `app/Support/NhapLernweb/NhapLernweb.php` (chọn gói, báo cáo chung) và mỗi gói một lớp (`GoiTuVung.php`).
- `nguon`: thư mục gói Lộ trình (có `raw_v7/`) hoặc chính `raw_v7/`.
- `--nguon-ma`: bắt buộc; mã một dòng `content_sources` chưa xoá. Không có thì mã thoát 2.
- Không `--ghi`: chỉ đọc, kiểm, in báo cáo. `--xuat-ban` không kèm `--ghi` thì bỏ qua.
- Mã thoát như lệnh cũ: 0 đạt; 1 có lỗi dữ liệu (không ghi gì); 2 không đọc được nguồn; 3 database từ chối giữa lúc ghi.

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

- 7.700 bản ghi thuộc bài (`form_id` bắt đầu `vocab.`, `lesson_or_theme` dạng `K03A`, `chapter_or_level` dạng `K03`; 72 chương, 216 bài); 795 bản ghi là gói từ thêm (`form_id` bắt đầu `vocab_extra.`, `chapter_or_level` là cấp `A1`…`C2`, `lesson_or_theme` là tên chủ đề như "Haus und Stadt"; 48 chủ đề, có tên bắt đầu bằng chữ K nên **phân biệt bằng tiền tố `form_id`**, không bằng chữ đầu).
- `article`: `der`, `die`, `das`, `der/die` (18 mục, kèm `article_variants`) hoặc null. `plural_display`: `-e`, `¨-e`, `-`, `(Pl.)`… hoặc null.
- `example_en` chỉ có ở 548 mục; `preposition_patterns` ở 126 mục; `combination_display_de` tối đa 4.
- 29 chữ `display_de` lặp ở chương khác nhau: giữ thành thẻ riêng, không gộp.

### C3. Cây chủ đề (tạo hoặc cập nhật theo `code`)

| Tầng | `code` | `slug` | Tên (`name_en`, và chép sang `name_vi`) |
| --- | --- | --- | --- |
| 1: cấp | `lw-a1` … `lw-c2` | `lw-a1` | `A1` … `C2` |
| 2: chương | `lw-k01` | `lw-k01-hallo` (từ `title_de`, tối đa 160) | `Hallo! · Hello!` |
| 3: bài | `lw-k01a` | `lw-k01a-guten-tag` | phần sau `K01A · ` của `sections[].title` (phần tử có tiêu đề bắt đầu bằng đúng mã bài), vd `Guten Tag! — Greeting and introducing yourself` |
| 2: gói từ thêm của cấp | `lw-x-a1` | `lw-x-a1` | `Extra vocabulary A1` |
| 3: chủ đề từ thêm | `lw-x-a1-01` (đánh số theo thứ tự gặp trong file, ổn định khi chạy lại) | `lw-x-a1-haus-und-stadt` | `Haus und Stadt` |

`collection` của mọi chủ đề nhỏ là `vocab` (đã chốt: cả cụm và câu chào cũng vào `vocab`, không tách chủ đề nhỏ thứ hai). `sort` theo số chương, chữ bài. `access_tier` mặc định như form (2). Chương có trong từ vựng mà thiếu file chương: lỗi, không ghi.

### C4. Thẻ (so khớp theo `card_key`, thẻ hệ thống)

| Cột | Giá trị |
| --- | --- |
| `card_key` | `lw-v-00188-1` (từ `vocab.00188.1`), `lw-x-00012-1` (từ `vocab_extra.00012.1`) |
| `collection` | `vocab` |
| `front` | có `article`: `{article} {lemma}` (`der Tisch`, `der/die Jugendliche`, `die USA`); không có: `display_de` |
| `article` | như dữ liệu; `der/die` giữ nguyên chuỗi |
| `gender` | `der` → `m`, `die` → `f`, `das` → `n`; `plural_display = (Pl.)` → `p`; `der/die` → null |
| `forms` | `plural_display` nguyên văn (`-e`, `¨-e`), trừ `(Pl.)` thì null |
| `pos` | bảng dưới |
| `level`, `level_min`, `level_max` | `A1` → 1 … `C2` → 6 |
| `lektion` | `K03A`; gói từ thêm: null |
| `source_topic` | `chapter_or_level` |
| `topic_id` | chủ đề nhỏ ở C3 |
| `extra` | `ipa`, `collocations` (= `combination_display_de`), `patterns` (đổi tên khoá: `pattern_de` → `pattern`, `question_de` → `question`, `meaning_en` → `meaning`, `example_de` → `example`), `register`, `article_variants`, `ipa_source` (= `ipa_status`); bỏ khoá rỗng |
| `search_text` | `NoiDung::chuTim` |
| `status` | `draft`; `published` (và `published_at`) khi có `--xuat-ban` và nguồn được phép |
| `source_id` | dòng của `--nguon-ma` |

- `card_translations`: một dòng `lang = en`, `meaning = english`, `is_verified = 0`. Không tạo dòng `vi`.
- `card_examples`: một dòng `sort = 0`, `sentence = example_de`, `translations = {"en": example_en}` hoặc null.
- `word_forms`: một dòng `kind = lemma` (lemma viết thường). Không dựng dạng số nhiều từ ký hiệu `-e`.
- `pos` → giá trị Lernbuch (dùng đúng các giá trị `AnhXa::the` đang ghi; loại lạ thành `other` và đếm vào cảnh báo):

| Dữ liệu | Lernbuch |
| --- | --- |
| `noun_or_nominalized`, `noun`, `proper_noun`, `language_name`, `nominalized_adjective`, `abbreviation` | `noun` |
| `verb` | `verb` |
| `adjective_or_adverb`, `adjective` | `adj` |
| `adverb`, `interrogative_adverb`, `adverb_or_conjunction` | `adv` |
| `expression`, `verb_phrase`, `greeting`, `farewell`, `formula`, `discourse_marker` | `phrase` |
| còn lại (`preposition`, `conjunction`, `numeral`, `pronoun`, `particle`…) | `other` |

- Kiểm (lỗi thì không ghi gì, báo `form_id`): thiếu `form_id`, `display_de`, `english`, `level`; `front` quá 500; `english` quá 500; `example_de` quá 600; hai bản ghi cùng `form_id`.
- Chạy lại: thẻ đã có và không đổi thì đếm "giữ nguyên"; có đổi thì cập nhật (tăng `version`); thẻ `lw-*` trong database mà không còn trong file thì chỉ đếm và báo, không ẩn, không xoá. Thẻ đã xuất bản không bị kéo về nháp khi chạy lại không có `--xuat-ban`.
- Ghi theo lô 500 trong transaction từng lô; cuối cùng đếm lại `topics.card_count`; một dòng nhật ký `noi_dung.nhap_lernweb` (gói, số tạo, số sửa, số giữ nguyên). Người làm: như lệnh cũ.
- Báo cáo: số bản ghi đọc được; thẻ theo cấp; chủ đề theo tầng (tạo, sửa); thẻ tạo, sửa, giữ nguyên, không còn trong file; cảnh báo (loại từ lạ, thiếu câu ví dụ); lỗi.

### C5. Mẫu để test

Tự viết `tests/fixtures/lernweb/raw_v7/vocabulary_forms.json` (cùng cách in thụt một dấu cách) và `chapters/K01.json`, `K03.json` (chỉ `meta` và `sections[].title`), khoảng 14 bản ghi **tự soạn**, đủ các ca: ba giống, `(Pl.)`, `der/die`, động từ có `preposition_patterns`, cụm (`expression`), có và không có `example_en`, gói từ thêm (hai chủ đề), loại từ lạ, hai chương. Thêm vài khoá thừa (`ipa_history_v12`, `master_v3_link`) để chắc lệnh bỏ qua.

Test `tests/Feature/NhapLernwebTuVungTest.php`: chạy thử không ghi dòng nào; `--ghi` tạo đúng cây ba tầng, thẻ, nghĩa `en`, câu ví dụ, `extra`, `word_forms`, `card_count`; thẻ là nháp, có `--xuat-ban` với nguồn `allowed` thì xuất bản, với nguồn `unknown` vẫn nháp và báo; chạy lần hai: 0 tạo, tất cả giữ nguyên; đổi một nghĩa trong file thì đúng một thẻ sửa; file có một bản ghi hỏng: mã 1, không ghi gì; thiếu `--nguon-ma` hoặc mã lạ, thư mục sai, gói lạ: mã 2; bản ghi cuối file không có dấu phẩy và file có BOM vẫn đọc được; thẻ nhập xong học được bằng phiên Quiz (nối với test A2).

### C6. Workflow và tài liệu

- `.github/workflows/nhap-lernweb.yml` (chép khung `xoa-noi-dung.yml`): ô `goi`, `che_do` (`chay-thu`, `ghi`), `nguon_ma`, `xuat_ban` (có, không). Chạy `php ~/lernbuch/current/artisan app:nhap-lernweb <goi> ~/lernbuch/shared/lernweb/lo-trinh --nguon-ma=… -n` trên máy chủ. Thư mục chưa có thì in cách tải lên và dừng. Ghi log lên `ci-results` bằng `report.sh` như workflow mẫu.
- `docs/nhap-noi-dung.md`, mục mới "Nhập dữ liệu Lernweb (Đức–Anh)": tạo nguồn; tải lên một lần từ PowerShell (đổi tên thư mục cho không có dấu cách):

```powershell
scp -i "$env:USERPROFILE\.ssh\lernbuch_deploy" -r "<…>\DU LIEU WEB\lo trinh hoc\raw_v7" lernbuch@ssh-lernbuch.alwaysdata.net:lernbuch/shared/lernweb/lo-trinh/raw_v7
```

  rồi workflow `nhap-lernweb` chế độ `chay-thu`, đọc báo cáo, chạy `ghi`; sau đó workflow `audio` (`tao-het`) để có audio đọc từ. Ghi rõ: chạy thử trên bản sao bằng `dien-tap` (`-f lenh="app:nhap-lernweb tu-vung … --ghi"`) trước khi ghi thật.
- Trên máy người dùng: ghi lệnh chạy tay (`php artisan app:nhap-lernweb tu-vung "F:\…\lo trinh hoc" --nguon-ma=…`) vào cùng mục; không thêm file `.bat` đợt này.

## 4. Phần D. Trang ghi nguồn

IPA lấy từ Wiktionary (CC BY-SA 4.0): phải ghi công ở chỗ người học thấy.

- Trang công khai `/{tieng}/quellen` (tên route `cong-khai.nguon`; file mẫu: trang bảng giá `cong-khai.gia` trong `CongKhaiController`): liệt kê mọi dòng `content_sources` chưa xoá có ô `attribution` (Ghi công) khác trống; người dùng điền ô này cho nguồn nào cần ghi công (dòng Wiktionary không gắn trực tiếp vào thẻ nên không lọc theo nội dung trỏ tới). Mỗi dòng: tên, giấy phép, lời ghi công, link. Không có dòng nào thì trang vẫn 200 với một câu. Hai tiếng (`lang/{vi,en}`).
- Link tới trang này: một câu trong `resources/views/phap-ly/{vi,en}/dieu-khoan.blade.php` (không đổi phiên bản điều khoản), và dòng nhỏ dưới khối IPA ở `TheTu.tsx` ("Phiên âm: Wiktionary, CC BY-SA 4.0" kèm link) khi `extra.ipa_source` là `dewiktionary`.
- Không sửa `layouts/*.blade.php` (phiên Giao diện L giữ).
- Test: `tests/Feature/TrangNguonTest.php` (có, không có dòng; hai tiếng; nguồn không có ghi công không hiện); thêm đường dẫn vào spec trình duyệt kiểm trang công khai sẵn có nếu spec đó có danh sách trang.

## 5. Kiểm chung

- `php -l` mọi file PHP; `eslint`, `tsc`, `vitest`; đẩy nhánh, CI xanh (`python3 tools/ci/xem_ci.py --cho`). Không cần `[anh]` trừ khi B2 đổi bố cục màn Thẻ từ nhiều: khi đó một lần đẩy có `[anh]` và chạy bộ dò Impeccable cho hai trang Thẻ từ (`docs/impeccable-de-en-1.json`).
- Trình duyệt: thêm vào một spec sẵn có của màn Thẻ từ (hoặc spec mới `tests/e2e/de-en-1.spec.ts`, tài khoản thử kế tiếp sau khi cập nhật theo `main`): một thẻ mẫu của `NoiDungThuSeeder` có `extra.ipa`, `collocations` (seeder thêm cho một thẻ đã có, chỉ khi `extra` đang trống) hiện đúng, đạt axe ở hai nền, không tràn ngang.
- `nightly` không bắt buộc (không có migration). `dien-tap` chưa chạy được cho lệnh nhập cho tới khi người dùng tải dữ liệu lên: ghi vào báo cáo.
- Cập nhật `docs/huong-dan-lam-viec.md` (một khối "Có thêm từ Đức–Anh đợt 1"), `docs/viec-cua-nguoi-dung.md` (việc mới: tạo nguồn và khai quyền dùng; tải dữ liệu lên; chạy `nhap-lernweb`), bảng đợt trong `docs/lo-trinh-de-en.md`, `docs/phoi-hop.md`.

## 6. Thứ tự làm

- [ ] 0. Mục 0 (phối hợp, `CLAUDE.md`).
- [ ] 1. A1 (ngữ pháp, bộ bài `en`) và test.
- [ ] 2. A2 phần máy chủ (`NoiDung::nghiaChinh`, `PhienHoc`, `AiController`, form thẻ) và test.
- [ ] 3. C (lệnh, mẫu, test, workflow, tài liệu).
- [ ] 4. B3 (quản trị) và phần `tomTat` của B1.
- [ ] 5. D (trang ghi nguồn).
- [ ] 6. A2 phần app và B2 (cần file phiên Giao diện L đã nhả).
- [ ] 7. Kiểm chung, tài liệu.

Mỗi bước xong thì commit, đẩy, tích ô.

## 7. Báo người dùng khi xong (tối đa 7 dòng)

- Làm được gì; CI thế nào; phần nào chưa làm vì file chưa được nhả.
- Ba việc của người dùng: tạo nguồn và khai quyền dùng, tải `raw_v7` lên máy chủ, chạy `nhap-lernweb` (chạy thử rồi ghi) và `audio`.
- Hỏi đưa lên `main`.

## 8. Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)
