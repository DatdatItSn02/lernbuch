# Lộ trình học đợt 3b: từ của bài vào hàng ôn thẻ ✅

Viết 19/12/2026 cho Opus. Lộ trình: `docs/lo-trinh-hoc.md`. Nhánh `work/lo-trinh-hoc`. Làm **sau đợt 3** (cùng sửa `HocBai.tsx`, `XongBai.tsx`); không phụ thuộc đợt 1b.

Sau đợt này: bước Từ vựng của trình học dùng **thẻ thật** của bài (thẻ của chủ đề gắn với bài). Bấm "Nhớ rồi" hay "Chưa nhớ" ở một từ **chưa học** là chấm thẻ đó như ở màn Học: từ vào hàng ôn (lặp lại ngắt quãng sẵn có) và sẽ hiện ở "Ôn hôm nay" khi tới hạn. Bài chưa có thẻ thì giữ cách của đợt 2 (lật thẻ từ bảng, không ghi gì). **Không migration.**

**Cuối đợt không đưa lên `main`**: đẩy nhánh, CI xanh, báo người dùng và hỏi.

## 0. Cách làm cho ít tốn token

1. Chỉ đọc file này và file ở cột "Đọc". Đầu lượt: rebase theo `origin/main`, đọc `docs/phoi-hop.md` trên `origin/main` và `origin/work/giao-dien-l`.
2. **Chỉ import, không sửa**: `screens/hoc/chung.tsx` (`useGhiLuot`), `screens/hoc/CardL.tsx`, `PhienLuyen.tsx`, `screens/Hoc.tsx`, `components/Article.tsx` (`TuDuc`, `DongDang`), `lib/hangCho.ts`, `lib/luyen.ts` (`cacNghiaHien`), `lib/srs.ts`, `screens/luyenTap/*`.
3. PHP kiểm bằng `php -l` rồi CI; app: `tsc`, `eslint`, Vitest cho `screens/khoaHoc`, rồi cả bộ một lần; đẩy một lần khi ở máy đã xanh. Không prettier lên file cũ.
4. **Không thêm gói `tu-vung` vào `.github/scripts/web-checks.sh`**: thẻ mẫu sẽ làm lệch các test trình duyệt khác (chủ đề đang học, số từ mới). Chế độ thẻ thật được thử bằng Pest và Vitest; e2e chỉ chắc rằng bài không có thẻ vẫn chạy như đợt 2.

### Bảng việc

| # | Việc | Sửa | Đọc | Test |
| --- | --- | --- | --- | --- |
| 0 | Rebase, đọc phối hợp, ghi dòng của mình | `docs/phoi-hop.md` | | |
| 1 | Thẻ của một chủ đề theo hình thẻ của phiên | `app/Support/Hoc/PhienHoc.php` (hàm công khai mới) | mục 2; `PhienHoc.php` dòng 168–180 (`goiOffline`), 503–545 (`theChoPhien`) | bước 3 |
| 2 | API thẻ của bài | `KhoaHocController.php`, `routes/api.php` (một dòng sau dòng 165) | mục 2 | bước 3 |
| 3 | Test máy chủ | `tests/Feature/HocBaiTheTuTest.php` (mới) | mục 4; `tests/Feature/NhapLernwebTuVungTest.php` dòng 19–26 (cách nhập gói `tu-vung` mẫu) | CI php |
| 4 | Bước từ vựng bằng thẻ thật | `screens/khoaHoc/hocBai/BuocTheTu.tsx` (mới), `BuocTuVung.tsx` (chọn chế độ), `HocBai.tsx` (giữ tập thẻ đã chấm), `lib/khoaHoc.ts` (kiểu), `i18n` | mục 3; `screens/hoc/chung.tsx` dòng 60–113; `screens/hoc/CardL.tsx` dòng 18–30 (cách lấy nghĩa theo `langs`); `screens/Hoc.tsx` dòng 160–170 (`settings.langs`) | `HocBai.test.tsx` |
| 5 | Màn Xong bài: số từ đã vào hàng ôn | `XongBai.tsx` | mục 3.4 | cùng file test |
| 6 | Tài liệu, đẩy, CI xanh, báo người dùng | mục 5 | | |

## 1. Quyết định

1. Thẻ của bài = thẻ chung đang xuất bản của **chủ đề gắn với phần** (`course_sections.topic_id`; khối `vocab` có cùng chủ đề), theo thứ tự `NoiDung::xepThe`, tối đa 200.
2. Chương đã qua `KhoaHocChuong::chan` thì thẻ của bài xem được, **không xét thêm khoá theo chủ đề** (nội dung của chương đi theo chương).
3. Chấm: "Nhớ rồi" = `tot`, "Chưa nhớ" = `quen`. **Chỉ ghi lượt đầu của thẻ chưa học** (`box === 0`) trong lần mở trình học này; thẻ đã ở hàng ôn (`box > 0`) chỉ xem, không ghi (tới hạn thì ôn ở Hôm nay). "Chưa nhớ" đưa thẻ về cuối hàng như đợt 2; lần gặp lại không ghi nữa.
4. Lượt chấm đi qua hàng chờ sẵn có (`themLuot`, gửi theo lô, chịu được mất mạng), `session_id: null`, `mode: 'flashcard'`: dùng nguyên `useGhiLuot(null, 'flashcard', finished)`.
5. Khách xem thử (`toi?.guest`): không ghi lượt nào (tài khoản dùng chung), thẻ vẫn lật được.
6. Không lập `study_sessions` cho bước này.

## 2. Máy chủ

- `PhienHoc::theCuaChuDe(User $user, int $chuDeId, int $toiDa = 200): array`: `$ids` = `NoiDung::xepThe(NoiDung::cacThe($user)->where('cards.topic_id', $chuDeId))->whereNull('cards.owner_user_id')->limit($toiDa)->pluck('cards.id')` ép `int`; trả `self::theChoPhien($user, $ids, 'flashcard')` (đã kèm `box`, `due_at`, câu ví dụ, trạng thái FSRS). Chú thích `@return list<array<string, mixed>>`.
- `KhoaHocController::the(Request $request, string $ma, string $phan): JsonResponse`: `$c = $this->chuong(…)`, `$p = timPhan(…) ?? abort(404)`; `$p->topic_id` null → `['data' => ['cards' => []]]`; có → `['data' => ['cards' => PhienHoc::theCuaChuDe($user, (int) $p->topic_id)]]`.
- Route: `Route::get('khoa-hoc/{ma}/{phan}/the', [KhoaHocController::class, 'the'])->where([...])` cùng ràng buộc với dòng 164.

## 3. App

### 3.1 Kiểu và tải

`lib/khoaHoc.ts`: `export type TheCuaBai = { data: { cards: TheHoc[] } }` (`TheHoc` từ `lib/hoc.ts`).

`BuocTuVung.tsx` thành nơi chọn chế độ: khối có `topic` thì `useApi<TheCuaBai>('/khoa-hoc/{chuong}/{phan}/the')` (nhận thêm `chuong`, `phan`); đang tải: `DangTai`; lỗi hay `cards` rỗng: chế độ bảng của đợt 2 (đổi tên phần thân cũ thành `TheTuBang` trong cùng file, không đổi hành vi); có thẻ: `<BuocTheTu …/>`. Khối không có `topic`: chế độ bảng, không gọi API.

### 3.2 `BuocTheTu.tsx`

Props: `cards: TheHoc[]`, `daCham: RefObject<Set<number>>` (giữ ở `TrinhHoc` bằng `useRef(new Set())`, để rời bước rồi quay lại không chấm lại), `onCham: () => void` (báo `TrinhHoc` tăng số đếm cho màn Xong bài), `body: string`, `topic`.

- Hàng chờ, thẻ lật, đếm "Thẻ i trên n", "Đã nhớ k", hết thẻ, "Xem lại từ đầu", `<details>` bảng từ, link chủ đề: **như chế độ bảng của đợt 2** (chép bố cục, dùng lại khoá `hocBai.*`).
- Mặt trước: `<TuDuc the={the} className="block text-study-word font-bold break-words" />`. Mặt sau: nghĩa theo `cacNghiaHien(the, settings.langs)` (như `CardL.tsx`; không có nghĩa nào bật thì hiện `meanings.en` rồi `meanings.vi`), `<DongDang the={the} />`, câu ví dụ `the.example?.sentence` (`lang="de"`, nhỏ).
- Nghe: `<AudioButton text={the.front} url={the.audio} />`.
- Dưới hàng đếm, một dòng nhỏ theo thẻ đang hiện: `box > 0` hoặc đã chấm trong lần này → `hocBai.daTrongHangOn` ("Từ này đã ở trong hàng ôn."); còn lại → `hocBai.seVaoHangOn` ("Chọn Nhớ rồi hay Chưa nhớ để đưa từ này vào hàng ôn."). Khách: không hiện dòng này.
- Bấm "Nhớ rồi" / "Chưa nhớ": nếu không phải khách, `the.box === 0` và `!daCham.current.has(the.id)` → `ghi(the, g, lucHien)` của `useGhiLuot(null, 'flashcard', hang.length === 0)`, thêm id vào `daCham`, gọi `onCham()`. Rồi xử lý hàng như đợt 2. `lucHien` = `Date.now()` lúc thẻ hiện (giữ bằng ref, đặt lại khi sang thẻ).
- Hết thẻ: câu `hocBai.hetThe`, thêm `hocBai.daVaoHangOn` ("{k} từ đã vào hàng ôn. Tới hạn, chúng hiện ở Ôn hôm nay.") khi k > 0.

### 3.3 `HocBai.tsx`

`TrinhHoc` giữ `daCham` (ref) và `soVaoHangOn` (state); truyền xuống `BuocTuVung` rồi `BuocTheTu`; truyền `soVaoHangOn` cho `XongBai`. `BuocTuVung` vẫn có `key={khoi.code}`.

### 3.4 `XongBai.tsx`

`soVaoHangOn > 0`: một dòng `hocBai.daVaoHangOn` dưới các ô số, kèm link `hocBai.onTheHomNay` ("Ôn thẻ hôm nay") tới `/hoc?on=1`. Ô "từ mới" giữ cách đếm của đợt 2.

### 3.5 i18n (thêm cuối nhóm `hocBai`)

`daTrongHangOn` "Từ này đã ở trong hàng ôn." / "This word is already in your review queue."; `seVaoHangOn` "Chọn Nhớ rồi hay Chưa nhớ để đưa từ này vào hàng ôn." / "Choose Got it or Not yet to add this word to your review queue."; `daVaoHangOn` "{k} từ đã vào hàng ôn. Tới hạn, chúng hiện ở Ôn hôm nay." / "{k} words were added to your review queue. They show up in today's review when due."; `onTheHomNay` "Ôn thẻ hôm nay" / "Review today's cards".

## 4. Test

**`tests/Feature/HocBaiTheTuTest.php`**: `beforeEach` seed, nhập gói `tu-vung` mẫu **trước** rồi gói `khoa-hoc` (cả hai `--ghi`; mẫu có 2 từ của bài K01A, 3 từ K01B: đếm từ bảng `cards` theo `topic_id` của phần, đừng ghi cứng).

- `GET khoa-hoc/K01/S01/the`: đủ số thẻ của chủ đề, đúng thứ tự `xepThe`, mỗi thẻ có `id`, `front`, `meanings`, `box` 0, `example`.
- sau khi chấm một thẻ qua `POST /api/v1/hoc/luot-cham` (`session_id` null, `mode` flashcard, `rating` 2; dựng thân như `tests/Feature/HocApiTest.php` đang làm): gọi lại thấy thẻ đó `box > 0`, có `due_at`; bảng `card_progress` có dòng.
- phần không có chủ đề (`K01/S00`): `cards` rỗng. Phần lạ: 404. Chương khoá với gói Free (như ca 403 trong `LoTrinhHocApiTest.php`): 403. Chưa đăng nhập: 401.
- thẻ riêng của người khác trong cùng chủ đề (chèn một dòng `cards` có `owner_user_id`) không lọt vào.
- chưa nhập `tu-vung` (một ca riêng chỉ nhập `khoa-hoc`): `cards` rỗng.

**`HocBai.test.tsx`** (thêm tuyến `GET /api/v1/khoa-hoc/K01/S01/the`; dùng `datLaiChoTest` của `lib/hangCho.ts` trong `beforeEach`, và xem `screens/Hoc.test.tsx` cách đọc lượt đã vào hàng chờ: `cacLuot()`):

- có thẻ: mặt trước có mạo từ tô màu từ `TuDuc`, lật thấy nghĩa; "Nhớ rồi" ở thẻ `box` 0 → hàng chờ có một lượt `{card_id, rating: 2, mode: 'flashcard', session_id: null}`; "Chưa nhớ" → `rating: 0`, thẻ về cuối, gặp lại bấm tiếp **không** thêm lượt;
- thẻ `box` 2: hiện "đã ở trong hàng ôn", bấm không thêm lượt;
- rời bước rồi quay lại (bấm "Bước trước", "Tiếp"): thẻ đã chấm không ghi lần hai;
- khách (`toiMau({ guest: true })`): không lượt nào, không có dòng gợi ý;
- hết thẻ: "2 từ đã vào hàng ôn…"; màn Xong bài có dòng đó và link `/hoc?on=1`;
- API thẻ lỗi 500 hoặc `cards` rỗng: chế độ bảng như đợt 2 (các ca từ vựng cũ của đợt 2 phải còn xanh: thêm tuyến trả `cards: []` vào `mo()` dùng chung);
- khối `vocab` không có `topic`: không gọi API thẻ.

**e2e**: không thêm ca. `hoc-bai.spec.ts` cũ phải còn xanh (mẫu không có thẻ: chế độ bảng).

## 5. Tài liệu và báo người dùng

- `docs/lo-trinh-hoc.md` (dòng đợt 3b ✅), `docs/huong-dan-lam-viec.md` (đoạn "lộ trình học đợt 3b": API `khoa-hoc/{ma}/{phan}/the`, `PhienHoc::theCuaChuDe`, luật chỉ ghi thẻ `box` 0 một lần, hàng chờ, vì sao e2e không có thẻ mẫu), `CLAUDE.md`, `docs/phoi-hop.md`. Đánh dấu ✅ ở đầu file này, ghi chỗ làm khác vào cuối.

**Báo người dùng (ngắn):** "Nhớ rồi", "Chưa nhớ" giờ đưa từ chưa học vào hàng ôn và chúng hiện ở Ôn hôm nay khi tới hạn; từ đã học rồi thì không bị chấm lại; bài nào chưa có thẻ thì vẫn lật thẻ từ bảng; trên web thật thẻ đã có sẵn (8.495 từ nhập 18/12); CI; rồi hỏi ở đoạn cuối có đưa nhánh `work/lo-trinh-hoc` lên `main` không.

## Ghi chú khi làm

(Opus, 19/12)

- `daCham` giữ bằng state (`ReadonlySet<number>`) ở `TrinhHoc`, không bằng ref: đọc ref lúc vẽ bị luật React chặn; `soVaoHangOn` là `daCham.size`.
- Phần chung của hai chế độ tách thành `HangThe<T>` trong `BuocTuVung.tsx` (chế độ bảng giữ nguyên hành vi đợt 2); `BuocTheTu.tsx` chỉ còn mặt thẻ, dòng gợi ý và lượt chấm.
- Mặt trước thẻ thật có thêm dòng dạng từ (`DongDang`); nghĩa theo các tiếng đang bật, không bật tiếng nào thì nghĩa tiếng Anh rồi tiếng Việt.
- `useGhiLuot(…, false)`: không xả hàng chờ khi hết thẻ; hàng chờ tự gửi theo hẹn giờ sẵn có.
- Test Vitest "khối không có chủ đề" tách thành ca riêng: cùng đường `/khoa-hoc/K01/S01` trong một ca thì `useApi` dùng lại bản cũ có chủ đề.
