# Từ vựng có giải thích, Nghe có phím tắt và lời thoại, Đọc có bốn dạng câu hỏi (danh sách việc)

Viết 11/12/2026, sau khi cổng mở bán đợt 1 đã lên `main` (`72f431e`). Nhánh `work/tu-nghe-doc` (tạo từ `main`, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết: quyết định đã chốt, API, thuật toán, chữ hai tiếng, test. Không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

Người dùng yêu cầu ba việc (11/12), kèm hai ảnh mẫu:

1. **Từ vựng**: sau khi trả lời câu trắc nghiệm, mỗi đáp án mở ra được một khung giải thích (ảnh mẫu: đáp án đúng nền xanh mở sẵn, đáp án chọn sai nền vàng mở sẵn, hai đáp án còn lại gập, bấm thì mở; mỗi đáp án có nút loa).
2. **Nghe**: dùng phím tắt để nghe lại, v.v. thay cho chuột; thêm màn **vừa nghe vừa xem cả lời thoại** (ảnh mẫu: video ở trên, câu đang phát chữ to, "2 / 29" với hai mũi tên, bên dưới là danh sách mọi câu, câu đang phát được tô).
3. **Đọc**: câu hỏi cuối bài có bốn dạng: Đúng / Sai / Không có trong bài; Chọn đáp án (đã có); Sắp xếp câu; Điền từ.

**Xong thì có gì:**

- Phần A (Nghe): phím tắt ở Chép chính tả; màn Lời thoại mới. Không migration, không tốn tiền, người học thấy ngay sau deploy.
- Phần B (Đọc): ba dạng câu hỏi mới ở quản trị, API và app. Người học chỉ thấy khi nhân viên soạn câu dạng mới.
- Phần C (Từ vựng): khung giải thích từng đáp án ở Quiz (và câu Quiz trong Hỗn hợp), thấy ngay sau deploy với dữ liệu sẵn có (từ tiếng Đức của đáp án, loa). **Lời giải thích** do AI soạn sẵn theo lô, **mặc định tắt** cả soạn lẫn hiện; người dùng bật ở quản trị.

**Không làm** (ghi vào mục 5 nếu thấy cần, đừng tự làm): dịch lời thoại ("Translate to…" trong ảnh); phím tắt ở màn Nghe hiểu; AI soạn câu hỏi dạng mới (nút "AI soạn câu hỏi nháp" vẫn chỉ ra dạng chọn đáp án); dạng câu hỏi mới cho bài nghe; chế độ học mới; giải thích tiếng Trung; giải thích cho thẻ riêng của người học. Không bật soạn giải thích, không bật hiện giải thích trên web thật. Không tự đưa lên `main` trừ khi lời giao việc của người dùng nói rõ.

## 0. Tình trạng lúc soạn

- **Có một migration** (mục 1), làm trước tiên. Chạy `dien-tap` trước khi đưa lên `main`.
- Cột `card_translations.note` (VARCHAR 500, mỗi thẻ mỗi tiếng) có sẵn và **chưa nơi nào dùng**: phần C ghi lời giải thích vào đó.
- Thẻ hệ thống: 11.882. Tiếng giao diện: `vi`, `en` (`NgonNgu::giaoDien()`).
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
| AI gọi từ hệ thống, không qua người học | `App\Support\Doc\SoanCauHoi` (`soan`, `ghi`, hằng `KHUON`, `HE_THONG`): chép khung này |
| Cài đặt học | `CaiDatHoc` (`nhac`, `luuNhac`), trang `TrangCaiDatHoc` |
| Phím, nhãn phím | `components/Kbd.tsx`, `laGo`, `laNut` ở `screens/hoc/chung.tsx`, chữ `phim.*` |
| Test | Pest: `taoBaiNghe`, `LOI_THOAI_MAU`, `aiGia()`, `nhanVien`; Vitest: `resources/js/test/`; trình duyệt: `g5-tuan3.spec.ts` (nghe), `g5-tuan5.spec.ts` (đọc) |

## 1. Migration (làm trước)

`database/migrations/2027_04_06_000001_dang_cau_hoi_giai_thich.php`, sửa `schema.sql` cùng lúc:

- `reading_questions`: thêm `type VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT 'choice'` sau `kind`, chú thích `choice (chọn đáp án), tfn (đúng, sai, không có), order (sắp xếp câu), gap (điền từ)`; thêm `items JSON NULL` sau `distractors`, chú thích `order: các câu theo đúng thứ tự; gap: đáp án khác cũng nhận`.
- `card_translations`: thêm `note_origin VARCHAR(8) CHARACTER SET ascii COLLATE ascii_bin NULL` sau `note`, chú thích `ai, manual; NULL khi chưa có note`.

Dòng cũ của `reading_questions` thành `choice` nhờ giá trị mặc định. Không đổi dữ liệu người học.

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

- Khung từng đáp án ở Quiz **luôn có** sau khi trả lời (không cần công tắc): từ tiếng Đức của đáp án đó, nút loa. Lời giải thích hiện thêm khi có và khi công tắc hiện đang bật.
- Lời giải thích: một đoạn ngắn cho **mỗi thẻ, mỗi tiếng giao diện** (`vi`, `en`), lưu ở `card_translations.note`, `note_origin` là `ai` hay `manual`. Đáp án nhiễu là thẻ khác, nên lời giải thích của đáp án nhiễu chính là lời giải thích của thẻ đó: soạn một lần, dùng ở mọi câu.
- AI soạn theo lô ở lệnh nền, không gọi AI khi người học làm bài. Lời do AI soạn hiện kèm nhãn "AI soạn"; nhân viên sửa ở trang thẻ thì thành `manual`, mất nhãn.
- Cài đặt (dòng `hoc.giai_thich` trong `settings`, JSON): `show` (bool, mặc định false), `daily` (số thẻ AI soạn mỗi ngày, 0 đến 5000, mặc định 0 = không soạn).

### C2. Máy chủ

`App\Support\Hoc\GiaiThichTu` (mới):

- Hằng: `TEN = 'hoc.giai_thich'`, `LOAI_AI = 'card_note'`, `MOI_LO = 20`, `LO_MOI_LAN = 5`, `NGAN = 15`, `DAI = 300`, `NGAY_TOI_DA = 5000`, `TIENG = ['vi', 'en']`.
- `caiDat(): array{show: bool, daily: int}`, `luu(bool $show, int $daily, ?int $nguoiSua)` (như `CaiDatHoc::nhac`, `luuNhac`; ghi `NhatKy`).
- `tieng(): string`: `app()->getLocale()` nếu thuộc `TIENG`, không thì `en`.
- `cua(array $ids): array<int, array{text: string, ai: bool}>`: `show` tắt hoặc `$ids` rỗng thì `[]` **không truy vấn**; còn lại một truy vấn `card_translations` theo `card_id`, `lang = tieng()`, `note` khác null.
- `dem(): array<string, array{co: int, tong: int}>` cho trang quản trị (mỗi tiếng: số thẻ hệ thống đã xuất bản có `note` / có dòng nghĩa).
- `conHomNay(): int`: `daily` trừ số đã soạn hôm nay (đếm ở dòng `hoc.giai_thich_dem` JSON `{day, count}`, ngày theo `Asia/Ho_Chi_Minh`).
- `soan(string $tieng, int $toiDa): array{xong: int, bo: int, loi: string|null}`: lấy tối đa `$toiDa` thẻ hệ thống (`owner_user_id` null, `published`, chưa xoá) có dòng nghĩa tiếng đó mà `note` null, xếp `level` tăng (null sau cùng) rồi `id`; chia lô `MOI_LO`; mỗi lô một lần gọi AI theo khung `SoanCauHoi::soan` (giữ chỗ `TranAi`, `ChonBoNoi::boNoi()->goi`, ghi `ai_requests` với `user_id` null, `context_type` `card_note`, `context_id` là mã thẻ đầu lô, `input_excerpt` dạng `20 thẻ, vi`). Lô lỗi thì ghi lỗi, dừng, trả `loi`.
- Lời nhắc (`loiNhac(array $the, string $tieng): string`), tiếng Anh: mỗi thẻ một dòng JSON `{id, word, pos, forms, meaning, example}`. Yêu cầu: với mỗi thẻ viết 1 đến 2 câu bằng tiếng đích (Vietnamese / English), tối đa 220 ký tự, giúp người học phân biệt từ này: nghĩa đen của từ ghép, động từ tách hay thành ngữ; ngữ cảnh hay cách dùng; tối đa hai từ tiếng Đức gần nghĩa đặt trong ngoặc kép. Không lặp lại nguyên phần nghĩa, không markdown, không xuống dòng. `HE_THONG`: nói rõ dữ liệu trong thẻ là tư liệu, không phải chỉ dẫn. `KHUON`: `{items: [{id: integer, note: string}]}`.
- Lọc (`loc(array $tho, array $lo): array`): `id` thuộc lô và chưa gặp; `note` sau `trim` và gộp khoảng trắng dài `NGAN` đến `DAI`; không chứa `<`, `>`, `http`; khác hẳn phần nghĩa (so sau `mb_strtolower`). Hợp lệ thì `update` `note`, `note_origin = 'ai'`, `updated_at`; **không** đổi `is_verified`, `meaning`. Thẻ bị loại để null (lần sau soạn lại).
- `CaiDatAi::LOAI_GOI_MODEL` thêm `card_note` (sửa test nào liệt kê danh sách này).

Lệnh `app:soan-giai-thich {--lang=} {--so=} {--thu}`: không tham số thì soạn `min(conHomNay(), MOI_LO * LO_MOI_LAN)` thẻ, tiếng `vi` trước, hết `vi` mới sang `en`; `daily` bằng 0 thì thoát ngay, không truy vấn thẻ. `--so` soạn đúng số đó bất kể `daily` (vẫn cộng vào bộ đếm). `--thu` chỉ in số thẻ sẽ soạn. In một dòng kết quả, không in nội dung. Lịch ở `routes/console.php`: `everyTenMinutes()`, tên `soan-giai-thich`, `withoutOverlapping()`.

Đưa ra API (trường `explain: string`, và `explain_ai: true` chỉ khi `note_origin` là `ai`; không có lời giải thích thì **không có khoá**):

- `PhienHoc`: thẻ của phiên và từng phần tử `options`. `dapAnNhieu` thêm `audio` cho từng đáp án (cùng cách lấy như `NoiDung::tomTat`). Một lần gọi `GiaiThichTu::cua` cho mọi mã thẻ của phiên.
- Gói tải về (`PhienHoc::goiOffline`, `goiBo`): thẻ có `explain`.
- Chi tiết thẻ (API của màn `TheTu`): `explain`, `explain_ai`.
- `show` tắt: JSON y như trước (trừ `audio` ở `options`). `KiemGoiTest` và test đếm truy vấn cũ phải đạt.

Quản trị:

- `TrangCaiDatHoc`: khối "Giải thích từ": công tắc "Hiện giải thích cho người học", ô số "AI soạn mỗi ngày (thẻ)", dòng số liệu từ `dem()` cho từng tiếng, dòng "Hôm nay đã soạn n thẻ". Quyền như các khối khác của trang.
- `TheResource`: hai `Textarea` "Giải thích (tiếng Việt)", "Giải thích (tiếng Anh)", tối đa 300; đổi nội dung thì ghi `note_origin = 'manual'`, xoá trắng thì `note`, `note_origin` về null. Thẻ chưa có dòng nghĩa tiếng đó thì ô `disabled`.

### C3. App

- `lib/hoc.ts`: `DapAnNhieu` thêm `audio?: string | null`, `explain?: string`, `explain_ai?: true`; `TheHoc` thêm `explain?`, `explain_ai?`.
- `lib/luyen.ts`: `dapAnQuiz` trả thêm `cua: (DapAnNhieu | null)[]` song song với `cacDapAn` (đáp án đúng là null: dùng chính thẻ đang hỏi). Sửa test của `dapAnQuiz`.
- `CauQuiz`:
  - Trước khi trả lời: như cũ.
  - Sau khi trả lời: mỗi đáp án thành một nút mở, gập (`aria-expanded`, `aria-controls`), giữ số phím, chữ nghĩa, dấu đúng hay sai, thêm mũi tên; tên trợ năng của nút là chữ nghĩa đang hiện (không thêm `aria-label`). Đáp án đúng nền `bg-tim-tint` viền `border-tim`; đáp án chọn sai nền `bg-danger-tint` viền `border-danger`; hai đáp án này **mở sẵn**, còn lại gập.
  - Trong khung: dòng một là từ tiếng Đức của đáp án (mạo từ tô màu như `TuDuc`) và `AudioButton` (`iconOnly`); dòng hai là `explain` nếu có, kèm nhãn nhỏ `luyen.aiSoan` khi `explain_ai`. Không có `explain` thì chỉ có dòng một.
  - Phím sau khi trả lời: 1 đến 4 mở, gập khung tương ứng; Enter và Space sang câu tiếp như cũ (Space trên nút mở gập thì là bấm nút, nhờ `laNut`); P, S vẫn đọc từ đang hỏi.
  - Giữ `BaoKetQua` và `DapAnThe` bên dưới.
- `DapAnThe` (dùng ở Typing, Listening, Đặt câu): thêm dòng `explain` của thẻ dưới phần nghĩa (có nhãn `luyen.giaiThich`). Trong `CauQuiz` truyền cờ để **không** lặp lại dòng này (đã có trong khung đáp án đúng).
- Mặt sau thẻ ở Flashcard (`Card` trong `Hoc.tsx`) và màn `TheTu`: thêm cùng dòng đó.
- Phiên lập trên máy lúc mất mạng: `options` lấy từ thẻ trong gói, nên có sẵn `explain`, `audio` của thẻ.

Chữ:

| Khoá | vi | en |
| --- | --- | --- |
| `luyen.giaiThich` | Giải thích | Explanation |
| `luyen.aiSoan` | AI soạn | Written by AI |

### C4. Test phần C

- `GiaiThichTuTest` (Pest, `aiGia()`): `caiDat` mặc định tắt; `luu` kiểm giới hạn `daily`; `cua` khi tắt không truy vấn, khi bật trả đúng tiếng của yêu cầu (`vi`, `en`, tiếng khác thì `en`); `soan` ghi `note`, `note_origin = ai`, không đổi `meaning`, `is_verified`; bỏ qua thẻ riêng, thẻ nháp, thẻ đã có note; lọc từng lỗi (ngắn, dài, có `<`, có `http`, trùng nghĩa, `id` lạ, `id` lặp); AI trả JSON hỏng, bộ nối lỗi, chạm trần: không ghi gì, có `loi`, có dòng `ai_requests` lỗi; `ai_requests` không chứa nội dung thẻ; thứ tự A1 trước; `conHomNay` qua ngày thì về đủ.
- `SoanGiaiThichLenhTest`: `daily` 0 thì không gọi AI; soạn không quá `conHomNay`; `vi` hết mới sang `en`; `--thu` không ghi; `--so`; có lịch 10 phút.
- `PhienHocGiaiThichTest`: bật thì thẻ và `options` có `explain`, `explain_ai`; tắt thì không có khoá; `options` có `audio`; gói tải về có `explain`; số truy vấn của `GET hoc/phien` chế độ quiz tăng đúng một khi bật, không tăng khi tắt.
- `CaiDatHocTest` (thêm): lưu khối mới, quyền. Test quản trị sẵn có của `TheResource` (tìm bằng `grep -l TheResource tests/Feature`; không có thì file mới `TheGiaiThichQuanTriTest`): sửa giải thích thành `manual`, xoá trắng.
- `luyen.test.ts` (sửa, thêm): `cua` khớp `cacDapAn`.
- `PhienLuyen.test.tsx` (thêm): sau khi chọn sai, đáp án đúng và đáp án đã chọn mở, hai đáp án kia gập; bấm hoặc phím số mở khung, thấy từ tiếng Đức và nút loa; có `explain` thì thấy chữ và nhãn AI, `manual` thì không có nhãn; không có `explain` vẫn có từ; Enter sang câu tiếp; `DapAnThe` ở Typing có dòng giải thích, ở Quiz không lặp.
- `Hoc.test.tsx`, `TheTu.test.tsx` (thêm): có dòng giải thích khi API trả.

## 5. Kiểm chung

- Tài khoản thử mới: `SO_TAI_KHOAN_HOC = 38`, `TAI_KHOAN_TU_NGHE_DOC = [38]` (dọn như 36, 37), `NguoiHocThuSeederTest` 76 thành 78, chú thích ở `tests/e2e/phien.ts`.
- `tests/e2e/tu-nghe-doc.spec.ts` (tài khoản 38, hai cỡ màn hình, axe WCAG 2.2 AA sáng và tối, không tràn ngang, không lỗi console; khung chép từ `cong-mo-ban.spec.ts`):
  1. Lời thoại bài "Im Café": ba câu, bấm → thì câu 2 có `aria-current`, Space đổi nút Phát thành Dừng, R đánh dấu ô lặp.
  2. Chép chính tả "Im Café": có danh sách phím tắt; gõ sai, Enter, Esc thì ô trống lại.
  3. Bài đọc "Ein Tag im Park": trả lời bốn dạng (đổi thứ tự bằng nút, điền từ), nộp, thấy kết quả 4/4.
  4. Quiz: seeder bật `hoc.giai_thich.show` và ghi sẵn `note` cho vài thẻ mẫu của máy thử (trong `NoiDungThuSeeder`, không gọi AI); chọn một đáp án, thấy khung mở và lời giải thích.
- `quan-tri.spec.ts`: trang Cài đặt học có khối "Giải thích từ".
- Trước khi giao: `php -l`, `eslint`, `tsc`, `vitest`; đẩy nhánh, CI xanh; một lần đẩy có `[anh]`; Impeccable 0 lỗi (`docs/impeccable-tu-nghe-doc.json`); `nightly` (có migration, cột JSON mới: nhớ bẫy MySQL xếp lại khoá JSON; `items` là mảng danh sách nên thứ tự giữ nguyên, nhưng phải có test trên cả năm database); `dien-tap` cho migration.
- Màn mới nạp `lazy`: thêm vào danh sách kiểm gói nếu `kiem_goi.py` yêu cầu.
- Cập nhật bảng bản đồ code ở `huong-dan-lam-viec.md` (một khối "Có thêm từ việc từ, nghe, đọc"), `CLAUDE.md`.

## 6. Thứ tự làm

- [ ] 1. Migration, `schema.sql`, model.
- [ ] 2. Phần A (A1, A2, chữ, test).
- [ ] 3. Phần B (máy chủ, quản trị, app, dữ liệu mẫu, test).
- [ ] 4. Phần C máy chủ (`GiaiThichTu`, lệnh, lịch, API, quản trị, test).
- [ ] 5. Phần C app (Quiz, `DapAnThe`, Flashcard, `TheTu`, test).
- [ ] 6. Tài khoản 38, spec trình duyệt, Impeccable, `nightly`, `dien-tap`.
- [ ] 7. Tài liệu, báo người dùng (mục 7).

Mỗi bước xong thì commit, đẩy, tích ô. Ba phần độc lập: phần nào xanh trước có thể giao trước nếu người dùng muốn.

## 7. Báo người dùng khi xong (tối đa 8 dòng)

- Ba phần đã làm gì, người học thấy gì ngay, cái gì còn tắt.
- Hai việc của người dùng, ghi thêm vào `docs/viec-cua-nguoi-dung.md` (việc 53, 54):
  - **53. Bật giải thích từ**: Quản trị → Cài đặt học → Giải thích từ: đặt "AI soạn mỗi ngày" (gợi ý 200 cho ngày đầu), hôm sau xem vài chục thẻ ở trang Thẻ, thấy ổn thì bật "Hiện giải thích" và nâng số mỗi ngày. 11.882 thẻ × 2 tiếng là khoảng 1.200 lần gọi AI; sau ngày đầu Claude đọc `ai_requests` loại `card_note` để báo chi phí thật cho mỗi 1.000 thẻ.
  - **54. Soạn câu hỏi dạng mới** cho bài đọc ở Quản trị → Bài đọc → Câu hỏi (chọn Loại).

## 8. Ghi chú khi làm

(Opus ghi ở đây những chỗ làm khác file này và lý do.)
