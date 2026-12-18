# Đức–Anh đợt 7b: bài nghe đọc bằng giọng có sẵn của máy (không tạo file)

Viết 18/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-de-en.md` (đợt 7, quyết định 8). Nhánh `work/du-lieu-de-en`, làm tiếp trên đợt 1b. **Không đưa lên `main`** (người dùng 18/12: code xong hết các đợt rồi mới đưa lên).

**Vì sao:** người dùng 18/12 (22:40) chốt: hiện tại ưu tiên giọng có sẵn, chưa tạo file giọng đọc. Đợt 7a đã dựng 288 bài nghe (hội thoại, lời thoại của khoá học) nhưng giữ nháp vì chưa có file. Đợt này thêm kiểu bài nghe **`tts`: đọc từng câu của lời thoại bằng giọng tiếng Đức có sẵn của máy người học** (Web Speech API, `resources/js/app/lib/speech.ts`), để 288 bài xuất bản được và mọi chỗ trong app (màn Nghe, lời thoại, chép chính tả, khối khoá học, bộ câu hỏi Hören) phát được. Khi sau này có file thì `app:nghe-dang-ky` (đợt 7a) đổi bài sang kiểu `file`, không phải sửa gì thêm.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc" (đúng khoảng dòng). Không đọc lại lộ trình, file việc 7a, không dò dữ liệu thật: số đã có ở 7a (288 bài, 3.329 câu, nhiều nhất 21 câu một bài).
2. **Không tạo âm thanh, không gọi Piper, Azure, Gemini, không chạy `docs/viec-nghe-thu-giong.md`.**
3. Câu đọc theo (đợt 6, `screens/noi/NhomDocTheo.tsx` dòng 152) đã dùng `AudioButton` có `text`, tức là không có file thì đọc bằng giọng máy: **không sửa**, chỉ thêm một test chứng minh (mục 5).
4. PHP chỉ kiểm bằng CI; ba lần đẩy theo bảng việc; `php -l` trước mỗi lần đẩy; xem bằng `python3 tools/ci/xem_ci.py --cho`. Vitest chạy tại chỗ: `npx vitest run --maxWorkers=1 <đường dẫn>`.
5. Bẫy cũ: Pint (`use` theo chữ cái, dòng trống trước `return` trong closure nhiều dòng), Larastan (không `is_int`, `is_array`, `=== null` thừa), `assertJsonPath` so kiểu chặt, file dùng chung (`i18n/{vi,en}.ts`, `schema.sql`) chỉ thêm ở cuối nhóm, không chạy prettier lên file cũ. Test trình duyệt (Playwright, Chromium headless) **không có giọng nào**: mọi kiểm tra phát bằng giọng máy làm ở Vitest với `speechSynthesis` giả; e2e chỉ kiểm phần hiện ra.
6. Không sửa: `design/**`, `resources/css/**`, `HomNay.tsx`, `welcome.blade.php`, `app/Support/NhapNoiDung/XoaNoiDung.php`, `lib/speech.ts` ngoài phần thêm ở mục 3.

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | ✅ `git fetch -q origin && git rebase origin/main`; sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 7b; file giữ ở mục 7) | `docs/phoi-hop.md` | | |
| 1 | ✅ A: kiểu `tts` ở database, model, quản trị | migration mới (chỉ đổi chú thích cột `kind`), `schema.sql`, `app/Models/ListeningClip.php` (`KIEU`), `BaiNgheResource.php` (107 đến 116) | `2027_06_01_000001_bai_nghe_khoa_hoc.php` | `BaiNgheQuanTriTest.php` |
| 2 | ✅ B: gói `nghe` ghi kiểu `tts` và xuất bản; `nghe-dang-ky` đổi sang `file`. **Đẩy lần 1** | `GoiNghe.php` (dòng 93, 156), `NgheDangKy.php`, `NgheCanTao.php` | | `NhapLernwebNgheTest.php`, `NgheAmThanhLenhTest.php` |
| 3 | ✅ C: API | `BaiNghe.php` (`chiTiet` 290 đến 301, `tomTat` 214), `BaiTap.php` (`amThanhBo`), `KhoaHocChuong.php` (khối có `clip`) | | `NgheKhoaHocApiTest.php`, `NgheApiTest.php` |
| 4 | ✅ D: máy phát giọng máy, trình phát, ba chỗ phát. **Đẩy lần 2** | `lib/speech.ts` (thêm), `lib/youtube.ts` (thêm `mayGiongMay`), `lib/nghe.ts` (`KieuBai` dòng 9), `components/nghe/TrinhPhat.tsx`, `components/nghe/DocLoiThoai.tsx` (mới), `screens/luyenTap/ChayBai.tsx` (655 đến 659), `screens/khoaHoc/PhanKhoaHoc.tsx` (139 đến 144), `lib/{baiTap,khoaHoc}.ts`, `i18n/{vi,en}.ts` | `lib/youtube.ts` 11 đến 36 (`MayPhat`), 120 đến 160 (`mayFile`); `screens/nghe/LoiThoai.tsx` 60 đến 130 | `lib/mayGiongMay.test.ts` (mới), `components/nghe/DocLoiThoai.test.tsx` (mới), thêm vào `TrinhPhat.test.tsx`, `CauMo.test.tsx`, `KhoaHoc.test.tsx`, `DocTheo.test.tsx` (mục 5) |
| 5 | ✅ E: e2e, tài liệu (mục 7). **Đẩy lần 3**, báo người dùng (mục 8) | `tests/e2e/nghe-khoa-hoc.spec.ts`, `.github/scripts/web-checks.sh` (dòng 26) | | |

**Không làm đợt này:** tạo file âm thanh; chọn giọng cố định cho từng người nói qua tên (chỉ luân phiên theo thứ tự, mục 3); câu hỏi nghe thêm dạng; bài thi thử (đợt 8b); đổi cách chấm chép chính tả; phát giọng máy cho bài người học tự thêm (YouTube, file của họ).

## 1. Quyết định

1. `listening_clips.kind` thêm giá trị `tts` (cột VARCHAR(10) đã đủ, chỉ đổi chú thích thành `'file, youtube, tts'`). Bài `tts` không có `audio_path`, `video_id`; phát bằng giọng máy từ câu của bài.
2. Bài `tts` luôn có mốc **ảo**: câu thứ `i` (đếm từ 0 theo `sort`) có `start_ms = i * 10000`, `end_ms = i * 10000 + 9999`. API trả mốc ảo này và `timed = true`, nên màn lời thoại, chép chính tả, nghe hiểu dùng y như bài file có mốc (`phat(start, end)`, `viTriMs()`), không phải sửa logic của ba màn đó. Cột `start_ms`, `end_ms` trong database của bài `tts` vẫn `NULL` (mốc ảo chỉ ở API).
3. Giọng: dùng các giọng tiếng Đức của máy theo thứ tự `germanVoice()` đang chọn (nữ trước, rồi chưa rõ, rồi nam). Người nói thứ `k` (theo lần đầu xuất hiện trong bài) dùng giọng `k mod số giọng`. Máy chỉ có một giọng thì mọi người nói cùng giọng. Máy không có giọng tiếng Đức: trình phát báo "Máy này chưa có giọng tiếng Đức" (dùng câu sẵn có của `speech.ts`), không lỗi.
4. Gói `nghe` ghi bài mới kiểu `tts` và **xuất bản theo nguồn** như các gói khác (`--ban-nhap` giữ nháp; nguồn `lernweb-kurs` cho xuất bản). Bài đã có file (`audio_path` khác null) giữ kiểu `file`. Đây là đổi so với quyết định 2 của đợt 7a ("bài mới luôn nháp"); ghi rõ trong tài liệu.
5. `app:nghe-dang-ky` ghi file thì đổi kiểu thành `file` (giữ nguyên các luật kiểm của 7a). `app:nghe-can-tao` không đổi (vẫn in bài thiếu file, kể cả bài `tts`).

## 2. Database, quản trị, gói nhập (bước 1, 2)

- Migration `2027_06_08_000001_bai_nghe_giong_may.php`: đổi chú thích cột `kind` (giữ kiểu, độ dài, charset, collation, `NOT NULL`); `down` trả chú thích cũ. `schema.sql` sửa chú thích tại chỗ.
- `ListeningClip::KIEU` thêm `'tts' => 'Giọng máy (đọc lời thoại)'`. `BaiNgheResource`: kiểu `tts` thì ẩn ô file và ô link YouTube; xuất bản bài `tts` bắt buộc có lời thoại (ít nhất một câu): thêm luật ở ô lời thoại theo cách ô file đang làm (dòng 112, 113), câu báo "Bài xuất bản kiểu giọng máy phải có lời thoại.". `LuuBaiNghe::tachDuLieu` (dòng 112): `tts` cũng xoá `audio_path`, `video_id`. Test thêm vào `BaiNgheQuanTriTest`: tạo bài `tts` có lời thoại, xuất bản được; không có lời thoại thì lỗi; đổi bài `tts` sang `file` vẫn đòi file như cũ.
- `GoiNghe`: trước `ghiBang` (dòng 156), đọc các mã đã có file (`whereIn('code', …)->whereNotNull('audio_path')`); `kind` của dòng = `file` nếu có file, không thì `tts` (thay `'kind' => 'file'` ở dòng 93). `ghiBang(…, $xuatBan, true)` với `$xuatBan` tính như `GoiNoi` (`! ban_nhap` và nguồn cho xuất bản). Bỏ dòng cảnh báo "Bài nghe ghi ở dạng nháp…", thay bằng "Bài nghe đọc bằng giọng có sẵn của máy người học cho tới khi có file âm thanh." Docblock lớp sửa theo.
- `NgheDangKy`: phần `update` của bài thêm `'kind' => 'file'`; điều kiện "không đổi gì" thêm `$bai->kind === 'file'`.
- Test sửa và thêm: `NhapLernwebNgheTest` (bài mới là `tts`, `published`; `--ban-nhap` giữ nháp; bài có file chạy lại vẫn `file`; chạy lại 0 thay đổi). `NgheAmThanhLenhTest` (sau `dang-ky` bài thành `file`; chạy lại không đổi). Test đang khẳng định "luôn nháp" thì sửa và ghi vào cuối file này.

## 3. API (bước 3)

- `BaiNghe::chiTiet`: bài `tts` trả `kind = 'tts'`, `audio_url = null`, `video_id = null`, `timed = true`, mỗi câu có mốc ảo (quyết định 2). Thêm hàm thuần `BaiNghe::mocAo(array $cau): array` (dùng ở đây và test). `tomTat`: `timed = true` với bài `tts`.
- `BaiTap::amThanhBo`: bỏ điều kiện `whereNotNull('audio_path')`; `set.audio` = `{clip_id, url}` với bài `file`, `{clip_id, url: null, tts: true, lines: [{speaker, text}]}` với bài `tts` (một truy vấn câu cho mọi bài `tts` của lô).
- `KhoaHocChuong::phan`: khối có bài `tts` thì `clip` = `{id, audio_url: null, tts: true, lines: [...]}`; bài `file` như cũ. Một truy vấn câu cho cả phần.
- Test thêm vào `NgheKhoaHocApiTest`: bài nhập `tts` đã xuất bản → `GET /nghe/{id}` có `kind tts`, `timed true`, câu 0 mốc `0–9999`, câu 1 `10000–19999`; khối khoá học và bộ câu hỏi có `tts: true` và `lines`; sau khi đổi sang `file` (giả lập như test hiện có) thì về dạng cũ, không có `lines`. Thư viện Nghe (`GET /nghe`) có bài `tts`.

## 4. App (bước 4)

- `lib/speech.ts`: thêm `germanVoices(): SpeechSynthesisVoice[]` (cùng thứ tự `germanVoice()`; `germanVoice()` dùng lại nó, kết quả như cũ) và `speakWith(text, { voice, rate }): Promise<SpeakResult>` (một câu, không đợi `voiceschanged` lần hai; dùng chung phần huỷ `synth.cancel()`).
- `lib/youtube.ts`: thêm `mayGiongMay(cau: { start_ms: number; speaker?: string; text: string }[], bao): MayPhat`.
  - `phat(tuMs, denMs)`: câu bắt đầu = câu có `start_ms` lớn nhất ≤ `tuMs`; đọc lần lượt tới câu cuối (`denMs` null) hoặc tới câu chứa `denMs`; báo `dang-phat`, hết thì `dung`. Gọi `phat` mới khi đang đọc thì huỷ lượt cũ (kết quả `interrupted` không báo lỗi).
  - `dung()`: huỷ, báo `dung`, nhớ câu đang đọc; `tiepTuc()`: đọc tiếp từ câu đó.
  - `datTocDo(r)`: tốc độ cho câu kế (`0.75` → `rate` 0.7; `1` → 0.95 như `speak()`).
  - `viTriMs()`: `start_ms + 1` của câu đang đọc (null khi chưa đọc).
  - `huy()`: huỷ và thôi gọi `bao`.
  - Không có giọng tiếng Đức: báo `'loi'` (giá trị sẵn có của `TrangThaiPhat`); hai màn đã hiện câu báo khi trạng thái là `loi`, chỉ thêm câu riêng cho giọng máy nếu câu hiện tại nói về file hay YouTube.
- `lib/nghe.ts`: `KieuBai` thêm `'tts'`. `TrinhPhat`: kiểu `tts` dựng `mayGiongMay(bai.segments, …)` (props thêm `segments`; ba chỗ gọi truyền `bai.segments`), hiện một dòng nhỏ "Đọc bằng giọng có sẵn của máy bạn." (`nghe.giongMay`), không có thẻ `<audio>`. Kiểu `file`, `youtube` giữ nguyên.
- `components/nghe/DocLoiThoai.tsx` (mới): nút "Nghe lời thoại" / "Dừng" cho danh sách `lines`, dùng `mayGiongMay` với mốc ảo dựng tại chỗ, có `aria-pressed`; dùng ở `ChayBai.tsx` (chỗ trình phát của bộ, dòng 655: `audio.tts` thì `DocLoiThoai`, không thì `<audio>` như cũ; dòng 382 "chưa có âm thanh" chỉ hiện khi không có `audio`) và `PhanKhoaHoc.tsx` (dòng 139: `clip.tts` thì `DocLoiThoai`, link "Luyện chép chính tả bài này" giữ nguyên). Giữ trình phát ngoài `MotCau` như 7a để không dừng khi sang câu.
- i18n cuối nhóm `nghe`, `lamBai`, `khoaHoc` (vi, en): `giongMay`, `ngheLoiThoai`, `dungDoc`.

## 5. Test app (bước 4)

Dùng `speechSynthesis` giả **có sẵn** ở `resources/js/test/fakeSpeech.ts` (đọc nó trước); thiếu gì (hai giọng `de-DE` "Anna" và "Markus", ghi lại `text`, `voice.name`, `rate`, gọi `onend`) thì thêm vào file đó, giữ nguyên cách dùng cũ.

- `lib/mayGiongMay.test.ts`: phát từ câu 0 đọc hết theo thứ tự, người nói thứ hai dùng giọng thứ hai, người nói thứ ba quay lại giọng đầu; `phat(10000, 19999)` chỉ đọc câu 1; `datTocDo(0.75)` đổi `rate` câu kế; `dung` rồi `tiepTuc` đọc tiếp đúng câu; `viTriMs` theo câu đang đọc; máy không có giọng → trạng thái lỗi, không gọi `speak`; `huy` thì không báo nữa.
- `DocLoiThoai.test.tsx`: bấm "Nghe lời thoại" đọc đủ các dòng, nút thành "Dừng" (`aria-pressed=true`), bấm Dừng thì `cancel`.
- `TrinhPhat.test.tsx`: bài `tts` không có `<audio>`, có dòng "Đọc bằng giọng có sẵn của máy bạn.", `onMay` nhận máy.
- Thêm vào `screens/nghe/LoiThoai.test.tsx`: bài `tts` bấm câu 2 thì giọng giả đọc đúng câu 2.
- Thêm vào `CauMo.test.tsx`, `KhoaHoc.test.tsx`: `tts: true` thì có nút "Nghe lời thoại", không có `<audio>`, không có dòng "chưa có âm thanh".
- Thêm vào `screens/noi/DocTheo.test.tsx`: câu không có `audio_url` bấm nghe thì giọng giả đọc đúng chữ (chứng minh câu đọc theo đã dùng giọng máy).

## 6. e2e (bước 5)

- `web-checks.sh` dòng 26: **bỏ** hai lệnh tạo âm thanh im lặng (`app:nghe-can-tao | bai_nghe_im_lang.py`, `app:nghe-dang-ky`) để bài mẫu ở kiểu `tts` (đúng như web thật). `tools/audio/bai_nghe_im_lang.py` và test của nó giữ nguyên (vẫn là bản tham chiếu của hợp đồng file).
- `tests/e2e/nghe-khoa-hoc.spec.ts` sửa theo: khối Dialog có nút "Nghe lời thoại" (không có `<audio>`) và link chép chính tả; màn bài nghe có dòng "Đọc bằng giọng có sẵn của máy bạn."; lời thoại vẫn có người nói, bản dịch; bộ câu hỏi Hören có nút "Nghe lời thoại", không có dòng "Chưa có âm thanh". Không bấm phát (Chromium headless không có giọng).

## 7. Tài liệu (bước 5)

- `docs/nhap-noi-dung.md` đoạn gói `nghe`: bài nhập là kiểu giọng máy và xuất bản ngay theo nguồn; có file thì `app:nghe-dang-ky` đổi sang kiểu file.
- `docs/huong-dan-lam-viec.md`: đoạn "Có thêm từ Đức–Anh đợt 7b" sau đoạn đợt 1b.
- `docs/lo-trinh-de-en.md` dòng đợt 7; `CLAUDE.md`; `docs/viec-cua-nguoi-dung.md` việc 62 (bỏ câu "người học chưa thấy cho tới đợt 7b"; thêm: mở một bài nghe trên Chrome hoặc Edge của máy tính và điện thoại, nghe thử giọng máy).
- `docs/phoi-hop.md`: dòng của mình giữ thêm `components/nghe/**`, `lib/youtube.ts`, `lib/speech.ts`, `lib/nghe.ts`, `screens/nghe/**` (chỉ test), `app/Support/Nghe/BaiNghe.php`, `app/Filament/Resources/BaiNghes/**`.
- Đánh dấu ✅ các bước; ghi chỗ làm khác vào cuối file này.

## 8. Báo người dùng (ngắn, tiếng Việt)

Đợt 7b xong trên nhánh, CI xanh, chưa lên `main`. Kể: 288 bài nghe giờ xuất bản và đọc bằng giọng có sẵn của máy người học (mỗi người nói một giọng nếu máy có nhiều giọng tiếng Đức); câu đọc theo đã dùng giọng máy từ trước; giọng khác nhau tuỳ máy (Edge trên Windows, Safari trên iPhone thường hay hơn Chrome trên Android); khi muốn giọng tự nhiên hơn thì mới làm việc nghe thử và tạo file, không phải sửa code thêm. Chỗ làm khác file này.

## Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Mục 2: luật "bài giọng máy xuất bản phải có lời thoại" không cần thêm: ô lời thoại của quản trị đã bắt buộc với mọi kiểu bài.
- Mục 3: thêm hàm dùng chung `BaiNghe::amThanh($ids)` cho khối khoá học và bộ câu hỏi (thay hai truy vấn riêng); bài kiểu `file` chưa có file thì không có mục, như trước.
- Mục 4: máy phát đặt ở file riêng `lib/mayGiongMay.ts` (không đặt trong `lib/youtube.ts`) cho gọn; hằng `MOC_AO` ở đó khớp `BaiNghe::MOC_AO`.
- Mục 4: màn nghe hiểu (`NgheHieu`, gọi `TrinhPhat` với `timed: false`) với bài giọng máy hiện nút "Nghe lời thoại" (`DocLoiThoai`) thay vì điều khiển của `<audio>`.
- Mục 4: `DocLoiThoai` chỉ dựng lại máy khi nội dung lời thoại đổi (khoá theo chữ), để cha vẽ lại không ngắt giọng đang đọc.
- Mục 2: `NgheAmThanhLenhTest` nhập gói `nghe` với `--ban-nhap` để giữ các ca "dang-ky xuất bản bài" của đợt 7a (gói giờ xuất bản bài giọng máy).
