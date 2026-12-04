# G5 tuần 1: bộ thẻ tự tạo, thẻ tự viết (danh sách việc)

Viết 04/12/2026. Nhánh `work/g5-tuan1`, tách từ `work/cong-beta` ở commit có file này. Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 1: quyết định đã chốt, file và dòng cần sửa đã dò sẵn (mục 0, 1.1), luật từng phần, chữ giao diện hai tiếng (mục 1.9). Không dò lại, không tra web.

**Xong tuần này thì có gì:**

- **Bộ thẻ của tôi:** người học tạo bộ, đổi tên, xoá bộ; thêm thẻ có sẵn vào bộ từ trang của từng từ.
- **Thẻ tự viết:** viết thẻ của riêng mình trong một bộ (từ hoặc câu tiếng Đức, nghĩa, câu ví dụ, ghi chú). Chỉ người viết thấy.
- **Học riêng một bộ** bằng cả 7 chế độ, lịch ôn FSRS dùng chung với phần còn lại. Thẻ tự viết đã học thì tự vào lượt ôn hằng ngày.
- **Tải bộ về máy** để học khi mất mạng, bằng đúng nút và kho đang dùng cho chủ đề.
- Bộ thẻ và thẻ tự viết có trong file tải dữ liệu, và bị xoá khi xoá tài khoản.

**Không làm tuần này:** migration (không cần, mục 0); sắp lại thứ tự thẻ trong bộ; thêm thẻ vào bộ từ trang Chủ đề, Tra từ hay trong phiên học (chỉ từ trang thẻ); chia sẻ bộ, bộ công khai, bộ của lớp; nhập bộ từ file; ảnh, audio riêng cho thẻ tự viết (đọc bằng audio có sẵn theo chữ hoặc giọng trình duyệt); AI và báo lỗi nội dung trên thẻ tự viết (1.7); sửa bộ khi mất mạng; trang quản trị xem bộ của người học; số bộ trong `meta.counts` của Sổ tay; sửa `Fsrs.php`, `fsrs.ts`, `tests/chung/*.json`, `resources/sw/sw.js` ngoài dòng 23; gói PHP hay npm mới; đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- `main` ở `b88dfb0` (cổng beta đợt 1 và 2). `work/cong-beta` còn đợt 3 (báo cáo G3) chưa làm; hai việc không sửa chung file code nào.
- **Không có migration.** Bảng và cột đã có từ G0: `decks` (`owner_type`, `owner_id`, `lang`, `name`, `description`, `visibility`, `card_count`, cột audit, `deleted_at`), `deck_cards` (`deck_id`, `card_id`, `sort`, `added_at`), `cards.owner_user_id`. Xem bằng `grep -n "^CREATE TABLE decks " -A 30 database/sql/schema.sql`.
- Quyền lợi `custom_decks` đã có trong `seed.sql`: gói free 1 bộ, gói khác `-1`. Công tắc `plans.open_access` đang bật nên mọi người đang là `-1`.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Thẻ người học được xem (thẻ hệ thống đã xuất bản và thẻ riêng của chính họ) | `NoiDung::cacThe($user)` dòng 35 |
| Tóm tắt thẻ, cột cần lấy, chữ tìm kiếm | `NoiDung::tomTat` dòng 197, `cotTomTat` dòng 299, `chuTim($front, $forms, $nghia)` dòng 90 |
| Lập phiên: `tao` dòng 64, gói tải `goiOffline` dòng 100, `conLai` dòng 119, `tienDoChuDe` dòng 152, `layOn` dòng 253, `layTuMoi` dòng 272, `moiCua` dòng 335, `theChoPhien` dòng 393 | `app/Support/Hoc/PhienHoc.php` |
| `taoPhien` dòng 31, `taiChuDe` dòng 46, `conLai` dòng 55, `chuDe($slug)` dòng 98. Ô `topic`, `chu_de` và route `hoc/tai/{slug}` đều nhận `[a-z0-9-]+` | `HocController.php`, `routes/api.php` dòng 66 đến 69 |
| Quyền lợi dạng số: `QuyenLoi::so($user, 'custom_decks')`, `-1` là không giới hạn | `app/Support/QuyenLoi.php` |
| Từ chối có mã: `throw new TuChoiAi('ma', 422, [...])`; khách xem thử: `KhachXemThu::la($user)` rồi `TuChoiAi('khach_khong_gui', 403)` (mẫu: `TamNgung::dat` dòng 18) | `lang/vi/api.php`, `lang/en/api.php` |
| Danh sách thẻ có phân trang 20 thẻ: mẫu `SoTayController::index` | |
| Xoá tài khoản đã xoá `decks`, `deck_cards` (dòng 162 đến 164), **chưa xoá thẻ riêng**; tải dữ liệu đã có `decks` (dòng 115), **chưa có thẻ riêng** | `XoaTaiKhoan.php`, `XuatDuLieu.php` |
| Kho gói tải theo `slug`: `taiChuDe(slug)` gọi `/hoc/tai/<slug>` và ghi gói theo `data.topic.slug`; `goiCua`, `xoaChuDeTai`, `phienKhiMatMang(chuDe, …)`, `lapPhienTrenMay` dòng 220 | `resources/js/app/lib/offline.ts` |
| Nút tải một chủ đề: `<TaiVeMay slug bo soThe />` | `components/TaiVeMay.tsx` |
| Ô học của trang chủ đề `HocChuDe` dòng 409 (kèm `ChonCheDo`), dòng thẻ `Dong` dòng 364: hiện chưa `export` | `screens/ChuDe.tsx` |
| Phiên học đọc `?chu-de=`: dòng 54, 75, 85; về trang chủ đề ở dòng 93, 113 | `screens/Hoc.tsx` |
| `duongHoc` dòng 24, nút về sau phiên dòng 174 | `screens/hoc/chung.tsx` |
| Trang thẻ: `NutTamNgung` dòng 160, `NutBaoLoi` dòng 170, tab AI dòng 66; thẻ không có chủ đề đã vẽ được (dòng 119 đến 126) | `screens/TheTu.tsx` |
| Test bắt route có tham số chưa khai: bảng `ROUTE_THAM_SO` | `tests/Feature/DuLieuNguoiKhacTest.php` |

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `app/Support/Hoc/BoThe.php`, `app/Support/Hoc/TheRieng.php` | mới (1.3, 1.4) |
| `app/Http/Controllers/Api/V1/BoTheController.php`, `routes/api.php` | mới, sửa (1.5) |
| `app/Support/Hoc/PhienHoc.php`, `HocController.php` | sửa (1.6) |
| `app/Support/NoiDung.php` (`cotTomTat`, `tomTat`), `NoiDungController.php` (`the`), `AiController.php`, `app/Support/HoTro/BaoLoi.php`, `app/Support/LuyenTap/VietCau.php` | sửa (1.7) |
| `app/Support/TaiKhoan/XoaTaiKhoan.php`, `XuatDuLieu.php`; `resources/views/phap-ly/{vi,en}/quyen-rieng-tu.blade.php` (thêm "bộ thẻ và thẻ bạn tự viết" vào dòng Tiến độ học; **không** đổi `phap_ly.phien_ban`) | sửa (1.7) |
| `lang/vi/api.php`, `lang/en/api.php` | 3 mã lỗi (1.9) |
| `resources/js/app/lib/boThe.ts` | mới (1.8) |
| `screens/BoThe.tsx`, `screens/BoTheChiTiet.tsx`, `components/ThemVaoBo.tsx`, `components/FormTheRieng.tsx` | mới (1.8) |
| `App.tsx`, `screens/SoTay.tsx`, `TheTu.tsx`, `ChuDe.tsx` (export), `Hoc.tsx`, `hoc/chung.tsx`, `lib/offline.ts`, `lib/noiDung.ts` (`own?: true`), `resources/sw/sw.js` dòng 23, `i18n/vi.ts`, `en.ts` | sửa (1.8, 1.9) |
| `database/seeders/NguoiHocThuSeeder.php` (tài khoản 26), `tests/e2e/phien.ts` (chú thích), `tests/e2e/g5-tuan1.spec.ts`, test ở mục 3 | sửa, mới |
| `docs/huong-dan-lam-viec.md` (bảng "Có thêm từ G5 tuần 1"), `docs/lo-trinh-g5.md` | sửa |

### 1.2 Ý chính: bộ thẻ đi đường của chủ đề bằng slug giả

Bộ số 12 có slug `bo-12`. Slug này đi qua đúng các chỗ đang nhận slug chủ đề: `POST hoc/phien {topic}`, `GET hoc/con-lai?chu_de=`, `GET hoc/tai/{slug}`, `/app/hoc?chu-de=bo-12`, kho gói tải trên máy. Nhờ vậy 7 chế độ, phiên dở, gói tải, nút tải, Cài đặt → Học khi mất mạng chạy được mà gần như không sửa.

- Máy chủ nhận ra bộ bằng mẫu `/^bo-([1-9][0-9]{0,17})$/`. Khớp mẫu thì luôn là bộ (không tìm chủ đề); bộ không có hoặc của người khác thì 404.
- Chủ đề thật không được có slug dạng này. Ghi vào mục "Bẫy đã gặp" của `huong-dan-lam-viec.md`.
- Trên app, mọi chỗ đổi giữa slug và mã bộ dùng hàm trong `lib/boThe.ts` (1.8), không viết mẫu rải rác.

### 1.3 Bộ thẻ ở máy chủ (`BoThe`)

- Hằng: `TEN_TOI_DA = 80`, `MO_TA_TOI_DA = 300`, `THE_MOI_BO = 500` (bằng `PhienHoc::GOI_TOI_DA`), `BO_TOI_DA = 50`, `THEM_MOI_LAN = 100`.
- Bộ của một người: `decks` có `owner_type = 'user'`, `owner_id`, `lang = NoiDung::LANG`, `deleted_at` NULL. `visibility` luôn `'private'`.
- **Số bộ được tạo:** `QuyenLoi::so($user, 'custom_decks')`; `-1` thì `BO_TOI_DA`, số khác thì `min(số, BO_TOI_DA)`. Đủ số thì `TuChoiAi('bo_du_so', 422, ['limit' => n])`. Bộ đã có vẫn dùng bình thường khi vượt số (để G4 tắt công tắc không làm mất bộ).
- Tạo, sửa tên và mô tả: cắt khoảng trắng hai đầu, tên không rỗng. Ghi `created_by`, `updated_by`.
- Xoá bộ: trong một giao dịch, xoá hẳn dòng `deck_cards`, đặt `deleted_at`, `deleted_by` cho bộ, rồi xoá thẻ tự viết không còn nằm trong bộ nào của người đó (1.4). Không đụng `card_progress`, `review_logs`.
- Thêm thẻ (`themThe($bo, $ids)`): chỉ nhận thẻ có trong `NoiDung::cacThe($user)`; thẻ đã có trong bộ thì bỏ qua (`insertOrIgnore`); `sort` nối tiếp số lớn nhất; quá `THE_MOI_BO` thì `TuChoiAi('bo_day', 422)` và không thêm thẻ nào. Trả `added`, `skipped`.
- Bỏ thẻ (`boThe($bo, $theId)`): xoá dòng `deck_cards`; nếu là thẻ tự viết và không còn trong bộ nào khác thì xoá thẻ. Trả `deleted_card`.
- `card_count` cập nhật trong cùng giao dịch với mỗi lần thêm, bỏ (đếm lại, không cộng trừ).
- `trongBo(Builder $q, int $boId)`: nối `deck_cards as dc` theo `dc.card_id = cards.id` và `dc.deck_id`. Mọi truy vấn thẻ của bộ đi qua `NoiDung::cacThe` rồi hàm này, nên thẻ hệ thống bị gỡ xuất bản tự biến khỏi bộ mà không cần dọn.
- `tienDo($user, $bo)`: như `PhienHoc::tienDoChuDe`, thay điều kiện chủ đề bằng `trongBo`. Danh sách bộ lấy `due`, `new` cho mọi bộ bằng hai truy vấn gộp theo `dc.deck_id`, không lặp từng bộ.

### 1.4 Thẻ tự viết (`TheRieng`)

- Luật: **thẻ tự viết luôn nằm trong ít nhất một bộ.** Tạo trong một bộ; bỏ khỏi bộ cuối cùng hoặc xoá bộ cuối cùng chứa nó thì thẻ bị xoá (`deleted_at`, `deleted_by`).
- Dòng `cards`: `lang` `de`, `collection` `'vocab'`, `card_key` `'u<user id>-<ulid chữ thường>'`, `owner_user_id`, `topic_id` NULL, `pos` NULL, ba cột cấp NULL, `status` `'published'`, `published_at`, `gender` suy từ mạo từ (der m, die f, das n), `search_text` từ `NoiDung::chuTim`.
- Nghĩa: một dòng `card_translations` với `lang = NgonNgu::cuaRequest($request)`, `is_verified` 0. Câu ví dụ (nếu có): một dòng `card_examples` `sort` 0, `is_manual` 1, `translations` là `{"<tiếng>": "<nghĩa câu>"}` hoặc NULL.
- Ô nhận và luật:

| Ô | Luật |
| --- | --- |
| `front` | bắt buộc, tối đa 200 ký tự, có ít nhất một chữ cái (`regex:/\p{L}/u`) |
| `article` | NULL hoặc `der`, `die`, `das` |
| `forms` | tuỳ chọn, tối đa 120 |
| `meaning` | bắt buộc, tối đa 300 |
| `example` | tuỳ chọn, tối đa 300 |
| `example_meaning` | tuỳ chọn, tối đa 300; bỏ qua khi không có `example` |
| `note` | tuỳ chọn, tối đa 500 |

- Trước khi lưu: bỏ ký tự điều khiển, gộp khoảng trắng liền nhau, cắt hai đầu.
- Trần: `THE_RIENG_TOI_DA = 1000` thẻ chưa xoá mỗi người; quá thì `TuChoiAi('the_rieng_du_so', 422)`.
- Sửa: chỉ thẻ của chính mình (`owner_user_id`), không thì 404. Sửa `front`, `forms` hay `meaning` thì tính lại `search_text`. Nghĩa ghi vào tiếng của yêu cầu, giữ nghĩa ở tiếng khác nếu có.
- Xoá thẻ: xoá dòng `deck_cards` của thẻ, đặt `deleted_at`. Giữ `card_progress`, `review_logs` (lịch sử học); `cacThe` đã bỏ thẻ đã xoá nên không còn vào phiên.

### 1.5 API (`BoTheController`, trong nhóm route đang có)

Tên đường là `bo-cua-toi` vì `GET bo-the` đã dùng cho loại thẻ. Mọi `{id}`, `{the}` có `whereNumber`. Route ghi có `throttle:60,1`. Khách xem thử: `GET` trả danh sách rỗng và `can_create: false`; mọi route ghi trả 403 `khach_khong_gui`.

| Route | Trả về |
| --- | --- |
| `GET bo-cua-toi` (tuỳ chọn `?the=<id>`) | `data: [{id, slug, name, description, count, due, new, updated_at}]`, mới sửa trước; có `?the` thì mỗi bộ thêm `has: bool`. `meta: {limit, can_create, own_cards}` |
| `POST bo-cua-toi` `{name, description?}` | 201, một bộ như trên |
| `GET bo-cua-toi/{id}` (`?trang`) | `data: {deck, progress: {due, new, levels}, cards: [tóm tắt thẻ]}`, `meta` phân trang như Sổ tay; thẻ theo `dc.sort`, `dc.card_id` |
| `PUT bo-cua-toi/{id}` `{name?, description?}` | bộ đã sửa |
| `DELETE bo-cua-toi/{id}` | 204 |
| `POST bo-cua-toi/{id}/the` `{card_ids: [1 đến 100 số]}` | `{added, skipped, count}` |
| `DELETE bo-cua-toi/{id}/the/{the}` | `{deleted_card, count}`; thẻ không ở trong bộ thì 404 |
| `POST bo-cua-toi/{id}/the-rieng` (ô ở 1.4) | 201, tóm tắt thẻ |
| `PUT the-rieng/{id}` (ô ở 1.4) | tóm tắt thẻ |

Bộ của người khác, bộ đã xoá, mã không có: 404 ở mọi route. Thêm 7 route có tham số vào `ROUTE_THAM_SO` của `DuLieuNguoiKhacTest.php`, dạng `['test', 'BoTheApiTest.php', '<tên test ở mục 3 dòng 2>']`.

### 1.6 Phiên học và gói tải của bộ

- `HocController`: thay `chuDe($slug)` bằng `phamVi(?string $slug, User $user): array` trả `[$chuDe, $bo]` (một trong hai, hoặc cả hai null). Dùng ở `taoPhien`, `conLai`, `taiChuDe`.
- `PhienHoc::tao` và `conLai` nhận thêm tham số cuối `?stdClass $bo = null`. Có `$bo`:
  - Ôn: như `layOn`, thêm `BoThe::trongBo`.
  - Từ mới: thẻ chưa học của bộ theo `dc.sort`, `dc.card_id`, qua `locCheDo`, số lượng như chủ đề (`new_per_session`, 0 là tất cả, tối đa `MOI_TOI_DA`). **Không** gọi `datChuDeDangHoc`.
  - `study_sessions.topic_id` NULL. Khoá `topic` của phiên là `['slug' => 'bo-<id>', 'name' => <tên bộ>]`; `new_topic` NULL.
- `PhienHoc::goiBo($user, $bo)`: như `goiOffline`, thẻ của bộ theo thứ tự trong bộ, `topic` là `['slug' => 'bo-<id>', 'name' => <tên bộ>, 'collection' => 'deck']`.
- Phiên chung (không chủ đề, không bộ) không đổi: thẻ tự viết đã học tự vào lượt ôn khi đến hạn; từ mới không bao giờ lấy từ bộ.

### 1.7 Chỗ khác ở máy chủ

- `NoiDung::cotTomTat` thêm `cards.owner_user_id`; `tomTat` thêm `'own' => true` chỉ khi là thẻ riêng (như các khoá "chỉ có khi áp dụng"). `NoiDungController::the` cũng thêm `own`.
- **AI và báo lỗi nội dung không dùng cho thẻ tự viết tuần này** (bộ nhớ đệm AI lưu theo thẻ, chưa có luật cho chữ riêng của người học; xét lại ở tuần 4): thêm `->whereNull('cards.owner_user_id')` ở `AiController` dòng 35, 148, 168 và `BaoLoi` dòng 36, 38, để trả 404 như thẻ không có. Chấm phát âm giữ nguyên.
- `VietCau::phien` dòng 23: thêm `->whereNull('cards.owner_user_id')` (bài "Viết câu" chỉ lấy từ hệ thống).
- `XoaTaiKhoan::xoaDuLieu`, sau khối `decks`: xoá hẳn thẻ riêng của người đó cùng `card_translations`, `card_examples` của chúng; đếm vào `$dem['cards']`.
- `XuatDuLieu`, sau khối `decks`: `"own_cards": [{id, front, article, forms, note, meanings, example, created_at}]`.

### 1.8 App

**`lib/boThe.ts`:** `slugBo(id)`, `idBo(slug): number | null` (cùng mẫu với máy chủ), `duongVe(chuDe: string | null)` trả `/bo-the/<id>` cho bộ, `/chu-de/<slug>` cho chủ đề, `/hom-nay` khi null; kiểu `Bo`, `BoChiTiet`; các lời gọi API. Sau mỗi lần ghi gọi `quenDaTai()`.

**Chỗ sửa trong luồng học:**

- `Hoc.tsx` dòng 93, 113 và `hoc/chung.tsx` dòng 174: dùng `duongVe`; nhãn nút về là `boThe.veBo` khi là bộ. Dòng 111: bộ thì dùng `hoc.matMangBo`.
- `offline.ts`, `lapPhienTrenMay`: khi `chuDe` là null, vòng lấy từ mới bỏ qua gói có `topic.collection === 'deck'` (như máy chủ). Kiểm `tuTai` bỏ qua thẻ `topic: null`; chưa thì sửa.
- `sw.js` dòng 23: thêm `bo-cua-toi|bo-cua-toi\/\d+` vào `API_LUU`.

**Màn hình** (theo `DESIGN.md`: trang vở `Sheet`, viền mảnh, số liệu nói bằng câu, không ô số lớn; mẫu bố cục: `SoTay.tsx`, `ChuDe.tsx`):

- `App.tsx`: `bo-the` → `BoThe`, `bo-the/:id` → `BoTheChiTiet`, trong `ShellLayout`.
- `SoTay.tsx`: một `Link` "Bộ thẻ của tôi" sang `/bo-the`, đặt trên hàng lọc. Không thêm vào `LOC`, không sửa `meta.counts`.
- `BoThe.tsx`: tiêu đề, một câu mô tả, danh sách bộ (tên, `boThe.soThe`, `boThe.denHanMoi`), form tạo bộ (tên, mô tả). Chưa có bộ: `boThe.trong`. `can_create` false: ẩn form, hiện `boThe.duSo`. Khách: chỉ hiện `boThe.khach`.
- `BoTheChiTiet.tsx`: tên, mô tả, `boThe.soThe`; `HocChuDe` (export từ `ChuDe.tsx`, thêm prop `bo` để đổi hai nhãn nút thành `boThe.hocBo`, `boThe.onBo`) với `slug={slugBo(id)}`; `<TaiVeMay slug={slugBo(id)} bo="vocab" soThe={count} />`; danh sách thẻ (dùng lại `Dong` nếu vừa, không thì dòng gọn như `SoTay`), thẻ tự viết có nhãn `boThe.theTuViet` và nút Sửa; mỗi dòng có nút bỏ khỏi bộ; `FormTheRieng` để viết thẻ mới; Đổi tên, Xoá bộ. Xoá bộ và bỏ thẻ tự viết cuối cùng có bước xác nhận ngay trong trang (không dùng `window.confirm`). Xoá bộ xong: `xoaChuDeTai(slugBo(id))` rồi về `/bo-the`. Bộ trống: `boThe.boTrong`, không có ô học.
- `ThemVaoBo.tsx` trên `TheTu.tsx`, ngay dưới `NutTamNgung`: nút mở một khối ngay trong trang (`aria-expanded`), tải `GET bo-cua-toi?the=<id>`, mỗi bộ một ô tích (tích là thêm, bỏ tích là bỏ), ô tạo bộ mới rồi thêm luôn. Không hiện với khách và với thẻ tự viết.
- `TheTu.tsx` với thẻ `own`: nhãn `boThe.theTuViet`, nút `boThe.suaThe` mở `FormTheRieng`; ẩn `NutBaoLoi` và tab AI.
- `FormTheRieng.tsx`: các ô ở 1.4, nhãn gắn với ô, lỗi 422 hiện dưới đúng ô, `lang="de"` cho ô tiếng Đức.
- Mất mạng (`useCoMang`): các nút ghi tắt, hiện `boThe.canMang`. Lỗi lưu: `theTu.luuLoi`.

### 1.9 Chữ giao diện

Máy chủ (`lang/vi/api.php`, `lang/en/api.php`):

| Mã | Tiếng Việt | English |
| --- | --- | --- |
| `bo_du_so` | Bạn đã có đủ số bộ thẻ của gói đang dùng. | You have reached the number of decks your plan allows. |
| `bo_day` | Bộ này đã đủ 500 thẻ. | This deck already has 500 cards. |
| `the_rieng_du_so` | Bạn đã có 1.000 thẻ tự viết. Xoá bớt thẻ cũ để viết thẻ mới. | You already have 1,000 cards of your own. Delete some to write new ones. |

App (`i18n/vi.ts`, `en.ts`), nhóm `boThe` trừ hai dòng cuối:

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `tieuDe` | Bộ thẻ của tôi | My decks |
| `moTa` | Gom thẻ có sẵn và thẻ bạn tự viết thành bộ để học riêng. | Group existing cards and cards you write yourself into decks to study on their own. |
| `tao` | Tạo bộ | Create deck |
| `tenBo` | Tên bộ | Deck name |
| `moTaBo` | Mô tả (không bắt buộc) | Description (optional) |
| `luu` | Lưu | Save |
| `huy` | Huỷ | Cancel |
| `soThe` | Số thẻ: {n} | Cards: {n} |
| `denHanMoi` | {denHan} đến hạn, {moi} chưa học | {denHan} due, {moi} not studied yet |
| `trong` | Chưa có bộ nào. Tạo một bộ, rồi thêm thẻ từ trang của từng từ hoặc tự viết thẻ. | No decks yet. Create one, then add cards from any word page or write your own. |
| `boTrong` | Bộ này chưa có thẻ. Mở một từ rồi bấm “Thêm vào bộ”, hoặc viết thẻ mới ở dưới. | This deck has no cards yet. Open a word and choose “Add to deck”, or write a new card below. |
| `duSo` | Gói đang dùng cho {n} bộ thẻ. | Your plan allows {n} decks. |
| `khach` | Đăng nhập để tạo bộ thẻ của riêng bạn. | Sign in to create your own decks. |
| `themVaoBo` | Thêm vào bộ | Add to deck |
| `daThem` | Đã thêm vào “{bo}”. | Added to “{bo}”. |
| `daBo` | Đã bỏ khỏi “{bo}”. | Removed from “{bo}”. |
| `boKhoiBo` | Bỏ “{tu}” khỏi bộ | Remove “{tu}” from this deck |
| `xoaTheHoi` | Thẻ tự viết này không nằm trong bộ nào khác nên sẽ bị xoá hẳn. | This card is in no other deck, so it will be deleted for good. |
| `doiTen` | Đổi tên | Rename |
| `xoaBo` | Xoá bộ | Delete deck |
| `xoaBoHoi` | Xoá bộ “{bo}”? Thẻ có sẵn và tiến độ học vẫn còn. Thẻ tự viết chỉ nằm trong bộ này sẽ bị xoá. | Delete “{bo}”? Existing cards and your progress stay. Cards you wrote that are only in this deck will be deleted. |
| `xoaLuon` | Xoá | Delete |
| `vietThe` | Viết thẻ mới | Write a new card |
| `suaThe` | Sửa thẻ | Edit card |
| `theTuViet` | Thẻ tự viết | Your own card |
| `matTruoc` | Từ hoặc câu tiếng Đức | German word or sentence |
| `maoTu` | Mạo từ | Article |
| `khongMaoTu` | Không có | None |
| `dang` | Số nhiều hoặc dạng khác (không bắt buộc) | Plural or other forms (optional) |
| `nghia` | Nghĩa | Meaning |
| `viDu` | Câu ví dụ (không bắt buộc) | Example sentence (optional) |
| `nghiaViDu` | Nghĩa của câu ví dụ | Meaning of the example |
| `ghiChu` | Ghi chú (không bắt buộc) | Note (optional) |
| `hocBo` | Học bộ này | Study this deck |
| `onBo` | Ôn bộ này | Review this deck |
| `veBo` | Về bộ thẻ | Back to the deck |
| `canMang` | Cần có mạng để sửa bộ thẻ. | You need a connection to change decks. |
| `soTay.boThe` | Bộ thẻ của tôi | My decks |
| `hoc.matMangBo` | Bộ này chưa tải về máy nên chưa học được khi không có mạng. Khi có mạng, mở bộ và bấm “{nut}”. | This deck is not downloaded yet, so it cannot be studied offline. When you are online, open the deck and choose “{nut}”. |

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ

- [x] 1.3, 1.4: `BoThe`, `TheRieng`. 1.5: `BoTheController`, route, 3 mã lỗi, `ROUTE_THAM_SO`.
- [x] 1.6: `phamVi`, `PhienHoc` (`tao`, `conLai`, `goiBo`).
- [x] 1.7: `own`, AI và báo lỗi, `VietCau`, xoá tài khoản, tải dữ liệu, hai trang quyền riêng tư.
- [x] Test Pest ở mục 3 (dòng 1 đến 7). `php -l`, đẩy, đọc CI.

### Đợt 2: app

- [x] `lib/boThe.ts`, chữ giao diện (1.9), `sw.js` dòng 23, `offline.ts`.
- [x] `BoThe.tsx`, `BoTheChiTiet.tsx`, `FormTheRieng.tsx`, route, link ở Sổ tay.
- [x] `ThemVaoBo.tsx` và phần thẻ `own` ở `TheTu.tsx`; `Hoc.tsx`, `hoc/chung.tsx`.
- [x] Test Vitest ở mục 3 (dòng 8 đến 12). Đủ ba lệnh kiểm, đẩy, đọc CI.

### Đợt 3: kiểm

- [x] Seeder: tài khoản 26 (`TAI_KHOAN_G5_TUAN_1 = [26]`, `SO_TAI_KHOAN_HOC = 26`; mỗi lần chạy xoá bộ, thẻ tự viết và dữ liệu học của 26). `g5-tuan1.spec.ts` (mục 3 dòng 13).
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên hai trang mới và trang thẻ, hai cỡ màn hình; `nightly`. Không cần `dien-tap` (không migration, không lệnh dữ liệu).
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ G5 tuần 1", bẫy slug `bo-<số>`), `lo-trinh-g5.md`, ghi chú mục 5.

## 3. Tự kiểm tuần 1 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Tạo, sửa, xoá bộ; tên rỗng, tên quá 80 ký tự → 422; danh sách đúng `count`, `due`, `new`, mới sửa trước; `?the=` có `has` đúng | `BoTheApiTest` (mới) |
| 2 | Tên test: `người A không đọc, không sửa, không xoá, không thêm bớt thẻ được ở bộ và thẻ tự viết của người B (404)`. Kiểm cả 7 route có tham số; sau đó dữ liệu của B còn nguyên | `BoTheApiTest` |
| 3 | Số bộ: gói cho 1 bộ (tắt `plans.open_access` trong test) thì bộ thứ hai → 422 `bo_du_so`, bộ đã có vẫn sửa và học được; `-1` thì tới `BO_TOI_DA`. Khách: `GET` rỗng, mọi route ghi 403 | `BoTheApiTest` |
| 4 | Thêm thẻ: thẻ nháp, thẻ riêng của người khác, mã không có bị bỏ qua (`skipped`); thêm trùng không nhân đôi; quá 500 → 422 `bo_day`, không thẻ nào được thêm; hơn 100 mã một lần → 422; bỏ thẻ không ở trong bộ → 404; `card_count` luôn khớp số dòng | `BoTheApiTest` |
| 5 | Thẻ tự viết: tạo đủ ba bảng, đúng `card_key`, `gender`, `search_text`; `front` không có chữ cái, thiếu `meaning`, quá dài, `article` lạ → 422; ký tự điều khiển bị bỏ; quá 1.000 → 422 `the_rieng_du_so`; sửa đổi `search_text`; chủ thẻ tra từ thấy, người khác không thấy; bỏ khỏi bộ cuối → thẻ bị xoá, còn ở bộ khác → giữ; xoá bộ → xoá thẻ chỉ nằm trong bộ đó, `card_progress` và `review_logs` còn nguyên | `TheRiengTest` (mới) |
| 6 | Phiên của bộ (`topic: 'bo-<id>'`): ôn và từ mới chỉ trong bộ, từ mới theo thứ tự thêm; chủ đề đang học không đổi; `study_sessions.topic_id` NULL; `topic.slug` đúng; `con-lai` đúng; thẻ tạm ngưng không vào; chế độ `quiz` có đáp án nhiễu cho thẻ tự viết; `sentence` chỉ lấy thẻ có câu ví dụ; bộ của người khác, `bo-0`, `bo-999999` → 404; gói `hoc/tai/bo-<id>` đủ thẻ, `collection` là `deck`; phiên chung có thẻ tự viết đến hạn nhưng không lấy từ mới từ bộ | `BoThePhienTest` (mới) |
| 7 | `own` có ở tóm tắt và trang thẻ tự viết, không có ở thẻ hệ thống; AI (3 route) và báo lỗi trên thẻ tự viết → 404; "Viết câu" không lấy thẻ tự viết; xoá tài khoản xoá thẻ tự viết và bản dịch, ví dụ của chúng, người khác còn nguyên; file tải dữ liệu có `own_cards` | `TheRiengTest`, `XoaTaiKhoanTest`, `XuatDuLieuTest` |
| 8 | `slugBo`, `idBo` (nhận `bo-12`; từ chối `bo-0`, `bo-012`, `bo-x`, slug chủ đề), `duongVe` cả ba trường hợp | `lib/boThe.test.ts` (mới) |
| 9 | Trang danh sách: trống, có bộ, tạo bộ (lỗi 422 hiện ở ô tên), đủ số thì ẩn form, khách, mất mạng thì nút tắt | `screens/BoThe.test.tsx` (mới) |
| 10 | Trang một bộ: nút học đúng đường `/hoc?chu-de=bo-<id>`; bộ trống không có ô học; bỏ thẻ; bỏ thẻ tự viết cuối cùng phải xác nhận; viết và sửa thẻ, lỗi 422 đúng ô; xoá bộ có xác nhận, gọi `xoaChuDeTai`, về danh sách; máy chủ lỗi 500 thì báo và giữ nguyên | `screens/BoTheChiTiet.test.tsx` (mới) |
| 11 | `ThemVaoBo`: tích thì gọi thêm, bỏ tích thì gọi bỏ, tạo bộ mới rồi thêm, lỗi `bo_day` hiện thông báo của máy chủ; không hiện với khách và thẻ `own`. Thẻ `own` ở `TheTu`: có nhãn và nút sửa, không có báo lỗi, không có tab AI | `components/ThemVaoBo.test.tsx` (mới), `TheTu.test.tsx` |
| 12 | Phiên của bộ: nút về tới `/bo-the/<id>`; mất mạng và chưa tải thì hiện `hoc.matMangBo`. `lapPhienTrenMay`: phiên chung không lấy từ mới từ gói `deck`, phiên của bộ lấy đúng; `tuTai` không lỗi với thẻ `topic: null` | `Hoc.test.tsx`, `lib/offline.test.ts` |
| 13 | Trình duyệt (tài khoản 26, hai cỡ màn hình): tạo bộ; mở "das Brot", thêm vào bộ; viết một thẻ; học bộ, chấm hai thẻ, nút về tới trang bộ; tải bộ rồi ngắt mạng, lập được phiên của bộ; hai trang mới đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console; các spec đang có đạt | `tests/e2e/g5-tuan1.spec.ts` (mới) |

## 4. Xong tuần 1 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g5-tuan1`.
4. Báo người dùng tối đa 8 dòng: mười ba mục tự kiểm kèm số test; việc lệch ở mục 5; hỏi đưa lên `main` (không có migration); việc kế tiếp theo `docs/lo-trinh-g5.md`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Thẻ tự viết lưu `front` kèm mạo từ ("die Brezel", `TheRieng::ghepMaoTu`) như thẻ hệ thống; sửa mạo từ thì ghép lại.
- Thêm khoá `boThe.daHocHet` (ô học của bộ khi đã học hết) ngoài danh sách ở 1.9.
- Hàm trợ giúp test `taoBo`, `datGoiMo` để ở `tests/Pest.php` (nhiều file dùng chung).
- `BoThe.tsx` chờ tài khoản tải xong (`trangThai`) rồi mới gọi API: khách không gọi `bo-cua-toi`.
- Phiên chung lúc mất mạng (`lapPhienTrenMay`) vẫn ôn thẻ đến hạn của gói bộ, chỉ bỏ từ mới của bộ, đúng như máy chủ. `g.topic?.collection`: gói cũ trên máy không có `topic`.
- `idBo` từ chối số quá `Number.MAX_SAFE_INTEGER` (mẫu slug cho tới 18 chữ số, JS không giữ đúng).
- Sửa lỗi có sẵn: `throttle:N,M` không tiền tố dùng chung bộ đếm theo người dùng, nên ghi bộ thẻ ăn mất 3 lần tải dữ liệu/giờ. Mọi route throttle ở `api.php` có tiền tố riêng; test ở `XuatDuLieuTest`.
- `XoaTaiKhoan::xoaBoVaTheRieng` tách ra để seeder đặt lại tài khoản 26 dùng chung.
- e2e `ai.spec.ts`, `noi-dung.spec.ts`: cuộn lên đầu trước axe (trang thẻ dài thêm nút Thêm vào bộ, axe báo `target-size` giả dưới thanh trên).
- Trường hợp thẻ `own` ở trang thẻ (mục 11) nằm trong `ThemVaoBo.test.tsx` (cùng dựng trang thẻ có tài khoản), không ở `TheTu.test.tsx`.
- Kết quả: php, web đạt trên 28e7f4e (`[anh]`); nightly đạt cả 5 database; Impeccable 0 lỗi chính (81 lưu ý) trên 2 trang bộ thẻ, trang thẻ (`ai-ket-qua`, `phat-am-the`, `tuan5-the-da-lat`), Sổ tay, hai cỡ màn hình.
