# Từ vựng có giải thích, Nghe có phím tắt và lời thoại, Đọc có bốn dạng câu hỏi, nhập JSON theo từng module (danh sách việc)

Viết 11/12/2026, sau khi cổng mở bán đợt 1 đã lên `main` (`72f431e`). Nhánh `work/tu-nghe-doc` (tạo từ `main`, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết: quyết định đã chốt, API, thuật toán, chữ hai tiếng, test. Không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

Người dùng yêu cầu bốn việc (11/12), kèm hai ảnh mẫu:

1. **Từ vựng**: sau khi trả lời câu trắc nghiệm, mỗi đáp án mở ra được một khung giải thích (ảnh mẫu: đáp án đúng nền xanh mở sẵn, đáp án chọn sai nền vàng mở sẵn, hai đáp án còn lại gập, bấm thì mở; mỗi đáp án có nút loa).
2. **Nghe**: dùng phím tắt để nghe lại, v.v. thay cho chuột; thêm màn **vừa nghe vừa xem cả lời thoại** (ảnh mẫu: video ở trên, câu đang phát chữ to, "2 / 29" với hai mũi tên, bên dưới là danh sách mọi câu, câu đang phát được tô).
3. **Đọc**: câu hỏi cuối bài có bốn dạng: Đúng / Sai / Không có trong bài; Chọn đáp án (đã có); Sắp xếp câu; Điền từ.
4. **Nhập JSON ở quản trị** cho các module dữ liệu bài học (từ vựng, lộ trình, đề luyện, v.v.); cạnh nút nhập có nút **tải file hướng dẫn để AI tạo file JSON** cho đúng module đó.

Người dùng nói thêm (11/12): dữ liệu trên web hiện là **dữ liệu mẫu, sau này sẽ xoá** và nhập lại bằng JSON. Vì vậy **không** cho AI soạn lời giải thích cho cả kho thẻ; chỉ cần một hai từ mẫu có lời giải thích. Lời giải thích thật sẽ đi theo file JSON từ vựng (phần D).

**Xong thì có gì:**

- Phần A (Nghe): phím tắt ở Chép chính tả; màn Lời thoại mới. Không migration, không tốn tiền, người học thấy ngay sau deploy.
- Phần B (Đọc): ba dạng câu hỏi mới ở quản trị, API và app. Người học chỉ thấy khi nhân viên soạn câu dạng mới.
- Phần C (Từ vựng): khung giải thích từng đáp án ở Quiz (và câu Quiz trong Hỗn hợp), thấy ngay sau deploy (từ tiếng Đức của đáp án, loa). Lời giải thích hiện khi thẻ có; lúc đầu chỉ hai thẻ mẫu có.
- Phần D (Nhập JSON): mỗi trang danh sách nội dung ở quản trị có hai nút "Nhập JSON" và "Hướng dẫn cho AI". Người học không thấy gì.

**Không làm** (ghi vào mục 8 nếu thấy cần, đừng tự làm): AI soạn lời giải thích hàng loạt, công tắc bật tắt giải thích, nhãn "AI soạn"; dịch lời thoại ("Translate to…" trong ảnh); phím tắt ở màn Nghe hiểu; AI soạn câu hỏi dạng mới; dạng câu hỏi mới cho bài nghe; chế độ học mới; giải thích tiếng Trung; nhập file âm thanh; xoá dữ liệu mẫu trên web thật (người dùng quyết sau). Không tự đưa lên `main` trừ khi lời giao việc của người dùng nói rõ.
## 0. Tình trạng lúc soạn

- **Có một migration** (mục 1), làm trước tiên. Chạy `dien-tap` trước khi đưa lên `main`.
- Cột `card_translations.note` (VARCHAR 500, mỗi thẻ mỗi tiếng) có sẵn và **chưa nơi nào dùng**: phần C ghi lời giải thích vào đó. Tiếng giao diện: `vi`, `en` (`NgonNgu::giaoDien()`).
- **Đã có một đường nhập JSON** cho chủ đề, thẻ, ngữ pháp, bài tập, động từ: định dạng `lernbuch-import v1` (`import/lernbuch-import.schema.json`, ví dụ `import/vi-du-a1-essen.lernbuch.json`, hướng dẫn `import/huong-dan-claude.md`), trang Nội dung → Nhập nội dung (`LuotNhapResource`, sáu bước có chạy thử, duyệt, hoàn tác; mô tả ở `docs/nhap-noi-dung.md`). Phần D **giữ nguyên** đường này, chỉ thêm nút và một trường. Chưa có đường nhập cho: bài đọc, bài nghe, đề viết, đề nói, đề luyện, lộ trình.
- `GET nghe/{id}` đã trả mọi câu kèm chữ (`segments`), nên màn Lời thoại **không cần API mới**.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Chép chính tả | `screens/nghe/ChepChinhTa.tsx` (`LamBai`: `nghe(cham)`, `kiemTra`, `goLai`, `cauTiep`, hàm `phim` của ô gõ đã có Enter và Shift+Enter) |
| Trình phát | `components/nghe/TrinhPhat.tsx`; `lib/youtube.ts` (`MayPhat`, `mayFile`, `mayYouTube`, `NGHE_MOI_MS`); khung tải bài và báo khoá: chép `TaiBai` của `screens/nghe/NgheHieu.tsx` |
| Bấm vào từ để tra | `components/CauBamDuoc.tsx` (dùng ở `BaiDoc.tsx`) |
| Câu hỏi đọc | `BaiDoc` (`luaChon`, `chiTiet`, `cham`, `chamCauHoi`), `ReadingQuestion`, `CauHoiRelationManager` (`kiemLuaChonSai`), `components/CauHoiTracNghiem.tsx`, `lib/doc.ts` |
| Nghe hiểu dùng chung phần chấm | `BaiNghe::chamNgheHieu` gọi `BaiDoc::chamCauHoi`; `BaiNghe::cauHoi` gọi `BaiDoc::luaChon`. Bảng `listening_questions` **không đổi** |
| Quiz | `screens/hoc/PhienLuyen.tsx` (`CauQuiz`, `DapAnThe`, `KhungThe`), `lib/luyen.ts` (`dapAnQuiz`, `nghiaChinh`), `PhienHoc::dapAnNhieu`, `NoiDung::matTruoc`, `nghia` |
| Nhập JSON đã có | `App\Support\NhapNoiDung\` (`KhuonTep::kiem` kiểm theo JSON Schema rút gọn, `KiemTep`, `ChayThu`, `GhiNhap`, `AnhXa`, `LuotNhap`), `LuotNhapResource` |
| Nút tải file ở trang danh sách | `ListNguons` (hành động `tai_so`, `response()->streamDownload`) |
| Luật của từng loại nội dung | form và hàm kiểm của `BaiDocResource`, `BaiNgheResource` (trait `LuuBaiNghe`, `LoiThoai::doc`), `DeVietResource` (`DeViet::docTieuChi`, `docY`), `DeNoiResource`, `DeLuyenResource`, `LoTrinhResource`; `BaiDoc::loiXuatBan`, `LoTrinh::loiXuatBan` |
| Phím, nhãn phím | `components/Kbd.tsx`, `laGo`, `laNut` ở `screens/hoc/chung.tsx`, chữ `phim.*` |
| Test | Pest: `taoBaiNghe`, `LOI_THOAI_MAU`, `aiGia()`, `nhanVien`; Vitest: `resources/js/test/`; trình duyệt: `g5-tuan3.spec.ts` (nghe), `g5-tuan5.spec.ts` (đọc) |

## 1. Migration (làm trước)

`database/migrations/2027_04_06_000001_dang_cau_hoi_giai_thich.php`, sửa `schema.sql` cùng lúc:

- `reading_questions`: thêm `type VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'choice'` sau `kind`, chú thích `choice (chọn đáp án), tfn (đúng, sai, không có), order (sắp xếp câu), gap (điền từ)`; thêm `items JSON NULL` sau `distractors`, chú thích `order: các câu theo đúng thứ tự; gap: đáp án khác cũng nhận`.

Dòng cũ của `reading_questions` thành `choice` nhờ giá trị mặc định. Không đổi dữ liệu người học.

**Hai từ mẫu có lời giải thích trên web thật**: cùng migration này ghi `card_translations.note` (tiếng `vi` và `en`) cho tối đa hai thẻ hệ thống đã xuất bản có `front` là `aufstehen` và `der Tisch`, chỉ khi dòng nghĩa tiếng đó có và `note` đang trống; không có thẻ thì không làm gì. Lời mẫu:

| Thẻ | vi | en |
| --- | --- | --- |
| `aufstehen` | Động từ tách: "auf" (lên) + "stehen" (đứng). Khi chia, "auf" ra cuối câu: Ich stehe um 7 Uhr auf. Khác "aufwachen" là thức giấc, chưa chắc đã ra khỏi giường. | Separable verb: "auf" (up) + "stehen" (stand). The prefix goes to the end: Ich stehe um 7 Uhr auf. "aufwachen" only means to wake up, not to get out of bed. |
| `der Tisch` | Bàn nói chung. Bàn làm việc là "der Schreibtisch", bàn ăn là "der Esstisch". "am Tisch sitzen" là ngồi ở bàn, "auf dem Tisch" là ở trên mặt bàn. | Any table. A desk is "der Schreibtisch", a dining table "der Esstisch". "am Tisch sitzen" is to sit at the table, "auf dem Tisch" is on top of it. |

`down()` không xoá lời mẫu. Báo cáo `dien-tap` cho biết web thật có hai thẻ này không; không có thì ghi vào mục 8 và nhắc người dùng tự điền một thẻ ở trang Thẻ.
## 2. Phần A: Nghe

### A1. Phím tắt ở Chép chính tả

| Phím | Việc | Ghi chú |
| --- | --- | --- |
| Enter | Kiểm tra; đã kiểm thì sang câu tiếp | đã có |
| Shift+Enter | Nghe lại câu | đã có |
| Ctrl (bấm rồi nhả, không kèm phím nào) | Nghe lại câu | mới |
| Ctrl+Enter | Nghe chậm | mới |
| Esc | Gõ lại (chỉ khi đã kiểm) | mới |

Bỏ qua **không có phím** (tránh bấm nhầm thành câu chưa đạt).

- `lib/phim.ts` (mới): `usePhimCtrl(goi: () => void, bat: boolean)`. Nghe ở `window`: `keydown` phím `Control` không `repeat` thì đặt cờ; `keydown` phím khác, `pointerdown`, `blur` của cửa sổ thì bỏ cờ; `keyup` phím `Control` khi còn cờ thì gọi. Nhờ vậy Ctrl+C, Ctrl+Enter, Ctrl+bấm chuột không tính.
- Ctrl+Enter và Esc: thêm vào hàm `phim` của ô gõ (thứ tự xét: `isComposing` → Ctrl+Enter → Shift+Enter → Enter → Esc). Sau khi kiểm, tiêu điểm vẫn ở ô gõ (ô `readOnly`), nên không cần nghe ở `window`.
- Không hoạt động khi đang mở form sửa lời thoại (`sua`), khi hết bài, khi bài không có mốc.
- Dưới hai nút nghe: `<details>` nhãn `nghe.phimTat`, trong là danh sách năm dòng (phím trong `Kbd`, việc bằng chữ). Hai nút nghe có `aria-keyshortcuts` (`Shift+Enter`, `Control+Enter`).

### A2. Màn Lời thoại

Route `nghe/:id/loi-thoai` (thêm ở `App.tsx`, nạp `lazy` như `NgheHieu`), file `screens/nghe/LoiThoai.tsx`. Tải bài bằng `GET nghe/{id}` như `NgheHieu` (khoá gói, 404 xử lý y hệt).

Bố cục từ trên xuống (một cột, như ảnh mẫu):

1. Link về Nghe, tiêu đề bài, link `nghe.sangChepChinhTa` tới `/nghe/:id`.
2. `TrinhPhat`.
3. Câu đang chọn, chữ to, `lang="de"`, dùng `CauBamDuoc` (bấm từ để tra).
4. Hàng điều khiển: nút câu trước, "n / tổng" (`tabular-nums`), nút câu sau, nút Phát/Dừng, ô chọn `nghe.lapCau`, ô chọn `nghe.cham`.
5. Danh sách mọi câu (`<ol>`): mỗi dòng một nút (`aria-label` = `nghe.ngheTuCau`) và chữ câu; dòng đang chọn có `aria-current="true"`, nền `bg-tim-tint`, và được cuộn vào tầm nhìn (`scrollIntoView({ block: 'nearest' })`; trong test hàm này không có thì bỏ qua).
6. `<details>` phím tắt như A1.

Hành vi (bài có mốc, `bai.timed`):

- Bấm một câu, hoặc câu trước/sau: chọn câu đó và phát từ `start_ms` của nó. Lặp tắt: `phat(start, null)` (chạy tiếp sang câu sau). Lặp bật: `phat(start, end)`.
- Câu đang chọn chạy theo chỗ đang phát: khi `dang-phat` và lặp tắt, mỗi `NGHE_MOI_MS` đọc `may.viTriMs()` rồi gọi `cauDangPhat`.
- Lặp bật: trình phát tự dừng ở cuối câu; nếu lần dừng đó **không do người học** thì 400 ms sau phát lại câu. Giữ một `ref` "người học vừa dừng" (đặt khi gọi `dung()` từ nút hay phím, xoá khi phát).
- Phát/Dừng: đang phát thì `dung()`; đang dừng thì `tiepTuc()` nếu đã từng phát, chưa thì phát câu đang chọn.
- Chậm: `datTocDo(0.75)`, tắt thì `datTocDo(1)`.
- Vào màn: chọn câu 1, không tự phát. YouTube: phải bấm "Tải video" trước như cũ; trình phát chưa sẵn sàng thì các nút phát `disabled`.

Phím (nghe ở `window`; bỏ qua khi `laGo(e.target)`, khi có Ctrl/Alt/Meta, và riêng Space khi `laNut(e.target)`):

| Phím | Việc |
| --- | --- |
| Space | Phát hoặc dừng |
| ← / → | Câu trước / câu sau (và phát) |
| R | Bật, tắt lặp câu |
| S | Bật, tắt chậm |

Bài **không có mốc**: `TrinhPhat` đã hiện điều khiển riêng; màn chỉ có danh sách câu dạng chữ (không nút, không tô), một dòng `nghe.khongMoc`, không phím tắt, không hàng điều khiển.

Thư viện:

- `MayPhat` thêm `viTriMs(): number | null` và `tiepTuc(): void`. `mayFile`: `audio.currentTime * 1000`; `tiepTuc` gọi `audio.play()` (giữ mốc dừng `den`). `mayYouTube`: nhớ `currentTime` gần nhất nhận từ `infoDelivery` (chưa có thì null); `tiepTuc` gửi `playVideo`.
- `lib/nghe.ts`: `cauDangPhat(segments: CauNghe[], ms: number): number` trả chỉ số câu cuối cùng có `start_ms ≤ ms` (không có thì 0; câu `start_ms` null bỏ qua).

Lối vào: ở `screens/nghe/Nghe.tsx`, cạnh link câu hỏi nghe hiểu, thêm link `nghe.loiThoai` cho mọi bài; ở đầu `ChepChinhTa` thêm link `nghe.xemLoiThoai`.

Xem lời thoại không ghi tiến độ, không gọi API ghi.

### A3. Chữ (thêm vào `nghe.*` và `phim.*`)

| Khoá | vi | en |
| --- | --- | --- |
| `nghe.phimTat` | Phím tắt | Keyboard shortcuts |
| `nghe.phimKiem` | Kiểm tra, rồi sang câu tiếp | Check, then next sentence |
| `nghe.phimNgheLai` | Nghe lại câu | Replay the sentence |
| `nghe.phimNgheCham` | Nghe chậm | Replay slowly |
| `nghe.phimGoLai` | Gõ lại | Type again |
| `nghe.phimPhatDung` | Phát hoặc dừng | Play or pause |
| `nghe.phimCau` | Câu trước, câu sau | Previous, next sentence |
| `nghe.phimLap` | Bật, tắt lặp câu | Toggle repeat |
| `nghe.phimCham` | Bật, tắt chậm | Toggle slow |
| `nghe.loiThoai` | Lời thoại | Transcript |
| `nghe.xemLoiThoai` | Vừa nghe vừa xem lời thoại | Listen with the transcript |
| `nghe.sangChepChinhTa` | Chép chính tả bài này | Dictation for this clip |
| `nghe.cauTruoc` | Câu trước | Previous sentence |
| `nghe.cauSau` | Câu sau | Next sentence |
| `nghe.phat` | Phát | Play |
| `nghe.dung` | Dừng | Pause |
| `nghe.lapCau` | Lặp lại câu này | Repeat this sentence |
| `nghe.cham` | Chậm (0,75×) | Slow (0.75×) |
| `nghe.ngheTuCau` | Nghe từ câu {n} | Play from sentence {n} |
| `nghe.khongMoc` | Bài này không có mốc thời gian nên không chạy theo từng câu được. | This clip has no timestamps, so it cannot follow sentence by sentence. |
| `phim.ctrl` | Ctrl | Ctrl |
| `phim.shiftEnter` | Shift+Enter | Shift+Enter |
| `phim.esc` | Esc | Esc |

`phim.ctrlEnter`, `phim.space`, `phim.enter` đã có. Số câu dùng lại `nghe.cauThu` nếu chữ hợp, không thì hiện "n / tổng" bằng `so()`.

### A4. Test phần A

- `lib/phim.test.ts`: Ctrl bấm nhả thì gọi; Ctrl+C, Ctrl+Enter, Ctrl rồi bấm chuột, giữ Ctrl (`repeat`), mất tiêu điểm cửa sổ thì không gọi; `bat` false thì không gọi.
- `lib/youtube.test.ts` (thêm): `viTriMs`, `tiepTuc` của cả hai máy; YouTube chưa có tin thì null.
- `lib/nghe.test.ts` (có thì thêm, chưa có thì tạo): `cauDangPhat` ở trước câu 1, giữa câu, sau câu cuối, có câu không mốc.
- `ChepChinhTa.test.tsx` (thêm): Ctrl nhả gọi phát tốc độ 1; Ctrl+Enter gọi phát 0,75; Esc sau khi kiểm thì ô gõ trống và gõ được; Esc khi chưa kiểm không làm gì; đang mở form sửa thì Ctrl không phát; có danh sách phím tắt.
- `LoiThoai.test.tsx`: hiện đủ câu; bấm câu 2 thì phát từ mốc câu 2 và câu 2 có `aria-current`; → ← đổi câu; Space phát rồi dừng; R bật lặp thì phát có mốc cuối, trình phát báo dừng thì phát lại, người học dừng thì không phát lại; S đổi tốc độ; đang gõ trong ô tra từ thì phím không ăn; bài không mốc không có nút; bài khoá hiện lời mời nâng cấp như `NgheHieu`.

## 3. Phần B: Đọc, bốn dạng câu hỏi

### B1. Dữ liệu từng dạng

| `type` | `question` | `answer` | `distractors` | `items` |
| --- | --- | --- | --- | --- |
| `choice` | câu hỏi | đáp án đúng | 1 đến 3 lựa chọn sai | null |
| `tfn` | câu khẳng định | `richtig`, `falsch` hoặc `nicht` | `[]` | null |
| `order` | lời dẫn (mặc định ở form: `Bringen Sie die Sätze in die richtige Reihenfolge.`) | chuỗi rỗng | `[]` | 3 đến 6 câu, **theo đúng thứ tự**, khác nhau, mỗi câu 1 đến 200 ký tự |
| `gap` | câu có **đúng một** chỗ `___` (ba gạch dưới) | từ đúng, 1 đến 200 ký tự | `[]` | 0 đến 3 đáp án khác cũng nhận |

`ReadingQuestion`: hằng `LOAI = ['choice' => 'Chọn đáp án', 'tfn' => 'Đúng / Sai / Không có trong bài', 'order' => 'Sắp xếp câu', 'gap' => 'Điền từ']`, `TFN = ['richtig', 'falsch', 'nicht']`; `items` cast mảng, thêm `type`, `items` vào `fillable`. Hàm tĩnh `loiDang(array $d): array<string, string>` (ô => lời báo, rỗng là hợp lệ) kiểm đúng bảng trên; với `choice` gọi lại `CauHoiRelationManager::kiemLuaChonSai`. Hàm này dùng ở form quản trị và ở test (không cần Livewire).

### B2. Máy chủ (`BaiDoc`)

- `dang(object $q): string`: `type` của câu, không có thuộc tính này (câu nghe hiểu) thì `choice`.
- `luaChon` giữ nguyên cho `choice`. Thêm `luaChonDang(object $q): array`: `tfn` trả `ReadingQuestion::TFN` đúng thứ tự đó; `order` trả `items` xếp theo `md5(id|câu)` như `luaChon`, nếu kết quả trùng thứ tự đúng thì đưa phần tử đầu xuống cuối; `gap` trả `[]`; `choice` gọi `luaChon`.
- `chiTiet`: lấy thêm `type`, `items`; mỗi câu trả `options` từ `luaChonDang` và thêm khoá `type` **chỉ khi khác `choice`** (câu cũ giữ nguyên dạng JSON, test cũ không đổi).
- `chamCauHoi`: mỗi câu trả lời là `{question_id, choice: string}` (dạng `choice`, `tfn`, `gap`) hoặc `{question_id, order: list<string>}` (dạng `order`). Sai kiểu so với dạng của câu, `choice` không nằm trong lựa chọn (`choice`, `tfn`), `gap` rỗng hay quá 200 ký tự, `order` không phải hoán vị của `items`: ném lỗi `answers` như cũ ("Câu trả lời không khớp câu hỏi của bài."). Chấm: `choice`, `tfn` so bằng; `order` đúng khi trùng hẳn thứ tự; `gap` đúng khi `chuanGap(chữ gõ)` bằng `chuanGap` của `answer` hoặc của một phần tử `items`. `chuanGap`: `trim`, gộp khoảng trắng, `mb_strtolower`. Mỗi câu một điểm.
- Kết quả từng câu: giữ `question_id`, `correct`, `answer`, `evidence`; thêm `type` (chỉ khi khác `choice`) và `items` (chỉ với `order`: thứ tự đúng).
- `cham` lấy thêm cột `type`, `items`. `BaiNghe` không sửa.
- `BaiDocController` (luật kiểm thân yêu cầu): cho phép `answers.*.order` là mảng chuỗi tối đa 6 phần tử, mỗi chuỗi tối đa 200.

### B3. Quản trị (`CauHoiRelationManager`)

- Thêm `Select::make('type')` nhãn "Loại", `options(ReadingQuestion::LOAI)`, mặc định `choice`, `live()`. Ô theo loại (`visible` theo `type`): `choice` như cũ; `tfn`: `answer` thành `Select` ba lựa chọn (nhãn Đúng, Sai, Không có trong bài); `order`: `Repeater` hoặc `TagsInput` cho `items` (kiểm ở file mẫu `TheResource` cách dùng `Repeater`), ẩn `answer`, `distractors`; `gap`: `answer` nhãn "Từ đúng", `TagsInput` `items` nhãn "Đáp án khác cũng nhận", gợi ý dưới ô câu hỏi: "Đánh dấu chỗ trống bằng ba gạch dưới: ___".
- Trước khi lưu: dạng không dùng `distractors` thì ghi `[]`; `order` ghi `answer` rỗng; chạy `ReadingQuestion::loiDang`, có lỗi thì báo ở đúng ô.
- Bảng thêm cột "Loại".
- `SoanCauHoi` không đổi (câu AI là `choice`).

### B4. App

- `lib/doc.ts`: `CauHoiDoc` thêm `type?: 'tfn' | 'order' | 'gap'`; kiểu câu trả lời `TraLoiDoc = { question_id: number; choice: string } | { question_id: number; order: string[] }`; `apiDoc.traLoi` nhận `TraLoiDoc[]`; kết quả thêm `type?`, `items?`. `lib/nghe.ts` (nghe hiểu) dùng chung kiểu, không đổi hành vi.
- `components/CauHoiTracNghiem.tsx` (giữ tên, giữ props; `nop` nhận `TraLoiDoc[]`): tách một thành phần con cho mỗi dạng.
  - `tfn`: ba radio, nhãn `doc.tfnDung`, `doc.tfnSai`, `doc.tfnKhongCo`; giá trị gửi đi là mã.
  - `order`: `<ol>`, mỗi câu một dòng có hai nút lên, xuống (44 px, `aria-label` = `doc.duaLen`, `doc.duaXuong`; nút đầu, cuối `disabled`). Thứ tự ban đầu là `options`. Dạng này luôn tính là đã trả lời. Sau khi nộp: khoá nút, hiện `doc.thuTuDung` và danh sách `items`.
  - `gap`: tách `question` ở `___`, giữa hai phần là `<input>` (`lang="de"`, `autoCapitalize="off"`, `autoCorrect="off"`, `spellCheck={false}`, `maxLength={200}`, nhãn `sr-only` `doc.oDien`). Tính là đã trả lời khi ô khác rỗng sau `trim`. Sau khi nộp: ô `readOnly`, dòng đáp án như cũ.
  - Kết quả `tfn`: dòng đáp án hiện nhãn, không hiện mã.
- "Làm lại" đưa `order` về thứ tự `options`, xoá ô `gap`.

### B5. Chữ (`doc.*`)

| Khoá | vi | en |
| --- | --- | --- |
| `doc.tfnDung` | Đúng | True |
| `doc.tfnSai` | Sai | False |
| `doc.tfnKhongCo` | Không có trong bài | Not in the text |
| `doc.duaLen` | Đưa lên: {cau} | Move up: {cau} |
| `doc.duaXuong` | Đưa xuống: {cau} | Move down: {cau} |
| `doc.thuTuDung` | Thứ tự đúng: | Correct order: |
| `doc.oDien` | Từ cần điền | Missing word |

### B6. Dữ liệu mẫu và test phần B

- `NoiDungThuSeeder`: thêm **một bài đọc mẫu riêng** "Ein Tag im Park" (thân tự viết ≥ 200 ký tự, nguồn `tu-soan`, đã xuất bản) có bốn câu đã xuất bản, mỗi dạng một câu. Không thêm câu vào các bài mẫu cũ (test cũ đếm câu).
- `BaiDocDangCauHoiTest` (Pest): `loiDang` từng dạng (hợp lệ và từng lỗi: `tfn` sai mã, `order` 2 câu, 7 câu, câu trùng, `gap` không có `___`, có hai `___`, `answer` rỗng); `chiTiet` không lộ `answer`, `items` đúng thứ tự (thứ tự `options` của `order` khác thứ tự đúng, kể cả khi md5 xếp trùng); câu `choice` không có khoá `type`; chấm đúng và sai từng dạng; `gap` nhận hoa thường, khoảng trắng thừa, đáp án khác, không nhận `ss` thay `ß`; `order` thiếu phần tử, thừa phần tử, phần tử lạ, gửi `choice` cho câu `order` đều 422; thiếu một câu 422; điểm ghi vào `reading_progress`; khách xem thử được chấm, không ghi.
- `NgheHieuTest`, `BaiDocTraLoiTest`, `DeLuyenApiTest` cũ đạt mà **không sửa**.
- `BaiDocQuanTriTest` (thêm): tạo câu từng dạng qua form; lỗi hiện đúng ô; cột Loại.
- `CauHoiTracNghiem.test.tsx` (thêm): từng dạng vẽ đúng, nộp gửi đúng thân, kết quả đúng; nút lên xuống đổi thứ tự và nút đầu cuối khoá; chưa điền `gap` thì nút Nộp khoá; Làm lại.

## 4. Phần C: Từ vựng có giải thích

### C1. Quyết định

- Khung từng đáp án ở Quiz **luôn có** sau khi trả lời: từ tiếng Đức của đáp án đó, nút loa. Lời giải thích hiện thêm khi thẻ có.
- Lời giải thích: một đoạn ngắn (tối đa 300 ký tự) cho **mỗi thẻ, mỗi tiếng giao diện** (`vi`, `en`), lưu ở `card_translations.note`. Đáp án nhiễu là thẻ khác, nên lời giải thích của đáp án nhiễu chính là lời giải thích của thẻ đó.
- Nguồn lời giải thích: file JSON từ vựng (phần D1) và ô sửa tay ở trang Thẻ. Không gọi AI, không công tắc, không nhãn nguồn.

### C2. Máy chủ

- Tiếng của lời giải thích: `app()->getLocale()` nếu là `vi` hay `en`, không thì `en`. Thẻ không có `note` tiếng đó thì không có lời giải thích (không lấy tiếng khác thay).
- `NoiDung`: thêm hàm lấy lời giải thích cho một danh sách mã thẻ. Ở nơi đã gọi `NoiDung::nghia` cho cùng danh sách thì lấy `note` **trong cùng truy vấn đó** (mở rộng `nghia` hoặc thêm hàm song song trả cả hai), để các test đếm truy vấn cũ không đổi.
- Trường API: `explain: string`, **chỉ có khi có lời giải thích**. Thêm ở: thẻ của phiên học và từng phần tử `options` (`PhienHoc`, `dapAnNhieu`); gói tải về (`PhienHoc::goiOffline`, `goiBo`); chi tiết thẻ (API của màn `TheTu`). `dapAnNhieu` thêm `audio` cho từng đáp án (cùng cách lấy như `NoiDung::tomTat`).
- `TheResource`: hai `Textarea` "Giải thích (tiếng Việt)", "Giải thích (tiếng Anh)", tối đa 300; xoá trắng thì `note` về null. Thẻ chưa có dòng nghĩa tiếng đó thì ô `disabled`.

### C3. App

- `lib/hoc.ts`: `DapAnNhieu` thêm `audio?: string | null`, `explain?: string`; `TheHoc` thêm `explain?`.
- `lib/luyen.ts`: `dapAnQuiz` trả thêm `cua: (DapAnNhieu | null)[]` song song với `cacDapAn` (đáp án đúng là null: dùng chính thẻ đang hỏi). Sửa test của `dapAnQuiz`.
- `CauQuiz`:
  - Trước khi trả lời: như cũ.
  - Sau khi trả lời: mỗi đáp án thành một nút mở, gập (`aria-expanded`, `aria-controls`), giữ số phím, chữ nghĩa, dấu đúng hay sai, thêm mũi tên; tên trợ năng của nút là chữ nghĩa đang hiện (không thêm `aria-label`). Đáp án đúng nền `bg-tim-tint` viền `border-tim`; đáp án chọn sai nền `bg-danger-tint` viền `border-danger`; hai đáp án này **mở sẵn**, còn lại gập.
  - Trong khung: dòng một là từ tiếng Đức của đáp án (mạo từ tô màu như `TuDuc`) và `AudioButton` (`iconOnly`); dòng hai là `explain` nếu có. Không có `explain` thì chỉ có dòng một.
  - Phím sau khi trả lời: 1 đến 4 mở, gập khung tương ứng; Enter và Space sang câu tiếp như cũ (Space trên nút mở gập thì là bấm nút, nhờ `laNut`); P, S vẫn đọc từ đang hỏi.
  - Giữ `BaoKetQua` và `DapAnThe` bên dưới.
- `DapAnThe` (dùng ở Typing, Listening, Đặt câu): thêm dòng `explain` của thẻ dưới phần nghĩa (nhãn `luyen.giaiThich`: vi "Giải thích", en "Explanation"). Trong `CauQuiz` truyền cờ để **không** lặp lại dòng này.
- Mặt sau thẻ ở Flashcard (`Card` trong `Hoc.tsx`) và màn `TheTu`: thêm cùng dòng đó.
- Phiên lập trên máy lúc mất mạng: `options` lấy từ thẻ trong gói, nên có sẵn `explain`, `audio` của thẻ.

### C4. Test phần C

- `PhienHocGiaiThichTest` (Pest): thẻ có `note` thì thẻ và `options` có `explain` đúng tiếng của yêu cầu (`vi`, `en`, tiếng khác thì `en`); không có thì không có khoá; `options` có `audio`; gói tải về và chi tiết thẻ có `explain`; số truy vấn của phiên quiz **không tăng** so với trước.
- Test quản trị sẵn có của `TheResource` (tìm bằng `grep -l TheResource tests/Feature`; không có thì file mới `TheGiaiThichQuanTriTest`): sửa, xoá trắng, ô khoá khi thiếu dòng nghĩa.
- Test migration: có hai thẻ thì ghi đúng hai tiếng; đã có `note` thì giữ; không có thẻ thì không lỗi.
- `luyen.test.ts` (sửa, thêm): `cua` khớp `cacDapAn`.
- `PhienLuyen.test.tsx` (thêm): sau khi chọn sai, đáp án đúng và đáp án đã chọn mở, hai đáp án kia gập; bấm hoặc phím số mở khung, thấy từ tiếng Đức và nút loa; có `explain` thì thấy chữ; không có vẫn có từ; Enter sang câu tiếp; `DapAnThe` ở Typing có dòng giải thích, ở Quiz không lặp.
- `Hoc.test.tsx`, `TheTu.test.tsx` (thêm): có dòng giải thích khi API trả.

## 4b. Phần D: Nhập JSON theo từng module, kèm hướng dẫn cho AI

### D0. Quyết định

- Mỗi trang danh sách nội dung ở quản trị có hai nút cạnh nhau ở đầu trang: **Nhập JSON** và **Hướng dẫn cho AI** (tải một file `.md`).
- Hai nhóm module:

| Nhóm | Module (trang danh sách) | Nút Nhập JSON |
| --- | --- | --- |
| Đã có đường nhập (`lernbuch-import v1`) | Chủ đề (`ChuDes`), Thẻ (`Thes`), Ngữ pháp (`NguPhaps`), Bộ bài tập (`BoBaiTaps`), Động từ (`DongTus`) | là **link** tới trang tải file của Nhập nội dung (`CreateLuotNhap`); sáu bước giữ nguyên |
| Mới | Bài đọc (`BaiDocs`), Bài nghe (`BaiNghes`), Đề viết (`DeViets`), Đề nói (`DeNois`), Đề luyện (`DeLuyens`), Lộ trình (`LoTrinhs`) | mở form tải file ngay tại trang (D2) |

- File hướng dẫn **sinh từ chính khuôn và ví dụ mà bộ nhập dùng để kiểm**, không viết tay riêng, nên không lệch với code. Test bắt buộc: ví dụ trong mỗi file hướng dẫn nhập được mà không lỗi.
- Module mới: **chỉ tạo mới, luôn ở trạng thái nháp, không sửa và không xoá dòng đã có**. Mục trùng (theo khoá ở D3) thì bỏ qua và đếm riêng. Nhân viên xem lại rồi xuất bản bằng nút sẵn có của từng trang (luật xuất bản cũ vẫn áp dụng: nguồn có giấy phép, v.v.).
- Quyền: nút Nhập JSON cần đúng quyền tạo của trang đó; nút Hướng dẫn cần quyền xem trang.

### D1. Nhóm đã có đường nhập

- `import/lernbuch-import.schema.json`, `$defs.card`: thêm `explain` tuỳ chọn, dạng `{ "vi": string ≤ 300, "en": string ≤ 300 }` (ít nhất một tiếng). Tiếng nào có `explain` thì `meanings` phải có tiếng đó (kiểm ở `KiemTep`). Sửa `import/validate_import.py` và test của nó cho khớp.
- `explain.<tiếng>` ghi vào `card_translations.note`. Xử lý **y như `meanings.<tiếng>`** ở mọi chặng: `AnhXa`, `ChayThu` (hiện "cũ → mới" khi sửa), `GhiNhap`, bản lưu để hoàn tác. File không có `explain` thì **không đụng** `note` đang có.
- Thêm `explain` cho hai thẻ trong `import/vi-du-a1-essen.lernbuch.json`.
- Nút "Hướng dẫn cho AI" của năm trang này tải file sinh bởi `HuongDanAi::choLernbuchImport(string $phan)` (`$phan`: `topics`, `cards`, `grammar`, `exercises`, `verbs`): phần đầu lấy từ `import/huong-dan-claude.md` (giữ file này làm nguồn chữ, sửa lại cho gọn nếu cần), rồi bảng trường của `$defs` tương ứng (tên, kiểu, bắt buộc, giới hạn, `description`), khung bọc (`format`, `version`, `language`, `course`, `source`, `generated_by`), và một ví dụ đầy đủ chỉ gồm phần đó cắt từ file ví dụ. Trường nào trong schema chưa có `description` thì thêm (tiếng Việt, một câu).
- Trang `CreateLuotNhap` cũng có nút tải hướng dẫn (bản đủ năm phần).

### D2. Bộ nhập cho module mới

Thư mục `app/Support/NhapModule/`:

- `interface BoNhap`: `ma(): string` (`reading`, `listening`, `writing`, `speaking`, `exam`, `path`); `ten(): string`; `toiDa(): int` (số mục tối đa một file); `khuon(): array` (JSON Schema rút gọn cho **một mục**, kiểm bằng `KhuonTep::kiem`, mỗi trường có `description`); `luat(): list<string>` (các luật bằng chữ, tiếng Việt, đưa vào file hướng dẫn); `viDu(): array` (hai mục hợp lệ); `kiem(array $muc): list<string>` (lỗi ngoài khuôn, dùng lại hàm kiểm sẵn có của từng loại); `khoa(array $muc): string`; `daCo(array $muc): bool`; `ghi(array $muc, User $nguoi): void`.
- `NhapModule::chay(BoNhap $bo, string $chu, User $nguoi, bool $chiKiem): array{loi: list<array{duong: string, chu: string}>, tao: int, trung: int}`:
  1. Quá 2 MB, không phải JSON, không phải đối tượng: một lỗi, dừng.
  2. Khung bọc: `{"format": "lernbuch-module", "version": 1, "module": "<mã>", "source": "<mã nguồn, tuỳ chọn>", "items": [...]}`; `module` khác mã của trang thì lỗi nói rõ file này của module nào; `items` 1 đến `toiDa()`.
  3. Kiểm **mọi** mục (khuôn rồi `kiem`), gom mọi lỗi kèm đường dẫn (`items[3].questions[1].answer`); hai mục cùng `khoa` trong một file là lỗi. Có lỗi thì **không ghi gì**.
  4. `source` có thì phải là mã một dòng `content_sources` đang có; gán `source_id` cho mục tạo ra. Không có thì để trống (chưa xuất bản được, đúng luật cũ).
  5. Không lỗi và không `chiKiem`: một giao dịch database; mục `daCo` thì bỏ qua và đếm `trung`; còn lại `ghi` (trạng thái `draft`, cột audit là người bấm); một dòng `NhatKy` `nhap_module.<mã>` với số tạo, số trùng, tên file.
- `HuongDanAi::choModule(BoNhap $bo): string` (markdown tiếng Việt, câu ngắn): AI cần làm gì và người dùng cần đưa gì; khung bọc; bảng trường sinh từ `khuon()` (lồng nhau thì ghi bằng đường dẫn); danh sách `luat()`; ví dụ đầy đủ (khung bọc + `viDu()`, in đẹp); dòng cuối yêu cầu chỉ trả về JSON hợp lệ, không chú thích. Tên file tải: `huong-dan-ai-<mã>.md`.
- Trait `CoNhapJson` cho trang danh sách (`getHeaderActions` gọi `...$this->nutNhapJson(new BoNhapBaiDoc)`): hành động `nhap-json` (form: `FileUpload` chỉ nhận `.json` tối đa 2 MB, ô chọn "Chỉ kiểm tra, chưa ghi" **mặc định bật**) và hành động `huong-dan-ai` (tải file như `ListNguons`). Kết quả: không lỗi thì thông báo "Sẽ tạo n mục, bỏ qua m mục đã có" (khi chỉ kiểm) hoặc "Đã tạo n mục nháp, bỏ qua m mục đã có"; có lỗi thì thông báo đỏ giữ nguyên trên màn hình, liệt kê 20 lỗi đầu (đường dẫn và lời báo) và tổng số lỗi.

### D3. Từng module mới

Trường của mỗi mục lấy theo **form của Resource tương ứng** (cùng tên cột, cùng giới hạn, cùng hàm kiểm); bảng dưới chỉ ghi phần cần quyết. Cấp độ viết bằng chữ `A1`…`C2` (lộ trình thêm `A0`). `access_tier` tuỳ chọn, mặc định như form.

| Module | Khoá trùng | Nội dung một mục | Ghi chú |
| --- | --- | --- | --- |
| `reading` Bài đọc | `title` | `kind`, `title`, `intro`, `body` (các đoạn cách nhau một dòng trống), `level`, `source_url`, `questions[]` (tối đa 20) | Mỗi câu hỏi: `type` (`choice`, `tfn`, `order`, `gap`), `kind` (`main`, `detail`), `question`, `answer`, `distractors`, `items`, `evidence`; kiểm bằng `ReadingQuestion::loiDang`. Câu hỏi tạo ở trạng thái nháp, `origin` `manual` |
| `listening` Bài nghe | `title` (bài thư viện) | `video_id` (YouTube, 11 ký tự), `title`, `level`, `transcript` (chữ, cùng dạng ô lời thoại ở quản trị), `questions[]` (chỉ `choice`) | Chỉ bài YouTube: file âm thanh không nhập qua JSON, bài dùng file thì tạo tay. Lời thoại qua `LoiThoai::doc`, lỗi của nó báo ở `items[i].transcript` |
| `writing` Đề viết | `title` | `title`, `prompt`, `prompt_note`, `points[]`, `min_words`, `criteria[]`, `sample`, `level` | Kiểm tiêu chí như `DeViet::docTieuChi` |
| `speaking` Đề nói | `title` | `title`, `prompt`, `prompt_note`, `points[]`, `max_seconds`, `level` | |
| `exam` Đề luyện | `title` | `title`, `intro`, `level`, `minutes`, `pass_percent`, `parts[]`: `skill` (`read`, `listen`, `write`, `speak`), `ref` (tên bài hoặc đề), `points`, `title` | `ref` phải khớp đúng một dòng chưa xoá của loại đó (nháp cũng được); không thấy hoặc thấy hơn một thì lỗi ở `items[i].parts[j].ref` |
| `path` Lộ trình | `code` | `code`, `level`, `title_en`, `title_vi`, `summary_en`, `summary_vi`, `tracks[]`, `items[]`: `kind` (`grammar`, `topic`, `read`, `listen`, `write`, `speak`, `exam`), `ref` | `ref`: `grammar` và `topic` theo khoá ổn định mà đường nhập cũ dùng (xem `AnhXa`); loại còn lại theo tên. Trùng `kind` + `ref` trong một module là lỗi |

Thứ tự nhập khi dựng lại kho: chủ đề, thẻ, ngữ pháp, bài tập, động từ (đường cũ) → bài đọc, bài nghe, đề viết, đề nói → đề luyện → lộ trình. Ghi thứ tự này vào mọi file hướng dẫn có `ref` và vào `docs/nhap-noi-dung.md`.

### D4. Test phần D

- `NhapModuleTest` (chung, chạy với **cả sáu** bộ nhập qua `dataset`): `viDu()` qua được kiểm và nhập được; nhập lại lần hai thì `tao` 0, `trung` đủ; `chiKiem` không ghi dòng nào; file hỏng, sai `format`, sai `module`, `items` rỗng, quá `toiDa()`, quá 2 MB; một mục lỗi thì cả file không ghi; mục tạo ra là nháp và có cột audit; có dòng nhật ký; `source` lạ thì lỗi, `source` đúng thì gán.
- `HuongDanAiTest`: mỗi file hướng dẫn (sáu module mới, năm phần cũ) có đủ mọi trường của khuôn, mọi luật, và **khối ví dụ trong file tách ra nhập được không lỗi** (module mới qua `NhapModule::chay`, phần cũ qua `KiemTep`).
- Một file test cho mỗi bộ nhập với các lỗi riêng: bài đọc (từng dạng câu hỏi sai, hơn 20 câu, thân ngắn); bài nghe (`video_id` sai, lời thoại hỏng, câu hỏi dạng khác `choice`); đề viết (tiêu chí sai); đề luyện (`ref` không thấy, `ref` trùng tên hai dòng); lộ trình (`code` trùng thì bỏ qua, `ref` lạ, `tracks` lạ).
- `NhapJsonQuanTriTest`: mười một trang danh sách có hai nút; người không có quyền tạo không thấy nút nhập; tải hướng dẫn trả file `.md` đúng tên; bấm nhập với file lỗi hiện lỗi, với file đúng tạo nháp.
- Đường cũ: test sẵn có của `KiemTep`, `ChayThu`, `GhiNhap`, hoàn tác đạt mà không sửa (trừ chỗ thêm `explain`); thêm test `explain` ở từng chặng: tạo mới, sửa (có dòng cũ → mới), giữ nguyên khi file không có `explain`, hoàn tác trả `note` cũ.
- `import/test_validate_import.py`: `explain` hợp lệ, quá dài, thiếu `meanings` cùng tiếng.
## 5. Kiểm chung

- Tài khoản thử mới: `SO_TAI_KHOAN_HOC = 38`, `TAI_KHOAN_TU_NGHE_DOC = [38]` (dọn như 36, 37), `NguoiHocThuSeederTest` 76 thành 78, chú thích ở `tests/e2e/phien.ts`.
- `tests/e2e/tu-nghe-doc.spec.ts` (tài khoản 38, hai cỡ màn hình, axe WCAG 2.2 AA sáng và tối, không tràn ngang, không lỗi console; khung chép từ `cong-mo-ban.spec.ts`):
  1. Lời thoại bài "Im Café": ba câu, bấm → thì câu 2 có `aria-current`, Space đổi nút Phát thành Dừng, R đánh dấu ô lặp.
  2. Chép chính tả "Im Café": có danh sách phím tắt; gõ sai, Enter, Esc thì ô trống lại.
  3. Bài đọc "Ein Tag im Park": trả lời bốn dạng (đổi thứ tự bằng nút, điền từ), nộp, thấy kết quả 4/4.
  4. Quiz: seeder ghi sẵn `note` cho vài thẻ mẫu của máy thử (trong `NoiDungThuSeeder`); chọn một đáp án, thấy khung mở và lời giải thích.
- `quan-tri.spec.ts`: trang Bài đọc có hai nút; tải hướng dẫn được; nhập file ví dụ ở chế độ chỉ kiểm thấy thông báo số mục (file dựng ngay trong spec theo `viDu()` của bài đọc).
- Trước khi giao: `php -l`, `eslint`, `tsc`, `vitest`; đẩy nhánh, CI xanh; một lần đẩy có `[anh]`; Impeccable 0 lỗi (`docs/impeccable-tu-nghe-doc.json`); `nightly` (có migration, cột JSON mới: nhớ bẫy MySQL xếp lại khoá JSON; `items` là mảng danh sách nên thứ tự giữ nguyên, nhưng phải có test trên cả năm database); `dien-tap` cho migration.
- Màn mới nạp `lazy`: thêm vào danh sách kiểm gói nếu `kiem_goi.py` yêu cầu.
- Cập nhật bảng bản đồ code ở `huong-dan-lam-viec.md` (một khối "Có thêm từ việc từ, nghe, đọc, nhập JSON"), `docs/nhap-noi-dung.md` (mục mới "Nhập theo từng module": hai nút, sáu module mới, thứ tự nhập, chỉ tạo nháp), `CLAUDE.md`.

## 6. Thứ tự làm

- [x] 1. Migration, `schema.sql`, model.
- [x] 2. Phần A (A1, A2, chữ, test).
- [x] 3. Phần B (máy chủ, quản trị, app, dữ liệu mẫu, test).
- [x] 4. Phần C (máy chủ, quản trị, app, test).
- [x] 5. Phần D1 (`explain` ở đường nhập cũ, nút ở năm trang).
- [x] 6. Phần D2, D3 (bộ nhập chung, sáu module, hướng dẫn, nút, test).
- [x] 7. Tài khoản 38, spec trình duyệt, Impeccable, `nightly`, `dien-tap`.
- [x] 8. Tài liệu, báo người dùng (mục 7).
Mỗi bước xong thì commit, đẩy, tích ô. Phần A độc lập; phần D cần phần B (dạng câu hỏi) và phần C (trường `explain`): phần nào xanh trước có thể giao trước nếu người dùng muốn.

## 7. Báo người dùng khi xong (tối đa 8 dòng)

- Bốn phần đã làm gì, người học thấy gì ngay.
- Web thật có hai thẻ mẫu có lời giải thích hay không (theo báo cáo `dien-tap`).
- Hai việc của người dùng, ghi thêm vào `docs/viec-cua-nguoi-dung.md` (việc 53, 54):
  - **53. Thử nhập JSON**: ở một trang nội dung (vd Bài đọc) bấm "Hướng dẫn cho AI", đưa file đó cùng tài liệu cho AI, nhận file JSON, bấm "Nhập JSON" với ô "Chỉ kiểm tra" trước, rồi nhập thật; xem lại bản nháp và xuất bản.
  - **54. Khi sẵn sàng thay dữ liệu mẫu**: nhắn Claude; việc xoá dữ liệu mẫu chưa nằm trong file này.

## 8. Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- `BaiDocController` không đổi: `BaiDoc::chamCauHoi` đã kiểm thân câu trả lời (`choice` hoặc `order`), nên controller giữ nguyên.
- Quiz: mỗi phiên thêm một truy vấn `AmThanh::diaChi` để mỗi đáp án có `audio` (không phải mỗi câu một truy vấn).
- Chữ giao diện: `nghe.loiThoai` và `nghe.cham` đã có từ trước; dùng lại `loiThoai`, ô chậm ở màn lời thoại đặt tên `nghe.cheDoCham`.
- Bài đọc mẫu "Ein Tag im Park" tạo bằng `NoiDungThuSeeder::baiDocBonLoai()` riêng (không nằm trong `baiDocMau`), để test đếm hai bài mẫu cũ không đổi.
- Cấp độ ở năm module mới chỉ nhận `A1` đến `B2`, đúng như ô Cấp ở form của trang (`NguPhapResource::CAP`); lộ trình nhận `A0` đến `C2` (`LoTrinh::CAP`).
- `ref` chủ đề ở lộ trình là `@mã` chủ đề nhỏ (cột Mã ở trang Chủ đề, như ô `topic` của file nhập cũ), không phải slug.
- File nhập module dùng khoá `tier` (`free`, `premium`, mặc định premium) thay cho số `access_tier`, cho AI dễ viết.
- Ca thử chung "lời giải thích rỗng" xoá hai tiếng của thẻ 2 thay vì gán `{}`: PHP đọc file ca thử thành mảng nên `{}` thành `[]`.
- Đóng gói triển khai trước đây loại cả thư mục `import/`, nên Nhập nội dung trên web thật không đọc được schema. Nay giữ `import/` (schema, file ví dụ, `huong-dan-claude.md`), chỉ bỏ phần Python.
- Impeccable (`docs/impeccable-tu-nghe-doc.json`, DOM của lần chụp 99ff783): ba lỗi khung lồng khung ở hai màn mới, đã sửa (danh sách câu chỉ còn viền trên dưới; khung đáp án ở Quiz thành vạch màu bên trái), dò lại hai trang: 0 lỗi.
- Diễn tập migration trên bản sao dữ liệu thật đạt (11/12); báo cáo không đếm thẻ mẫu, nên chưa biết hai thẻ `aufstehen`, `der Tisch` có trên web thật hay không. `nightly` năm database: mọi test đạt, chỉ hỏng `composer audit`.
- `composer audit` hỏng vì lỗ hổng mới của `nesbot/carbon` (≤ 3.15.1) và `league/commonmark` (≤ 2.10.8), không do việc này: cần cập nhật qua nhánh `deps/**`, chờ người dùng đồng ý.
