# G3 tuần 9: học offline đầy đủ, sổ lỗi (danh sách việc)

Viết 04/12/2026. Nhánh `work/g3-tuan9` (đã có, tách từ `main` ở `759bd1e`). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 9: quyết định đã chốt, file và dòng cần sửa đã dò sẵn (mục 0, 1.1), luật từng phần, chữ giao diện hai tiếng (mục 1.11). Không dò lại, không tra web.

**Xong tuần này thì có gì:**

- **Chủ đề đang học tự có trên máy:** mỗi lần lập phiên học lúc có mạng, app tự tải các chủ đề của phiên đó (tắt được ở Cài đặt). Mất mạng thì ôn tiếp được mà không cần bấm "Tải" trước.
- **Tải cả mục chủ đề** một lần ở trang Chủ đề.
- **Ngữ pháp và bài tập khi mất mạng:** nút "Tải chương về máy" ở trang Ngữ pháp. Mất mạng vẫn đọc bài và làm các bộ bài của chương; kết quả gửi sau.
- **Việc ghi nhỏ không cần mạng:** đánh sao, ghi chú, tạm ngưng thẻ, đánh dấu đã đọc. App giữ lại rồi tự gửi khi có mạng.
- **Cài đặt → Học khi mất mạng:** đã tải gì, dùng bao nhiêu chỗ, còn gì chờ gửi; làm mới, xoá.
- **Sổ lỗi** (thay Sentry, mục 0): lỗi máy chủ và lỗi app ghi vào một bảng, xem ở `/admin` → Hệ thống → Sổ lỗi; mỗi sáng có thư nếu có lỗi mới. App có màn "Có lỗi xảy ra" thay cho trang trắng.

**Không làm tuần này:** đo tải, khôi phục bản sao lưu ra máy mới, Lighthouse, quét ZAP, rà soát, tự kiểm G3, báo cáo G3 (thuộc việc "cổng beta", soạn sau khi tuần 9 lên web); Sentry hay dịch vụ ngoài nào; tra từ, AI, Thành tích, Liên hệ khi mất mạng (vẫn cần mạng); bài tập nhanh, ôn câu sai, Điền câu, Viết câu, Chia động từ khi mất mạng; tải cả cấp độ hay cả kho từ; đồng bộ nền (Background Sync); giới hạn số tài khoản beta; gói PHP hay npm mới; sửa `Fsrs.php`, `fsrs.ts`, `tests/chung/*.json`, `app/Support/Push/*`, `app/Support/TaiKhoan/*`; đọc, ghi hay cầm khoá; chạy `chuyen-fsrs.yml`, `dich-may.yml`, `dien-goi.yml`; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- `main` ở `759bd1e` (tuần 8, deploy 04/12). Web thật vẫn ở chế độ xem thử. Tài khoản thử dùng tới số 24 (`NguoiHocThuSeeder::SO_TAI_KHOAN_HOC`).
- **Sổ lỗi thay Sentry.** Lý do: không cài được gói PHP từ môi trường này, không gửi dữ liệu người học cho thêm một bên, không cần tài khoản ngoài. Người dùng đã được báo.
- **Tuần này có một migration:** bảng mới `error_events` (1.8). Chỉ thêm bảng, không đụng dữ liệu người học. `tests/Feature/DungLuongTest.php` dòng 13 đếm bảng: sửa số nếu test đó so số cứng.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Service worker: khung app, file build, API chỉ đọc (`API_LUU` dòng 20, lưu vào `KHO_API`, tối đa 200 bản), audio từ `KHO_AUDIO`; lấy API ở `apiMangTruoc` dòng 219 đến 233 | `resources/sw/sw.js` (máy chủ phát ở `/sw.js`) |
| Tải một chủ đề: `taiChuDe(slug, baoTienDo)` dòng 116, `cacGoi`, `goiCua`, `xoaChuDeTai`, `tomTatGoi`; lập phiên trên máy `phienKhiMatMang`; đăng xuất `donMay` dòng 345 | `resources/js/app/lib/offline.ts` |
| Nút tải một chủ đề | `components/TaiVeMay.tsx` (dùng ở `screens/ChuDe.tsx` dòng 163) |
| Hàng chờ lượt chấm (IndexedDB), `useHangCho`, `guiDi` | `lib/hangCho.ts`, `components/ChoGui.tsx` |
| Hàng chờ kết quả bài tập (localStorage `CHO_KET_QUA`): `guiKetQua`, `guiLaiKetQua`, `soKetQuaCho`. **Chưa được xoá khi đăng xuất** (sửa ở 1.7) | `lib/baiTap.ts` dòng 224 đến 279 |
| Có mạng không: `useCoMang`, `baoMayChu` | `lib/mang.ts` |
| Lập phiên học: `POST hoc/phien` ở `screens/Hoc.tsx` dòng 72 đến 80; mỗi thẻ có `topic: {slug, name}` | `lib/hoc.ts` (`TheHoc`, `PhienHoc`) |
| Phiên bài tập: `useApi('/bai-tap/phien?…')` ở `screens/luyenTap/LamBai.tsx` dòng 93; máy chủ ép `n` tối đa 60 (`BaiTap::N_TOI_DA`) | `app/Support/LuyenTap/BaiTap.php` dòng 184 |
| Bài ngữ pháp có `sets: [{slug, title, count}]`; danh sách `/ngu-phap` có `chapters`, `lessons[].chapter` | `lib/baiTap.ts` dòng 15 đến 60, `screens/luyenTap/NguPhap.tsx` dòng 107 |
| Cây chủ đề: `groups[].parents[].topics[]` (`CayChuDe`) | `lib/noiDung.ts` dòng 37 đến 46, `screens/ChuDeIndex.tsx` |
| Chỗ ghi nhỏ đang cần mạng | `TheTu.tsx` dòng 86 (sao), 506 (ghi chú), 601 (tạm ngưng); `Hoc.tsx` dòng 162 (tạm ngưng); `SoTay.tsx` dòng 57 (sao); `lib/nguPhap.ts` dòng 130 (`danhDauDaDoc`) |
| Ngoại lệ máy chủ: chỉ có `render` | `bootstrap/app.php`, khối `withExceptions` |
| App chưa có ranh giới lỗi (error boundary) nào | |
| Trang quản trị chỉ xem, quyền `settings.manage`: mẫu `JobLoiResource` (nhóm Hệ thống, thứ tự 50) | `app/Filament/Resources/JobLois/` |
| Mã bản build: `ServiceWorkerController::phienBan()` | |
| Lịch: `routes/console.php` | |
| Test service worker bằng Vitest môi trường node: mẫu `tests/js/swPush.test.ts`; mất mạng trên trình duyệt thật: `context.setOffline` ở `tests/e2e/pwa.spec.ts` dòng 41 | |

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `resources/sw/sw.js` | sửa (1.2) |
| `resources/js/app/lib/offline.ts` (`KHO_TAI`, `tuTai`, `taiNhieu`, `donMay`), `lib/taiVe.ts` (mới: chương ngữ pháp, bộ bài), `lib/ghiSau.ts` (mới), `lib/baoLoiMay.ts` (mới) | sửa, mới (1.3 đến 1.6, 1.9) |
| `components/TaiVeMay.tsx` (nhận nhiều chủ đề), `components/TaiChuong.tsx` (mới), `components/RanhGioiLoi.tsx` (mới), `components/Shell.tsx`, `main.tsx` | sửa, mới |
| `screens/Hoc.tsx`, `ChuDeIndex.tsx`, `TheTu.tsx`, `SoTay.tsx`, `CaiDat.tsx`, `luyenTap/NguPhap.tsx`, `luyenTap/LamBai.tsx`, `lib/nguPhap.ts`, `state/store.tsx` (công tắc tự tải), `i18n/vi.ts`, `en.ts` | sửa |
| `app/Support/LuyenTap/BaiTap.php` (`taiBo`), `app/Http/Controllers/Api/V1/BaiTapController.php` (`tai`), `routes/api.php` | sửa (1.5) |
| `database/migrations/2027_01_12_000001_so_loi.php`, `database/sql/schema.sql`, `app/Models/ErrorEvent.php`, `config/loi.php`, `phpunit.xml` (`SO_LOI=false`) | mới, sửa (1.8) |
| `app/Support/Loi/SoLoi.php`, `bootstrap/app.php`, `app/Http/Controllers/Api/V1/LoiMayController.php`, `routes/api.php` | mới, sửa (1.8, 1.9) |
| `app/Filament/Resources/Lois/LoiResource.php`, `Pages/ListLois.php`, `Pages/ViewLoi.php`; `app/Console/Commands/SoLoi.php` (`app:so-loi`); `app/Notifications/LoiMoi.php`; `routes/console.php`; `lang/vi/thu.php`, `lang/en/thu.php` | mới, sửa (1.10) |
| `resources/views/phap-ly/{vi,en}/quyen-rieng-tu.blade.php` (thêm một dòng ở "Chúng tôi lưu gì"; **không** đổi `phap_ly.phien_ban`) | sửa |
| `database/seeders/NguoiHocThuSeeder.php` (tài khoản 25), `tests/e2e/tuan9.spec.ts`, test ở mục 3 | sửa, mới |
| `docs/huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 9"), `docs/lo-trinh-g3.md`, `docs/viec-cua-nguoi-dung.md` | sửa |

### 1.2 Service worker

- Thêm `const KHO_TAI = 'lernbuch-tai-v1'` (kho người học chủ động tải, không giới hạn số bản). Khớp hằng cùng tên ở `offline.ts`.
- `apiMangTruoc`: mạng hỏng thì tìm ở `KHO_API`, không có thì tìm ở `KHO_TAI` (cùng cách `match(yc, {ignoreVary: true})`, cùng đầu `X-Lernbuch-Ban-Luu: 1`). Máy chủ trả 401 thì xoá cả `KHO_API` và `KHO_TAI`.
- Không thêm đường nào vào `API_LUU`: `ngu-phap`, `ngu-phap/{slug}`, `bai-tap` đã có. `bai-tap/tai/{slug}` không đi qua service worker khi mất mạng: app tự đọc từ `KHO_TAI` (1.5).
- Lúc `activate`: giữ nguyên `KHO_TAI` (không xoá theo phiên bản build).

### 1.3 Chủ đề: tự tải, tải cả mục, làm mới

- **`tuTai(cards)`** trong `offline.ts`, gọi ở `Hoc.tsx` ngay sau `giuPhien` (dòng 74), không chờ:
  - Lấy các `topic.slug` khác nhau của thẻ trong phiên, theo thứ tự xuất hiện. Bỏ chủ đề đã tải chưa quá 7 ngày (`saved_at`). Tải tối đa **3 chủ đề mỗi phiên**, lần lượt bằng `taiChuDe`.
  - Không chạy khi: công tắc tắt; `toi.guest`; `navigator.connection?.saveData === true`; `navigator.storage.estimate()` cho thấy đã dùng quá 80% chỗ được cấp; đang có một lượt `tuTai` chạy.
  - Lỗi thì im lặng (lần lập phiên sau thử lại). Không báo gì trên màn học.
- **Công tắc** `tuTaiChuDe` (mặc định bật) trong `store.tsx`, lưu theo máy như các cài đặt trên máy khác ở đó.
- **Tải cả mục** (`ChuDeIndex.tsx`): mỗi mục cha (`parents[]`) có một nút. `TaiVeMay` nhận thêm `slugs: string[]` (giữ `slug` cho trang một chủ đề): tải lần lượt, hiện "Đang tải chủ đề {xong}/{tong}…", có nút Dừng (dừng sau chủ đề đang tải, giữ cái đã xong). Xong hiện số chủ đề đã có trên máy; lỗi giữa chừng thì giữ cái đã xong, báo `taiVe.loi`, bấm lại thì chỉ tải cái còn thiếu. Mục hơn 40 chủ đề: vẫn cho tải, không hỏi lại.
- **Làm mới:** `taiNhieu(slugs, baoTienDo, coDung)` là hàm dùng chung cho "tải cả mục" và nút "Làm mới tất cả" ở Cài đặt (1.7).

### 1.4 Việc ghi nhỏ khi mất mạng (`lib/ghiSau.ts`)

- `suaHoacCho<T>(duong, than): Promise<{data: T} | 'cho'>`: gọi `api.sua`. Hỏng vì mạng (`LoiApi.trangThai === 0`) thì cất vào hàng chờ rồi trả `'cho'`; lỗi khác ném ra như cũ.
- Hàng chờ ở localStorage `lernbuch.ghi-sau`: mảng `{duong, than, luc}`, tối đa 200 việc (đầy thì bỏ việc cũ nhất). Cùng `duong` thì gộp `than` (cái sau đè cái trước theo từng khoá), giữ một dòng.
- `guiGhiSau()`: gửi theo thứ tự cất. Hỏng vì mạng hoặc 401: dừng, giữ nguyên. 4xx khác (403, 404, 409, 422): bỏ việc đó, gửi tiếp. 5xx: dừng. Gửi xong ít nhất một việc thì `quenDaTai()`. Không gửi hai lượt cùng lúc.
- `batDauGhiSau()` gọi ở `main.tsx` cạnh `batDauHangCho()`: gửi lúc mở app và mỗi lần có sự kiện `online`. `soGhiCho()`, `useGhiSau()` (số việc đang chờ), `boGhiSau()` (đăng xuất).
- Sáu chỗ đổi sang `suaHoacCho`: năm chỗ ở bảng mục 0 và `danhDauDaDoc`. Khi trả `'cho'`: giữ trạng thái vừa bấm (không quay lại), không hiện lỗi; chỗ nào đang có dòng trạng thái lưu (ghi chú ở `TheTu`) thì hiện `ghiSau.seLuu`. `Hoc.tsx` vẫn gọi `tamNgungTrenMay` như đang làm. Bỏ câu `canMangTamNgung` ở chỗ không còn dùng.
- Không sửa bản lưu của service worker: mở lại thẻ lúc còn mất mạng có thể thấy trạng thái cũ. Chấp nhận.
- Không áp cho: cài đặt (`toi/cai-dat`), tra từ, `da-hieu` của câu sai, bỏ tạm ngưng ở Sổ tay.

### 1.5 Ngữ pháp và bài tập theo chương

- **API mới** `GET /api/v1/bai-tap/tai/{slug}` (`throttle:60,1`, slug theo `BaiTapController::MAU_SLUG`): `BaiTap::taiBo($user, $slug)` trả mọi câu của một bộ đang hiện, đúng thứ tự `exercises.sort, id`, cùng dạng từng câu như `phien` (dùng lại phần dựng câu, không chép), tối đa 500 câu. Bộ không có hoặc chưa xuất bản: 404. Khách xem thử dùng được.
- **`lib/taiVe.ts`:**
  - `taiChuong(code, baoTienDo)`: (1) tải `/ngu-phap`, lấy các bài có `chapter === code`; (2) tải từng `/ngu-phap/{slug}`, gom `sets[].slug`; (3) tải từng `/bai-tap/tai/{slug}`; (4) tải `/bai-tap`. Mỗi câu trả lời 200 được `put` vào `KHO_TAI` theo đúng URL `/api/v1/…`. Tải 3 yêu cầu một lúc, đầu yêu cầu như `lib/api.ts`. Một yêu cầu hỏng thì cả lượt báo lỗi (cái đã `put` giữ lại, bấm lại tải tiếp). Xong thì ghi mục lục.
  - Mục lục ở localStorage `lernbuch.tai.chuong`: `{[code]: {name, lessons: string[], sets: string[], saved_at, lang}}`. `cacChuongTai()`, `xoaChuongTai(code)` (xoá các URL của chương khỏi `KHO_TAI`, trừ `/ngu-phap` và `/bai-tap` khi còn chương khác), `xoaHetChuong()`.
  - `phienBoDaTai(bo: string[], n, thuTu): Promise<CauBaiTap[] | null>`: đọc từng `/api/v1/bai-tap/tai/{slug}` từ `KHO_TAI`; thiếu một bộ thì `null`. `thuTu`: nối theo thứ tự `bo`, lấy hết. Không `thuTu`: xáo rồi lấy `n` câu (không ưu tiên câu sai như máy chủ; ghi chú trong code).
  - Chương tải bằng tiếng nào thì đọc bằng tiếng đó. Khi `lang` của mục lục khác tiếng đang dùng và đang có mạng, `TaiChuong` hiện nút `taiChuong.taiLai` nổi hơn; không tự tải lại.
- **`components/TaiChuong.tsx`** ở `NguPhap.tsx`, một nút cho mỗi chương có ít nhất một bài: trạng thái chưa tải, đang tải (`{xong}/{tong}`), đã tải (ngày, nút tải lại, nút xoá), lỗi. Kiểu chữ và nút theo `TaiVeMay`.
- **`LamBai.tsx`:** khi `useApi` lỗi vì mạng và lượt là `set` (không `on`, có `bo`): gọi `phienBoDaTai`. Có thì làm bài như thường, kèm một dòng `taiChuong.dangLamBanTai`; kết quả đi qua `guiKetQua` như cũ (đã tự chờ khi mất mạng). Không có thì hiện lỗi như đang làm, thêm câu `taiChuong.chuaTai`.
- Bài ngữ pháp khi mất mạng do service worker trả từ `KHO_TAI` (1.2), không sửa `BaiNguPhap`.

### 1.6 Màn hình cần mạng

Không thêm gì. Các màn Tra từ, Hỏi AI, Thành tích, Liên hệ giữ lời báo đang có.

### 1.7 Cài đặt → Học khi mất mạng, và đăng xuất

Một `section` mới trong `CaiDat.tsx`, đặt trước phần "Dữ liệu của bạn"; không hiện cho khách xem thử:

- Công tắc `ngoaiTuyen.tuTai` kèm một dòng mô tả.
- Dòng tóm tắt: `ngoaiTuyen.daTai` (số chủ đề, số thẻ, số chương). Danh sách tên trong một `<details>`, mỗi dòng có nút xoá (chủ đề: `xoaChuDeTai`; chương: `xoaChuongTai`).
- `ngoaiTuyen.dungLuong` từ `navigator.storage.estimate()` (làm tròn MB); trình duyệt không có thì ẩn dòng.
- Nút `ngoaiTuyen.lamMoi` (tải lại mọi chủ đề và chương đã tải, hiện tiến độ, cần mạng) và `ngoaiTuyen.xoaHet` (xác nhận tại chỗ bằng hai nút, không dùng hộp thoại trình duyệt).
- Dòng chờ gửi `ngoaiTuyen.choGui` (lượt chấm từ `useHangCho`, kết quả bài tập từ `soKetQuaCho`, thay đổi từ `useGhiSau`), chỉ hiện khi tổng lớn hơn 0, kèm nút `ngoaiTuyen.guiNgay` (gọi `guiDi`, `guiLaiKetQua`, `guiGhiSau`).
- **`donMay`:** trước khi xoá, thử gửi thêm `guiLaiKetQua()` và `guiGhiSau()` (cùng hạn chờ 3 giây). Rồi xoá thêm: `KHO_TAI`, mục lục chương, hàng `ghi-sau`, `CHO_KET_QUA`.

### 1.8 Sổ lỗi: bảng và máy chủ

Bảng mới (migration và `schema.sql`, đặt sau `audit_logs`):

```sql
CREATE TABLE error_events (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  fingerprint   CHAR(40) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT 'sha1 nhận dạng một loại lỗi',
  source        VARCHAR(10) CHARACTER SET ascii COLLATE ascii_bin NOT NULL COMMENT 'server | command | client',
  class         VARCHAR(191) NULL COMMENT 'lớp ngoại lệ (máy chủ) hoặc error | promise | react (app)',
  message       VARCHAR(500) NOT NULL,
  location      VARCHAR(255) NULL COMMENT 'file:dòng (máy chủ) hoặc đường dẫn trong app',
  stack         TEXT NULL COMMENT 'lần gần nhất, tối đa 8000 ký tự',
  context       JSON NULL COMMENT 'method, path, route, user_id, ua: không có IP, không có nội dung nhập',
  build         VARCHAR(40) CHARACTER SET ascii COLLATE ascii_bin NULL COMMENT 'mã bản build lúc ghi lần gần nhất',
  count         INT UNSIGNED NOT NULL DEFAULT 1,
  first_seen_at INT UNSIGNED NOT NULL,
  last_seen_at  INT UNSIGNED NOT NULL,
  notified_at   INT UNSIGNED NULL COMMENT 'đã có trong thư tóm tắt',
  resolved_at   INT UNSIGNED NULL,
  resolved_by   BIGINT UNSIGNED NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_error_fingerprint (fingerprint),
  KEY ix_error_open (resolved_at, last_seen_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Sổ lỗi: mỗi loại lỗi một dòng, đếm số lần';
```

- `config/loi.php`: `'ghi' => (bool) env('SO_LOI', true)`, `'moi_phut' => 60`, `'giu_ngay' => 90`. `phpunit.xml`: `SO_LOI=false`; test của tuần này tự bật.
- `App\Support\Loi\SoLoi` (mọi hàm **không bao giờ ném lỗi**: bọc `try/catch (Throwable)`, có cờ chống gọi lồng):
  - `ghiNgoaiLe(Throwable $e)`: `source` = `server` khi đang phục vụ một request HTTP, còn lại `command`. `class` = lớp ngoại lệ. `location` = file tương đối so với `base_path()` + `:dòng`. `fingerprint` = `sha1(source|class|location)`.
  - `message`: cắt 500 ký tự; mọi địa chỉ email thay bằng `[email]`.
  - `stack`: dựng từ `getTrace()`, mỗi khung một dòng `file:dòng lớp::hàm`, **không có đối số**, đường dẫn tương đối, cắt 8000 ký tự.
  - `context`: `method`, `path` (không có chuỗi truy vấn), tên route, `user_id` (hoặc null). Không IP, không dữ liệu gửi lên, không đầu yêu cầu.
  - Ghi: `UPDATE … SET count = count + 1, last_seen_at, message, stack, context, build` theo `fingerprint`; nếu dòng đang `resolved_at` khác NULL thì đặt `resolved_at`, `resolved_by`, `notified_at` về NULL (lỗi quay lại). Không có dòng thì `INSERT`; đụng khoá duy nhất (hai request cùng lúc) thì `UPDATE` lại.
  - Trần: quá `moi_phut` lần ghi trong một phút (đếm bằng `Cache`) thì bỏ qua lần đó.
  - Tắt (`loi.ghi` false) hoặc bảng chưa có: không làm gì.
- `bootstrap/app.php`: trong `withExceptions` thêm `$exceptions->report(function (Throwable $e): void { SoLoi::ghiNgoaiLe($e); });` (không trả `false`, log file vẫn ghi như cũ). Các ngoại lệ Laravel vốn không báo (404, validation, chưa đăng nhập, 419, 429) không vào sổ.

### 1.9 Sổ lỗi: app

- **API** `POST /api/v1/loi-may` (`throttle:10,1`, khách xem thử gửi được), `LoiMayController@gui`, trả 204. Nhận: `kind` (`error`, `promise`, `react`), `message` (bắt buộc, tối đa 1000), `stack` (tuỳ chọn, tối đa 16000), `path` (tuỳ chọn, tối đa 255, phải khớp `^/app(/[^\s?#]*)?$`). Sai dạng: 422.
- `SoLoi::ghiMayKhach(User $user, array $d, ?string $ua)`: `source = client`, `class = kind`, `location = path`, `message` cắt 500 và che email, `stack` cắt 8000. `fingerprint` = `sha1('client|kind|message|path')` sau khi thay mọi dãy chữ số bằng `#` và mọi mã 26 ký tự kiểu ULID bằng `#` trong `message` và `path`. `context`: `path`, `ua` (cắt 120), `user_id`. `build` = `ServiceWorkerController::phienBan()` (máy chủ tự điền ở cả 1.8 và 1.9). Ghi và trần như 1.8.
- **`lib/baoLoiMay.ts`:**
  - `batDauBaoLoiMay()` ở `main.tsx`: nghe `error` và `unhandledrejection` của `window`.
  - `baoLoiMay(loi, kind, them?)`: bỏ qua khi là `LoiApi`, `AbortError`; khi thông điệp khớp `ResizeObserver loop`, `Script error`, `Failed to fetch`, `Load failed`, `NetworkError`, `dynamically imported module`, `Loading chunk`; khi `stack` có `-extension://`; khi `navigator.onLine === false`.
  - Mỗi lần tải trang gửi tối đa 5 lỗi, mỗi thông điệp một lần. Gửi bằng `api.gui('/loi-may', …)`, lỗi khi gửi thì bỏ qua.
  - `path` = `location.pathname`. Không gửi chuỗi truy vấn, không gửi nội dung ô nhập.
- **`components/RanhGioiLoi.tsx`** (class component): bọc `<Outlet />` trong `Shell` (đặt `key` theo `pathname` để chuyển trang là hết lỗi) và bọc ngoài cùng ở `main.tsx`. Khi bắt được lỗi: gọi `baoLoiMay(error, 'react', componentStack)`, hiện `loiMay.tieuDe`, `loiMay.moTa`, nút `loiMay.taiLai` (`location.reload()`), link `loiMay.veHomNay`. Lỗi `dynamically imported module` (bản build cũ sau deploy): tự tải lại trang một lần (đánh dấu trong `sessionStorage` để không lặp).
- Hai trang quyền riêng tư, mục "Chúng tôi lưu gì", thêm: "Lỗi kỹ thuật của app (thông điệp lỗi, trang đang mở, loại trình duyệt), giữ 90 ngày." / "Technical errors in the app (error message, page open, browser type), kept 90 days."

### 1.10 Sổ lỗi: quản trị, thư

- `LoiResource` (model `ErrorEvent`, `$timestamps = false`): nhóm Hệ thống, nhãn "Sổ lỗi", thứ tự 51, quyền `settings.manage`, không tạo, không sửa, không xoá.
  - Bảng: nguồn (nhãn: Máy chủ, Lệnh, App), thông điệp (cắt 80), vị trí, số lần, lần cuối, bản build. Xếp `last_seen_at` giảm dần. Lọc: trạng thái (mặc định "Chưa xử lý"), nguồn.
  - Trang xem: mọi trường, `stack` trong `<pre>`, `context` dạng danh sách.
  - Hành động "Đã xử lý" (đặt `resolved_at`, `resolved_by`; nhật ký `loi.xu_ly`) và "Mở lại"; hành động hàng loạt "Đã xử lý".
  - Số trên menu: số lỗi chưa xử lý (0 thì không hiện).
- Lệnh `app:so-loi {--thu}`, lịch `dailyAt('07:13')->name('so-loi')`:
  1. Xoá dòng có `last_seen_at` cũ hơn `giu_ngay` ngày.
  2. Lấy lỗi chưa xử lý có `notified_at` NULL. Có thì gửi `LoiMoi` (thư, gửi ngay) cho mọi nhân viên đang hoạt động có quyền `settings.manage`: tiêu đề `thu.loi_moi.tieu_de` (số lỗi), thân liệt kê tối đa 10 lỗi nhiều lần nhất (số lần, nguồn, thông điệp cắt 120, vị trí), nút tới `/admin/lois` (theo slug thật của resource). Đặt `notified_at` cho mọi lỗi vừa lấy. Không có lỗi mới thì không gửi.
  3. `--thu`: in số sẽ xoá và số sẽ báo, không đổi gì, không gửi.

### 1.11 Chữ giao diện

App (`vi.ts`, `en.ts`):

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `taiVe.nutMuc` | Tải cả mục về máy | Download this whole section |
| `taiVe.dangTaiMuc` | Đang tải chủ đề {xong}/{tong}… | Downloading topic {xong}/{tong}… |
| `taiVe.dung` | Dừng | Stop |
| `taiVe.daTaiMuc` | Đã có {xong}/{tong} chủ đề trên máy. | {xong} of {tong} topics are on this device. |
| `taiChuong.nut` | Tải chương về máy | Download this chapter |
| `taiChuong.moTa` | Bài học và bài tập của chương, dùng được khi mất mạng. | Lessons and exercises of this chapter, usable offline. |
| `taiChuong.dangTai` | Đang tải {xong}/{tong}… | Downloading {xong}/{tong}… |
| `taiChuong.daTai` | Đã tải về máy lúc {luc}. | Downloaded on {luc}. |
| `taiChuong.taiLai` | Tải lại bản mới | Download again |
| `taiChuong.xoa` | Xoá khỏi máy | Remove from device |
| `taiChuong.loi` | Không tải được. Kiểm tra mạng rồi thử lại. | Download failed. Check your connection and try again. |
| `taiChuong.dangLamBanTai` | Không có mạng: đang làm bản đã tải. Kết quả sẽ tự gửi khi có mạng. | You are offline: using the downloaded copy. Results are sent when you are back online. |
| `taiChuong.chuaTai` | Bộ bài này chưa tải về máy. Khi có mạng, mở trang Ngữ pháp và bấm "Tải chương về máy". | This set is not on this device. When you are online, open Grammar and choose "Download this chapter". |
| `ghiSau.seLuu` | Sẽ lưu khi có mạng. | Will be saved when you are back online. |
| `ngoaiTuyen.tieuDe` | Học khi mất mạng | Offline study |
| `ngoaiTuyen.tuTai` | Tự tải chủ đề đang học | Download topics I am studying automatically |
| `ngoaiTuyen.tuTaiMoTa` | Mỗi lần học lúc có mạng, app tải sẵn chủ đề của phiên đó (thẻ và audio). | Each time you study online, the app saves that session's topics (cards and audio). |
| `ngoaiTuyen.daTai` | Trên máy này: {chuDe} chủ đề ({the} thẻ), {chuong} chương ngữ pháp. | On this device: {chuDe} topics ({the} cards), {chuong} grammar chapters. |
| `ngoaiTuyen.chuaCo` | Chưa tải gì về máy này. | Nothing downloaded on this device yet. |
| `ngoaiTuyen.xemDanhSach` | Xem danh sách | Show list |
| `ngoaiTuyen.dungLuong` | Đang dùng khoảng {mb} MB. | Using about {mb} MB. |
| `ngoaiTuyen.lamMoi` | Làm mới tất cả | Refresh all |
| `ngoaiTuyen.dangLamMoi` | Đang làm mới {xong}/{tong}… | Refreshing {xong}/{tong}… |
| `ngoaiTuyen.xoaHet` | Xoá tất cả đã tải | Remove all downloads |
| `ngoaiTuyen.xoaHetHoi` | Xoá mọi chủ đề và chương đã tải khỏi máy này? Tiến độ học không mất. | Remove all downloaded topics and chapters from this device? Your progress is kept. |
| `ngoaiTuyen.xoaHetCo` | Xoá | Remove |
| `ngoaiTuyen.daXoaHet` | Đã xoá. | Removed. |
| `ngoaiTuyen.choGui` | Đang chờ gửi: {luot} lượt chấm, {baiTap} kết quả bài tập, {thayDoi} thay đổi. | Waiting to send: {luot} reviews, {baiTap} exercise results, {thayDoi} changes. |
| `ngoaiTuyen.guiNgay` | Gửi ngay | Send now |
| `loiMay.tieuDe` | Có lỗi xảy ra | Something went wrong |
| `loiMay.moTa` | Màn hình này gặp lỗi. Chúng tôi đã ghi nhận. Tải lại trang để tiếp tục; tiến độ của bạn không mất. | This screen ran into an error and we have recorded it. Reload to continue; your progress is safe. |
| `loiMay.taiLai` | Tải lại trang | Reload |
| `loiMay.veHomNay` | Về Hôm nay | Go to Today |

Dùng lại `caiDat.huy` cho nút huỷ. Thư (`lang/{vi,en}/thu.php`, khoá `loi_moi`): tiêu đề "Lernbuch: :n lỗi mới" / "Lernbuch: :n new errors"; mở đầu "Từ lần báo trước có :n loại lỗi mới hoặc quay lại." / ":n new or returning error types since the last report."; nút "Mở Sổ lỗi" / "Open the error log". Nhãn quản trị chỉ tiếng Việt.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: sổ lỗi (máy chủ)

- [x] 1.8: migration, `schema.sql`, model, `config/loi.php`, `SoLoi::ghiNgoaiLe`, nối vào `bootstrap/app.php`.
- [x] 1.9 phần máy chủ: `POST loi-may`, `SoLoi::ghiMayKhach`.
- [x] 1.10: `LoiResource`, lệnh `app:so-loi`, thư, lịch.

### Đợt 2: offline (máy chủ và thư viện)

- [x] 1.5 phần máy chủ: `GET bai-tap/tai/{slug}`.
- [x] 1.2: service worker. 1.4: `ghiSau.ts`. 1.5: `taiVe.ts`. 1.3: `tuTai`, `taiNhieu`.

### Đợt 3: màn hình

- [x] `Hoc.tsx` (tự tải), `ChuDeIndex.tsx` và `TaiVeMay` (tải cả mục), `NguPhap.tsx` và `TaiChuong`, `LamBai.tsx`.
- [x] Sáu chỗ ghi sau (1.4).
- [x] Cài đặt → Học khi mất mạng, `donMay` (1.7).
- [x] `baoLoiMay.ts`, `RanhGioiLoi`, hai trang quyền riêng tư (1.9).

### Đợt 4: kiểm

- [x] Seeder: tài khoản 25 (`TAI_KHOAN_TUAN_9`, có đồng ý điều khoản, đã học vài thẻ ở một chủ đề). `tuan9.spec.ts` (mục 3 dòng 15).
- [x] Chạy hết test, Impeccable, CI, `nightly`; chạy `dien-tap` một lần với `app:so-loi --thu` (có migration); `huong-dan-lam-viec.md` bảng "Có thêm từ tuần 9"; ghi chú mục 5.

## 3. Tự kiểm tuần 9 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Migration chạy và lùi được; khớp `schema.sql`; đạt quy ước (không khoá ngoại, thời gian số nguyên) | bước CI đang có |
| 2 | Lỗi máy chủ: route ném lỗi → một dòng đúng `source`, `class`, `location`, `context` (path không có chuỗi truy vấn, có `user_id`); lần hai → `count` 2, vẫn một dòng; đã xử lý rồi lỗi lại → mở lại, `notified_at` NULL; 404, validation, chưa đăng nhập, 429 → không ghi; email trong thông điệp bị che; `stack` không có đối số (ném lỗi từ hàm nhận chuỗi bí mật, chuỗi đó không có trong dòng); lệnh artisan ném lỗi → `command`; công tắc tắt → không ghi; bảng bị xoá → request vẫn trả 500 dạng JSON như cũ; quá trần mỗi phút → không ghi thêm | `SoLoiTest` (mới) |
| 3 | `POST loi-may`: hợp lệ → dòng `client`, có `ua`, `build`; `kind` lạ, thiếu `message`, `message` quá dài, `path` ngoài `/app` hoặc có `?` → 422; hai lỗi chỉ khác số trong thông điệp và trong đường dẫn → một dòng, `count` 2; khách xem thử gửi được; chưa đăng nhập 401; lần thứ 11 trong phút 429 | `SoLoiTest` |
| 4 | Trang Sổ lỗi: thấy danh sách, lọc mặc định chỉ lỗi chưa xử lý, lọc nguồn, trang xem có `stack`; "Đã xử lý" và "Mở lại" đổi đúng cột và ghi nhật ký; hàng loạt; số trên menu; thiếu `settings.manage` 403 | `SoLoiQuanTriTest` (mới) |
| 5 | `app:so-loi`: có lỗi mới → thư tới đúng nhân viên có quyền (không tới người học, nhân viên thiếu quyền, nhân viên bị khoá), tối đa 10 lỗi, đặt `notified_at`; chạy lại → không gửi; không có lỗi → không gửi; xoá dòng quá 90 ngày, giữ dòng mới; `--thu` không đổi gì; lịch có `so-loi` | `SoLoiTest` |
| 6 | `GET bai-tap/tai/{slug}`: bộ hơn 60 câu trả đủ, đúng thứ tự, cùng khoá như `phien`; slug lạ, bộ nháp → 404; slug sai dạng → 404 hoặc 422 như route đang có; khách dùng được | `BaiTapTaiTest` (mới) |
| 7 | Service worker: mạng hỏng, `KHO_API` không có, `KHO_TAI` có → trả bản tải kèm đầu `X-Lernbuch-Ban-Luu`; cả hai không có → lỗi như cũ; 401 → xoá cả hai kho; `activate` không xoá `KHO_TAI` | `tests/js/swTai.test.ts` (mới) |
| 8 | `taiVe.ts`: `taiChuong` gọi đúng các URL, `put` đúng khoá, tiến độ tăng dần, ghi mục lục có `lang`; một yêu cầu 500 → báo lỗi, không ghi mục lục, lần sau tải tiếp; `xoaChuongTai` giữ `/ngu-phap` khi còn chương khác; `phienBoDaTai`: theo thứ tự nối đủ, không theo thứ tự lấy đúng `n` và không trùng, thiếu một bộ → `null` | `lib/taiVe.test.ts` (mới) |
| 9 | `ghiSau.ts`: mất mạng → `'cho'`, có trong hàng; cùng đường thì gộp; có mạng gửi đúng thứ tự; 422, 404 → bỏ và gửi tiếp; 500, 401, mất mạng → dừng, giữ; quá 200 → bỏ cái cũ nhất; `boGhiSau` xoá sạch; localStorage hỏng → không ném lỗi | `lib/ghiSau.test.ts` (mới) |
| 10 | `tuTai`: phiên có 5 chủ đề, 1 đã tải mới → tải đúng 3 chủ đề đầu còn thiếu; gói cũ hơn 7 ngày được tải lại; công tắc tắt, khách, `saveData`, đã dùng quá 80% chỗ → không tải; `taiChuDe` lỗi → không ném, không chặn màn học | `lib/offline.test.ts` |
| 11 | Tải cả mục: tải lần lượt, tiến độ đúng, Dừng giữ cái đã xong, lỗi giữa chừng rồi bấm lại chỉ tải cái thiếu | `ChuDeIndex.test.tsx` |
| 12 | `LamBai` mất mạng: bộ đã tải → làm được, có dòng báo bản tải, kết quả vào hàng chờ; bộ chưa tải → lỗi kèm câu chỉ cách tải; lượt `quick`, `on` → không dùng bản tải | `Tuan9.test.tsx` (mới) |
| 13 | Ghi sau trên màn hình: `TheTu` đánh sao, ghi chú, tạm ngưng lúc mất mạng → giữ trạng thái, không hiện lỗi, có `ghiSau.seLuu` ở ghi chú; lỗi 500 → vẫn báo lỗi và quay lại như cũ; `danhDauDaDoc` tương tự | `Tuan9.test.tsx`, `TheTu.test.tsx` |
| 14 | Cài đặt: công tắc lưu theo máy; tóm tắt đúng số; không có `storage.estimate` → ẩn dòng dung lượng; Làm mới gọi lại đủ; Xoá tất cả có bước xác nhận và xoá cả hai kho; dòng chờ gửi chỉ hiện khi có, Gửi ngay gọi đủ ba hàm; khách không có phần này. `donMay` xoá `KHO_TAI`, mục lục, `ghi-sau`, `CHO_KET_QUA` sau khi đã thử gửi | `Tuan9.test.tsx`, `lib/offline.test.ts` |
| 15 | Trình duyệt (T18, hai cỡ màn hình, tài khoản 25): tải một chương rồi ngắt mạng → mở được bài ngữ pháp, làm được một bộ bài; học một phiên lúc có mạng rồi ngắt mạng → lập được phiên ôn mà chưa hề bấm "Tải"; đánh sao một thẻ lúc mất mạng, có mạng lại thì máy chủ có sao; phần Học khi mất mạng ở Cài đặt đạt WCAG hai nền, không tràn ngang; ném một lỗi trong trang (`page.evaluate`) → nhân viên thử thấy ở Sổ lỗi; các spec đang có đạt; Impeccable 0 lỗi | `tuan9.spec.ts` |
| 16 | `baoLoiMay`: lỗi thường → gửi đúng `kind`, `path`; `LoiApi`, lỗi mạng, lỗi từ tiện ích, lúc mất mạng → không gửi; quá 5 lỗi, lỗi trùng → không gửi thêm. `RanhGioiLoi`: con ném lỗi → hiện màn lỗi, gửi `react`, chuyển trang thì hết; lỗi tải chunk → tải lại một lần, lần hai hiện màn lỗi | `lib/baoLoiMay.test.ts`, `components/RanhGioiLoi.test.tsx` (mới) |

## 4. Xong tuần 9 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt trên MySQL 8.4 và 9.7; Impeccable 0 lỗi; diễn tập đạt.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g3-tuan9`.
4. Báo người dùng tối đa 8 dòng: mười sáu mục tự kiểm kèm số test; việc lệch ở mục 5; hỏi đưa lên `main` (có migration: thêm một bảng, deploy sẽ sao lưu trước); việc kế tiếp là "cổng beta". Cập nhật `docs/viec-cua-nguoi-dung.md`, `docs/lo-trinh-g3.md`.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- **Bảng `error_events`:** cột tên `build` (không phải `release`, từ khoá của MySQL); thêm chỉ mục `ix_error_resolved_by` vì quy ước bắt mọi cột `*_by` có chỉ mục đứng đầu.
- **Quyền `settings.manage`:** chỉ `super_admin` có (qua `Gate::before`), vai trò `admin` không có. Test Sổ lỗi và thư dùng `nhanVien('super_admin')`; "thiếu quyền" kiểm cả `admin` và `content_editor`.
- **Công tắc tự tải** không nằm trong `Settings` mà là khoá riêng `lernbuch.tu-tai-chu-de` (`tuTaiChuDe`, `datTuTaiChuDe`, `useTuTaiChuDe` trong `store.tsx`): `Settings` đồng bộ theo tài khoản, lần tải `/toi` sẽ đè giá trị của máy. `tuTai(cards, { bat, khach })` nhận công tắc và cờ khách từ `Hoc.tsx`.
- **`taiNhieu`:** mất mạng hoặc 5xx thì dừng; 4xx (chủ đề không còn) thì bỏ chủ đề đó, tải tiếp, báo lỗi ở cuối. Tải cả mục có đủ chủ đề thì nút thành "Tải lại bản mới" (tải lại cả mục). Nút có ở trang Chủ đề và Giao tiếp (cùng `ChuDeIndex`), không có ở Cấp độ (cây đã lọc).
- **`TaiChuong`** nằm trong khối mở ra của từng chương (đầu danh sách bài).
- **Tạm ngưng trong phiên học, máy chủ lỗi:** báo `theTu.luuLoi` ("Chưa lưu được."); bỏ khoá `hoc.canMangTamNgung` vì mất mạng giờ ghi sau. Test cũ ở `Tuan5.test.tsx` đổi theo.
- **Sửa lỗi ở `ghiSau.ts`:** hàng rỗng thì lượt gửi chạy xong đồng bộ, `finally` xoá dấu "đang gửi" trước khi gán, dấu kẹt và mọi lần gửi sau không chạy. Gán trước, xoá sau; có test.
- **Lỗi tải chunk:** tự tải lại nếu chưa tải lại trong 10 phút (dấu là thời điểm trong `sessionStorage`), để lần deploy sau trong cùng tab vẫn tự tải lại được.
- **Cài đặt:** thêm `xoaHetTai()` ở `offline.ts` (xoá chủ đề, kho audio, chương) cho nút Xoá tất cả; Làm mới tải lại chủ đề rồi chương, lần lượt.
- **Sửa lỗi có sẵn ở `lib/caiApp.ts`:** `useCaiApp` đăng ký nghe trong `useEffect`, nên sự kiện `beforeinstallprompt` tới giữa lúc vẽ và lúc nghe thì nút Cài không hiện (lộ ra khi CI bận: test cài app ở `CaiDat.test.tsx` hết giờ). Đổi sang `useSyncExternalStore`.
- **Tài khoản 25:** hai thẻ "das Brot", "das Mehl" mức 1 đến hạn (ghi ở `NoiDungThuSeeder::tienDoMau`, cùng chỗ với tài khoản 21); mỗi lần chạy seeder xoá dữ liệu học, sổ tay, kết quả bài tập, bài đã đọc của 25.
- **Kết quả kiểm (04/12, commit `486eba1`):** php 19/19, web 10/10; nightly đạt (MariaDB, MySQL 8.4, 9.7) trên `e068adb`; Impeccable 0 lỗi chính trên 7 trang (Cài đặt phần Học khi mất mạng, Chủ đề, Ngữ pháp, Cài đặt; hai cỡ màn hình, DOM của lần `[anh]`). Diễn tập đạt: migration 2 giây, `app:so-loi --thu` "sẽ xoá 0, sẽ báo 0 lỗi mới cho 2 người". Test mới: Pest 20 (`SoLoiTest` 13, `SoLoiQuanTriTest` 3, `BaiTapTaiTest` 4) cùng seeder và trang pháp lý; Vitest 50 (`ghiSau` 8, `taiVe` 7, `swTai` 5, `offline` 7, `baoLoiMay` 4, `RanhGioiLoi` 3, `ChuDeIndex` 3, `Tuan9` 14); Playwright `tuan9.spec.ts` 4 test × 2 cỡ màn hình.
