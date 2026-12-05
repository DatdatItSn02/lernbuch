# G5 tuần 4: Nghe 2 (danh sách việc)

Viết 05/12/2026. Phần A người dùng đã chốt từng điểm; phần B, C, D là mặc định Fable chọn theo lộ trình (người dùng đổi được, ghi ở mục 5). Nhánh `work/g5-tuan4` (đã tạo, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước, rồi `docs/tach-cau-phu-de.md` (thuật toán, 60 dòng). File này đủ để làm hết tuần 4; không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

Soạn lại 05/12 sau khi người dùng bảo Fable tự tìm video mẫu: phép đo không còn chờ bài trong thư viện. Tuần 4 gồm bốn phần, làm đúng thứ tự:

- **Phần A** (mục 1.1 đến 1.10): nút "Tải subtitle", ghép câu, và lệnh đo biết đối chiếu với phụ đề có sẵn. Không cần AI. Xong thì hỏi đưa lên `main` lần một.
- **Phần B** (mục 1B): đo Gemini chép lời thoại trên bốn video mẫu. Cần phần A đã lên `main` và khoá Supadata đã có trên máy chủ.
- **Phần C** (mục 1C): Gemini chép lời thoại khi video không có phụ đề, chạy nền, sau một công tắc đang tắt.
- **Phần D** (mục 1D): AI rút từ và cụm từ của một bài nghe thành thẻ trong bộ thẻ riêng. Không phụ thuộc phép đo.

Phần C và D xong thì hỏi đưa lên `main` lần hai.

Nếu tuần 5 đã lên `main` trước: `git fetch -q origin main && git merge origin/main` rồi mới làm. Các con số đếm trong file này (số bảng, số quyền lợi) là số **cộng thêm**; số gốc lấy theo hiện trạng.

**Xong tuần này thì có gì:**

- Ở form thêm Đường dẫn của tôi và ở trang quản trị Bài nghe có nút **"Tải subtitle"**: bấm là phụ đề có sẵn của video YouTube được lấy về, ghép thành câu trọn kèm mốc, điền vào ô lời thoại; sửa được trước khi lưu.
- Cạnh nút có phần **hướng dẫn tự lấy subtitle từ YouTube** (mở ra, gập lại).
- Lời thoại dán tay (SRT, WebVTT, bản chép lời của YouTube) cũng được ghép thành câu trọn bằng cùng thuật toán.
- Một bài nhận tới 600 câu; mốc trong ô sửa chính xác tới phần mười giây.
- Số đo Gemini chép lời thoại trên bốn video mẫu, ghi ở `docs/do-loi-thoai.md`.
- Video không có phụ đề: nút **"Nhờ AI chép lời thoại"** (chạy nền một đến vài phút, kết quả lưu theo mã video nên chép lại không tốn lượt). Chức năng nằm sau công tắc ở Cài đặt AI, mặc định tắt; người dùng bật sau khi xem số đo.
- Ở màn chép chính tả: **"Rút từ vựng bằng AI"** đưa ra tối đa 25 từ, động từ tách, động từ đi với giới từ, cụm cố định, câu mẫu của bài; người học chọn mục muốn giữ rồi lưu vào một bộ thẻ riêng, thẻ mang nhãn "AI, chưa duyệt".

**Không làm tuần này:** audio ngoài YouTube (ghi nợ: cần tải file về đĩa 1 GB của gói Free và chặn SSRF, làm riêng); nút ở form sửa lời thoại (`FormSua`); chọn ngôn ngữ subtitle; nút tải lại bỏ qua bản đã lưu; dịch subtitle; tải subtitle cho bài kiểu file; lấy tên video; trang quản trị riêng cho bảng mới; đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- Có sẵn và đã test: bản mẫu Python `tools/nghe/tach_cau.py`, mẫu thử `tools/nghe/tach_cau_mau.json` (13 trường hợp, chữ tự soạn), `tools/nghe/test_tach_cau.py`. Không sửa ba file này; bản PHP phải cho kết quả y hệt mẫu thử.
- **Có migration** ở phần A (thêm một bảng, hai quyền lợi) và ở phần D (thêm một dòng `ai_prompts`). Phải chạy `dien-tap` trước mỗi lần hỏi đưa lên `main`.
- Chưa có khoá Supadata trên máy chủ. Code phải chạy đúng khi chưa có khoá: nút ẩn, hướng dẫn vẫn hiện.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Dịch vụ ngoài có bộ giả, chọn bằng biến môi trường, không chạy bộ giả ở production; khoá trong đầu yêu cầu, không vào log; cờ "bị từ chối khoá" cho trang Tổng quan: **mẫu để chép** | `BoCham`, `BoChamAzure`, `BoChamGia`, `ChonBoCham`, `BoChamAzure::DAU_LOI_CAU_HINH`, test `PhatAmAzureTest` |
| Hạn mức mỗi ngày theo quyền lợi, `reset_at` theo múi giờ người học | `HanMucPhatAm` (`hanMuc`, `trangThai`, `conLuot`), `LapLich::dauNgay`, `LapLich::dauNgayMai` |
| Đầu tháng, đầu tháng sau | `TranAi::dauThang`, `TranAi::dauThangSau` |
| Từ chối có mã, kèm dữ liệu; chữ ở `lang/vi/api.php` và `lang/en/api.php` | `TuChoiAi`, `BaiNghe::taoRieng` (mã `nghe_du_so`) |
| Đọc lời thoại, xuất lời thoại, mốc | `LoiThoai` (`doc`, `docCue`, `docYouTube`, `gop`, `xuat`, `moc`, `ms`, `sach`, `chuan`), test `LoiThoaiTest` |
| Mã video từ link | `YouTube::ma` |
| API nghe, chặn khách xem thử, `meta` của danh sách | `NgheController`, `BaiNghe::chanKhach`, `BaiNghe::danhSach` |
| Form quản trị bài nghe, ô link, ô lời thoại | `BaiNgheResource::form`, test `BaiNgheQuanTriTest` |
| Nhóm nút trong form quản trị | `Actions::make([Action::make(...)])` ở `TrangCaiDatAi` |
| Quyền lợi mới trong migration và `seed.sql` | `2027_01_19_000001_bai_nghe.php` (`dictation_links`), `QuyenLoiTest` |
| Form thêm đường dẫn, ô có nhãn và lỗi, hỏi lại ngay trong trang | `FormThem`, `O`, nhóm `xoaHoi` trong `CuaToi` (`screens/nghe/Nghe.tsx`) |
| Phần mở ra, gập lại trong app | `<details>` ở `screens/CaiDat.tsx` |
| Cảnh báo ở trang Tổng quan | `TongQuan` (các cảnh báo của việc lẻ 0) |
| Dòng về bên thứ ba ở trang Quyền riêng tư | dòng YouTube trong `phap-ly/vi/quyen-rieng-tu.blade.php` và bản `en` |
| Tài khoản thử của bài nghe cho e2e | tài khoản 27 (`TAI_KHOAN_G5_TUAN_3`), `tests/e2e/g5-tuan3.spec.ts` |
| Lệnh đo và lời nhắc chép lời thoại (phần B, C) | `DoLoiThoai`, `DoLoiThoaiLenh`, `do-loi-thoai.yml`, `DoLoiThoaiTest` |
| Ô cài đặt AI mới không cần migration (phần C) | `CaiDatAi` (`paid_tier`, `monthly_spend_cap_usd`), `TrangCaiDatAi`, `AiCaiDatTest` |
| Lệnh theo lịch mỗi phút (phần C) | `routes/console.php`, lệnh `app:nhac-hoc` |
| Hỏi AI cho người học: cổng, hạn mức, bộ nhớ, khuôn, lời nhắc trong `ai_prompts` (phần D) | `HoiAi::hoiKem`, `TrangThaiAi`, `BoNhoAi`, `KhuonAi`, `SoanLoiNhac`, `PromptBan2`, `AiController::giaiThichTu` và các hàm cạnh nó; test `aiGia()->kich`, `nguoiHocAi` |
| Bộ thẻ và thẻ tự viết (phần D) | `BoThe` (`tao`, `lay`), `TheRieng` (`tao`, `sua`, `luat`, `ghepMaoTu`), `BoTheController`; app `lib/boThe.ts`, `BoTheChiTiet.tsx` |
| Màn AI ở app: cổng, số lượt, trạng thái hỏi (phần C, D) | `CongAi`, `useHoiAi`, `ConLuotAi`, `coTabAi`, `screens/ai/TabHoiAi.tsx`; AI giả cho test giao diện `resources/js/test/aiGia.ts` |
| Tài khoản thử dùng được AI | `NguoiHocThuSeeder::TAI_KHOAN_AI`, `tests/e2e/ai.spec.ts` |

## 1. Quyết định đã chốt

### 1.1 Tách câu (`App\Support\Nghe\TachCau`)

- `TachCau::tach(array $manh, string $ngonNgu): array`, chuyển từng hàm của `tools/nghe/tach_cau.py` sang PHP, giữ nguyên hằng số và thứ tự xét. Vào `list<array{start_ms: int, end_ms: int|null, text: string}>`, ra `list<array{start_ms: int, end_ms: int, text: string}>`.
- Để ra kết quả y hệt bản mẫu: chia bằng `intdiv`; độ dài bằng `mb_strlen`; chữ thường bằng `mb_strtolower`; mọi biểu thức chính quy có cờ `u`; "từ sau viết thường" là `preg_match('/^\p{Ll}/u', $sau)`; tách từ bằng `explode(' ', …)` sau khi đã làm sạch.
- `LoiThoai::chuan` đổi thành `public`; chữ của từng mảnh đi qua `chuan` trước khi vào `TachCau`.
- Test `TachCauTest` đọc `base_path('tools/nghe/tach_cau_mau.json')`, so từng trường hợp (`toBe` cả mảng), và chép các ca của `test_tach_cau.py` (bất biến, viết tắt, không dấu câu, đầu vào hỏng: mảng rỗng, chỉ có chú thích, mốc lùi, thiếu `start_ms` thì ném lỗi).

### 1.2 `LoiThoai`

- `doc(string $van, string $ngonNgu = NoiDung::LANG)`. Chỗ đang gọi `gop` (SRT/WebVTT, và YouTube dán tay có mốc đứng riêng một dòng) đổi thành `TachCau::tach` trên mảnh **chưa** qua `sach` (để còn dấu `>>`). Xoá `gop`, `GOP_MS`, `GOP_KY_TU`. Dạng mỗi dòng "mốc chữ" (dạng do `xuat` in ra) giữ nguyên từng dòng, không tách lại.
- `CAU_TOI_DA` từ 300 lên **600**. Sửa câu `nghe_loi_thoai_dai` ở hai file `api.php` ("600 câu", "600 sentences").
- Mốc tới phần mười giây: `moc()` in thêm `.d` khi phần mười khác 0 (`12440` thành `0:12.4`, `12040` thành `0:12`; cắt xuống, không làm tròn). `MOC_YT` nhận thêm `(?:[.,]\d{1,3})?`. `ms()` đã đọc được phần lẻ.
- Test cũ về `gop` trong `LoiThoaiTest` ("gộp mảnh: đủ 10 giây…") viết lại theo hành vi mới: câu hết giữa mảnh được tách; mảnh chồng thời gian; dạng "mốc chữ" không bị tách lại; `0:12.4` đọc thành 12400 và xuất lại y nguyên; 600 câu được, 601 câu bị từ chối. Chạy lại `NgheApiTest`, `BaiNgheQuanTriTest`, `DoLoiThoaiTest` và sửa chỗ lệch.

### 1.3 Bảng mới (migration `2027_02_02_000001_phu_de_video.php`, sửa `schema.sql` cùng lúc, chú thích cột giống hệt nhau)

```sql
CREATE TABLE video_subtitles (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  video_id    VARCHAR(11) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT 'mã video YouTube',
  lang        VARCHAR(8) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT 'ngôn ngữ đã xin',
  provider    VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'supadata' COMMENT 'supadata (phụ đề có sẵn), gemini (AI chép)',
  status      VARCHAR(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT 'ok, none (không có phụ đề), video (không xem được), long (quá dài), pending (chờ AI chép), error',
  got_lang    VARCHAR(8) CHARACTER SET ascii COLLATE ascii_bin NULL COMMENT 'ngôn ngữ nhận được',
  cues        JSON NULL COMMENT '[[start_ms, end_ms hoặc null, "chữ"], …]; chỉ khi status = ok',
  cue_count   SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  credits     TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'lượt đã tốn ở Supadata',
  attempts    TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'số lần AI đã thử chép',
  created_at  INT UNSIGNED NOT NULL COMMENT 'lúc gọi nhà cung cấp gần nhất',
  created_by  BIGINT UNSIGNED NULL COMMENT 'người bấm; NULL khi tài khoản đã xoá',
  expires_at  INT UNSIGNED NULL COMMENT 'NULL: giữ mãi',
  PRIMARY KEY (id),
  UNIQUE KEY uq_vsubs_video (video_id, lang, provider),
  KEY ix_vsubs_created (created_at),
  KEY ix_vsubs_created_by (created_by, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Phụ đề video đã lấy về, dùng chung; cũng là sổ đếm lượt';
```

- Hai quyền lợi mới, làm như `dictation_links` (trong migration bằng `insertOrIgnore`, `down()` gỡ; và trong `seed.sql`):
  - `subtitle_fetches` ("Lượt tải subtitle mỗi ngày", `int`, mặc định `'0'`, mô tả "-1 = không giới hạn", `sort` 10): gói `free` là `'2'`, các gói khác `'10'`.
  - `transcribe_daily` ("Lượt AI chép lời thoại mỗi ngày", `int`, mặc định `'0'`, `sort` 11): gói `free` là `'1'`, `lifetime` là `'0'` (như `ai_daily`), các gói khác `'5'`. Phần C mới dùng, nhưng thêm ngay ở migration này để chỉ có một migration đổi quyền lợi.
- Số đếm phải sửa: `tools/schema/test_compare_schema.py` (số bảng cộng 1); `tools/schema/test_schema.py` (`plan_entitlements` cộng 10); `.github/scripts/php-checks.sh` (số thứ hai trong chuỗi `"5 45 10"` cộng 10); `QuyenLoiTest` thêm hai ca.
- Xoá tài khoản: `video_subtitles.created_by` của người đó thành NULL, dòng giữ lại (một lệnh `update` trong hàm xoá hẳn của `XoaTaiKhoan`, cạnh chỗ xoá `listening_clips` của người đó; bảng không có cột `user_id` nên không vào `BANG_XOA` hay `BANG_GIU`; test trong `XoaTaiKhoanTest`). Không đưa bảng này vào file tải dữ liệu.

### 1.4 Nguồn phụ đề (`App\Support\Nghe\PhuDe\…`)

Chép khung của bộ chấm phát âm.

- `NguonPhuDe` (interface): `lay(string $videoId, string $ngonNgu): KetQuaPhuDe`.
- `KetQuaPhuDe` (final, readonly): `trangThai` (`ok`, `none`, `video`, `limit`, `config`, `error`), `ngonNgu` (?string), `manh` (list mảnh như 1.1), `luot` (int).
- `NguonSupadata` (đã kiểm tài liệu 05/12/2026, https://docs.supadata.ai/get-transcript và https://docs.supadata.ai/errors):
  - `GET {goc}/transcript`, đầu `x-api-key`, tham số `url` = `https://www.youtube.com/watch?v={mã}` (tự dựng từ mã đã kiểm, không gửi link người dùng gõ), `lang`, `text=false`, `mode=native`. Không bao giờ dùng `auto` hay `generate`. Chờ tối đa `cho_giay`, không thử lại.
  - 200 có `content` là mảng: mỗi phần tử hợp lệ (`text` chuỗi, `offset` và `duration` là số không âm) thành mảnh `start_ms = offset`, `end_ms = offset + duration`; phần tử hỏng thì bỏ. Còn ít nhất một mảnh: `ok`, `ngonNgu` = `lang` của trả lời, `luot` 1. Không còn mảnh nào: `none`, `luot` 1.
  - 206: `none`, `luot` 1 (tài liệu chưa nhất quán việc có tốn lượt; đếm 1 cho an toàn). 403, 404: `video`, `luot` 0. 401, 402: `config`. 429: `limit`. Còn lại (202, 400, 5xx, `ConnectionException`, thân không phải JSON, thân hơn 2 MB): `error`.
  - Log chỉ ghi mã trạng thái và mã video; không ghi khoá, không ghi chữ phụ đề.
- `NguonPhuDeGia` (singleton, không bao giờ chạy ở production): `kich(KetQuaPhuDe ...$kq)` xếp hàng kết quả cho test, `soLanGoi()`; không có kịch bản thì trả `ok`, `ngonNgu` `de`, tám mảnh ở 1.9.
- `ChonNguonPhuDe::lay(): ?NguonPhuDe`: `config('nghe.phu_de.bo') === 'fake'` và không phải production thì bộ giả; có khoá thì `NguonSupadata`; không thì `null`.
- `config/nghe.php` thêm `'phu_de' => ['bo' => env('SUB_DRIVER'), 'khoa' => env('SUPADATA_API_KEY'), 'goc' => env('SUPADATA_BASE_URL', 'https://api.supadata.ai/v1'), 'cho_giay' => 10, 'luot_thang' => (int) env('SUPADATA_LUOT_THANG', 90)]`.
- Biến môi trường: `SUB_DRIVER=fake` ở mọi chỗ đang đặt `PRON_DRIVER` là `fake` (`phpunit.xml`, `ci.yml`, `cong-beta.yml`, `DIEN_TAP` trong `env-production.py` kèm test của nó); `.env.example` thêm `SUB_DRIVER=` và `SUPADATA_API_KEY=`. `SUPADATA_API_KEY` đi theo đúng đường của `AZURE_SPEECH_KEY` (`grep -rn AZURE_SPEECH_KEY .github .env.example`): danh sách trong `render`, `BO`, `env:` của bước đóng gói ở `ci.yml`, mẫu `.env` production, `test_env_production.py`.

### 1.5 Lấy phụ đề (`App\Support\Nghe\PhuDe\TaiPhuDe`)

`TaiPhuDe::bat(): bool` (có nguồn). `TaiPhuDe::lay(User $user, string $videoId, bool $tinhLuotNgay = true): array{transcript: string, lang: string, wanted: string, sentences: int, cached: bool, source: string}` (`source` là `subtitle`; phần C thêm `ai`). Ngôn ngữ xin luôn là `NoiDung::LANG`. Thứ tự:

1. Không có nguồn: `TuChoiAi('phu_de_tat', 503)`.
2. Có dòng `video_subtitles` của (mã, ngôn ngữ, `supadata`) chưa hết hạn: `ok` thì dựng kết quả từ `cues` (`cached` true); `none` → `phu_de_khong_co`; `video` → `phu_de_video`; `long` → `phu_de_dai`. Không gọi nguồn, không tính lượt. (Phần C thêm: dòng `gemini` trạng thái `ok` được dùng khi dòng `supadata` không phải `ok`.)
3. `$tinhLuotNgay`: số dòng `created_by` = người này từ đầu ngày (múi giờ của họ) đã đủ `QuyenLoi::so($user, 'subtitle_fetches')` → `TuChoiAi('phu_de_het_luot', 429, ['limit' => …, 'reset_at' => …])`. Quản trị gọi với `false`.
4. Tổng `credits` của `supadata` từ `TranAi::dauThang()` đã đủ `luot_thang` → `TuChoiAi('phu_de_het_thang', 503, ['reset_at' => TranAi::dauThangSau()])`.
5. Cờ cache `phu-de:nghi` đang bật → `phu_de_loi`. Giữ khoá `Cache::lock('phu-de:'.$videoId, 30)` (chờ tối đa 5 giây, không được thì `phu_de_loi`); trong khoá đọc lại bước 2 rồi mới gọi nguồn.
6. Theo kết quả:
   - `ok`: ghi đè dòng (`updateOrInsert` theo khoá duy nhất): `status` `ok`, `got_lang` (lấy phần trước dấu `-`, chữ thường, tối đa 8 ký tự), `cues`, `cue_count`, `credits`, `created_at` = bây giờ, `created_by`, `expires_at` NULL. Hơn 3000 mảnh: `status` `long`, `cues` NULL.
   - `none`: `status` `none`, `credits` theo `luot`, hết hạn sau 7 ngày. `video`: `status` `video`, hết hạn sau 1 ngày.
   - `limit`: bật cờ `phu-de:nghi` 60 giây, `Log::warning`, không ghi dòng → `phu_de_loi`.
   - `config`: bật cờ `phu-de:loi-cau-hinh` (xoá khi có lượt `ok` kế tiếp, như `DAU_LOI_CAU_HINH`), không ghi dòng → `phu_de_loi`.
   - `error`: không ghi dòng → `phu_de_loi`.
7. Dựng kết quả từ mảnh: `TachCau::tach($manh, $gotLang)`; `transcript = LoiThoai::xuat($cau, true)`. Hơn `LoiThoai::CAU_TOI_DA` câu hoặc `transcript` dài hơn `LOI_THOAI_TOI_DA`: đổi dòng thành `long` (giữ `credits`), → `phu_de_dai`.
8. Không từ chối khi `got_lang` khác ngôn ngữ đã xin: trả về cả `lang` và `wanted` để giao diện báo.

Mã từ chối (thêm vào `lang/vi/api.php`, `lang/en/api.php`):

| Mã | HTTP | Tiếng Việt | English |
| --- | --- | --- | --- |
| `phu_de_tat` | 503 | Chức năng tải subtitle đang tắt. Bạn tự lấy subtitle theo hướng dẫn bên dưới. | Getting subtitles is turned off. Follow the guide below to get them yourself. |
| `phu_de_khong_co` | 422 | Video này không có subtitle. | This video has no subtitles. |
| `phu_de_video` | 422 | Không xem được video này (riêng tư, bị giới hạn hoặc không còn). | This video cannot be opened (private, restricted or removed). |
| `phu_de_dai` | 422 | Subtitle của video này quá dài (tối đa 600 câu). Chọn video ngắn hơn. | The subtitles of this video are too long (600 sentences at most). Pick a shorter video. |
| `phu_de_het_luot` | 429 | Hôm nay bạn đã dùng hết :limit lượt tải subtitle. Bạn tự lấy subtitle theo hướng dẫn bên dưới. | You have used all :limit subtitle downloads for today. Follow the guide below to get them yourself. |
| `phu_de_het_thang` | 503 | Lernbuch đã dùng hết lượt tải subtitle của tháng này. Bạn tự lấy subtitle theo hướng dẫn bên dưới. | Lernbuch has used up this month's subtitle downloads. Follow the guide below to get them yourself. |
| `phu_de_loi` | 502 | Chưa tải được subtitle lúc này. Thử lại sau, hoặc tự lấy theo hướng dẫn bên dưới. | Subtitles could not be loaded right now. Try again later, or follow the guide below. |

### 1.6 API

- `POST nghe/phu-de` (`NgheController::phuDe`, trong nhóm đăng nhập, `throttle:10,1,phu-de`), thân `{url}` (`required|string|max:500`). `BaiNghe::chanKhach` trước; link không phải YouTube thì 422 ở ô `url` với `api.nghe_link_la`. Trả `{data: {transcript, lang, wanted, sentences, cached, source}}`.
- `GET nghe`: `meta` thêm `subtitles` (bool, `TaiPhuDe::bat()` và không phải khách xem thử).
- Thêm route vào bảng của `RouteBaoVeTest` và, nếu bảng đó đòi, `DuLieuNguoiKhacTest`.

### 1.7 Quản trị (`BaiNgheResource::form`)

- Ngay dưới ô `video_url`, chỉ hiện khi `kind` là `youtube`: `Actions::make([Action::make('taiSubtitle')->label('Tải subtitle')])`. Tắt (kèm tooltip "Chưa có khoá Supadata") khi `TaiPhuDe::bat()` sai. Có hỏi lại: "Lời thoại đang có trong ô sẽ bị thay." Bấm: đọc `video_url` trong form, `YouTube::ma` (sai thì thông báo `api.nghe_link_la`), gọi `TaiPhuDe::lay(auth()->user(), $ma, false)`, đặt ô `transcript`, thông báo "Đã tải N câu. Xem lại rồi lưu." (ngôn ngữ khác tiếng Đức thì thêm "Video không có subtitle tiếng Đức; đây là subtitle XX."). `TuChoiAi` thành thông báo đỏ với chữ của mã.
- Dưới nút: `Section::make('Cách tự lấy subtitle từ YouTube')` gập sẵn, bốn bước và câu cuối của 1.8 (bản tiếng Việt). Sửa `helperText` của ô lời thoại: "Dán SRT, WebVTT hoặc bản chép lời của YouTube (có mốc phút:giây), hoặc chữ thường; các dòng bị cắt ngang được ghép thành câu. Sửa lời thoại sẽ xoá tiến độ chép của bài này."
- Nếu action nằm trong form không gọi được bằng helper test của Filament 5 đang dùng trong repo: đưa nút lên `getHeaderActions` của `EditBaiNghe` và `CreateBaiNghe` (mẫu `TrangCongKhai::getHeaderActions`), ghi vào mục 5.
- `TongQuan` thêm hai cảnh báo: cờ `phu-de:loi-cau-hinh` ("Supadata từ chối khoá: kiểm secret SUPADATA_API_KEY."); lượt tháng này từ 80% trần ("Subtitle: đã dùng X/Y lượt tháng này.").

### 1.8 App (`screens/nghe/Nghe.tsx`, `lib/nghe.ts`)

- `DanhSachNghe['meta']` thêm `subtitles: boolean`; `apiNghe.phuDe(url)` gọi `POST /nghe/phu-de` (không gọi `quenDaTai`). `FormThem` nhận `coPhuDe`.
- Ngay dưới ô link: nút viền **"Tải subtitle"** (chỉ khi `coPhuDe`; tắt khi link trống, mất mạng, đang tải; đang tải thì chữ nút là `dangTaiPhuDe` và `aria-busy`). Kế đó là `<details>` hướng dẫn (luôn hiện, kể cả khi không có nút).
- Ô lời thoại đang có chữ: lần bấm đầu hiện nhóm hỏi lại ngay tại chỗ (`role="group"`, câu `thayLoiThoai`, nút `thay` và `nghe.huy`), như nhóm `xoaHoi`.
- Được: điền `transcript` vào ô, dòng `role="status"`: `daTaiPhuDe` (kèm `phuDeKhacTieng` khi `lang !== wanted`, `{lang}` là mã viết hoa). Đưa tiêu điểm về ô lời thoại.
- Lỗi: dòng `role="alert"` với `loi.message` (mất mạng thì `nghe.canMang`); với mọi mã `phu_de_*` trừ `phu_de_dai` và `phu_de_video` thì mở sẵn `<details>`.
- `loiThoaiHuongDan` rút gọn, vì các bước đã chuyển sang phần hướng dẫn.

Chữ giao diện (khoá trong `nghe`; thêm ở cả `vi.ts` và `en.ts`):

| Khoá | vi | en |
| --- | --- | --- |
| `taiPhuDe` | Tải subtitle | Get subtitles |
| `dangTaiPhuDe` | Đang tải subtitle… | Getting subtitles… |
| `daTaiPhuDe` | Đã tải {n} câu. Xem lại rồi bấm Lưu. | Loaded {n} sentences. Check them, then save. |
| `phuDeKhacTieng` | Video không có subtitle tiếng Đức; đây là subtitle {lang}. | This video has no German subtitles; these are {lang}. |
| `thayLoiThoai` | Thay lời thoại đang có trong ô? | Replace the transcript in the box? |
| `thay` | Thay | Replace |
| `huongDanPhuDe` | Cách tự lấy subtitle từ YouTube | How to get subtitles from YouTube yourself |
| `hdB1` | Mở video trên YouTube bằng máy tính (trang web YouTube trên điện thoại không có mục này). | Open the video on YouTube on a computer (the YouTube mobile website does not have this). |
| `hdB2` | Bấm "...thêm" dưới video để mở phần mô tả, kéo xuống cuối rồi bấm "Hiện bản chép lời". | Click "...more" under the video to open the description, scroll to the end and click "Show transcript". |
| `hdB3` | Giữ nguyên các mốc phút:giây. Chọn hết phần bản chép lời rồi sao chép. | Keep the minute:second marks. Select the whole transcript and copy it. |
| `hdB4` | Dán vào ô Lời thoại. Lernbuch tự ghép các dòng bị cắt ngang thành câu. | Paste it into the Transcript box. Lernbuch joins the broken lines into sentences. |
| `hdKhongCo` | Video không có nút "Hiện bản chép lời" là video không có subtitle. | A video without a "Show transcript" button has no subtitles. |
| `loiThoaiHuongDan` (sửa) | Dán lời thoại có mốc phút:giây, hoặc bấm Tải subtitle. Không có mốc thì bạn tự tua video khi luyện. | Paste a transcript with minute:second marks, or use Get subtitles. Without marks you move through the video yourself. |

Bốn bước là danh sách có số (`<ol>`). Khi không có nút (`coPhuDe` sai) thì `loiThoaiHuongDan` bỏ vế "hoặc bấm Tải subtitle": dùng khoá riêng `loiThoaiHuongDanTay` ("Dán lời thoại có mốc phút:giây. Không có mốc thì bạn tự tua video khi luyện." / "Paste a transcript with minute:second marks. Without marks you move through the video yourself.").

### 1.9 Bộ giả và quyền riêng tư

Tám mảnh mặc định của `NguonPhuDeGia` (chữ tự soạn; `start_ms`, `end_ms`, chữ):

```
0, 3200, 'Hallo und herzlich willkommen'
1800, 5200, 'zu unserem Podcast. Heute'
3600, 7400, 'sprechen wir über das Frühstück.'
6000, 9800, '>> Was isst du am Morgen?'
8200, 12000, '>> Ich esse meistens Brot mit'
10400, 14000, 'Käse und trinke einen Kaffee.'
12600, 16000, '>> Das klingt wirklich gut. Ich trinke'
14400, 18000, 'lieber Tee mit Zitrone.'
```

Kết quả phải là đúng sáu dòng này (đã chạy bằng bản mẫu):

```
0:00 Hallo und herzlich willkommen zu unserem Podcast.
0:03.1 Heute sprechen wir über das Frühstück.
0:06 Was isst du am Morgen?
0:08.2 Ich esse meistens Brot mit Käse und trinke einen Kaffee.
0:12.6 Das klingt wirklich gut.
0:13.8 Ich trinke lieber Tee mit Zitrone.
```

Trang Quyền riêng tư, sau dòng YouTube, hai tiếng: "Supadata: khi bạn bấm Tải subtitle, máy chủ của chúng tôi gửi địa chỉ video YouTube để lấy phụ đề có sẵn. Chúng tôi không gửi thông tin tài khoản của bạn." / "Supadata: when you use Get subtitles, our server sends the YouTube video address to fetch its existing subtitles. We do not send your account details." Làm như lần thêm dòng YouTube ở tuần 3 (có đổi ngày cập nhật hay không thì theo lần đó).

Kho mã công khai: test và bộ giả chỉ dùng chữ tự soạn; không đưa phụ đề thật của video nào vào repo, log hay artifact.

### 1.10 Lệnh đo biết đối chiếu với phụ đề có sẵn (`DoLoiThoai`, `app:do-loi-thoai`)

- `TaiPhuDe::cau(?User $nguoi, string $videoId, bool $tinhLuotNgay): array{cau, lang, manh, cached}` là lõi (các bước 1 đến 7 của 1.5, `$nguoi` null thì `created_by` NULL); `lay` gọi nó rồi `xuat`.
- `YeuCauAi` thêm `?int $ketThucGiay = null` (cả trong `voiCho`). `BoNoiGemini` gửi `videoMetadata.endOffset` là `"<số>s"` ở cùng chỗ đang gửi `fps`; null thì không gửi. Bộ nối OpenAI xử lý như `fps`. **Chưa kiểm được với tài liệu** (05/12 trang tài liệu của Google không mở được từ máy Fable): phần B kiểm bằng chính lệnh đo.
- `DoLoiThoai::do` thêm tham số `?int $ketThucGiay`. Lệnh thêm `--den-giay=` (10 đến 3600; sai dạng thoát 2).
- Với `--video`: khi `TaiPhuDe::bat()`, lấy câu tham chiếu bằng `TaiPhuDe::cau(null, $ma, false)` rồi `soSanh` như với bài thư viện (có `--den-giay` thì chỉ so các câu tham chiếu bắt đầu trước mốc đó). In thêm một dòng số của phụ đề: ngôn ngữ nhận được, số mảnh, số câu sau khi tách, số câu kết bằng dấu câu, câu dài nhất (ký tự). `TuChoiAi` từ `TaiPhuDe` (không có phụ đề, hết lượt…): in mã và đo không đối chiếu.
- Chế độ liệt kê in thêm "Nguồn phụ đề: có" hoặc "không". Không bao giờ in chữ của lời thoại hay phụ đề.
- `do-loi-thoai.yml` thêm ô `den_giay` (kiểm dạng số như các ô khác) và truyền `--den-giay`.

## 1B. Đo trên video mẫu (sau khi phần A đã lên `main` và máy chủ đã có khoá Supadata)

Bốn video Fable chọn 05/12. Đã kiểm: video tồn tại, đúng tên và kênh. **Chưa kiểm được** video có phụ đề tiếng Đức hay không; lệnh đo sẽ cho biết.

| Mã | Kênh | Tên | Kiểu |
| --- | --- | --- | --- |
| `-qAuGimugds` | Deutsch lernen mit der DW | Deutsch lernen (A1), Nicos Weg, Folge 4: Von A bis Z | cảnh hội thoại ngắn, A1 |
| `ZqCevnsyMAQ` | Easy German | Our Vacation in Slow German (Super Easy German 234) | hội thoại nói chậm, A1 đến A2 |
| `r8HiWsBe5ko` | Easy German | 100 Words You Should Know When Coming to Germany | từ rời và câu ngắn |
| `D-QK9g4Tz40` | tagesschau | tagesschau in Einfacher Sprache 19:00 Uhr, 10.01.2025 | tin đọc chậm, khoảng 8 phút |

Các video này chỉ để đo (gửi link cho Supadata và Gemini, in ra số). Không đưa vào thư viện, không chép chữ của chúng vào repo.

1. Chạy `-f che_do=liet-ke`: phải thấy "Nguồn phụ đề: có". Chưa có thì nhắc người dùng việc 25 và dừng phần B (phần D vẫn làm được).
2. **Hỏi người dùng** (dùng khoá Gemini thật: 5 lượt gọi; 4 lượt Supadata), được đồng ý mới chạy:
   - `gh workflow run do-loi-thoai.yml --ref main -f che_do=do -f video=-qAuGimugds,ZqCevnsyMAQ,r8HiWsBe5ko,D-QK9g4Tz40`
   - rồi `gh workflow run do-loi-thoai.yml --ref main -f che_do=do -f video=D-QK9g4Tz40 -f den_giay=60`
3. Ghi `docs/do-loi-thoai.md` (mới): ngày, model, bảng số từng video (thời gian chờ, token vào, token âm thanh, token ra, chi phí, số câu AI, tỉ lệ từ sai, lệch mốc trung vị và 90%, các số của phụ đề), ba dòng nhận xét, kết luận theo ngưỡng dưới đây.
4. Ngưỡng để **đề nghị** người dùng bật công tắc ở phần C (Opus không tự bật): trung vị tỉ lệ từ sai không quá 12%; lệch mốc trung vị không quá 1.500 ms và lệch 90% không quá 4.000 ms; video không quá 10 phút chờ không quá 180 giây; không lượt nào `json_hong`. Số đối chiếu là độ khớp với phụ đề có sẵn, không phải với lời thoại chuẩn: ghi rõ điều đó trong file.
5. Lượt `den_giay=60` đạt khi `moc_cuoi_ms` không quá 75.000 và token vào giảm rõ so với lượt đủ video. Không đạt (Gemini báo lỗi hoặc bỏ qua): phần C không gửi `ketThucGiay`, ô "Số phút tối đa" ghi chú "không cắt được video, chỉ để báo người học", ghi mục 5 và báo người dùng nên chỉ bật cho danh sách thử.
6. Số xấu không chặn phần C và D. Dưới ba video có phụ đề: vẫn ghi số, báo người dùng để Fable tìm thêm video.
7. Phụ đề tiếng Đức thật cho thấy tách câu lạ (video có dấu câu mà dưới 80% câu kết bằng dấu câu, hoặc câu dài nhất chạm 180 ký tự): ghi mục 5 và báo người dùng; chỉ đổi hằng số khi viết được trường hợp cụ thể vào `tach_cau_mau.json`, và đổi ở cả hai bản.

## 1C. Gemini chép lời thoại khi video không có phụ đề

### 1C.1 Cài đặt và lõi

- `CaiDatAi` thêm `transcribe_enabled` (bool, mặc định `false`) và `transcribe_max_minutes` (số nguyên 1 đến 30, mặc định 10); hai ô ở `TrangCaiDatAi` ("Cho người học nhờ AI chép lời thoại", "Số phút tối đa của một video"), làm như `paid_tier` và `monthly_spend_cap_usd`.
- `App\Support\Nghe\ChepLoiThoai` nhận phần gọi Gemini của `DoLoiThoai` (hằng lời nhắc, khuôn, `thanhLoiThoai`, ghi `ai_requests` với `user_id` NULL, `kind` `transcribe`, `context_type` `video`): `goi(string $videoId, ?float $fps, ?string $model, ?int $ketThucGiay): array` trả trạng thái, câu, phần thô, token, thời gian chờ. `DoLoiThoai::do` gọi lại hàm này; `DoLoiThoaiTest` phải đạt nguyên.
- Lời đồng ý AI bản `2026-12` đã gồm link video và lời thoại: không đổi phiên bản. Trang Quyền riêng tư: dòng Google Gemini chưa nhắc địa chỉ video thì thêm "và địa chỉ video YouTube khi bạn nhờ AI chép lời thoại" (hai tiếng).

### 1C.2 Xin chép (`ChepLoiThoai::xin(User $user, string $videoId, bool $quanTri = false): array`)

Trả `['status' => 'ok', …kết quả như TaiPhuDe::lay với source ai]` hoặc `['status' => 'pending']`. Thứ tự:

1. Người học và `transcribe_enabled` tắt: `TuChoiAi('chep_ai_tat', 503)`. Quản trị dùng được khi công tắc tắt.
2. Người học: cổng AI phải sẵn sàng (`TrangThaiAi::kiem`), từ chối bằng đúng các mã `HoiAi::hoiKem` đang dùng ở chặng cổng.
3. Dòng `gemini` của video: `ok` thì trả kết quả ngay; `pending` thì trả `pending`; `error` chưa hết hạn thì `TuChoiAi('chep_ai_loi', 502)`; `error` đã hết hạn thì đi tiếp.
4. Người học: số dòng `gemini` có `created_by` là người này từ đầu ngày đã đủ `QuyenLoi::so($user, 'transcribe_daily')`: `TuChoiAi('chep_ai_het_luot', 429, ['limit', 'reset_at'])`.
5. `TranAi::tranDangCham($cd)` khác null: từ chối như `HoiAi` (mã `ai_het_ngan_sach` và các mã trần khác).
6. Ghi đè dòng: `provider` `gemini`, `status` `pending`, `attempts` 0, `cues` NULL, `created_at` bây giờ, `created_by`, `expires_at` NULL. Trả `pending`.
7. Riêng khi `config('nghe.chep_ngay')` bật (biến `CHEP_NGAY`, mặc định tắt; chỉ đặt `true` ở job e2e của `ci.yml` và `cong-beta.yml`) và không phải production: chép ngay trong yêu cầu (gọi bước xử lý của 1C.3 cho dòng vừa tạo) rồi trả `ok`, để test trình duyệt không cần lịch.

### 1C.3 Lệnh chạy nền `app:chep-loi-thoai`

- Lịch mỗi phút, `withoutOverlapping(10)`, đặt cuối `routes/console.php` (một lượt có thể chạy vài phút; lệnh đứng sau nó trong cùng phút sẽ bị trễ).
- Lấy dòng `gemini` đang `pending` có `expires_at` NULL hoặc đã qua, cũ nhất trước. Lệnh đã chạy quá 40 giây thì không nhận dòng mới.
- Mỗi dòng: `attempts` từ 2 trở lên thì thành `error` (hết hạn sau 1 giờ) và sang dòng kế. `tranDangCham` khác null hoặc `TranAi::giuCho` không được: dừng lệnh, không ngủ chờ. Tăng `attempts`, đặt `expires_at` = bây giờ + 420 giây, rồi `ChepLoiThoai::goi($ma, null, null, transcribe_max_minutes × 60)`.
- Được và có ít nhất một câu: `cues` là `[[start_ms, null, chữ], …]` (cắt còn `LoiThoai::CAU_TOI_DA` câu), `status` `ok`, `got_lang` `NoiDung::LANG`, `cue_count`, `expires_at` NULL. Không được (bộ nối lỗi, JSON hỏng, 0 câu): giữ `pending` nếu `attempts` mới là 1 (lần sau thử lại), không thì `error`, hết hạn sau 1 giờ.
- `TaiPhuDe::cau`: dòng `supadata` không phải `ok` mà dòng `gemini` là `ok` thì dùng dòng `gemini` (`source` `ai`, `cached` true, không gọi nguồn, không tính lượt). Câu của AI đã là câu trọn: không qua `TachCau`.

### 1C.4 API, quản trị, app

- `POST nghe/phu-de/ai` (`throttle:10,1,phu-de-ai`), thân `{url}`: `chanKhach`, kiểm link như 1.6; `ok` trả 200 `{data: {status: "ok", …}}`, `pending` trả 202 `{data: {status: "pending"}}`.
- `GET nghe/phu-de/ai/{ma}` (`throttle:30,1,phu-de-ai-xem`; mã sai dạng 404; khách 403): `{data: {status}}` với `none`, `pending`, `ok` (kèm kết quả), `error`. Chỉ đọc.
- `GET nghe`: `meta` thêm `ai_transcribe` (công tắc bật và không phải khách) và `ai_transcribe_minutes`.
- `NguonPhuDeGia`: mã video `nosub000000` luôn trả `none` (cho test trình duyệt).
- Quản trị: cạnh "Tải subtitle" thêm `Action::make('aiChep')->label('AI chép lời thoại')`, hỏi lại "Gemini sẽ xem video này, tối đa N phút. Kết quả có sau một đến vài phút."; gọi `xin(…, true)`; `ok` thì điền ô, `pending` thì thông báo "Đã xếp hàng. Sau một đến vài phút bấm Tải subtitle để lấy kết quả."
- App, trong `FormThem`: chỉ sau lỗi `phu_de_khong_co` và khi `meta.ai_transcribe`, hiện nút "Nhờ AI chép lời thoại" đặt trong cổng AI như các chức năng AI khác (`CongAi`), kèm dòng `aiChepGioiHan`. `pending`: dòng `role="status"` `aiDangChep`, hỏi lại bằng `GET` mỗi 10 giây, tối đa 36 lần; rời màn thì dừng hỏi. `ok`: điền ô, dòng `aiChepXong`. Hết 36 lần: `aiChepLau`. Lỗi: `loi.message`.

| Khoá (`nghe`) | vi | en |
| --- | --- | --- |
| `nhoAiChep` | Nhờ AI chép lời thoại | Ask AI to transcribe |
| `aiChepGioiHan` | AI chỉ chép {n} phút đầu của video. | The AI transcribes only the first {n} minutes of the video. |
| `aiDangChep` | AI đang chép lời thoại, thường mất một đến vài phút. Bạn cứ ở lại trang này. | The AI is transcribing. This usually takes one to a few minutes. You can stay on this page. |
| `aiChepXong` | AI đã chép {n} câu và có thể chép sai. Nghe lại, sửa rồi bấm Lưu. | The AI transcribed {n} sentences and may have made mistakes. Check them, then save. |
| `aiChepLau` | AI chưa chép xong. Lát nữa quay lại và bấm Tải subtitle để lấy kết quả. | The AI is not finished yet. Come back later and use Get subtitles to fetch the result. |

| Mã | HTTP | Tiếng Việt | English |
| --- | --- | --- | --- |
| `chep_ai_tat` | 503 | Chức năng AI chép lời thoại đang tắt. | AI transcription is turned off. |
| `chep_ai_het_luot` | 429 | Hôm nay bạn đã dùng hết :limit lượt AI chép lời thoại. | You have used all :limit AI transcriptions for today. |
| `chep_ai_loi` | 502 | AI chưa chép được video này. Thử lại sau một giờ, hoặc tự lấy subtitle theo hướng dẫn. | The AI could not transcribe this video. Try again in an hour, or follow the guide to get subtitles yourself. |

## 1D. AI rút từ của một bài nghe thành thẻ

### 1D.1 Loại AI mới `extract`

- Thêm vào `SoanLoiNhac::THAM_SO` (`'extract' => ['text']`), `CaiDatAi::LOAI_GOI_MODEL`, `BoNhoAi::DUOC_LUU`, `KhuonAi::KHUON`, `BoNoiGia::mau()`; test "ở mọi chức năng" (`DUONG_AI` trong `tests/Pest.php`) thêm đường mới nếu nó đòi đủ mọi loại. Dùng hạn mức `ai_daily` như các chức năng AI khác, không thêm quyền lợi.
- Khuôn: `'extract' => ['items' => ['ds', 30, ['de' => ['chu', 120, true], 'type' => ['chon', ['word', 'separable', 'verb_prep', 'phrase', 'pattern']], 'article' => ['chon', ['der', 'die', 'das', '']], 'forms' => ['chu', 120, false], 'vi' => ['chu', 300, true], 'example_de' => ['chu', 300, false], 'example_vi' => ['chu', 300, false]], 1]]`.
- Dòng `ai_prompts`: migration `2027_02_09_000001_prompt_rut_tu.php` thêm một dòng `kind` `extract`, `version` 1, `is_active` 1, `model` của dòng `lookup` đang dùng, `max_tokens` 3000, `temperature` 0.20 (đã có dòng `extract` thì không thêm; `down()` xoá); `seed.sql` thêm cùng dòng. Số thứ ba trong chuỗi của `php-checks.sh` cộng 1. Không sửa chú thích cột `ai_prompts.kind`.
  - `system_prompt`: `PromptBan2::DAU` nối `{"items":[{"de":"","type":"word|separable|verb_prep|phrase|pattern","article":"der|die|das|","forms":"","vi":"","example_de":"","example_vi":""}]}`
  - `user_template`: `Từ lời thoại của một bài nghe, chọn tối đa 25 mục đáng học nhất với trình độ {level}: từ mới (type word; danh từ ghi article và số nhiều ở forms; động từ ghi ngôi thứ ba hiện tại, Präteritum, Perfekt ở forms), động từ tách (separable), động từ đi với giới từ (verb_prep; de ghi cả giới từ và cách, ví dụ "warten auf + Akk"), cụm cố định (phrase), câu mẫu (pattern). de là dạng nguyên mẫu, không kèm article. Bỏ tên riêng, con số và từ quá dễ so với trình độ. vi là nghĩa đúng trong ngữ cảnh của bài. example_de là một câu lấy nguyên văn từ lời thoại, example_vi là bản dịch câu đó. Không lặp mục. Lời thoại: <input>{text}</input>`

### 1D.2 `App\Support\Nghe\RutTu`

- `KY_TU_TOI_DA = 6000`, `CAU_TOI_THIEU = 3`.
- `vanBan(int $clipId): array{0: string, 1: bool}`: nối chữ các câu theo `sort` bằng một dấu cách, dừng ở câu cuối còn nằm trong 6.000 ký tự; phần tử thứ hai là có bị cắt không.
- `goiY(User $user, stdClass $bai): array`: bài dưới 3 câu thì `TuChoiAi('rut_tu_ngan', 422)`. Gọi `HoiAi::hoiKem($user, 'extract', ['text' => …, 'level' => TrinhDoAi::cua($user, cấp của bài)], 'bài nghe #'.$bai->id, 'listening_clip', $bai->id)`; phần trích ghi nhật ký không bao giờ chứa lời thoại. Đánh số `i` theo thứ tự AI trả về, rồi: bỏ mục có `de` rỗng sau `TheRieng::sach`; bỏ mục trùng `de` (không phân biệt hoa thường); `example_de` không nằm trong văn bản (so sau khi gộp khoảng trắng) thì bỏ hai ô ví dụ, giữ mục; thêm `have` (người này đã có thẻ riêng cùng `front`, tính như `TheRieng::ghepMaoTu`). Trả `items`, `truncated`, `meta`.
- `luu(User $user, stdClass $bai, array $chon, ?int $boId, ?string $tenBo, string $tieng): array{deck_id, slug, saved, skipped}`: gọi lại `goiY` (lấy từ bộ nhớ AI nên không trừ lượt). Mỗi phần tử `$chon` là `{i, de}`: `i` không có trong gợi ý thì 422; `de` khác gợi ý thì `TuChoiAi('rut_tu_doi', 409)`. Trong một `DB::transaction`: `$boId` null thì `BoThe::tao` (tên `$tenBo` hoặc "Bài nghe: " nối tên bài, cắt còn `BoThe::TEN_TOI_DA`), có thì `BoThe::lay`; mỗi mục chưa `have` thì `TheRieng::tao` (`front` = `de`, `article`, `forms`, `meaning` = `vi`, `example` = `example_de`, `example_meaning` = `example_vi`) rồi đặt `cards.extra` là `{"origin":"ai","clip_id":<mã bài>}`; mục `have` đếm vào `skipped`. `bo_du_so`, `bo_day`, `the_rieng_du_so` ném ra và không lưu gì.
- Nhãn: nơi trả thẻ của một bộ (`BoThe`, `BoTheController`) thêm `ai` (bool, `extra.origin` là `ai`). `TheRieng::sua` bỏ `origin` khỏi `extra`: người học đã xem và sửa thì coi là đã duyệt. File tải dữ liệu (`own_cards`) thêm `origin`.

### 1D.3 API và app

- `POST nghe/{id}/tu-vung` (`whereNumber`, `throttle:10,1,rut-tu`): `BaiNghe::lay`, `chanKhach`; trả `{data: {items: [{i, de, type, article, forms, vi, example_de, example_vi, have}], truncated}, meta}`.
- `POST nghe/{id}/tu-vung/luu` (cùng throttle): `{items: [{i, de}]` 1 đến 30 phần tử`, deck_id?: số, name?: chuỗi tối đa 80}`; trả 201 `{data: {deck_id, slug, saved, skipped}}`. Thêm hai route vào bảng của `RouteBaoVeTest` và `DuLieuNguoiKhacTest` (`ROUTE_THAM_SO`).
- `lib/nghe.ts`: `apiNghe.rutTu(id)`, `apiNghe.luuTu(id, …)` (gọi `quenDaTai` vì danh sách bộ thẻ đổi).
- `ChepChinhTa`: link "Rút từ vựng bằng AI" khi `coTabAi(toi.ai)` và bài có từ 3 câu. Màn mới `screens/nghe/TuVungBaiNghe.tsx`, route `/nghe/:id/tu-vung`, nạp `lazy` (bẫy đã ghi: không nhập tĩnh màn AI).
- Màn: tiêu đề `rutTuTieuDe`; cổng `CongAi`; nút `rutTuNut` và số lượt còn (`useHoiAi`, `ConLuotAi`). Có kết quả: nhãn chữ `rutTuNhan` và câu `rutTuXemLai`; danh sách `<ul>`, mỗi mục một checkbox có nhãn là `de` (kèm article), dưới là loại bằng chữ, `forms`, nghĩa, câu ví dụ (`lang="de"`) và nghĩa câu; mục `have` không chọn sẵn và có chữ `rutTuDaCo`; hai nút chọn tất cả, bỏ chọn. Khối chọn bộ: `<select>` các bộ của tôi và lựa chọn `rutTuBoMoi` kèm ô tên (mặc định `rutTuTenMacDinh`). Nút `rutTuLuu` tắt khi chưa chọn mục nào. Lưu xong: dòng `role="status"` `rutTuDaLuu` (kèm `rutTuBoQua` khi có) và link tới bộ (`duongVe`). `truncated`: dòng `rutTuCatBot`. Lỗi: `loi.message`; lỗi 409 thì xoá danh sách để người học rút lại.
- `BoTheChiTiet`: thẻ có `ai` hiện nhãn chữ `rutTuNhan`.
- `BoNoiGia::mau()` cho `extract`: ba mục, câu ví dụ lấy từ lời thoại bài mẫu "Am Bahnhof" (`NoiDungThuSeeder::baiNgheMau`).

| Khoá (`nghe`) | vi | en |
| --- | --- | --- |
| `rutTu` | Rút từ vựng bằng AI | Pick vocabulary with AI |
| `rutTuTieuDe` | Từ vựng của bài: {ten} | Vocabulary from: {ten} |
| `rutTuNut` | Rút từ | Pick vocabulary |
| `rutTuNhan` | AI, chưa duyệt | AI, not reviewed |
| `rutTuXemLai` | Đây là gợi ý của AI. Xem lại từng mục trước khi lưu. | These are AI suggestions. Check each one before saving. |
| `rutTuDaCo` | Đã có trong thẻ của bạn | Already in your cards |
| `rutTuChonHet` | Chọn tất cả | Select all |
| `rutTuBoChon` | Bỏ chọn tất cả | Clear all |
| `rutTuBo` | Lưu vào bộ | Save to deck |
| `rutTuBoMoi` | Bộ mới | New deck |
| `rutTuTenBo` | Tên bộ mới | New deck name |
| `rutTuTenMacDinh` | Bài nghe: {ten} | Listening: {ten} |
| `rutTuLuu` | Lưu {n} thẻ | Save {n} cards |
| `rutTuDaLuu` | Đã lưu {n} thẻ vào bộ {bo}. | Saved {n} cards to the deck {bo}. |
| `rutTuBoQua` | {n} mục đã có nên không lưu lại. | {n} items were already in your cards and were skipped. |
| `rutTuCatBot` | Bài dài: AI chỉ đọc phần đầu của lời thoại. | Long clip: the AI read only the first part of the transcript. |
| `rutTuLoai` (`word`, `separable`, `verb_prep`, `phrase`, `pattern`) | Từ; Động từ tách; Động từ + giới từ; Cụm cố định; Câu mẫu | Word; Separable verb; Verb + preposition; Fixed phrase; Sentence pattern |

| Mã | HTTP | Tiếng Việt | English |
| --- | --- | --- | --- |
| `rut_tu_ngan` | 422 | Bài này quá ngắn để rút từ. | This clip is too short to pick vocabulary from. |
| `rut_tu_doi` | 409 | Danh sách gợi ý đã đổi. Bấm Rút từ lại. | The suggestions have changed. Pick vocabulary again. |

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Phần A, đợt 1: máy chủ

- [x] 1.1: `TachCau`, `TachCauTest`. 1.2: `LoiThoai` (bỏ `gop`, 600 câu, phần mười giây), sửa test cũ.
- [x] 1.3: migration, `schema.sql`, `seed.sql`, ba chỗ đếm, `QuyenLoiTest`, xoá tài khoản. 1.10: lệnh đo đối chiếu với phụ đề có sẵn, ô `den_giay` của workflow.
- [x] 1.4: bốn lớp nguồn phụ đề, `config/nghe.php`, biến môi trường, `env-production.py` và test của nó.
- [x] 1.5, 1.6: `TaiPhuDe`, route, `meta.subtitles`, bảy mã ở hai file `api.php`.
- [x] 1.7: nút và hướng dẫn ở `BaiNgheResource`, hai cảnh báo ở `TongQuan`. 1.9: dòng ở trang Quyền riêng tư.
- [x] Test Pest ở mục 3 (dòng 1 đến 7, và 10). `php -l`, đẩy, đọc CI.

### Phần A, đợt 2: app

- [x] 1.8: `lib/nghe.ts`, `FormThem`, chữ hai tiếng.
- [x] Test Vitest ở mục 3 (dòng 8); sửa test cũ của `Nghe.test.tsx` bị lệch. Đủ ba lệnh kiểm, đẩy, đọc CI.

### Phần A, đợt 3: kiểm và lần đưa lên `main` thứ nhất

- [x] `tests/e2e/g5-tuan4.spec.ts` (mục 3 dòng 9).
- [x] `dien-tap` trên nhánh (để trống ô `lenh`): migration chạy xong, `video_subtitles` 0 dòng, `entitlements` thêm 2, `plan_entitlements` thêm 10, bảng của người học không đổi số dòng.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên màn Nghe (form thêm, hướng dẫn mở), hai cỡ màn hình; `nightly`.
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 4 của G5", phần A; bẫy: bản PHP và bản Python của tách câu phải cùng qua `tach_cau_mau.json`, sửa một bên thì sửa bên kia; dạng "mốc chữ" không bị tách lại; `mode=native` là bắt buộc), `lo-trinh-g5.md`, `tach-cau-phu-de.md` (mục 4 ghi đã làm), `viec-cua-nguoi-dung.md` (việc 25 bên dưới).
- [x] Báo người dùng (tối đa 8 dòng) và hỏi đưa lên `main` lần một: có migration, chỉ thêm bảng và hai quyền lợi. Nói rõ: **nhập khoá Supadata (việc 25) trước khi đồng ý** thì một lần deploy là đủ cho cả nút và phép đo.

### Phần B: đo

- [x] 1B bước 1 đến 3: liệt kê, hỏi người dùng, chạy hai lượt đo, viết `docs/do-loi-thoai.md`.
- [x] 1B bước 4 đến 7: kết luận theo ngưỡng, ghi mục 5 những gì lệch. Báo người dùng ba dòng số.

### Phần C: Gemini chép lời thoại

- [x] 1C.1: hai ô cài đặt, `ChepLoiThoai::goi`, `DoLoiThoai` dùng lại, trang Quyền riêng tư.
- [x] 1C.2, 1C.3: `xin`, lệnh `app:chep-loi-thoai`, lịch, `TaiPhuDe::cau` dùng dòng `gemini`.
- [x] 1C.4: hai route, `meta`, nút quản trị, ba mã ở hai file `api.php`; app: nút, hỏi lại, chữ hai tiếng.
- [x] Test ở mục 3 (dòng 11 đến 14, phần C của dòng 17). Đẩy, đọc CI.

### Phần D: AI rút từ

- [x] 1D.1: loại `extract`, khuôn, migration và `seed.sql` cho `ai_prompts`, số đếm, AI giả.
- [x] 1D.2, 1D.3 (máy chủ): `RutTu`, hai route, nhãn `ai` của thẻ, `TheRieng::sua`, tải dữ liệu, hai mã lỗi.
- [x] 1D.3 (app): `lib/nghe.ts`, `TuVungBaiNghe.tsx`, route, link ở `ChepChinhTa`, nhãn ở `BoTheChiTiet`, chữ hai tiếng.
- [x] Test ở mục 3 (dòng 15, 16, phần D của dòng 17). Đủ ba lệnh kiểm, đẩy, đọc CI.

### Kiểm cuối và lần đưa lên `main` thứ hai

- [x] Seeder: một tài khoản mới cho phần C và D (số kế tiếp sau `SO_TAI_KHOAN_HOC` hiện có, hằng `TAI_KHOAN_G5_TUAN_4`; dùng được AI ngay như `TAI_KHOAN_AI`; mỗi lần chạy xoá bộ thẻ, thẻ riêng, đường dẫn nghe của nó và các dòng `video_subtitles` nó tạo; bật `ai.transcribe_enabled` trong môi trường thử); sửa số đếm ở `NguoiHocThuSeederTest` và chú thích ở `phien.ts`.
- [x] `tests/e2e/g5-tuan4-ai.spec.ts` (mục 3 dòng 18).
- [x] `dien-tap`: migration `prompt_rut_tu` chạy xong, `ai_prompts` thêm 1, bảng của người học không đổi số dòng.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên màn Nghe và màn Từ vựng của bài, hai cỡ màn hình; `nightly`.
- [x] Tài liệu: `huong-dan-lam-viec.md` (phần C, D; bẫy: dòng `pending` do lệnh nền xử lý, không gọi Gemini trong yêu cầu web trừ khi là AI giả; nhật ký AI không chứa lời thoại; `luu` so `de` với gợi ý), `huong-dan-ai.md` (hai ô cài đặt, loại `extract`, lịch mới), `lo-trinh-g5.md` (tuần 4 xong; audio ngoài YouTube ghi nợ), `viec-cua-nguoi-dung.md` (việc 26: xem `docs/do-loi-thoai.md` rồi quyết bật "Cho người học nhờ AI chép lời thoại" ở Cài đặt AI), ghi chú mục 5.

Việc 25 cho `viec-cua-nguoi-dung.md`: "Khoá Supadata cho nút Tải subtitle. (1) Vào https://supadata.ai, đăng ký gói Free (không cần thẻ). (2) Trong trang quản lý của Supadata, tạo một API key và chép lại. (3) GitHub → repo lernbuch → Settings → Secrets and variables → Actions → New repository secret, tên `SUPADATA_API_KEY`, dán khoá. (4) Báo Claude để deploy lại: khoá chỉ vào máy chủ ở lần deploy kế tiếp. Chưa có khoá thì nút ẩn, phần hướng dẫn tự lấy vẫn dùng được. Gói Free có 100 lượt mỗi tháng; trang dừng ở 90."

## 3. Tự kiểm và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Tách câu: 13 trường hợp của `tach_cau_mau.json` ra y hệt; bất biến (không mất chữ, mốc không lùi, không chồng); đầu vào hỏng | `TachCauTest` (mới) |
| 2 | Lời thoại: SRT và YouTube dán tay có câu hết giữa mảnh được tách đúng; dạng "mốc chữ" giữ nguyên; `0:12.4` đọc và xuất đúng; 600 câu được, 601 bị từ chối; lưu lại lời thoại không đổi thì tiến độ còn nguyên | `LoiThoaiTest`, `NgheApiTest` |
| 3 | Nguồn Supadata (`Http::fake`): địa chỉ, đầu `x-api-key`, `mode=native`, `lang`, `url` dựng từ mã; 200 thành mảnh đúng mốc; phần tử hỏng bị bỏ; 200 rỗng và 206 là `none`; 403, 404 là `video`; 401, 402 là `config`; 429 là `limit`; 202, 500, hết giờ chờ, thân không phải JSON là `error`; khoá không có trong log | `PhuDeSupadataTest` (mới) |
| 4 | Lấy phụ đề (bộ giả): lần đầu gọi nguồn, ghi dòng, trả sáu câu ở 1.9; lần hai `cached`, không gọi nguồn, không tính lượt; `none` trong 7 ngày không gọi lại, quá hạn thì gọi lại; `video` 1 ngày; hết lượt ngày (gói free: lần thứ ba bị 429 kèm `reset_at`), người khác vẫn tải được; hết lượt tháng 503 và không gọi nguồn; `limit` bật cờ nghỉ và lần sau không gọi nguồn; `config` bật cờ; hơn 600 câu là `phu_de_dai` và lần sau không gọi lại; ngôn ngữ khác thì trả `lang` khác `wanted`; không có nguồn 503 | `TaiPhuDeTest` (mới) |
| 5 | API: khách xem thử 403; chưa đăng nhập 401; link lạ 422 ở `url`; trả đúng khuôn; `meta.subtitles` đúng theo có nguồn hay không và sai với khách; quá 10 lần một phút bị 429 | `NgheApiTest`, `RouteBaoVeTest` |
| 6 | Quản trị: nút điền ô lời thoại và báo số câu; link lạ, `TuChoiAi` thành thông báo; không có nguồn thì nút tắt; bài kiểu file không có nút; quản trị không bị tính lượt ngày; hai cảnh báo ở Tổng quan hiện đúng lúc | `BaiNgheQuanTriTest`, `TongQuanTest` |
| 7 | Dữ liệu: quyền lợi `subtitle_fetches` đúng theo gói; xoá tài khoản làm `created_by` thành NULL, dòng còn nguyên; `env-production.py` điền `SUPADATA_API_KEY`, bản diễn tập có `SUB_DRIVER=fake` và không có khoá | `QuyenLoiTest`, `XoaTaiKhoanTest`, `test_env_production.py` |
| 8 | Form thêm: không có `subtitles` thì không có nút nhưng có hướng dẫn; nút tắt khi link trống hoặc mất mạng; bấm thì điền ô, có dòng báo số câu; ô đang có chữ thì hỏi lại, Huỷ giữ nguyên; ngôn ngữ khác có dòng báo; lỗi `phu_de_khong_co` hiện chữ và mở hướng dẫn; `phu_de_dai` không mở; đang tải thì nút tắt và có `aria-busy`; hướng dẫn có bốn bước | `screens/nghe/Nghe.test.tsx` |
| 9 | Trình duyệt, phần A (tài khoản 27, hai cỡ màn hình): vào Nghe, dán một link YouTube, bấm "Tải subtitle", ô lời thoại có sáu dòng ở 1.9 và dòng "Đã tải 6 câu"; mở hướng dẫn thấy bốn bước; lưu, màn chép chính tả có 6 câu; xoá đường dẫn vừa tạo. Màn đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP | `tests/e2e/g5-tuan4.spec.ts` (mới) |
| 10 | Lệnh đo: `--video` khi có nguồn phụ đề thì có số đối chiếu và dòng số của phụ đề; video không có phụ đề thì đo không đối chiếu và in mã; `--den-giay` vào `YeuCauAi`, sai dạng thoát 2; liệt kê in "Nguồn phụ đề"; đầu ra không có chữ của lời thoại hay phụ đề | `DoLoiThoaiTest` |
| 11 | Bộ nối: `ketThucGiay` thành `videoMetadata.endOffset` ("600s") cùng với `fps`; null thì không gửi; `voiCho` giữ giá trị | `AiBoNoiTest` |
| 12 | Xin AI chép (AI giả): công tắc tắt 503 với người học, quản trị vẫn được; cổng AI chưa sẵn sàng bị từ chối đúng mã; lần đầu tạo dòng `pending`; gọi lại vẫn `pending`, không thêm dòng; đã `ok` thì trả ngay và không tính lượt; hết lượt ngày 429 kèm `reset_at`; chạm trần bị từ chối; `error` chưa hết hạn 502, hết hạn thì xếp lại; `chep_ngay` bật thì trả `ok` ngay, ở production thì không | `ChepLoiThoaiTest` (mới) |
| 13 | Lệnh nền: `pending` thành `ok` với câu và mốc đúng; `ai_requests` loại `transcribe` có token, chi phí, `user_id` NULL; lỗi lần một giữ `pending`, lần hai thành `error`; chạm trần thì dừng, không gọi; `ketThucGiay` bằng số phút × 60; hơn 600 câu thì cắt; `TaiPhuDe::lay` trả `source` `ai` khi không có phụ đề; `GET` trả đúng bốn trạng thái | `ChepLoiThoaiTest`, `TaiPhuDeTest` |
| 14 | Cài đặt: hai ô mới lưu và đọc đúng; số phút ngoài 1 đến 30 bị từ chối; `meta.ai_transcribe` theo công tắc và sai với khách; quyền lợi `transcribe_daily` đúng theo gói | `AiCaiDatTest`, `NgheApiTest`, `QuyenLoiTest` |
| 15 | Rút từ (AI giả): mục đúng khuôn; bỏ mục trùng và mục rỗng; câu ví dụ không có trong bài bị bỏ; `have` đúng; văn bản cắt ở 6.000 ký tự và `truncated`; bài dưới 3 câu 422; bài nháp và bài riêng của người khác 404; khách 403; lần hai lấy từ bộ nhớ, không trừ lượt; `ai_requests.input_excerpt` không chứa lời thoại | `RutTuTest` (mới) |
| 16 | Lưu thẻ: vào bộ mới và bộ có sẵn; thẻ có nghĩa, ví dụ, `extra.origin` là `ai`; mục `have` bị bỏ qua và đếm; `de` lệch gợi ý 409; chỉ số lạ 422; `bo_du_so`, `bo_day`, `the_rieng_du_so` không lưu gì; bộ của người khác 404; sửa thẻ thì hết nhãn; file tải dữ liệu có `origin` | `RutTuTest`, `XuatDuLieuTest` |
| 17 | App. Phần C: nút AI chép chỉ hiện sau `phu_de_khong_co` và khi `ai_transcribe`; `pending` rồi `ok` thì điền ô; hết 36 lần hỏi hiện `aiChepLau`; rời màn dừng hỏi. Phần D: cổng AI; danh sách có checkbox và nhãn; mục `have` không chọn sẵn; lưu vào bộ mới và bộ có sẵn; lỗi 409 hiện chữ và xoá danh sách; `BoTheChiTiet` có nhãn "AI, chưa duyệt" | `Nghe.test.tsx`, `TuVungBaiNghe.test.tsx` (mới), `BoTheChiTiet.test.tsx` |
| 18 | Trình duyệt, phần C và D (tài khoản mới, hai cỡ màn hình): dán link video `nosub000000`, bấm "Tải subtitle" thấy "Video này không có subtitle", bấm "Nhờ AI chép lời thoại", ô lời thoại được điền và có dòng "AI đã chép"; mở bài mẫu "Am Bahnhof", bấm "Rút từ vựng bằng AI", rút, bỏ chọn một mục, lưu vào bộ mới, mở bộ thấy hai thẻ có nhãn "AI, chưa duyệt". Hai màn đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP | `tests/e2e/g5-tuan4-ai.spec.ts` (mới) |

## 4. Xong tuần 4 khi

1. Mọi ô ở mục 2 đã tích (phần B được phép dừng ở bước 1 nếu máy chủ chưa có khoá Supadata; khi đó ghi mục 5 và nhắc người dùng).
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `dien-tap` và `nightly` đạt; Impeccable 0 lỗi chính; `python3 -m unittest tools/nghe/test_tach_cau.py` đạt.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g5-tuan4`. Không chạy `do-loi-thoai` ở chế độ `do` khi chưa hỏi người dùng.
4. Hai lần báo người dùng, mỗi lần tối đa 8 dòng. Lần một (sau phần A): chín mục tự kiểm đầu và mục 10 kèm số test, kết quả `dien-tap`, việc 25, hỏi đưa lên `main`. Lần hai (sau phần D): mục 11 đến 18, ba dòng số của phép đo và đề nghị bật hay chưa bật công tắc AI chép, việc lệch ở mục 5, hỏi đưa lên `main` (có migration, chỉ thêm một dòng lời nhắc), việc 26, việc kế tiếp theo `docs/lo-trinh-g5.md`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: tháng tính theo lịch (UTC) trong khi Supadata có thể tính theo ngày đăng ký; trần 90 trên 100 và mã 429 của Supadata là hai lớp chặn. Mốc đầu vào lùi hoặc trùng không bị từ chối: `TachCau` kẹp về mốc trước.
- Fable, lúc soạn: thuật toán tách câu mới đo trên một video tiếng Anh của người dùng (442 mảnh thành 308 câu); tiếng Đức mới thử bằng chữ tự soạn. Phần B cho số trên phụ đề tiếng Đức thật.
- Fable, lúc soạn: `videoMetadata.endOffset` viết theo trí nhớ về tài liệu Gemini, chưa kiểm lại được; phần B bước 5 là phép kiểm. Bốn video mẫu chỉ mới kiểm tên và kênh.
- Fable, lúc soạn: AI chép ghi `ai_requests` với `user_id` NULL để không lẫn vào `ai_daily`; lượt của người học đếm ở `video_subtitles`. Rút từ đi qua `HoiAi` nên tính vào `ai_daily`.
- Fable, lúc soạn: nhãn "AI, chưa duyệt" mất khi người học sửa thẻ. Chưa có nút "đã duyệt" riêng; cần thì làm sau.
- Opus, 05/12: làm cả A, C, D rồi đưa lên `main` một lần (người dùng bảo "làm rồi deploy"); phần B chưa chạy vì máy chủ chưa có khoá Supadata và cần hỏi người dùng trước khi gọi Gemini thật. Ô "báo và hỏi đưa lên main lần một" gộp vào lần báo cuối.
- Opus: `ChepLoiThoai` dùng `DoLoiThoai::do` làm lõi (chiều ngược với 1C.1: lệnh đo giữ nguyên, `do` trả thêm `cau`); `do` cắt lời AI còn 600 câu trước khi đọc, để video dài không bị từ chối cả.
- Opus: nút "Tải subtitle" và "AI chép lời thoại" ở quản trị đặt ở đầu trang tạo và sửa (`getHeaderActions`, phương án dự phòng của 1.7), để test được bằng `callAction`.
- Opus: `TaiPhuDe` đọc bản đã lưu (kể cả bản AI chép) trước khi kiểm có nguồn: video đã lấy rồi vẫn dùng được khi chưa có khoá. `POST nghe/phu-de/ai` trả thêm `video_id` để app hỏi lại.
- Opus: bộ giả coi mọi mã video bắt đầu bằng "nosub" là không có phụ đề (hai cỡ màn hình của e2e dùng hai mã khác nhau). Test trình duyệt của phần C, D nằm chung `tests/e2e/g5-tuan4.spec.ts`, cùng tài khoản 28 (thay cho file `g5-tuan4-ai.spec.ts`); tài khoản 28 dùng được AI ngay. Tuần 5 đổi sang tài khoản 29 (đã sửa `viec-g5-tuan-5.md`).
- Opus: loại `extract` cần tham số `level` trong lời nhắc nên `THAM_SO` là `['level', 'text']`. Bộ câu thử của `app:ai-thu` (`resources/ai/mau-thu.json`) chưa có câu cho `extract`; test của nó bỏ loại này.
- Opus, 05/12: phần B đã đo (người dùng đồng ý), số ở `docs/do-loi-thoai.md`. Trung vị từ sai so với phụ đề có sẵn là 12,65%, trượt ngưỡng 12% chút ít, nhưng ba phụ đề là loại tự tạo không dấu câu; so với lời thoại đã duyệt chỉ 0,8%. Các ngưỡng khác đạt; cắt ở giây 60 có tác dụng nên giữ `ketThucGiay`. Đề nghị bật công tắc cho danh sách thử.
