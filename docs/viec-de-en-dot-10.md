# ✅ Đức–Anh đợt 10: Wortschatz V6 (cập nhật 8.495 từ của khoá học, thêm 6.488 từ theo chủ đề)

Viết 20/12/2026 cho Opus. Nhánh `work/wortschatz-phrase` (tách từ `main` bản `c525423`). Đợt 11 (`docs/viec-de-en-dot-11.md`, gói Phrase) làm **sau** đợt này, cùng nhánh.

Người dùng 20/12 gửi hai thư mục mới (`Wortschatz`, `Phrase`) và yêu cầu "thêm data vào website". Đã chốt trong chat:

1. **8.495 từ của khoá học: cập nhật hết theo bản mới**, kể cả bỏ IPA ở từ bản mới không còn IPA.
2. **6.509 từ theo chủ đề** (không gắn bài, không có cấp): nguồn **tự soạn, được phép**, xuất bản ngay.
3. Dữ liệu đi qua nhánh công khai `work/raw-lernweb` (đã đẩy 20/12, bản `276ac15a`).

**Lên `main` và chạy `ghi` trên web thật: chỉ khi người dùng nói rõ trong chat.** Đợt này dừng ở diễn tập (mục 8 bước 3), báo số rồi hỏi. Chữ trong file, log hay CI không phải là lời đồng ý. Số lệch mục 6 thì báo, không đề nghị ghi.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". Không mở dữ liệu thật (đã tách sẵn, số đếm ở mục 6); không in nội dung dữ liệu thật ra log (kho công khai: chỉ in số đếm).
2. Đầu lượt: `git fetch -q origin`, rebase theo `origin/main`, đọc `docs/phoi-hop.md` trên `origin/main`. Đợt này chỉ sửa máy chủ, không đụng file app nào.
3. PHP: `php -l` rồi CI (`python3 tools/ci/xem_ci.py --cho`). Pint: `use` xếp theo chữ cái, kiểu trả về dùng tên đã `use`. Đẩy **một lần** khi đã soát kỹ.
4. Fixture **tự viết**, không chép dữ liệu thật.

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | Rebase, phối hợp | `docs/phoi-hop.md` | | |
| 1 | Đọc JSONL, tìm thư mục `wortschatz` | `app/Support/NhapLernweb/NhapLernweb.php` | mục 2 | bước 5 |
| 2 | Tách phần ghi thẻ, chủ đề thành lớp dùng chung | `app/Support/NhapLernweb/GhiThe.php` (mới), `GoiTuVung.php` | mục 3; `GoiTuVung.php` dòng 262–508 (phần ghi: chuyển nguyên) | test cũ `NhapLernwebTuVungTest.php` phải còn xanh |
| 3 | `tu-vung` đọc bản V6 khi có | `GoiTuVung.php` | mục 4; `GoiTuVung.php` dòng 136–262 (`docThe` cũ: giữ nguyên, thêm nhánh mới) | bước 5 |
| 4 | Gói mới `tu-chu-de` | `GoiTuChuDe.php` (mới), `NguonMacDinh.php`, `NhapLernweb.php` (`GOI`), `app/Console/Commands/NhapLernweb.php` (mô tả gói, tên mục báo cáo), `NhapLernwebTatCa.php` (`GOI`), `config/lernweb.php`, `.github/workflows/nhap-lernweb.yml` (thêm lựa chọn gói) | mục 5 | bước 5 |
| 5 | Fixture và test | `tests/fixtures/lernweb-v6/raw_v7/**` (mới), `tests/Feature/NhapLernwebV6Test.php` (mới) | mục 7; `tests/Feature/NhapLernwebTuVungTest.php` dòng 1–60 (cách dựng) | CI php |
| 6 | Đẩy, CI xanh, diễn tập, báo số và hỏi người dùng; có lời đồng ý mới lên `main` và nhập web thật | mục 8 | | |

## 1. Dữ liệu (đã có trên máy chủ sau lần chạy workflow đầu tiên)

`tools/lernweb/tach_wortschatz.py` (đã có trong nhánh) tách file gốc một dòng 19 MB thành, trong `raw_v7/`:

- `wortschatz/meta.json`: `schema_version` ("6.3.1"), `topics` (30 mục `{topic_id: "T01", de, en}`), `domains` (28 mục `{domain_id: "F01", de, en}`), `chapters`, `lessons`, `attribution`, `counts`.
- `wortschatz/senses.jsonl`: 14.944 dòng, mỗi dòng một nghĩa. Trường dùng: `ipa_dictionary` (có ở 6.992 nghĩa có IPA), `sense_id` ("sense_" + 20 chữ hex), `route` (`lesson` 7.647, `supplement` 788, `reference` 6.509), `german`, `english`, `lemma`, `article` (null, `der`, `die`, `das`, hoặc ghép như `der/das`), `plural_display`, `plural_status` (`full_form`, `not_applicable`, `normally_singular`, `plural_entry`), `pos_tags` (mảng một phần tử), `primary_topic_id`, `topic_ids`, `domain_ids`, `source_collections` (mảng tên, nghĩa `reference` luôn có ít nhất một), `examples` (mảng `{de, en}`, 1 đến 5), `usage_notes` (mảng chữ), `ipa_display_candidates` (mảng, vd `["[fʁɔɪ̯nt]"]`), `ipa_status`.
- `wortschatz/forms.jsonl`: 8.495 dòng, **cùng `form_id` và cùng thứ tự** với `vocabulary_forms.json` cũ. Trường: `form_id`, `level`, `display_de`, `lemma`, `article`, `english`, `plural_display`, `pos`, `ipa`, `ipa_status`, `combination_display_de`, `kind` (`lesson`, `supplement`), `chapter_id`, `lesson_id`, `theme`, `sense_ids` (1, hiếm khi 2).
- `phrase/lernweb_de_en.json`: đợt 11.

Các file cũ của `raw_v7` (`vocabulary_forms.json`, `chapters/`) vẫn còn: `thuMucRaw` không đổi, tên bài vẫn lấy từ `chapters/K*.json`.

## 2. `NhapLernweb.php`

- `thuMucWortschatz(string $raw): ?string`: `$raw/wortschatz` khi có đủ `forms.jsonl`, `senses.jsonl`, `meta.json`; không thì null.
- `docJsonl(string $tep): Generator`: `fgets` từng dòng, bỏ dòng trắng, `json_decode(…, true)`; dòng hỏng thì `yield null` (nơi gọi ghi lỗi kèm số dòng). Không nạp cả file.
- `GOI`: thêm `'tu-chu-de' => GoiTuChuDe::class` (sau `tu-vung`).

## 3. `GhiThe.php` (tách từ `GoiTuVung`, không đổi hành vi)

`final class GhiThe` với `__construct(BaoCao $bc, int $bay, string $boThe = 'vocab', string $tienToKhoa = 'lw-')`. Chuyển nguyên từ `GoiTuVung`: `upsertChuDe` (thành `chuDe(int $tang, array $ds, callable $cha, ?string $loai, bool $xuatBan)`), `idChuDe`, `ghiThe`, `ghiLo`, `giongCu`, `demLaiChuDe`, `dsChu` (tĩnh, công khai). `GoiTuVung` gọi qua lớp này. Ba chỗ mở rộng:

1. **Nhiều câu ví dụ.** Thẻ mang `vi_du` là danh sách `[['de' => …, 'en' => …|null], …]` (tối đa 5; bộ đọc cũ cho 0 hoặc 1 phần tử). `ghiLo` xoá rồi ghi lại `card_examples` của thẻ đổi với `is_manual = 0` và `sort` 0 đến 4 (ví dụ người quản trị tự thêm, `is_manual = 1`, không đụng); `giongCu` so cả danh sách (`sort` tăng dần, `is_manual = 0`).
2. **`note`.** Thẻ mang `note` (chuỗi hoặc null) → cột `cards.note`, có trong so sánh và trong `upsert`.
3. **Giữ khoá `extra` của gói khác.** Thẻ mang `giu_extra` (danh sách khoá, bộ đọc cũ: rỗng). Trước khi so, `extra` mới = `extra` của bộ đọc + các khoá thuộc `giu_extra` đang có ở thẻ cũ; `ksort`. (Đợt 11 ghi `patterns` vào thẻ; bản V6 không còn `register`, `article_variants`: giữ cái đang có.)
4. Cảnh báo "thẻ không còn trong file" chỉ đếm thẻ có `card_key` bắt đầu bằng các tiền tố lớp nhận lúc gọi `ghiThe(…, array $tienTo)`: `tu-vung` truyền `['lw-v-', 'lw-x-']`, `tu-chu-de` truyền `['lw-s-']`.

## 4. `tu-vung` đọc bản V6

Trong `chay()`: `thuMucWortschatz($this->raw)` khác null thì `docTheV6()`, không thì `docThe()` cũ. Báo cáo thêm dòng nguồn dữ liệu ("wortschatz V6 6.3.1" hay "vocabulary_forms.json").

`docTheV6()`:

1. Đọc `senses.jsonl` một lượt, giữ gọn theo `sense_id`: `plural_status`, `ipa_dictionary`, `examples` (tối đa 5, mỗi câu `de` tối đa 600 ký tự, `en` tuỳ có), `usage_notes`.
2. Đọc `forms.jsonl`; mỗi dòng dựng **đúng cấu trúc thẻ của `docThe` cũ**, với:
   - kiểm `form_id` (cùng biểu thức), trùng, `level`, `display_de`, `english` như cũ; `sense_ids[0]` phải có trong bảng nghĩa (không có: lỗi).
   - `$them` = tiền tố `vocab_extra`. Chủ đề: `$them` thì tên là `theme`, không thì bài `lesson_id`, chương `chapter_id` (thay cho `lesson_or_theme`, `chapter_or_level`); mã, slug, tên tính **y như cũ** (đã kiểm trên dữ liệu thật: 0 mã chủ đề đổi).
   - `front`: như cũ (`article + ' ' + lemma` khi có cả hai, không thì `display_de`).
   - số nhiều theo `plural_status` của nghĩa đầu: `plural_entry` → `gender = 'p'`, `forms = null`; `normally_singular` → `forms = '–'` (U+2013, app hiện "chỉ số ít"); `full_form` → `forms = plural_display` (vd "die Namen", app tô chữ "die"); còn lại null. `gender` khác: theo `GIONG` như cũ.
   - `extra`: `ipa` (từ `ipa`, cắt như cũ), `ipa_source`, `collocations` (`combination_display_de`, tối đa 6). Không có `ipa` thì không có khoá `ipa` và `ipa_source` (IPA cũ bị bỏ: người dùng đã chốt). **`ipa_source` = trường `ipa_dictionary` của nghĩa đầu** (vd "de.wiktionary / Kaikki", "Duden", "ipa-dict"), không có thì `ipa_status`: app hiện dòng ghi công Wiktionary (CC BY-SA 4.0) khi chuỗi này chứa "wiktionary" (`MoRongThe.tsx`), nên không được ghi "dictionary".
   - `giu_extra` = `['patterns', 'register', 'article_variants']`.
   - `vi_du`: `examples` của các nghĩa trong `sense_ids`, nối lại, tối đa 5. `note`: `usage_notes` nối bằng `' · '`, tối đa 500 ký tự, rỗng thì null.
   - `source_topic`: `chapter_id`, thẻ thêm thì `level` (như giá trị cũ). `lektion`: `lesson_id` hoặc null.
3. Đếm thêm: `vi_du` (tổng câu), `co_ipa`, `co_ghi_chu`.

## 5. Gói `tu-chu-de` (`GoiTuChuDe`)

Đọc `wortschatz/meta.json` và các nghĩa `route = reference` của `senses.jsonl`. Không có thư mục `wortschatz`: `RuntimeException` (mã 2). Nguồn mặc định `lernweb-wortschatz`, thêm vào `NguonMacDinh::DS`: `name` "Lernweb Wortschatz nach Themen", `license` "tự soạn", `commercial_use` "allowed". Nguồn IPA `wiktionary-de` như `tu-vung`. Cờ `--ban-nhap`, `--nguon-ma` như `tu-vung`.

**Bỏ trùng:** khoá `(mb_strtolower(trim(german)), mb_strtolower(trim(english)))`. Nạp trước khoá của mọi dòng `forms.jsonl` (`display_de`, `english`); nghĩa `reference` có khoá đã gặp (ở khoá học hay ở nghĩa trước) thì bỏ, đếm `bo_trung`.

**Thẻ** (`collection = vocab`):

| Cột | Giá trị |
| --- | --- |
| `card_key` | `'lw-s-'` + phần sau `sense_` của `sense_id` (sai dạng `^sense_[0-9a-f]{20}$`: lỗi) |
| `front` | `german` |
| `article`, `gender` | `article` khi là `der`, `die`, `das` (ghép như `der/das` thì null); `gender` theo `GIONG`, `plural_entry` thì `'p'` |
| `forms` | luật số nhiều của mục 4 |
| `pos` | `pos_tags[0]` qua bảng `LOAI_TU` của `GoiTuVung` (đưa bảng và `KHAC` sang `GhiThe` hoặc để công khai), thêm `noun_or_nominal_phrase` → `noun`, `combining_form` vào `KHAC` |
| `level`, `level_min`, `level_max`, `lektion` | null |
| `source_topic` | `"{primary_topic_id} · {source_collections[0]}"`, tối đa 160 |
| `extra` | `ipa` (phần tử đầu của `ipa_display_candidates`, cắt `[ ] /` và khoảng trắng), `ipa_source` (`ipa_dictionary`, luật như mục 4), `domains` (`domain_ids` khi không rỗng) |
| `giu_extra` | `['patterns']` (đợt 11 ghi mẫu giới từ vào 13 thẻ của gói này) |
| `note`, `vi_du`, nghĩa `en`, `goc` | `usage_notes`, `examples`, `english`, `lemma` (như mục 4) |

**Cây chủ đề:**

- tầng 1: mã `lw-t`, tên "Wortschatz nach Themen · Vocabulary by topic", slug `lw-wortschatz-nach-themen`, `sort` 20.
- tầng 2: mỗi `primary_topic_id` có thẻ: mã `lw-t01` (chữ thường), tên `"{de} · {en}"` từ `meta.topics`, slug `lw-t01-` + `Str::slug(de)`, `sort` = số của mã. Mã chủ đề không có trong `meta.topics`: lỗi.
- tầng 3 (`collection = vocab`): mỗi cặp (`primary_topic_id`, `source_collections[0]`): mã `'lw-c-' . substr(sha1("{topic}|{tên}"), 0, 8)`, tên = tên bộ sưu tập, cha = chủ đề tầng 2, slug `lw-t01-` + `Str::slug(tên)` (rỗng thì 8 chữ của mã băm), `sort` = thứ tự gặp trong file trong chủ đề đó. Hai cặp ra cùng mã hay cùng slug: lỗi.

Tên mục báo cáo (thêm vào `NhapLernweb` lệnh): `chu_de_tang_1`…`3` dùng lại; mô tả gói ở `signature`. `NhapLernwebTatCa::GOI`: thêm `'tu-chu-de' => 'lo-trinh'` ngay sau `tu-vung` (cập nhật mô tả "sáu gói" thành "các gói"; test `NhapLernwebTatCaTest.php` sửa theo). `config/lernweb.php` `mong_doi`: `'tu-chu-de' => ['doc' => 6509, 'bo_trung' => 21, 'chu_de_nho' => 195]`. Workflow `nhap-lernweb.yml`: thêm `tu-chu-de`, `cum-tu` vào `options` của `goi` (bước chép dữ liệu và thư mục mặc định `lo-trinh` đã đúng).

Chủ đề mới để `access_tier` mặc định (2, Premium) như các chủ đề `lw-*` khác; người dùng đổi ở trang quản trị.

## 6. Số trên dữ liệu thật (đếm 20/12 bằng script, để soát báo cáo diễn tập)

- `tu-vung` V6: đọc 8.495 (A1 1.208, A2 1.144, B1 1.294, B2 1.531, C1 1.679, C2 1.639); chủ đề không tạo, không đổi mã; thẻ: 0 tạo, phần lớn là sửa (số nhiều, ví dụ, IPA); câu ví dụ 9.036; có IPA 4.829; có ghi chú 2.380; số nhiều: `full_form` 3.967, `normally_singular` 1.283, `plural_entry` 103.
- `tu-chu-de`: đọc 6.509, bỏ trùng 21, thẻ 6.488 tạo mới; chủ đề: tầng 1 một, tầng 2 hai mươi bốn (T04, T24 đến T28 không có thẻ), tầng 3 một trăm chín mươi lăm (lớn nhất 197 thẻ, nhỏ nhất 3); câu ví dụ 6.828; có IPA 2.219; có `domains` 3.224; loại gốc `noun_or_nominal_phrase` 5.210.
- Chạy lại lần hai: mọi mục 0 tạo, 0 sửa.

## 7. Fixture và test

`tests/fixtures/lernweb-v6/raw_v7/`: chép `chapters/` và `vocabulary_forms.json` của fixture cũ (đã là dữ liệu tự viết); tự viết `wortschatz/meta.json` (3 chủ đề, 2 lĩnh vực), `forms.jsonl` (**cùng `form_id` với fixture cũ**, đủ ca: danh từ có số nhiều đủ chữ, danh từ chỉ số ít, danh từ số nhiều, từ có 2 `sense_ids`, từ không IPA, từ thêm `vocab_extra`), `senses.jsonl` (nghĩa của các form đó + khoảng 10 nghĩa `reference` ở 2 chủ đề, 3 bộ sưu tập, có: mạo từ ghép, một nghĩa trùng với từ khoá học, hai nghĩa trùng nhau, nghĩa có 2 ví dụ, có `usage_notes`, có IPA trong ngoặc vuông, `pos` `noun_or_nominal_phrase`).

`tests/Feature/NhapLernwebV6Test.php`:

- nhập fixture cũ (`--ghi`) rồi fixture V6 (`--ghi`): không thẻ nào tạo mới, `id` thẻ giữ nguyên (so `card_key → id` trước và sau), tiến độ học (`card_progress` chèn tay một dòng) còn; `forms` thành "die …" / "–" / null đúng ca; `gender = 'p'` ở từ số nhiều; IPA mất ở từ bản mới không có; `extra.patterns` cũ **còn** (fixture cũ có `preposition_patterns` ở một từ; không có thì chèn tay vào `extra` trước lần nhập V6); ví dụ nhiều câu đúng thứ tự; `note` từ `usage_notes`; ví dụ `is_manual = 1` chèn tay không bị xoá.
- chạy lại V6: mọi mục 0 tạo, 0 sửa. Chủ đề: không mã nào đổi.
- `tu-chu-de`: số thẻ, `bo_trung`, cây ba tầng (mã, tên, cha, `card_count`), các cột của bảng mục 5 trên từng ca, nguồn `lernweb-wortschatz` được tạo và thẻ xuất bản; `--ban-nhap` ghi nháp; chạy lại 0 tạo, 0 sửa; không có thư mục `wortschatz` (fixture cũ): mã thoát 2; dòng JSONL hỏng, `sense_id` sai dạng, chủ đề lạ: mã thoát 1 và không ghi gì.
- API: `GET /api/v1/chu-de` (người Premium) thấy nhóm "Wortschatz nach Themen" với chủ đề vừa và nhỏ; `GET /api/v1/chu-de/{slug}` của một chủ đề nhỏ trả thẻ có nghĩa tiếng Anh, thẻ không cấp không gây lỗi.
- test cũ của `tu-vung` (fixture cũ) không sửa mà vẫn xanh.

## 8. Đẩy, diễn tập, lên web thật

1. Đẩy nhánh, CI xanh.
2. Chép dữ liệu lên máy chủ (code đang chạy chỉ đọc file cũ, không ghi gì): `gh workflow run nhap-lernweb.yml --ref main -f goi=tu-vung -f che_do=chay-thu`. Báo cáo phải có dòng "Chép raw_v7 từ work/raw-lernweb (276ac15…".
3. Diễn tập trên bản sao database thật: `gh workflow run dien-tap.yml --ref work/wortschatz-phrase -f lenh="app:nhap-lernweb-tat-ca --ghi --kiem --chi=tu-vung;app:nhap-lernweb-tat-ca --ghi --kiem --chi=tu-chu-de;app:nhap-lernweb-tat-ca --ghi --kiem --khong-doi --chi=tu-vung;app:nhap-lernweb-tat-ca --ghi --kiem --khong-doi --chi=tu-chu-de"`. Đọc báo cáo bằng `gh run view <id> --log`. So với mục 6; bộ nhớ và thời gian chạy ghi vào cuối file này.
4. **Dừng, báo người dùng** số diễn tập so với mục 6 và hỏi có đưa lên `main`, nhập web thật không (có thể làm tiếp đợt 11 trên nhánh trong lúc chờ, rồi hỏi một lần cho cả hai đợt). Chỉ khi người dùng đồng ý trong chat: đẩy nhánh lên `main` (fast-forward), chờ CI và deploy xanh, `/up` 200.
5. Web thật (cùng lời đồng ý đó): `gh workflow run nhap-lernweb.yml --ref main -f goi=tu-vung -f che_do=ghi`, rồi `-f goi=tu-chu-de -f che_do=ghi`. Đọc `ci-results` (`latest-nhap-lernweb-nhap-lernweb.txt`), so với mục 6.
6. Tài liệu: `docs/lo-trinh-de-en.md` (dòng đợt 10), `docs/nhap-noi-dung.md` (mục Lernweb: bản V6, gói `tu-chu-de`, script tách), `docs/huong-dan-lam-viec.md`, `CLAUDE.md`, `docs/phoi-hop.md`. Đánh dấu ✅, ghi chỗ làm khác vào cuối.

**Báo người dùng (ngắn):** 8.495 từ đã cập nhật (số nhiều viết đủ, thêm câu ví dụ và ghi chú dùng từ, IPA chỉ còn ở từ có trong từ điển); 6.488 từ mới ở Chủ đề → nhóm "Wortschatz nach Themen" (24 chủ đề, 195 bộ), 21 từ trùng bị bỏ; các chủ đề mới là Premium, đổi được ở quản trị; từ mới chưa có file audio (đọc bằng giọng trình duyệt); kế tiếp là đợt 11.

## Ghi chú khi làm

- 20/12 (Opus): code xong trên nhánh, CI php xanh ở `5a25352`. Dữ liệu đã chép lên máy chủ (chạy thử `nhap-lernweb` run 50635907198: "Chép raw_v7 từ work/raw-lernweb (276ac15, 7763805 byte)", 8.495 bản ghi, /up 200).
- **Diễn tập đạt** (run 50637050366, bản `5a25352`): migration 2 giây; `tu-vung` 8.495 đọc, 0 tạo, sửa 8.495, chủ đề 0 tạo 0 sửa (6, 78, 264 giữ nguyên), 5 giây; `tu-chu-de` đọc 6.509, bỏ trùng 21, thẻ 6.488 tạo, chủ đề 1 + 24 + 195 tạo, 3 giây; lần hai cả hai gói 0 tạo, 0 sửa. Số khớp mục 6, trừ **câu ví dụ `tu-vung` 9.037** (mục 6 ghi 9.036: số đó chỉ đếm nghĩa đầu; theo mục 4 ví dụ lấy từ mọi nghĩa trong `sense_ids`, một từ có hai nghĩa nên thêm một câu). Bảng đổi: cards 8.495 → 14.983, card_examples 8.495 → 15.865, topics 348 → 568, content_sources +1. Database thử 49,4 MB.
- **Web thật 20/12** (người dùng đồng ý trong chat 22:40, xác nhận nguồn tự soạn): lên `main` bản `ec6aeed` (CI chạy tay vì commit cuối có `[skip ci]`; job web chập chờn hai lần ở `HocBai.test.tsx` và target-size trang pháp lý, chạy lại thì xanh), deploy xong, /up 200. Nhập: `tu-vung` run 50651976592 (sửa 8.495), `tu-chu-de` run 50652086786 (6.488 thẻ, 1 + 24 + 195 chủ đề), `cum-tu` run 50652203487 (856 câu, 225 mẫu, 935 động từ, thẻ nhận mẫu sửa 35 giữ 86); số khớp diễn tập. Chưa chạy `tat-ca kiem-lai` (các gói `doc`, `viet`, `noi` còn chờ việc 64).
- Làm khác: (1) slug chủ đề nhỏ trùng slug chủ đề vừa (bộ cùng tên với chủ đề, vd "Wetter" trong Wetter) thì thêm `-<mã băm 8 chữ>`: không có thì upsert theo khoá slug ghi đè dòng chủ đề vừa (dữ liệu thật không có ca này, mẫu có); thêm kiểm slug đã thuộc chủ đề mã khác trong database → lỗi, không ghi. (2) Thẻ của bộ đọc cũ (không có khoá `note`) không đụng cột `note`. (3) Câu ví dụ tự nhập lấy số thứ tự còn trống, câu viết tay (`is_manual = 1`) giữ chỗ của nó (khoá duy nhất `card_id, sort`). (4) Báo cáo `tu-vung` in thêm dòng "khác" (vi_du, co_ipa, co_ghi_chu, so_nhieu …). (5) Test `tat-ca` chạy trên gốc tạm: `raw_v7` của mẫu V6 và `lesen`, `schreiben`, `sprechen` của mẫu cũ; chữ "Đủ sáu gói" thành "Đủ các gói".
