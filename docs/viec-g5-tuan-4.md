# G5 tuần 4, đợt 1: nút "Tải subtitle" (danh sách việc)

Viết 05/12/2026. Người dùng đã chốt hết các điểm ở mục 1. Nhánh `work/g5-tuan4` (đã tạo, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước, rồi `docs/tach-cau-phu-de.md` (thuật toán, 60 dòng). File này đủ để làm hết đợt 1; không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

Tuần 4 chia hai đợt. **Đợt 1 (file này)** không cần AI và không chờ số đo. **Đợt 2** (Gemini chép lời thoại, AI rút từ thành bộ thẻ, audio ngoài YouTube) chưa soạn: chờ phép đo ở `viec-g5-le-0.md`.

Nếu tuần 5 đã lên `main` trước: `git fetch -q origin main && git merge origin/main` rồi mới làm. Các con số đếm trong file này (số bảng, số quyền lợi) là số **cộng thêm**; số gốc lấy theo hiện trạng.

**Xong đợt này thì có gì:**

- Ở form thêm Đường dẫn của tôi và ở trang quản trị Bài nghe có nút **"Tải subtitle"**: bấm là phụ đề có sẵn của video YouTube được lấy về, ghép thành câu trọn kèm mốc, điền vào ô lời thoại; sửa được trước khi lưu.
- Cạnh nút có phần **hướng dẫn tự lấy subtitle từ YouTube** (mở ra, gập lại).
- Lời thoại dán tay (SRT, WebVTT, bản chép lời của YouTube) cũng được ghép thành câu trọn bằng cùng thuật toán.
- Một bài nhận tới 600 câu; mốc trong ô sửa chính xác tới phần mười giây.

**Không làm đợt này:** Gemini chép lời thoại; AI rút từ; nút ở form sửa lời thoại (`FormSua`); chọn ngôn ngữ subtitle; nút tải lại bỏ qua bản đã lưu; dịch subtitle; tải subtitle cho bài kiểu file; lấy tên video; trang quản trị riêng cho bảng mới; đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- Có sẵn và đã test: bản mẫu Python `tools/nghe/tach_cau.py`, mẫu thử `tools/nghe/tach_cau_mau.json` (13 trường hợp, chữ tự soạn), `tools/nghe/test_tach_cau.py`. Không sửa ba file này; bản PHP phải cho kết quả y hệt mẫu thử.
- **Có migration** (thêm một bảng, một quyền lợi). Phải chạy `dien-tap` trước khi hỏi đưa lên `main`.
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
  provider    VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'supadata',
  status      VARCHAR(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT 'ok, none (không có phụ đề), video (không xem được), long (quá dài)',
  got_lang    VARCHAR(8) CHARACTER SET ascii COLLATE ascii_bin NULL COMMENT 'ngôn ngữ nhận được',
  cues        JSON NULL COMMENT '[[start_ms, end_ms, "chữ"], …]; chỉ khi status = ok',
  cue_count   SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  credits     TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'lượt đã tốn ở nhà cung cấp',
  created_at  INT UNSIGNED NOT NULL COMMENT 'lúc gọi nhà cung cấp gần nhất',
  created_by  BIGINT UNSIGNED NULL COMMENT 'người bấm; NULL khi tài khoản đã xoá',
  expires_at  INT UNSIGNED NULL COMMENT 'NULL: giữ mãi',
  PRIMARY KEY (id),
  UNIQUE KEY uq_vsubs_video (video_id, lang, provider),
  KEY ix_vsubs_created (created_at),
  KEY ix_vsubs_created_by (created_by, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Phụ đề video đã lấy về, dùng chung; cũng là sổ đếm lượt';
```

- Quyền lợi mới `subtitle_fetches` ("Lượt tải subtitle mỗi ngày", `int`, mặc định `'0'`, mô tả "-1 = không giới hạn", `sort` 10): gói `free` là `'2'`, các gói khác `'10'`. Làm như `dictation_links`: trong migration (`insertOrIgnore`, `down()` gỡ) và trong `seed.sql`.
- Số đếm phải sửa: `tools/schema/test_compare_schema.py` (số bảng cộng 1); `tools/schema/test_schema.py` (`plan_entitlements` cộng 5); `.github/scripts/php-checks.sh` (số thứ hai trong chuỗi `"5 45 10"` cộng 5); `QuyenLoiTest` thêm một ca.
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

`TaiPhuDe::bat(): bool` (có nguồn). `TaiPhuDe::lay(User $user, string $videoId, bool $tinhLuotNgay = true): array{transcript: string, lang: string, wanted: string, sentences: int, cached: bool}`. Ngôn ngữ xin luôn là `NoiDung::LANG`. Thứ tự:

1. Không có nguồn: `TuChoiAi('phu_de_tat', 503)`.
2. Có dòng `video_subtitles` của (mã, ngôn ngữ, `supadata`) chưa hết hạn: `ok` thì dựng kết quả từ `cues` (`cached` true); `none` → `phu_de_khong_co`; `video` → `phu_de_video`; `long` → `phu_de_dai`. Không gọi nguồn, không tính lượt.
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

- `POST nghe/phu-de` (`NgheController::phuDe`, trong nhóm đăng nhập, `throttle:10,1,phu-de`), thân `{url}` (`required|string|max:500`). `BaiNghe::chanKhach` trước; link không phải YouTube thì 422 ở ô `url` với `api.nghe_link_la`. Trả `{data: {transcript, lang, wanted, sentences, cached}}`.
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

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ

- [ ] 1.1: `TachCau`, `TachCauTest`. 1.2: `LoiThoai` (bỏ `gop`, 600 câu, phần mười giây), sửa test cũ.
- [ ] 1.3: migration, `schema.sql`, `seed.sql`, ba chỗ đếm, `QuyenLoiTest`, xoá tài khoản.
- [ ] 1.4: bốn lớp nguồn phụ đề, `config/nghe.php`, biến môi trường, `env-production.py` và test của nó.
- [ ] 1.5, 1.6: `TaiPhuDe`, route, `meta.subtitles`, bảy mã ở hai file `api.php`.
- [ ] 1.7: nút và hướng dẫn ở `BaiNgheResource`, hai cảnh báo ở `TongQuan`. 1.9: dòng ở trang Quyền riêng tư.
- [ ] Test Pest ở mục 3 (dòng 1 đến 7). `php -l`, đẩy, đọc CI.

### Đợt 2: app

- [ ] 1.8: `lib/nghe.ts`, `FormThem`, chữ hai tiếng.
- [ ] Test Vitest ở mục 3 (dòng 8); sửa test cũ của `Nghe.test.tsx` bị lệch. Đủ ba lệnh kiểm, đẩy, đọc CI.

### Đợt 3: kiểm

- [ ] `tests/e2e/g5-tuan4.spec.ts` (mục 3 dòng 9).
- [ ] `dien-tap` trên nhánh (để trống ô `lenh`): migration chạy xong, `video_subtitles` 0 dòng, `entitlements` thêm 1, `plan_entitlements` thêm 5, bảng của người học không đổi số dòng.
- [ ] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên màn Nghe (form thêm, hướng dẫn mở), hai cỡ màn hình; `nightly`.
- [ ] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 4 của G5"; bẫy: bản PHP và bản Python của tách câu phải cùng qua `tach_cau_mau.json`, sửa một bên thì sửa bên kia; dạng "mốc chữ" không bị tách lại; `mode=native` là bắt buộc), `lo-trinh-g5.md`, `tach-cau-phu-de.md` (mục 4 ghi đã làm), `viec-cua-nguoi-dung.md` (việc 25 bên dưới), ghi chú mục 5.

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
| 9 | Trình duyệt (tài khoản 27, hai cỡ màn hình): vào Nghe, dán một link YouTube, bấm "Tải subtitle", ô lời thoại có sáu dòng ở 1.9 và dòng "Đã tải 6 câu"; mở hướng dẫn thấy bốn bước; lưu, màn chép chính tả có 6 câu; xoá đường dẫn vừa tạo. Màn đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP | `tests/e2e/g5-tuan4.spec.ts` (mới) |

## 4. Xong đợt 1 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `dien-tap` và `nightly` đạt; Impeccable 0 lỗi chính; `python3 -m unittest tools/nghe/test_tach_cau.py` đạt.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g5-tuan4`.
4. Báo người dùng tối đa 8 dòng: chín mục tự kiểm kèm số test; kết quả `dien-tap`; việc lệch ở mục 5; hỏi đưa lên `main` (có migration, chỉ thêm bảng và một quyền lợi); việc của người dùng: việc 25 (khoá Supadata), sau đó thử nút với một video tiếng Đức có phụ đề; việc kế tiếp theo `docs/lo-trinh-g5.md`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: tháng tính theo lịch (UTC) trong khi Supadata có thể tính theo ngày đăng ký; trần 90 trên 100 và mã 429 của Supadata là hai lớp chặn. Mốc đầu vào lùi hoặc trùng không bị từ chối: `TachCau` kẹp về mốc trước.
- Fable, lúc soạn: thuật toán mới đo trên một video tiếng Anh của người dùng (442 mảnh thành 308 câu); tiếng Đức mới thử bằng chữ tự soạn. Sau deploy, nếu video tiếng Đức thật cho câu ngắt lạ thì sửa hằng số ở cả hai bản và thêm trường hợp vào mẫu thử.
