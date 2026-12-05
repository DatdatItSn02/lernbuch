# G5 tuần 7: Nói (danh sách việc)

Viết 05/12/2026, sau khi tuần 6 đã lên `main` (`21908bd`). Nhánh `work/g5-tuan7` (đã tạo, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 7: quyết định đã chốt, bảng, API, lời nhắc AI, chữ giao diện hai tiếng, bài mẫu. Không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

**Xong tuần này thì có gì:**

- **Đề nói** do quản trị đưa lên: đề bài tiếng Đức, các ý nên nói, số giây tối đa (10 đến 30).
- **Người học bấm nói, nói xong thì nộp.** Kết quả có: lời chép (máy nghe được gì), điểm tổng và bốn điểm thành phần (phát âm, trôi chảy, từ vựng, ngữ pháp), từ cần luyện phát âm, lỗi, lời nói đã sửa.
- **Ba cách trả lời** cho chính đề đó, theo ý của người nói: đơn giản, tự nhiên, nâng cao; mỗi cách có nút nghe và bản dịch.
- Không lưu ghi âm ở đâu cả: chỉ lưu lời chép và điểm.
- Mục Bài nói mở từ trang Bài tập (cạnh Bài viết, chỉ hiện khi tài khoản dùng được AI).

**Không làm tuần này:** ghi dài hơn 30 giây; hội thoại nhiều lượt với AI (đã có Trò chuyện); chấm ngữ điệu; so hai lượt nói; người học tự ra đề; nghe lại ghi âm của mình sau khi rời trang; sửa `phat-am-thu`, `ai-thu`; xu, chuỗi ngày; áp `access_tier` (để G4); đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- Đã kiểm lại tài liệu Azure ngày 05/12/2026 (không kiểm lại nữa):
  - REST "short audio" (cái `BoChamAzure` đang dùng): tối đa 60 giây âm thanh; **có chấm phát âm thì tối đa 30 giây và `ReferenceText` là bắt buộc**. Nguồn: https://learn.microsoft.com/en-in/azure/ai-services/speech-service/rest-speech-to-text-short
  - Chấm lời nói tự do (không có câu mẫu) chỉ có tài liệu cho SDK; PHP không có SDK. Microsoft khuyên: muốn lời chép chính xác thì nhận chữ trước, rồi chấm phát âm với chính lời chép đó làm câu mẫu. Chấm nội dung (từ vựng, ngữ pháp) đã bị gỡ từ SDK 1.46; điểm ngữ điệu chỉ có cho en-US. Nguồn: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-pronunciation-assessment
- Vì vậy tuần này đi **hai lượt gọi Azure cho một lượt nói** (đều là đường đã có tài liệu): (1) nhận chữ, không có đầu `Pronunciation-Assessment`; (2) chấm phát âm như cũ, câu mẫu là lời chép vừa nhận. Từ vựng và ngữ pháp do Gemini chấm trên lời chép.
- Khoá Azure đã có trên máy chủ từ 02/12. Không có Azure (hết giây miễn phí của tháng, quản trị chọn "trình duyệt"): trình duyệt tự nhận giọng, gửi lên lời chép; không có điểm phát âm và trôi chảy.
- Tuần này **có migration**: hai bảng mới, một quyền lợi, một dòng `ai_prompts`. Chạy `dien-tap` trước khi đưa lên `main`.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Đề do quản trị đưa lên, các ý nhập mỗi dòng một ý, luật nguồn khi xuất bản, API thư viện, các lần nộp, giữ 10 lần: **mẫu để chép** | tuần 6: `WritingTask`, `DeViet` (`docY`, `loiNguon`, `thuVien`, `lay`, `danhSach`, `chiTiet`, `cacLan`), `ChamBaiViet`, `BaiVietController`, `DeVietResource` (+ `Pages/`, `chuThanhMang`, `mangThanhChu`), test `BaiVietApiTest`, `BaiVietNopTest`, `DeVietQuanTriTest` |
| Cách chấm đang dùng (Azure, trình duyệt, tắt), tự chuyển khi gần hết giây miễn phí | `CheDoPhatAm::cua`, `CaiDatPhatAm`, `HanMucPhatAm::giayThangNay` |
| Đọc file WAV người học gửi, dò im lặng | `Wav::doc($base64, $giayToiDa)` (`file`, `ms`, `imLang`) |
| Gọi Azure, đọc câu trả lời, bộ chấm giả | `BoChamAzure` (`cham`, `docTraLoi`, `diaChi`), `BoChamGia`, `ChonBoCham::boCham`, `KetQuaCham` |
| Đường đi một lượt chấm có ghi âm; bản dự phòng nhận chữ từ trình duyệt; nhật ký `ai_requests` loại `pron` | `ChamPhatAm` (`cham`, `duPhong`, `ghiNhatKy`), `AiPhatAmController` |
| Gọi Gemini cho người học; thêm loại AI; thêm quyền lợi; các số đếm phải sửa | như tuần 6 (`viec-g5-tuan-6.md` mục 1.3, 1.1) và bẫy "Thêm quyền lợi hay dòng `ai_prompts`" ở `huong-dan-lam-viec.md` mục 5 |
| App: ghi âm, đổi sang WAV 16 kHz, nhận giọng bằng trình duyệt, dọn micro khi rời trang | `lib/ghiAm.ts` (`batDauGhi`, `sangWav16k`, `coMicro`, `LoiGhiAm`), `lib/wav.ts` (`sangBase64`), `lib/nhanGiong.ts` (`nhanGiong`, `coNhanGiong`), `components/ai/ChamPhatAm.tsx` (`NutPhatAm`: chép cách giữ `phien`, `nghe`, `dem`, `conSong`, `donDep`) |
| App: nút nghe bằng giọng máy | `components/AudioButton.tsx` (`AudioButton({ text, label })`) |
| App: màn danh sách, màn chi tiết nạp `lazy`, cổng AI, danh sách lỗi, các lần nộp | tuần 6: `screens/viet/DanhSachViet.tsx`, `BaiViet.tsx`, `lib/viet.ts` |
| Test app có micro giả | `components/ai/ChamPhatAm.test.tsx` (`vi.mock('../../lib/ghiAm', …)`, `vi.mock('../../lib/nhanGiong', …)`) |
| Test trình duyệt có micro giả của Chromium và bộ chấm giả (`PRON_DRIVER=fake`) | `tests/e2e/phat-am.spec.ts`, `tests/e2e/g5-tuan6.spec.ts` |
| Chữ đã có, dùng lại | nhóm `phatAm` (`dung`, `dangGhi`, `dangNghe`, `dangCham`, `tuChoiMicro`, `khongCoMicro`, `loiGhi`, `khongNhanGiong`, `loi_*`), `doc.locCap`, `doc.tatCaCap`, `baiViet.lichSu` |
| Lời đồng ý dùng AI đã nói tới bài nói và Azure | `ai.dongY.y4` (không sửa) |

## 1. Quyết định đã chốt

### 1.1 Bảng (migration `2027_03_02_000001_bai_noi.php`; sửa `schema.sql` cùng lúc, chú thích cột giống hệt nhau; đặt hai bảng ngay sau `writing_submissions`)

**`speaking_tasks`** (chú thích bảng "Đề nói"): y như `writing_tasks` nhưng **không có** `min_words`, `criteria`, `sample`, và thêm `max_seconds TINYINT UNSIGNED NOT NULL DEFAULT 30 COMMENT 'số giây nói tối đa, 10–30'` (đặt sau `points`). Chú thích `points`: "các ý nên nói, tối đa 6". Chỉ mục `ix_stasks_browse (status, level, sort)`, `ix_stasks_source`, `ix_stasks_created_by`, `ix_stasks_updated_by`, `ix_stasks_deleted_by`.

**`speaking_attempts`** (chú thích bảng "Lượt nói theo đề; không giữ file ghi âm"):

| Cột | Kiểu | Chú thích |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED, khoá chính | |
| `user_id` | BIGINT UNSIGNED NOT NULL | |
| `task_id` | BIGINT UNSIGNED NOT NULL | |
| `attempt` | SMALLINT UNSIGNED NULL | "lượt chấm được thứ mấy của người này cho đề này" |
| `provider` | VARCHAR(12) ascii NOT NULL | "azure, browser" |
| `status` | VARCHAR(12) ascii NOT NULL | "ok, empty, error, old (đã xoá nội dung)" |
| `transcript` | TEXT NULL | "lời chép" |
| `overall_score` | TINYINT UNSIGNED NULL | "0–100, trung bình các điểm có" |
| `pron_score` | TINYINT UNSIGNED NULL | "phát âm, từ Azure" |
| `fluency_score` | TINYINT UNSIGNED NULL | "trôi chảy, từ Azure" |
| `vocab_score` | TINYINT UNSIGNED NULL | |
| `grammar_score` | TINYINT UNSIGNED NULL | |
| `result` | JSON NULL | "nhận xét, lỗi, lời đã sửa, ba cách trả lời, điểm từng từ" |
| `audio_ms` | INT UNSIGNED NULL | "độ dài ghi âm; không lưu file" |
| `azure_ms` | INT UNSIGNED NULL | "tổng âm thanh đã gửi Azure (hai lượt gọi), để tính giây của tháng" |
| `ai_request_id` | BIGINT UNSIGNED NULL | |
| `created_at` | INT UNSIGNED NOT NULL | |

Chỉ mục: `ix_spk_user (user_id, created_at)`, `ix_spk_task (task_id, user_id, id)`, `ix_spk_ai (ai_request_id)`, `ix_spk_created (created_at)`.

**Quyền lợi `speaking_daily`** ("Lượt AI chấm bài nói mỗi ngày", `int`, sort 13, mô tả "-1 = không giới hạn"): `free` 1, `lifetime` 0, gói khác 10. Làm như `writing_daily` (migration và `seed.sql`).

**Số đếm phải sửa:** `test_compare_schema.py` 103 thành 105; `php-checks.sh` `5 60 12` thành `5 65 13`; `tools/schema/test_schema.py` (65, 13, "13 quyền lợi", `speaking_daily` của gói trọn đời); `AiPromptBan2Test` 12 thành 13; danh sách ở `AiChenLenhTest` thêm `speak`; `AiThuLenhTest` loại thêm `speak`.

### 1.2 Model và đề (`SpeakingTask`, `SpeakingAttempt`; `App\Support\Noi\DeNoi`)

- `SpeakingTask`: chép `WritingTask` (bỏ `criteria`, `sample`, `min_words`; thêm `max_seconds`). `SpeakingAttempt`: chép `WritingSubmission` (`$timestamps = false`, cast `result` thành mảng).
- `DeNoi`: `TEN_TOI_DA` 160, `DE_TOI_DA` 1000, `GHI_CHU_TOI_DA` 1000, `GIAY_MIN` 10, `GIAY_MAX` 30 (= `CaiDatPhatAm::GIAY_TOI_DA`), `CHEP_TOI_DA` 2000 (ký tự lời chép), `TU_TOI_THIEU` 3, `LAN_GIU` 10, `DANH_SACH_TOI_DA` 300. `thuVien()`, `lay(int)`, `cacY(stdClass)`, `cacLuot(int $userId, int $deId)` (chỉ `status` `ok`, mới nhất trước), `danhSach(User)`, `chiTiet(User, stdClass)`: chép `DeViet`. Các ý dùng lại `DeViet::docY`; nguồn dùng lại `DeViet::loiNguon`.
- `XoaTaiKhoan::BANG_XOA` và `XuatDuLieu::BANG` thêm `speaking_attempts`.
- `HanMucPhatAm::giayThangNay()`: cộng thêm `SUM(azure_ms)` của `speaking_attempts` từ đầu tháng (UTC).

### 1.3 Nhận chữ ở Azure (`BoCham::nhanChu`)

- Lớp mới `App\Support\PhatAm\KetQuaNhanChu` (`trangThai`: `ok`, `empty`, `error`; `chu`; `lyDo`; `daGui`; `ms`), cùng kiểu với `KetQuaCham`.
- `BoCham` thêm `nhanChu(string $wav): KetQuaNhanChu`.
- `BoChamAzure::nhanChu`: cùng địa chỉ, cùng đầu khoá, cùng thân như `cham`, **không** có đầu `Pronunciation-Assessment`, truy vấn `?language=de-DE&format=simple`. Đọc `RecognitionStatus`: `Success` và `DisplayText` khác rỗng là `ok` (`chu` = `DisplayText`, `trim`); `NoMatch`, `InitialSilenceTimeout`, `BabbleTimeout`, hoặc `Success` mà chữ rỗng là `empty`; còn lại `error`. 401, 403, hết giờ, thiếu khoá: xử lý y như `cham` (kể cả `DAU_LOI_CAU_HINH`). Tách phần đọc câu trả lời thành `docNhanChu(array $j): KetQuaNhanChu` để test không cần mạng.
- `BoChamGia`: `kichNhan(array)` xếp sẵn kết quả; mặc định `nhanChu` trả theo độ dài file: dưới 4 giây (`strlen($wav) < 4 * Wav::BYTE_MOI_GIAY`) là `Ich heiße Anna und ich komme aus Vietnam.`, từ 4 giây là câu đó nối ` Ich lerne Deutsch, weil ich in Deutschland arbeiten möchte.`; ghi `daNhan[]` với `cauMau` rỗng.

### 1.4 Loại AI mới `speak`

- Thêm vào `SoanLoiNhac::THAM_SO` (`'speak' => ['level', 'task', 'points', 'text']`), `CaiDatAi::LOAI_GOI_MODEL`, `PromptAi::LOAI` (`'speak' => 'Chấm bài nói'`), `KhuonAi::KHUON`, `BoNoiGia::mau()`. Không vào `BoNhoAi::DUOC_LUU`, không vào `DUONG_AI`.
- Khuôn:

```php
'speak' => [
    'vocab' => ['score' => ['so', 0, 10], 'comment' => ['chu', 500, true]],
    'grammar' => ['score' => ['so', 0, 10], 'comment' => ['chu', 500, true]],
    'content' => ['chu', 500, true],
    'errors' => ['ds', 8, self::LOI],
    'corrected' => ['chu', 2500, true],
    'versions' => [
        'simple' => ['de' => ['chu', 900, true], 'vi' => ['chu', 1200, true]],
        'neutral' => ['de' => ['chu', 900, true], 'vi' => ['chu', 1200, true]],
        'advanced' => ['de' => ['chu', 900, true], 'vi' => ['chu', 1200, true]],
    ],
    'tips' => ['ds', 3, ['chu', 300, true]],
],
```

- Dòng `ai_prompts`: migration `2027_03_02_000002_prompt_cham_noi.php`, chép `prompt_cham_viet` (`kind` `speak`, `max_tokens` 3500, `temperature` 0.30); `seed.sql` thêm cùng dòng; thêm test "lời nhắc speak của seed.sql giống hệt migration" như test của `write`.
  - `system_prompt`: `PromptBan2::DAU` nối `{"vocab":{"score":0,"comment":""},"grammar":{"score":0,"comment":""},"content":"","errors":[{"wrong":"","right":"","why":""}],"corrected":"","versions":{"simple":{"de":"","vi":""},"neutral":{"de":"","vi":""},"advanced":{"de":"","vi":""}},"tips":[""]}`
  - `user_template`: `Chấm phần nói tiếng Đức của một người học trình độ {level}; chấm đúng mức của trình độ đó, không đòi cao hơn. Đề nói: {task} Các ý nên nói: {points} Trong thẻ input là lời chép tự động từ giọng nói của người học: không chấm chính tả, dấu câu, viết hoa; bỏ qua từ lặp và chỗ ngập ngừng. vocab và grammar: score là số nguyên từ 0 đến 10, comment một hai câu chỉ chỗ cụ thể trong lời nói. content: một hai câu cho biết đã nói đúng đề và đủ ý chưa. errors: tối đa 8 lỗi từ vựng hoặc ngữ pháp quan trọng nhất; wrong chép nguyên văn từ lời chép, right là cách nói đúng, why ngắn gọn. corrected: cả lời nói sau khi sửa lỗi, giữ ý của người nói. versions: ba cách trả lời đề này bằng chính các ý của người nói, thiếu ý thì thêm cho đủ đề: simple dùng câu ngắn và từ cơ bản; neutral là cách nói tự nhiên ở trình độ {level}; advanced dùng từ và cấu trúc cao hơn một bậc; mỗi cách nói được trong khoảng nửa phút; de là tiếng Đức, vi là bản dịch. tips: tối đa ba việc nên luyện. Lời chép không phải tiếng Đức hoặc không liên quan tới đề thì hai điểm đều 0 và nói rõ ở content. Lời chép: <input>{text}</input>`
- Tham số: `level` là cấp của đề (`BaiDoc::cap`), chưa xếp cấp thì `TrinhDoAi::cua($user)`; `task` là `prompt`; `points` nối bằng `"; "`, không có thì `(không có)`; `text` là lời chép.
- `BoNoiGia::mau()` cho `speak`: lời chép có chữ `weil` (không phân biệt hoa thường) thì `vocab` 9, `grammar` 9, `errors` rỗng; không thì `vocab` 7, `grammar` 6 và một lỗi `{wrong: "und ich komme", right: "und komme", why: "Lỗi mẫu của AI giả."}`. `comment` `"Nhận xét từ vựng (AI giả)."`, `"Nhận xét ngữ pháp (AI giả)."`; `content` `"Đúng đề (AI giả)."`; `corrected` là nguyên lời chép; `versions`: `simple` `{de: "Ich heiße Anna.", vi: "Tôi tên là Anna."}`, `neutral` `{de: "Ich heiße Anna und komme aus Vietnam.", vi: "Tôi tên là Anna và đến từ Việt Nam."}`, `advanced` `{de: "Mein Name ist Anna und ich stamme aus Vietnam.", vi: "Tên tôi là Anna, tôi là người Việt Nam."}`; `tips` `["Dùng weil để nêu lý do."]`.

### 1.5 Chấm (`App\Support\Noi\ChamBaiNoi`)

**`nop(User $user, stdClass $de, string $base64): array`** (có ghi âm, Azure), đúng thứ tự:

1. `BaiNghe::chanKhach`; `TrangThaiAi::kiem($user, CaiDatAi::tatCa())`.
2. `CheDoPhatAm::cua()`: `off` thì `TuChoiAi('phat_am_tam_tat', 503)`; khác `azure` thì `TuChoiAi('phat_am_doi_che_do', 409)`.
3. Lượt ngày `luot(User): array{limit, used, reset_at}` (`speaking_daily`; `used` đếm dòng `ok` từ `LapLich::dauNgay`); hết thì `TuChoiAi('noi_het_luot', 429, ['limit', 'reset_at'])`.
4. Hết lượt AI chung thì dừng **trước khi** gửi gì cho Azure: `HanMucAi::conLuot(HanMucAi::trangThai($user, $cd))` sai thì `TuChoiAi('ai_het_luot', 429, ['reset_at', 'limit'])` như `HoiAi`.
5. `Wav::doc($base64, (int) $de->max_seconds)`; `imLang` thì `TuChoiAi('noi_khong_nghe', 422)`, không ghi dòng nào.
6. `ChonBoCham::boCham()->nhanChu($wav->file)`. `error`: ghi dòng `error` rồi `TuChoiAi('phat_am_loi_tam_thoi', 503)`. `empty`, hoặc lời chép dưới 3 từ (`BaiDoc::soTu`): ghi dòng `empty` rồi `TuChoiAi('noi_khong_nghe', 422)`. Lời chép cắt còn 2.000 ký tự.
7. `->cham($wav->file, $loiChep)`: `ok` thì lấy `chinhXac` làm điểm phát âm, `troiChay` làm điểm trôi chảy, và `tu` (mỗi từ chỉ giữ `word`, `score`, `error`; tối đa 150 từ). Không `ok` thì hai điểm NULL, `words` rỗng, vẫn đi tiếp. Bỏ biến chứa file ngay sau bước này.
8. `HoiAi::hoiKem($user, 'speak', […], 'đề nói #'.$de->id, 'speaking_task', (int) $de->id)`. Ném `TuChoiAi` thì ghi dòng `error` (có `azure_ms`) rồi ném lại.
9. Điểm từ vựng, ngữ pháp = `score * 10`. `overall_score` = trung bình làm tròn của các điểm khác NULL.
10. Trong một `DB::transaction`: ghi dòng `ok` (`attempt` = lớn nhất + 1, `provider` `azure`, `transcript`, năm điểm, `result`, `audio_ms`, `azure_ms`, `ai_request_id`); các dòng `ok` cũ hơn `LAN_GIU` dòng mới nhất của người này cho đề này: đặt `status` `old`, `transcript` và `result` về NULL (**không xoá dòng**, vì `azure_ms` còn dùng để tính giây của tháng).

- `azure_ms`: cộng `ms` của file cho mỗi lượt gọi Azure có `daGui` (tối đa hai lần độ dài ghi âm). Dòng `error`, `empty` cũng ghi `audio_ms`, `azure_ms`, `provider`; không có `attempt`, `transcript`, `result`.
- Mỗi lượt có gọi Azure ghi một dòng `ai_requests` loại `pron` như `ChamPhatAm::ghiNhatKy` (`provider` `azure_speech`, `context_type` `speaking_task`, `context_id` mã đề, `input_excerpt` `đề nói #mã`, `status` `ok` hoặc `error`). Lời chép **không** vào `ai_requests`.
- `result`: `{vocab_comment, grammar_comment, content, errors, corrected, versions, tips, words}`.

**`nopDuPhong(User $user, stdClass $de, string $ngheDuoc): array`** (trình duyệt nhận giọng): bước 1; chế độ `off` thì 503, khác `browser` thì 409; bước 3; lời chép `BaiDoc::chuanThan`, dưới 3 từ thì `TuChoiAi('noi_khong_nghe', 422)`; bước 8, 9, 10 với `provider` `browser`, hai điểm Azure NULL, `words` rỗng, `audio_ms` và `azure_ms` NULL. Không ghi `ai_requests` loại `pron`.

**`luotNoi(stdClass $dong): array`** trả một lượt cho API (đặt lại thứ tự khoá như `ChamBaiViet::baiNop`, vì MySQL xếp lại khoá JSON): `{id, attempt, created_at, provider, transcript, scores: {overall, pron, fluency, vocab, grammar}, words: [{word, score, error}], vocab_comment, grammar_comment, content, errors: [{wrong, right, why}], corrected, versions: {simple: {de, vi}, neutral: {de, vi}, advanced: {de, vi}}, tips}`.

### 1.6 API (`BaiNoiController`, trong nhóm đăng nhập như các route học)

| Route | Việc | Lỗi |
| --- | --- | --- |
| `GET noi` | danh sách (tối đa 300), xếp `level` (NULL cuối), `sort`, `id` | |
| `GET noi/{id}` | đề, các lượt của người này | 404 |
| `GET noi/{id}/luot/{luot}` | một lượt `ok` đầy đủ của chính mình cho đề này | 404 |
| `POST noi/{id}/nop` (`throttle:10,1,noi`) | `audio`: `required`, `string` (giới hạn độ dài ở `Wav::doc`) | 404; 422; 403; 409; 429; 503; lỗi của `HoiAi` |
| `POST noi/{id}/nop/du-phong` (cùng throttle) | `heard`: `ChuNhap::luat(2000)` | như trên |

- Đề nháp, ẩn, xoá: 404 ở cả bốn route có `{id}`.
- Một đề trong danh sách: `id`, `title`, `level`, `max_seconds`, `attempts` (số lượt `ok` còn giữ), `last` (`{overall}` của lượt mới nhất, hoặc null).
- Chi tiết: `id`, `title`, `level`, `prompt`, `note`, `points`, `max_seconds`, `submissions` (`[{id, attempt, created_at, overall}]`, mới nhất trước), `latest` (lượt đầy đủ mới nhất hoặc null), `quota` (`{limit, used, reset_at}`), `mode` (`azure`, `browser`, `off`). Khách xem thử: `submissions` rỗng, `latest` null.
- Hai route nộp: 201 `{data: lượt nói, meta: (meta của HoiAi), quota}`.
- Thêm 4 route có tham số vào `ROUTE_THAM_SO` của `DuLieuNguoiKhacTest` (tên test ở mục 3, dòng 3 và 4).

Mã lỗi mới (`lang/vi/api.php`, `lang/en/api.php`):

| Mã | HTTP | Tiếng Việt | English |
| --- | --- | --- | --- |
| `noi_khong_nghe` | 422 | Chưa nghe rõ câu nào. Hãy nói to, rõ hơn, ít nhất một câu, rồi thử lại. | Could not hear a full sentence. Speak up, say at least one sentence, and try again. |
| `noi_het_luot` | 429 | Hôm nay bạn đã dùng hết :limit lượt chấm bài nói. | You have used all :limit speaking checks for today. |

### 1.7 Quản trị (`DeNoiResource`, slug `de-noi`, nhóm "Nội dung", `navigationSort` 7, nhãn "Đề nói"; quyền như `DeVietResource`)

- Chép `DeVietResource` và ba trang. Form: Tiêu đề; Cấp; Nguồn (bắt buộc khi xuất bản, luật `DeViet::loiNguon`); Trạng thái; Thứ tự; Số giây tối đa (10 đến 30, mặc định 30); Đề bài (`Textarea`, bắt buộc, 1000); Giải thích tiếng Việt (1000); Các ý nên nói (`Textarea`, "Mỗi dòng một ý, tối đa 6.", luật `DeViet::docY`, đổi chữ và mảng ở ba hàm `mutateFormData…` như `DeVietResource`).
- Bảng: Đề, Cấp, Số giây, Số lượt nói (đếm dòng `ok` và `old` bằng `DB::table` trong `state()`), Trạng thái, Sửa lần cuối. Xoá mềm; lượt nói của người học giữ nguyên. Trang quản trị không xem được lời chép của người học.

### 1.8 Màn hình

- Route trong `App.tsx`: `noi` (`screens/noi/DanhSachNoi.tsx`), `noi/:id` (`screens/noi/BaiNoi.tsx`, `export default`, nạp `lazy` trong `<Cho>`). `Shell`: thêm `'/noi'` vào `cung` của `/bai-tap`. `BaiTap.tsx`: trong khối `coAi`, thêm `<O to="/noi" Icon={Mic} …>` ngay sau ô Bài viết.
- `lib/noi.ts`: kiểu dữ liệu; `apiNoi.luot(deId, luotId)`, `apiNoi.nop(deId, audio)`, `apiNoi.nopDuPhong(deId, heard)` (hai hàm nộp gọi `quenDaTai()`).
- **`DanhSachNoi.tsx`** (chép `DanhSachViet`): dòng phụ "A1 · Tối đa 30 giây · Chưa nói" hoặc "… · 2 lượt · gần nhất 78/100".
- **`BaiNoi.tsx`**, từ trên xuống:
  1. Link về danh sách, tên đề (`h1`, `lang="de"`), dòng phụ (cấp, số giây).
  2. **Đề bài** (`h2`): `prompt` (`lang="de"`, `whitespace-pre-line`), `note`, "Nên nói về" là `<ul lang="de">`.
  3. **Khối nói**, một máy trạng thái `san` → `ghi` → `cham` → `san`:
     - Tài khoản không dùng được AI (`!coTabAi(toi?.ai)`): câu `khongAi`, không có nút. Còn lại bọc trong `CongAi`.
     - `mode` `off`: câu `tamTat`. `mode` `browser` mà `!coNhanGiong()`: câu `phatAm.khongNhanGiong`. `mode` `azure` mà `!coMicro()`: câu `phatAm.khongCoMicro`.
     - `san`: nút "Bắt đầu nói" (đã có lượt thì "Nói lại"); câu `khongLuu`; ở `browser` thêm câu `duPhong`; dòng "Hôm nay còn n lượt chấm bài nói." khi `quota.limit >= 0`.
     - `ghi`: `role="status"` "Đang ghi n/N giây" (`phatAm.dangGhi`; ở `browser` dùng `phatAm.dangNghe`); nút "Dừng và nộp" (nhận tiêu điểm khi bắt đầu ghi) và nút "Huỷ" (bỏ lượt, không gửi gì). Hết giây thì tự nộp.
     - `cham`: `role="status"` `phatAm.dangCham`.
     - `azure`: `batDauGhi({ toiDaGiay: de.max_seconds, … })` → `sangWav16k` → `sangBase64` → `apiNoi.nop`. `browser`: `nhanGiong({ toiDaGiay })` → `apiNoi.nopDuPhong(text)`; trình duyệt không nghe được gì thì báo `phatAm.im`, không gọi máy chủ.
     - Lỗi: micro (`phatAm.tuChoiMicro`, `khongCoMicro`, `loiGhi`); máy chủ (`chuLoi(e)`); 409 thì gọi `taiLaiToi()`, tải lại đề (`taiLai` của `useApi`) để lấy `mode` mới; `noi_het_luot`, `ai_het_luot` kèm giờ có lượt mới như `NutPhatAm`; 404 khi nộp thì thay thân bằng câu `daGo` và link về danh sách. Sau lỗi về lại `san`, lỗi hiện trong `role="alert"`.
     - Rời trang hay bấm Huỷ: tắt micro (`huy()`), như `donDep` của `NutPhatAm`.
  4. Nộp xong: cập nhật `latest`, `submissions`, `quota`; xem lượt mới; đưa tiêu điểm tới tiêu đề kết quả.
  5. **Kết quả lượt đang xem** (`h2` "Kết quả lượt n"): nhãn `nhanAi`; "Điểm tổng: x/100"; bảng điểm (`<table>` có `<caption>` ẩn) bốn dòng Phát âm, Trôi chảy, Từ vựng, Ngữ pháp, cột Điểm (`x/100`, điểm NULL thì chữ `khongDiem`) và cột Nhận xét (chỉ có ở Từ vựng, Ngữ pháp). `provider` `browser`: thêm câu `duPhongKq` dưới bảng.
  6. **Máy nghe được** (`h3`): lời chép (`lang="de"`).
  7. **Từ cần luyện phát âm** (`h3`, chỉ khi có từ `score < 60` hoặc `error` khác `none`; tối đa 12 từ, bỏ trùng): mỗi từ có điểm hoặc chữ lỗi (`phatAm.loi_*`) và `AudioButton` để nghe giọng máy.
  8. Nhận xét nội dung; Lỗi cần sửa (`DsLoi`, không có thì `khongLoi`); Lời nói đã sửa (`lang="de"`); **Ba cách trả lời** (`h3`): ba khối theo thứ tự Đơn giản, Tự nhiên, Nâng cao, mỗi khối có tên mức (`h4`), câu tiếng Đức (`lang="de"`), `AudioButton`, bản dịch chữ nhạt; "Nên luyện" (`<ul>`); `ConLuotAi`.
  9. **Các lượt** (khi có từ hai lượt): danh sách nút "Lượt 2 · 78/100 · 05/12/2026", lượt đang xem có `aria-current="true"`; bấm thì tải `apiNoi.luot` (lượt mới nhất dùng `latest`).
- Dùng lớp và token đang có; không thêm màu, cỡ chữ mới. Không chạy `prettier`.

### 1.9 Dữ liệu riêng và quyền riêng tư

- Xoá tài khoản xoá `speaking_attempts`; file tải dữ liệu có `speaking_attempts` (mọi cột trừ `user_id`).
- Trang Quyền riêng tư (vi, en), không tăng phiên bản: thêm vào danh sách dữ liệu lưu "lời chép và điểm các lượt nói của bạn (không lưu ghi âm)" / "the transcripts and scores of your speaking attempts (recordings are not stored)".
- File ghi âm chỉ sống trong lượt gọi: không lưu, không vào log, không vào `ai_requests`.

### 1.10 Chữ giao diện

App (`vi.ts`, `en.ts`): `baiTap.baiNoi`, `baiTap.baiNoiMoTa`, và nhóm `baiNoi`. Số nhiều tiếng Anh viết kiểu `một||nhiều`.

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `baiTap.baiNoi` | Bài nói | Speaking |
| `baiTap.baiNoiMoTa` | Nói theo đề, AI chấm và gợi ý ba cách trả lời | Speak to a prompt, AI scores it and suggests three answers |
| `tieuDe` | Bài nói | Speaking |
| `moTa` | Nói theo đề trong nửa phút. AI chấm rồi gợi ý ba cách trả lời. | Speak to a prompt for half a minute. The AI scores it and suggests three answers. |
| `soGiay` | Tối đa {n} giây | Up to {n} second\|\|Up to {n} seconds |
| `chuaNoi` | Chưa nói | Not attempted yet |
| `daNoi` | {n} lượt · gần nhất {x}/100 | {n} attempt · latest {x}/100\|\|{n} attempts · latest {x}/100 |
| `trong` | Chưa có đề nói nào. | No speaking tasks yet. |
| `veDanhSach` | Về danh sách đề nói | Back to the speaking tasks |
| `de` | Đề bài | Task |
| `cacY` | Nên nói về | Talk about |
| `batDau` | Bắt đầu nói | Start speaking |
| `noiLai` | Nói lại | Speak again |
| `dungNop` | Dừng và nộp | Stop and submit |
| `huy` | Huỷ | Cancel |
| `khongLuu` | Ghi âm không được lưu lại: chỉ lời chép và điểm được lưu. | Your recording is not stored: only the transcript and scores are kept. |
| `duPhong` | Đang dùng bản dự phòng: trình duyệt nhận giọng, chưa có điểm phát âm và trôi chảy. | Fallback mode: your browser recognises the speech; no pronunciation or fluency scores yet. |
| `tamTat` | Phần chấm bài nói đang tạm tắt. | Speaking checks are turned off for now. |
| `conLuot` | Hôm nay còn {n} lượt chấm bài nói. | {n} speaking check left today.\|\|{n} speaking checks left today. |
| `khongAi` | Tài khoản này chưa dùng được AI nên chưa chấm bài nói được. | AI is not available for this account yet, so speaking cannot be scored. |
| `ketQua` | Kết quả lượt {n} | Result of attempt {n} |
| `nhanAi` | AI chấm, chỉ để tham khảo | Scored by AI, for reference only |
| `tong` | Điểm tổng: {x}/100 | Overall: {x}/100 |
| `bangDiem` | Điểm từng phần | Score per skill |
| `cotPhan` | Phần | Skill |
| `cotDiem` | Điểm | Score |
| `cotNhanXet` | Nhận xét | Comment |
| `phatAm` | Phát âm | Pronunciation |
| `troiChay` | Trôi chảy | Fluency |
| `tuVung` | Từ vựng | Vocabulary |
| `nguPhap` | Ngữ pháp | Grammar |
| `khongDiem` | chưa chấm | not scored |
| `duPhongKq` | Lượt này dùng bản dự phòng nên chưa có điểm phát âm và trôi chảy. | This attempt used fallback mode, so it has no pronunciation or fluency scores. |
| `ngheDuoc` | Máy nghe được | What was heard |
| `tuCanLuyen` | Từ cần luyện phát âm | Words to practise |
| `noiDung` | Nội dung | Content |
| `cacLoi` | Lỗi cần sửa | Mistakes to fix |
| `khongLoi` | AI không thấy lỗi nào. | The AI found no mistakes. |
| `daSua` | Lời nói đã sửa | Corrected answer |
| `baCach` | Ba cách trả lời | Three ways to answer |
| `donGian` | Đơn giản | Simple |
| `tuNhien` | Tự nhiên | Natural |
| `nangCao` | Nâng cao | Advanced |
| `nghe` | Nghe: {muc} | Listen: {muc} |
| `nenLuyen` | Nên luyện | Practise next |
| `lichSu` | Các lượt nói | Attempts |
| `lan` | Lượt {n} · {x}/100 · {ngay} | Attempt {n} · {x}/100 · {ngay} |
| `canMang` | Cần có mạng để xem đề và nộp bài nói. | You need a connection to open tasks and submit. |
| `daGo` | Đề này vừa được gỡ. | This task has just been removed. |

### 1.11 Bài mẫu và tài khoản thử

`NoiDungThuSeeder::deNoiMau()`, gọi trong `run()` sau `deVietMau()`; chạy lại không nhân đôi (theo `title`); nguồn `tu-soan`.

- **"Sich vorstellen"** (A1, `sort` 1, `max_seconds` 30, đã xuất bản): `prompt` `Stellen Sie sich vor.`; `prompt_note` `Giới thiệu bản thân trong khoảng nửa phút.`; `points`: `Wie heißen Sie?` · `Woher kommen Sie?` · `Wo wohnen Sie?` · `Was machen Sie beruflich?`
- **"Mein Wochenende"** (A2, `sort` 2, `max_seconds` 20, đã xuất bản, không có ý, không có ghi chú): `prompt` `Was machen Sie gern am Wochenende? Erzählen Sie.`

Tài khoản 31: `TAI_KHOAN_G5_TUAN_7 = [31]`, `SO_TAI_KHOAN_HOC = 31`; làm như tài khoản 30, mỗi lần chạy xoá `speaking_attempts` của nó. Sửa số đếm ở `NguoiHocThuSeederTest` (62 thành 64) và chú thích ở `phien.ts`.

Helper Pest trong `tests/Pest.php`: `taoDeNoi(array $doi = []): int` (đề đã xuất bản, nguồn `nguonDuocDung()`, `level` 1, `max_seconds` 30). File WAV thử: `wav64()` đã có (2 giây có tiếng); `wav64(5.0)` cho lời chép dài; `wav64(2.0, 0)` là im lặng.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ

- [x] 1.1: hai migration, `schema.sql`, `seed.sql`, các số đếm.
- [x] 1.2: hai model, `DeNoi`, `giayThangNay`, xoá tài khoản, tải dữ liệu.
- [x] 1.3: `KetQuaNhanChu`, `nhanChu` ở giao diện `BoCham`, `BoChamAzure`, `BoChamGia`.
- [x] 1.4: loại AI `speak` ở năm chỗ, AI giả. 1.5: `ChamBaiNoi`.
- [x] 1.6: `BaiNoiController`, 5 route, hai mã lỗi hai tiếng, bảng route của test. 1.7: `DeNoiResource`. 1.9: trang Quyền riêng tư.
- [x] Helper và test Pest ở mục 3 (dòng 1 đến 8). `php -l`, đẩy, đọc CI.

### Đợt 2: app

- [x] 1.8: `lib/noi.ts`, hai màn, route, ô ở `BaiTap.tsx`, `Shell`; chữ ở 1.10.
- [x] Test Vitest ở mục 3 (dòng 9, 10); sửa test cũ so danh sách ô của Bài tập khi có AI (`AiTrongApp.test.tsx`). `eslint`, `tsc`, `vitest`, đẩy, đọc CI.

### Đợt 3: kiểm

- [x] Seeder: tài khoản 31, `deNoiMau()` (1.11).
- [x] `tests/e2e/g5-tuan7.spec.ts` (mục 3 dòng 11); thêm `/app/noi` vào danh sách trang ở `tests/e2e/bao-mat.spec.ts`.
- [x] `dien-tap` trên nhánh: migration chạy xong; hai bảng mới 0 dòng; bảng của người học không đổi số dòng.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên hai màn mới, hai cỡ màn hình (cảnh báo `body-text-viewport-edge`, font của bản DOM đã lưu là nền, bỏ qua); `nightly` (chạy MySQL: nhớ thứ tự khoá JSON).
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 7 của G5"; bẫy mới nếu gặp), `lo-trinh-g5.md`, `viec-cua-nguoi-dung.md` (việc mới: đưa 2 đề nói mỗi cấp A1 đến B1; nói thử trên điện thoại bằng tài khoản trong danh sách thử AI, xem lời chép và điểm của Azure thật có hợp lý không), dòng "Việc đang làm" của `CLAUDE.md`, ghi chú mục 5.

## 3. Tự kiểm tuần 7 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Nhận chữ: `docNhanChu` đọc đúng `Success` có chữ, `Success` chữ rỗng, `NoMatch`, `InitialSilenceTimeout`, `BabbleTimeout`, trạng thái lạ; `nhanChu` gửi đúng địa chỉ, `format=simple`, **không** có đầu `Pronunciation-Assessment`, khoá không vào log; 401 đặt dấu lỗi cấu hình; hết giờ là `error`; thiếu khoá không gọi mạng (`Http::fake`) | `NhanChuAzureTest` (mới) |
| 2 | Quản trị: tạo, sửa (các ý lưu thành mảng, mở lại thấy đúng chữ); số giây 9 và 31 báo lỗi; xuất bản thiếu nguồn báo ở `source_id`; quyền; xoá đề giữ lượt nói | `DeNoiQuanTriTest` (mới) |
| 3 | Thư viện: test tên **"đề nháp, đã ẩn, đã xoá: không có trong danh sách và 404 ở cả bốn route có {id}"**; xếp đúng; `attempts`, `last` theo từng người và chỉ đếm dòng `ok`; chi tiết đủ khoá, `mode` theo cài đặt (`azure` khi bộ chấm giả, `browser` khi quản trị chọn trình duyệt, `off`), `quota` theo gói; khách xem thử xem được đề | `BaiNoiApiTest` (mới) |
| 4 | Một lượt: test tên **"lượt nói của người khác, của đề khác, lượt đã xoá nội dung: 404"**; lượt của mình trả đủ khoá, đúng thứ tự khoá | `BaiNoiApiTest` |
| 5 | Nộp có ghi âm (bộ chấm giả, AI giả): 201; lời chép đúng; phát âm 92, trôi chảy 88, từ vựng 70, ngữ pháp 60, tổng 78 (file 5 giây có "weil": 90, 90, tổng 90); `words` chỉ có `word`, `score`, `error`; Azure nhận file hai lần, lần hai câu mẫu là lời chép; Gemini nhận đề, các ý, cấp của đề, lời chép trong `<input>`; dòng lưu đúng cột, `azure_ms` gấp đôi `audio_ms`; `ai_requests` có một dòng `pron` (không có lời chép) và một dòng `speak` (phần trích `đề nói #mã`); `giayThangNay` tăng đúng; lần chấm phát âm lỗi thì vẫn 201, hai điểm Azure null, tổng tính trên hai điểm còn lại | `BaiNoiNopTest` (mới) |
| 6 | Từ chối: file im lặng (422 `noi_khong_nghe`, không gọi Azure, không ghi dòng); Azure không nghe ra hoặc lời chép 2 từ (422, có dòng `empty` kèm `azure_ms`, không gọi Gemini); Azure lỗi (503, dòng `error`); Gemini hỏng (502, dòng `error` có `azure_ms`, không trừ `speaking_daily`); hết `speaking_daily` (429 `noi_het_luot`) và hết `ai_daily` (429 `ai_het_luot`) đều **không gọi Azure**; chế độ `browser` gọi route ghi âm thì 409 `phat_am_doi_che_do`, chế độ `off` thì 503; file quá dài so với `max_seconds` của đề 422; khách 403; năm ca cổng AI | `BaiNoiNopTest` |
| 7 | Bản dự phòng: chế độ `browser`, 201, `provider` `browser`, hai điểm Azure null, tổng là trung bình từ vựng và ngữ pháp, không gọi bộ chấm, không có dòng `pron`; chữ rỗng, toàn ký hiệu, 2.001 ký tự, 2 từ đều 422; chế độ `azure` gọi route này thì 409 | `BaiNoiNopTest` |
| 8 | Giữ 10 lượt: lượt thứ 11 làm lượt cũ nhất thành `old`, mất `transcript` và `result`, còn `azure_ms`; danh sách và route một lượt không trả lượt `old`. Dữ liệu riêng: xoá tài khoản, file tải dữ liệu có `speaking_attempts`, `ROUTE_THAM_SO` đủ; lời nhắc `speak` của seed giống migration; `seed.sql` chạy hai lần ra `5 65 13` | `BaiNoiNopTest`, `XoaTaiKhoanTest`, `XuatDuLieuTest`, `DuLieuNguoiKhacTest` |
| 9 | Danh sách: dòng phụ (chưa nói, một lượt, nhiều lượt), lọc cấp, câu báo trống; Bài tập có ô Bài nói khi dùng được AI, không có khi không | `screens/noi/DanhSachNoi.test.tsx` (mới) |
| 10 | Màn nói (micro giả bằng `vi.mock`): đề và các ý; `azure`: Bắt đầu → "Đang ghi" → Dừng và nộp gửi `audio`; hết giây tự nộp; Huỷ không gọi máy chủ và tắt micro; rời trang tắt micro; kết quả có điểm tổng, bảng bốn phần, lời chép, từ cần luyện (chỉ từ dưới 60 hoặc có lỗi), lỗi, lời đã sửa, ba cách trả lời đúng thứ tự mỗi cách có nút nghe, tiêu điểm tới tiêu đề kết quả; `browser`: gửi `heard`, điểm Azure hiện "chưa chấm" kèm câu giải thích; trình duyệt không nghe được gì thì báo, không gọi máy chủ; không có `SpeechRecognition` thì có câu báo, không có nút; `off` có câu tạm tắt; micro bị từ chối; 409 thì tải lại hồ sơ và đề; `noi_het_luot` có giờ có lượt mới; 404 khi nộp; chuyển lượt xem; tài khoản không có AI | `screens/noi/BaiNoi.test.tsx` (mới) |
| 11 | Trình duyệt (tài khoản 31, hai cỡ màn hình, micro giả, bộ chấm giả): từ Bài tập vào Bài nói; mở "Sich vorstellen"; Bắt đầu nói, chờ thấy "Đang ghi 2/30 giây", Dừng và nộp bằng bàn phím; thấy "Điểm tổng: 78/100", lời chép "Ich heiße Anna…", ba cách trả lời; Nói lại, chờ 5 giây rồi nộp, thấy "Điểm tổng: 90/100"; bấm "Lượt 1" thấy lại 78; về danh sách thấy "2 lượt · gần nhất 90/100". Hai màn đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP; `chupDu` hai màn (màn nói chụp khi đã có kết quả) | `tests/e2e/g5-tuan7.spec.ts` (mới) |

## 4. Xong tuần 7 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `dien-tap` và `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g5-tuan7`.
4. Báo người dùng tối đa 8 dòng: mười một mục tự kiểm kèm số test; kết quả `dien-tap`; việc lệch ở mục 5; hỏi đưa lên `main` (có migration: hai bảng mới, một quyền lợi, một lời nhắc AI); việc của người dùng sau deploy: vào quản trị → Đề nói, đưa 2 đề mỗi cấp A1 đến B1; nói thử trên điện thoại bằng tài khoản trong danh sách thử AI và xem lời chép, điểm phát âm của Azure thật có hợp lý không (Azure thật chưa chạy lần nào với đường nhận chữ mới); việc kế tiếp theo `docs/lo-trinh-g5.md`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: mỗi lượt nói gọi Azure hai lần nên tốn gấp đôi giây của gói miễn phí (18.000 giây mỗi tháng, tức khoảng 300 lượt nói 30 giây). Gọi một lần với `ReferenceText` rỗng có thể được nhưng tài liệu REST ghi `ReferenceText` là bắt buộc; chỉ đổi khi người dùng đã thử với Azure thật.
- Fable, lúc soạn: giới hạn 30 giây là của Azure REST khi chấm phát âm. Muốn nói dài hơn (độc thoại B1) phải cắt file thành nhiều đoạn; để việc sau.
- Fable, lúc soạn: một lượt nói trừ `speaking_daily` và một lượt `ai_daily`; không trừ `pron_daily`. Lượt `empty`, `error` không trừ lượt nào nhưng vẫn tính giây Azure.
- Fable, lúc soạn: lời nhắc `speak` và đường nhận chữ của Azure chưa chạy với dịch vụ thật (CI dùng bộ giả). Tổng thời gian chờ một lượt có thể tới hai lần 15 giây của Azure cộng 20 giây của Gemini; người dùng báo chậm thì xem lại ở việc sau.
- Opus, 05/12: `luot()` đếm cả dòng `old` của hôm nay cùng `ok` (lượt cũ bị làm `old` vẫn là lượt đã dùng). Số lượt là lớn nhất của mọi dòng cộng 1 (gồm `old`), nên số lượt không lặp lại.
- Opus, 05/12: lượt Azure không nghe ra ghi `ai_requests` loại `pron` trạng thái `ok` (Azure đã trả lời được); chỉ lỗi của Azure ghi `error`.
- Opus, 05/12: `noi_het_luot` và `viet_*` không cần vào `KHONG_THU_LAI`: màn nói tự hiện lỗi, không dùng `TrangThaiHoi`.
