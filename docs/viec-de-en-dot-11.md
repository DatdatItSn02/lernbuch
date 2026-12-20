# ✅ Đức–Anh đợt 11: gói `cum-tu` (856 câu giao tiếp, 935 động từ, 225 mẫu đi với giới từ)

Viết 20/12/2026 cho Opus. Nhánh `work/wortschatz-phrase`, làm **sau** đợt 10 (`docs/viec-de-en-dot-10.md`: dùng `GhiThe`, `docJsonl`, `thuMucWortschatz` của đợt đó). Dữ liệu: `raw_v7/phrase/lernweb_de_en.json` (đã ở nhánh `work/raw-lernweb`, 0,8 MB, `json_decode` thẳng được).

Như đợt 10: **lên `main` và chạy `ghi` trên web thật chỉ khi người dùng nói rõ trong chat**; đợt này dừng ở diễn tập, báo số rồi hỏi.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". Không mở dữ liệu thật; không in nội dung dữ liệu thật (chỉ số đếm).
2. Đầu lượt: rebase theo `origin/main`, đọc `docs/phoi-hop.md` trên `origin/main`. **Không sửa file app nào** (`screens/luyenTap/DongTu.tsx` đang do phiên Giao diện L giữ).
3. `php -l`, rồi CI một lần đẩy. Fixture tự viết.

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 1 | Cột `verbs.extra` | migration `2027_06_29_000001_dong_tu_vi_du.php`, `database/sql/schema.sql` | mục 2; migration `2027_06_22_000001_*` (mẫu) | bước 4 |
| 2 | Gói `cum-tu` | `app/Support/NhapLernweb/GoiCumTu.php` (mới), `NguonMacDinh.php`, `NhapLernweb.php` (`GOI`), lệnh `NhapLernweb` (mô tả, tên mục), `NhapLernwebTatCa.php`, `config/lernweb.php` | mục 1, 3, 4, 5; `GoiTuChuDe.php` của đợt 10 (mẫu dựng gói) | bước 4 |
| 3 | API động từ trả ví dụ, ghi chú | `app/Support/LuyenTap/DongTu.php` (`mot`) | mục 2 | bước 4 |
| 4 | Fixture và test | `tests/fixtures/lernweb-v6/raw_v7/phrase/lernweb_de_en.json`, `tests/Feature/NhapLernwebCumTuTest.php` | mục 7 | CI php |
| 5 | Đẩy, CI, diễn tập, báo số và hỏi; có lời đồng ý mới lên `main`, nhập web thật | mục 8 | | |

## 1. File nguồn

Gốc: `schema_version` ("2.2.1"), `phrases` (856), `verbs` (935), `prepositional_patterns` (225). `id` dạng `P-0001`, `V-0001`, `G-0001` (sai dạng hoặc trùng: lỗi).

- **phrase**: `id`, `topic` (41 tên tiếng Anh), `kind` (`Phrase` 774, `Q & A` 52, `Pattern` 30), `phrase_de` (không trùng nhau), `meaning_en`, `example_or_reply_de`, `example_en`, `lookup_sense_ids`. Không có cấp.
- **verb**: `id`, `cefr` (A1 đến C1), `infinitive_de` (không trùng; 76 bắt đầu bằng "sich "), `present_du_de`, `present_er_sie_es_de`, `preterite_er_de`, `perfect_er_de` (bắt đầu "hat " 817, "ist " 118; 28 dòng có hai cách viết nối bằng " / "), `separable_prefix_de` (289), `meaning_en`, `example_de`, `example_en`, `grammar_note_en_de` (557), `pattern_ids`, `lookup_sense_ids` (id nghĩa của `wortschatz/senses.jsonl`).
- **pattern**: `id`, `cefr`, `word_class` (`verb` 181, `adjective` 33, `noun` 11), `case_tags` (mảng `Dat`, `Akk`, `Nom`), `pattern_de` (vd dạng "… auf + Akk.", không trùng), `question_de`, `collocations_de` (chuỗi, tách bằng `;` nếu có, không thì `,`), `meaning_en`, `example_de`/`example_en`, `additional_example_de`/`additional_example_en`, `usage_note_en_de` (57), `related_verb_ids` (id động từ, 181 dòng).

Nguồn mới trong `NguonMacDinh::DS`: `lernweb-phrasen`, `name` "Lernweb Phrasen, Verben, Präpositionen", `license` "tự soạn", `commercial_use` "allowed". Người dùng 20/12 chốt "tự soạn, được phép" cho 6.509 từ theo chủ đề; với file Phrase đây là **giả định của Fable, hỏi lại người dùng cùng lúc xin đưa lên web thật** (chưa xác nhận thì diễn tập vẫn chạy được, trên web thật thì chưa ghi).

## 2. Migration và API

- `verbs.extra` JSON NULL, sau `conjugation`, comment "câu ví dụ, ghi chú ngữ pháp, mẫu giới từ". Chỉ thêm cột; sửa `schema.sql` theo.
- `DongTu::mot`: thêm `example` (`{de, en}` hoặc null), `note` (chuỗi hoặc null), `patterns` (danh sách `{pattern, question, meaning, example}`, mặc định `[]`) đọc từ `extra`; `extra` hỏng hay null thì ba giá trị mặc định. `COT_GON` (danh sách thẻ) không thêm cột. Màn Động từ chưa hiện ba trường này: ghi một dòng yêu cầu vào `docs/phoi-hop.md` cho phiên Giao diện L (hiện ví dụ và ghi chú ở dòng mở rộng của `DongTu.tsx` khi nhả file).

## 3. Câu giao tiếp → thẻ bộ `comm` (màn Giao tiếp)

`GhiThe` với `boThe = 'comm'`, tiền tố kiểm thẻ thừa `['lw-p-']`.

| Cột | Giá trị |
| --- | --- |
| `card_key` | `lw-p-0001` (từ `id`) |
| `front` | `phrase_de`; nghĩa `en` = `meaning_en` |
| `pos` | `phrase` |
| `level*`, `article`, `gender`, `forms`, `note` | null |
| `vi_du` | một câu: `example_or_reply_de`, `example_en` |
| `extra` | `kind`: `phrase`, `qa`, `pattern` (kind lạ: lỗi) |
| `source_topic` | `topic` |

Cây (mã tầng 3 theo thứ tự gặp trong file):

- tầng 1: `lw-p`, "Redemittel · Phrases", slug `lw-redemittel`.
- tầng 2, ba nhóm cố định theo tên `topic`:
  - `lw-p1` "Alltag und Themen · Everyday topics": Greetings, People & Family, Time & Numbers, Shopping & Money, Weather & Nature, Animals, Food & Drink, Clothes & Colours, Home & Furniture, City & Places, Transport & Travel, Jobs & Work, School & Learning, Body & Health, Hobbies & Sports, Media & Technology, Feelings & Character, Geography & World, Cars & Repairs, Inventions & Industry, Festivals & Events, Post & Communication, Daily Life, Common Verbs, Common Adjectives, Adverbs & Useful Words, General Nouns.
  - `lw-p2` "Feste Wendungen · Fixed expressions": Fixed expressions, Greetings & letters, Noun / adjective phrases, Verb phrases, Set sentences.
  - `lw-p3` "Diskutieren und Schreiben · Discussion and writing": Advice & suggestions, Arguing & mediating, Asking & clarifying, Opinions & agreeing, Feelings & reactions, Summarising & texts, Formal messages & letters, Presentations & charts, Media, Arts & Culture.
  - tên lạ: vào `lw-p9` "Weitere · More" kèm cảnh báo (không lỗi).
- tầng 3 (`collection = comm`): mỗi `topic` một chủ đề, mã `lw-p-01`… (số thứ tự gặp, hai chữ số), tên = `topic`, slug `lw-p-` + `Str::slug(topic)`.

## 4. Động từ → bảng `verbs` (màn Động từ, bảng chia ở trang thẻ)

Mỗi dòng: `lang` 'de', `infinitive` = `infinitive_de`, `level` từ `cefr` (`NoiDung::CAP` đảo; cấp lạ: lỗi), `prefix` = `separable_prefix_de`, `is_separable` = có prefix, `form_du`, `form_er`, `preterite`, `perfect` (giữ nguyên chuỗi, kể cả " / "), `auxiliary` theo chữ đầu của `perfect` ("hat" → `haben`, "ist" → `sein`, khác: null kèm cảnh báo), `meanings` = `{"en": meaning_en}`, `conjugation` null, `access_tier` và `status` mặc định của bảng (`--ban-nhap`: `draft`), `source_id` = nguồn gói.

- `is_irregular`: bỏ "sich " ở đầu và `prefix` ở đầu nguyên mẫu → gốc; thân = gốc bỏ "en" (không có thì bỏ "n"); chữ đầu tiên của `preterite` (trước " / " và trước dấu cách) bằng thân + "te" hoặc thân + "ete" thì đều (0), còn lại bất quy tắc (1).
- `extra`: `example` `{de, en}`, `note` (`grammar_note_en_de`), `patterns` (các mẫu của `pattern_ids`, cùng cấu trúc mục 5a, theo thứ tự id). Khoá rỗng thì bỏ.
- `card_id`: nghĩa đầu tiên trong `lookup_sense_ids` có thẻ. Bảng nghĩa → thẻ: đọc `wortschatz/forms.jsonl` (`sense_ids` → `form_id` → `card_key` `lw-v-…`/`lw-x-…` theo luật của `tu-vung`) và nghĩa `reference` (`lw-s-…`), rồi tra `cards` (bộ `vocab`, chưa xoá). Ưu tiên thẻ khoá học trước thẻ chủ đề. Không có thư mục `wortschatz` hay chưa có thẻ: `card_id` null, đếm `dong_tu_chua_noi_the` (không lỗi; `--kiem` sẽ bắt).
- **Dòng đã có** (`uq_verbs (lang, infinitive)`): cùng nguồn `lernweb-phrasen` thì cập nhật theo file. Nguồn khác (dữ liệu Lernbuch cũ): **không ghi đè**, chỉ điền cột đang null (`level`, `prefix`, `auxiliary`, bốn dạng, `card_id`, `extra`) và thêm `meanings.en` khi chưa có; đếm riêng `dong_tu_bo_sung`. Dòng đã xoá mềm: để yên, đếm `dong_tu_da_xoa`, cảnh báo.
- Báo cáo: `ghiNhan('dong_tu', tạo, sửa, giữ)`. Chạy lại: 0 tạo, 0 sửa.

## 5. Mẫu đi với giới từ

**a. Gắn vào thẻ đã có** (khối "Đi với giới từ" ở trang thẻ, `MoRongThe.tsx`): mẫu → `related_verb_ids` → `lookup_sense_ids` của các động từ đó → thẻ (bảng nghĩa → thẻ của mục 4). Mỗi thẻ: `extra.patterns` = danh sách `{pattern: pattern_de, question: question_de, meaning: meaning_en, example: example_de}` theo thứ tự id mẫu, tối đa 6, **thay** danh sách cũ của thẻ đó; thẻ gói này không chạm tới thì giữ nguyên `patterns` cũ. Chỉ sửa cột `extra` (và `updated_at`, `updated_by`), so trước khi ghi để chạy lại là 0 sửa. Báo cáo: `ghiNhan('the_co_mau', 0, sửa, giữ)`, `mau_khong_noi_the`.

**b. Thẻ để học riêng** (bộ `vocab`, màn Chủ đề), `GhiThe` thứ hai với tiền tố `['lw-g-']`:

| Cột | Giá trị |
| --- | --- |
| `card_key` | `lw-g-0001` |
| `front` | `pattern_de`; nghĩa `en` = `meaning_en` |
| `pos` | `phrase` |
| `level`, `level_min`, `level_max` | theo `cefr` |
| `note` | `usage_note_en_de` hoặc null |
| `vi_du` | `example_*`, rồi `additional_example_*` |
| `extra` | `collocations` (tách `collocations_de`, tối đa 6), `patterns` (một phần tử: chính mẫu này, để hiện câu hỏi `question_de`), `cases` (`case_tags`), `word_class` |
| `source_topic` | `"{word_class} · {cefr}"` |

Cây: tầng 1 `lw-g` "Wörter mit Präpositionen · Words with prepositions" (slug `lw-woerter-mit-praepositionen`, `sort` 30); tầng 2 `lw-g-v` "Verben mit Präpositionen · Verbs", `lw-g-a` "Adjektive mit Präpositionen · Adjectives", `lw-g-n` "Nomen mit Präpositionen · Nouns" (`word_class` lạ: lỗi); tầng 3 (`collection = vocab`) theo cấp: mã `lw-g-v-a1`, tên "A1", slug `lw-g-verben-a1`.

Thứ tự trong `chay()`: đọc và kiểm cả file → (ghi) chủ đề, thẻ câu, thẻ mẫu → động từ → gắn mẫu vào thẻ. Mọi lỗi dữ liệu gom ở bước đọc, có lỗi thì không ghi gì (mã 1). Thiếu file: mã 2.

`NhapLernweb::GOI`: `'cum-tu' => GoiCumTu::class`. `NhapLernwebTatCa::GOI`: `'cum-tu' => 'lo-trinh'` sau `tu-chu-de` (trước `khoa-hoc`). `config/lernweb.php` `mong_doi`: `'cum-tu' => ['cau' => 856, 'chu_de_cau' => 41, 'dong_tu' => 935, 'dong_tu_noi_the' => 613, 'mau' => 225, 'the_nhan_mau' => 121, 'mau_khong_noi_the' => 109]` (đặt tên mục báo cáo trùng các khoá này). Lựa chọn `cum-tu` của workflow đã thêm ở đợt 10.

## 6. Số trên dữ liệu thật (đếm 20/12, sau khi `tu-vung` V6 và `tu-chu-de` đã ghi)

- câu 856 (`phrase` 774, `qa` 52, `pattern` 30), chủ đề: tầng 1 một, tầng 2 ba (không có `lw-p9`), tầng 3 bốn mươi mốt (lớn nhất 230, hai chủ đề chỉ 1 câu).
- động từ đọc 935 (A1 276, A2 353, B1 181, B2 121, C1 4); tách 289; `haben` 817, `sein` 118; bất quy tắc 341, đều 594; có ghi chú 557; nối được thẻ 613 (số tạo mới và số "bổ sung" tuỳ dữ liệu đang có trên web: ghi lại ở báo cáo).
- mẫu 225 (động từ 181, tính từ 33, danh từ 11; mười chủ đề tầng 3); thẻ nhận mẫu 121 (108 thẻ khoá học, 13 thẻ chủ đề; nhiều nhất 3 mẫu một thẻ); mẫu không nối thẻ nào 109.
- chạy lại: 0 tạo, 0 sửa ở mọi mục.

## 7. Fixture và test (`tests/Feature/NhapLernwebCumTuTest.php`)

Fixture tự viết trong `tests/fixtures/lernweb-v6/raw_v7/phrase/`: khoảng 8 câu ở 3 chủ đề thuộc ba nhóm + 1 chủ đề tên lạ, đủ ba `kind`; 6 động từ (đều, bất quy tắc, tách, "sich", `perfect` có " / ", một động từ `ist`), trong đó 2 động từ có `lookup_sense_ids` trỏ tới nghĩa của fixture đợt 10 (một thẻ khoá học, một thẻ chủ đề) và 1 trỏ tới nghĩa không có; 4 mẫu (động từ, tính từ, danh từ; một mẫu không có `related_verb_ids`; `collocations_de` dạng `;` và dạng `,`).

- sau `tu-vung` + `tu-chu-de` + `cum-tu` (`--ghi`): số thẻ `comm`, cây ba tầng và `card_count`; `GET /api/v1/chu-de?bo=comm` thấy nhóm mới; thẻ câu có nghĩa và ví dụ, `extra.kind`.
- động từ: từng cột theo mục 4 trên từng ca; `GET` API bảng động từ trả `example`, `note`, `patterns`; `card_id` đúng thẻ, ưu tiên thẻ khoá học.
- dòng `verbs` có sẵn của nguồn khác (chèn tay: có `form_du` khác file, `level` null, `meanings` chỉ có `vi`): `form_du` giữ, `level` được điền, `meanings` có thêm `en`, `vi` còn; dòng xoá mềm để yên.
- mẫu: thẻ nhận `extra.patterns` đúng thứ tự, khoá `extra` khác của thẻ (ipa, collocations) còn; thẻ có `patterns` cũ mà gói không chạm tới giữ nguyên; **chạy lại `tu-vung` và `tu-chu-de` sau `cum-tu`: 0 sửa, `patterns` còn** (kiểm `giu_extra` của đợt 10); thẻ `lw-g-*` đủ cột, cây `lw-g`.
- chạy lại `cum-tu`: 0 tạo, 0 sửa. `--ban-nhap`: thẻ và động từ nháp.
- chạy `cum-tu` khi chưa có thẻ từ vựng: ghi được, `card_id` null, `the_nhan_mau` 0, không lỗi.
- lỗi: `id` sai dạng, `id` trùng, `kind` lạ, `cefr` lạ, `word_class` lạ, thiếu `phrase_de` → mã 1, database không đổi; thiếu file → mã 2.
- migration: `DongTu::mot` với `extra` null, hỏng → ba giá trị mặc định.
- `NhapLernwebTatCaTest.php`: thứ tự gói mới.

## 8. Đẩy, diễn tập, lên web thật

1. CI xanh trên nhánh.
2. Diễn tập (bản sao database thật đã có đợt 10 nếu đợt 10 đã lên web; chưa thì thêm hai lệnh của đợt 10 vào trước): `gh workflow run dien-tap.yml --ref work/wortschatz-phrase -f lenh="app:nhap-lernweb-tat-ca --ghi --kiem --chi=cum-tu;app:nhap-lernweb-tat-ca --ghi --kiem --khong-doi --chi=cum-tu;app:nhap-lernweb-tat-ca --ghi --kiem --khong-doi --chi=tu-vung;app:nhap-lernweb-tat-ca --ghi --kiem --khong-doi --chi=tu-chu-de"`. So với mục 6; migration phải chạy được trên bản sao.
3. **Dừng, báo số và hỏi người dùng** (đưa lên `main`, nhập web thật, nguồn `lernweb-phrasen` có đúng là tự soạn không). Chỉ khi người dùng đồng ý trong chat: lên `main`, chờ deploy xanh, `/up` 200; `gh workflow run nhap-lernweb.yml --ref main -f goi=cum-tu -f che_do=ghi`; đọc `ci-results`, so số.
4. Cuối cùng `-f goi=tat-ca -f che_do=kiem-lai` (các gói `doc`, `viet`, `noi` còn chờ việc 64 của người dùng: báo "thiếu file" là đúng).
5. Tài liệu như bước 6 của đợt 10 (thêm `docs/phoi-hop.md`: yêu cầu hiện ví dụ động từ). Đánh dấu ✅.

**Báo người dùng (ngắn):** Giao tiếp có nhóm "Redemittel" 856 câu trong 41 chủ đề; bảng Động từ có 935 động từ kèm bốn dạng và nghĩa tiếng Anh (ví dụ và ghi chú đã lưu, chờ phiên Giao diện L để hiện); Chủ đề có nhóm "Wörter mit Präpositionen" 225 mẫu, và 121 thẻ từ có thêm khối "Đi với giới từ"; số động từ tạo mới so với bổ sung vào dòng cũ.

## Ghi chú khi làm

- 20/12 (Opus): code xong, CI php và web xanh (`160f854`, rồi `351bea7`).
- **Diễn tập đạt** (run 50644305853, bản `351bea7`, gồm cả hai gói đợt 10 trước): migration `verbs.extra` 1 giây; `cum-tu` 3 giây: câu 856 (phrase 774, qa 52, pattern 30), chủ đề câu 1 + 3 + 41; thẻ mẫu 225, chủ đề mẫu 1 + 3 + 10; động từ 935 tạo (web thật chưa có động từ nào nên không có dòng "bổ sung"), bất quy tắc 341, `sein` 118, tách 289, có ghi chú 557, nối thẻ 613; thẻ nhận mẫu 121 (sửa 35, giữ 86: 86 thẻ đã có đúng mẫu đó từ đợt 1), mẫu không nối thẻ 109. Lần hai `cum-tu`, `tu-vung`, `tu-chu-de`: 0 tạo, 0 sửa. Bảng đổi: cards 8.495 → 16.064, verbs 0 → 935, topics 348 → 627, content_sources +2.
- Lần diễn tập đầu (run 50642173607) lệch `the_nhan_mau` 116 và `mau_khong_noi_the` 111: 5 mẫu (tính từ, danh từ) tự có `lookup_sense_ids` mà file việc không ghi; đã thêm vào đường nối (mẫu → nghĩa của chính mẫu và của động từ liên quan → thẻ), số về đúng 121 và 109.
- **Web thật 20/12** (người dùng đồng ý trong chat 22:40, xác nhận nguồn tự soạn): lên `main` bản `ec6aeed` (CI chạy tay vì commit cuối có `[skip ci]`; job web chập chờn hai lần ở `HocBai.test.tsx` và target-size trang pháp lý, chạy lại thì xanh), deploy xong, /up 200. Nhập: `tu-vung` run 50651976592 (sửa 8.495), `tu-chu-de` run 50652086786 (6.488 thẻ, 1 + 24 + 195 chủ đề), `cum-tu` run 50652203487 (856 câu, 225 mẫu, 935 động từ, thẻ nhận mẫu sửa 35 giữ 86); số khớp diễn tập. Chưa chạy `tat-ca kiem-lai` (các gói `doc`, `viet`, `noi` còn chờ việc 64).
- Làm khác: (1) `GhiThe` nhận hậu tố tên mục báo cáo (`the_cau`, `the_mau`, `chu_de_tang_N_cau|_mau`) vì gói ghi hai bộ thẻ. (2) Gắn mẫu vào thẻ tăng `cards.version` (để bản tải về máy biết thẻ đổi). (3) Báo cáo đếm thêm `kind …`, `mau …`, `dong_tu cap …`, `dong_tu_tach`, `dong_tu_bat_quy_tac`, `dong_tu_sein`, `dong_tu_co_ghi_chu`, `chu_de_mau`. (4) `DongTu::themDongTu` đọc `verbs.extra` (hàm công khai để test).
