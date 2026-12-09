# G4 tuần 2: Quyền lợi trong app (danh sách việc)

Viết 09/12/2026, sau khi tuần 1 xong trên nhánh `work/g4-tuan1` (`ac7e9fb`, chưa lên `main`). Nhánh `work/g4-tuan2` (đã tạo từ `work/g4-tuan1`, có sẵn file này). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết tuần 2: quyết định đã chốt, API, màn hình, chữ hai tiếng, test. Không dò lại, không tra web. Chỉ đường bằng **tên hàm, tên lớp**, không bằng số dòng.

**Xong tuần này thì có gì:**

- Máy chủ đánh dấu **nội dung khoá** trong mọi danh sách, không gợi ý nội dung khoá ở Hôm nay và Lộ trình, và có `GET goi` cho màn gói.
- App: **dấu khoá** ở danh sách và ở chế độ học; mở một nội dung khoá thì thấy **khối "thuộc gói Premium"** thay cho lỗi; màn **Gói của tôi** (gói đang dùng, hạn, bảng Free và Premium); dòng **mời nâng cấp** dưới mọi thông báo hết lượt; nút tải về máy biết gói có học offline hay không.
- Khi công tắc "mở đủ chức năng" còn bật: màn gói ghi "miễn phí trong thời gian beta", không dấu khoá nào hiện.

**Công tắc vẫn bật**, nên sau deploy người học chỉ thấy thêm mục "Gói của tôi" trong Cài đặt. Yêu cầu cứng như tuần 1: công tắc bật thì mọi câu trả lời API cũ giống hệt hôm nay (không có khoá `locked` nào), không thêm truy vấn nội dung.

**Không làm tuần này:** nút mua, bảng giá có thanh toán, đơn hàng (tuần 3); đặt lại số hạn mức và giá; mở nút tắt công tắc (`MoDuChucNang::CHO_TAT` giữ `false`); cửa sổ bật lên giữa phiên học; mục mới trên thanh điều hướng (thanh trên đã đủ chỗ, xem ghi chú tuần 9 của G5); xoá gói đã tải về máy của người về Free; áp gói cho động từ, Điền câu, Viết câu, tra từ; đổi luật khoá của tuần 1; code AI (xem mục 0); đọc, ghi hay cầm khoá; tự đưa lên `main`.

## 0. Tình trạng lúc soạn

- Tuần 1 chưa lên `main` (chờ người dùng). Nhánh này nối tiếp nhánh tuần 1; khi hỏi đưa lên `main` thì nói rõ gồm cả tuần 1 nếu lúc đó tuần 1 vẫn chưa lên.
- **Phần "AI theo gói" của lộ trình không còn code phải viết.** Đã có sẵn: Cài đặt AI có ô "Ai được dùng" (`audience`: `testers` hoặc `adults`), `HanMucAi` và `HanMucPhatAm` lấy số theo gói khi `audience` là `adults`, `HanMucPhatAm::giayThangNay` đã cộng giây của bài nói, `CheDoPhatAm` tự chuyển sang trình duyệt khi chạm trần giây Azure. Việc còn lại là của người dùng (mục 4). Tuần này chỉ thêm một test khẳng định (mục 3 dòng 5).
- Quyết định 12 (làm lại giao diện trước hay sau G4) chưa có trả lời. Vì vậy phần app tuần này **chỉ thêm ba thành phần dùng chung nhỏ** (`DauKhoa`, `CanGoi`, `MoiNangCap`) và một màn; không sửa bố cục màn nào. Làm lại giao diện sau này chỉ phải vẽ lại bốn thứ đó.
- Test trình duyệt không tắt được công tắc (database dùng chung cho các test chạy song song). Màn hình ở trạng thái Free được kiểm bằng cách **chặn và thay câu trả lời API** trong Playwright (`page.route`, mẫu ở `che-do.spec.ts`); luật thật đã có Pest của tuần 1 và tuần này.
- Không có migration.
- Cái đã có, dùng lại, không viết lại:

| Việc | Ở đâu |
| --- | --- |
| Gói của một người, luật khoá | `Goi::cua`, `Goi::khiKhoa` (null khi đã mở hết), `Goi::gop`, `KhoaNoiDung` (`BANG`, `biKhoa`, `loc`, `chuDeKhoa`), middleware `goi:<kind>`; `GET toi` đã có `plan` |
| Lỗi 403 `can_goi` kèm `kind` (`topic`, `grammar`, `exercise`, `read`, `listen`, `write`, `speak`, `exam`, `module`, `mode`, `offline`) | `KhoaNoiDung::chan`, `canCheDo`, `canOffline` |
| Thư viện từng loại | `NoiDung::cacChuDe()` (`depth` 3), `NguPhap::cacBai()`, `BaiTap::cacBo()`, `BaiDoc::thuVien()`, `BaiNghe::thuVien()`, `DeViet::thuVien()`, `DeNoi::thuVien()`, `DeLuyen::thuVien()`, `LoTrinh::cacModule()` |
| Hàm dựng danh sách | `NoiDungController::chuDe`, `NguPhap::danhSach`, `BaiTap::danhSach`, `BaiDoc::danhSach`, `BaiNghe::danhSach`, `DeViet::danhSach`, `DeNoi::danhSach`, `LamDe::danhSach`, `LoTrinh::banDo`, `choApi`, `module`, `tiepTheo`, `homNay` |
| Từ mới của phiên, số còn lại, Hôm nay | `PhienHoc::layTuMoi` (đã nhận `$khoa`), `xemTuMoi`, `conLai`, `chuDeDangHoc`; `HomNay::cua`; `HocController::conLai` |
| App: lỗi API, báo lỗi tải | `LoiApi` (`ma`, `than`), `LoiTai` trong `components/TaiNoiDung.tsx` (mọi màn dùng nó khi tải hỏng) |
| App: tài khoản | `Toi` và `useTaiKhoan` trong `state/taiKhoan.tsx` |
| App: chọn chế độ, tải về máy | `ChonCheDo`, `TaiVeMay`, `TaiChuong`, `tuTai` (gọi ở `Hoc.tsx`), phần `HocNgoaiTuyen` trong `CaiDat.tsx` |
| App: chỗ hiện giờ có lượt mới | `KetQuaAi` (`ai.coLuotMoiLuc`, `gioMoi`), `ChamPhatAm`, `BaiNoi` |
| App: danh sách, màn chi tiết mẫu | `screens/doc/DanhSachDoc.tsx`, `screens/de/DanhSachDe.tsx`, `useApi`, `DangTai` |
| Test app | `renderApp`, `giaApi` (`resources/js/test`); mẫu `Tuan9.test.tsx`, `screens/loTrinh/LoTrinh.test.tsx` |
| Test trình duyệt | `tests/e2e/g5-tuan9.spec.ts`, `phien.ts` (`chupDu`), `NguoiHocThuSeeder` (`TAI_KHOAN_G5_TUAN_9`) |

## 1. Quyết định đã chốt

### 1.1 Máy chủ: cờ `locked`

Luật chung: **chỉ thêm khoá `locked: true` vào mục đang khoá; mục mở không có khoá này.** Khi `Goi::khiKhoa($user)` là null thì không gọi gì thêm.

Hai hàm mới ở `KhoaNoiDung`:

- `khoaTrong(Builder $thuVien, array $goi, string $kind, string $cot = 'id'): array`: tập `[giá trị cột => true]` của các dòng trong `$thuVien` đang khoá với gói này, **đã trừ** các bài là phần của một đề luyện mở (luật của `biKhoa`). Tối đa hai truy vấn (dòng khoá; với `read`, `listen`, `write`, `speak` thêm một truy vấn `exam_parts` chỉ khi có dòng khoá).
- `danhDau(array $duLieu, array $khoa, string $cot = 'id'): array`: đi hết mảng lồng nhau, mảng nào có khoá `$cot` mà giá trị nằm trong `$khoa` thì thêm `'locked' => true`. `$khoa` rỗng thì trả nguyên.

Gắn ở controller (không sửa các hàm dựng danh sách):

| Route | `kind` | Thư viện | `$cot` |
| --- | --- | --- | --- |
| `GET chu-de` | `topic` | `cacChuDe()` `depth` 3 | `slug` |
| `GET ngu-phap` | `grammar` | `cacBai()` | `slug` |
| `GET bai-tap` | `exercise` | `cacBo()` | `slug` |
| `GET doc` | `read` | `thuVien()` | `id` |
| `GET nghe` (bài riêng không bao giờ có cờ) | `listen` | `thuVien()` | `id` |
| `GET viet` | `write` | `thuVien()` | `id` |
| `GET noi` | `speak` | `thuVien()` | `id` |
| `GET de-luyen` | `exam` | `thuVien()` | `id` |

Lộ trình (sửa trong `LoTrinh`, vì cấu trúc lồng và cần cho "tiếp theo"):

- `banDo(User $user, ?array $goi = null)`: khi có `$goi`, mỗi module và mỗi mục trong `list` có thêm `locked` (bool, nội bộ). Module khoá theo `KhoaNoiDung::biKhoa($goi, 'module', …)`. Mục khoá theo `kind` của nó (`grammar`, `topic`, `read`, `listen`, `write`, `speak`, `exam`): gom mã nội dung theo `kind`, mỗi `kind` một lần `khoaTrong` trên thư viện của nó (`LoTrinh::noiDung($kind)`). Mục nằm trong module khoá cũng tính là khoá.
- `choApi`, `module`: chỉ đưa `locked: true` ra API ở module và mục đang khoá. `GET lo-trinh/{id}` của module khoá vẫn 403 như tuần 1.
- `tiepTheo`: bỏ qua module khoá và mục khoá. Phần trăm, `done`, `summary`, bảng kỹ năng **không đổi** (vẫn tính trên mọi mục).
- `homNay`: dùng `tiepTheo` đã lọc; không còn mục mở nào chưa xong thì `next` null.
- `LoTrinhController` và `HomNay::cua` truyền `Goi::khiKhoa($user)`.

Hôm nay và số còn lại (để số báo khớp với phiên thật sự lập được):

- `PhienHoc::xemTuMoi(User $user, ?array $goi = null)` và `PhienHoc::conLai(…, ?array $goi = null)` (tham số cuối): truyền `KhoaNoiDung::chuDeKhoa($goi)` xuống `layTuMoi`. Trong `conLai`, có chủ đề cụ thể mà chủ đề đó khoá thì `new` là 0.
- `HomNay::cua`: `new_available` chỉ đếm thẻ của chủ đề mở; `new_topic` là chủ đề mở mà `xemTuMoi` trả về (chủ đề đang học bị khoá thì không dùng `chuDeDangHoc` làm dự phòng: `new_topic` null).
- `HocController::conLai` truyền `Goi::khiKhoa($user)`.

### 1.2 Máy chủ: `GET goi`

`GoiController::show` (trong nhóm đăng nhập; khách xem thử gọi được). Logic ở `Goi::bangSoSanh(User $user): array`:

```
plan:    <như GET toi: code, name, tier, ends_at, open_access, entitlements>
compare: { free: {name, entitlements}, premium: {name, entitlements} | null }
offers:  [{code, name, price, compare_at_price, period_unit, period_count, trial_days}]
```

- `compare.free`: gói `free`. `compare.premium`: gói bậc 2 có `is_public`, `sort` nhỏ nhất (hiện là `premium_1m`); không có thì null. `entitlements` của từng gói lấy bằng `Goi::gop([$id])`.
- `offers`: gói bậc 2 có `is_public`, `is_active` và `price` lớn hơn 0, xếp `sort`. Hiện rỗng (chưa gói nào đang bán): app ghi "sắp mở bán".
- Tên gói trả nguyên như trong database (tiếng Việt); app hiện "Free", "Premium" theo `tier` ở bảng so sánh, chỉ dùng `name` cho gói đang dùng và `offers`.
- Thêm route vào bảng của `RouteBaoVeTest`.

### 1.3 App: dữ liệu và ba thành phần dùng chung

`state/taiKhoan.tsx`: `Toi` thêm `plan?: Goi` (kiểu `Goi` khai trong `lib/goi.ts`: `code`, `name`, `tier`, `ends_at`, `open_access`, `entitlements`). Bản đã lưu khi mất mạng có thể chưa có `plan`: mọi hàm dưới đây coi thiếu `plan` là **mở hết**.

`lib/goi.ts` (mới):

- `laFree(toi)`: có `plan`, `tier` là 1.
- `coCheDo(toi, cheDo)`: không Free, hoặc `cheDo` nằm trong `entitlements.modes`.
- `coOffline(toi)`: không Free, hoặc `entitlements.offline` là true.
- `MA_HAN_MUC`: mã lỗi → mã quyền lợi: `ai_het_luot` → `ai_daily`, `phat_am_het_luot` → `pron_daily`, `bo_du_so` → `custom_decks`, `nghe_du_so` → `dictation_links`, `phu_de_het_luot` → `subtitle_fetches`, `chep_ai_het_luot` → `transcribe_daily`, `de_luyen_gioi_han` → `exam_prep`, `viet_het_luot` → `writing_daily`, `noi_het_luot` → `speaking_daily`.

`components/Goi.tsx` (mới), ba thành phần:

- **`DauKhoa`**: biểu tượng `Lock` của `lucide-react` cỡ 16, `aria-hidden`, kèm `<span className="sr-only">` chữ `goi.khoa`. Màu `text-ink-2`. Không viền, không nền.
- **`CanGoi({ kind })`**: khối thay cho lỗi khi mở nội dung khoá: `role="status"`, một câu đậm `goi.can.<kind>` (kind lạ dùng `goi.can.khac`), một câu thường `goi.canGiaiThich`, rồi link `goi.xemGoi` tới `/goi?vi=<kind>` (kiểu nút viền như nút "Thử lại" của `LoiTai`). Không có nút thử lại.
- **`MoiNangCap({ loi })`**: nhận `LoiApi`. Chỉ vẽ khi `laFree(toi)` **và** `loi.ma` có trong `MA_HAN_MUC`. Vẽ một dòng `text-ink-2`: nếu `loi.than.reset_at` là số và prop `hienGio` (mặc định true) thì câu `ai.coLuotMoiLuc`; rồi link `goi.nangCapDeThem` tới `/goi?vi=<mã quyền lợi>`.

`LoiTai`: `loi.ma === 'can_goi'` thì trả `<CanGoi kind={String(loi.than.kind ?? '')} />` thay cho khối lỗi. Nhờ vậy mọi màn chi tiết và màn Học tự có khối này.

### 1.4 App: chỗ gắn

**Dấu khoá trong danh sách** (kiểu của mục thêm `locked?: true`; mục khoá vẫn là link tới chỗ cũ, đặt `DauKhoa` ngay sau tên; không đổi bố cục, không làm mờ):

| Màn | File | Mục |
| --- | --- | --- |
| Chủ đề, Giao tiếp, Cấp độ | `components/CayChuDe.tsx` | chủ đề nhỏ |
| Ngữ pháp | `screens/luyenTap/NguPhap.tsx` | bài |
| Bài tập | `screens/luyenTap/BaiTap.tsx` | bộ |
| Đọc, Viết, Nói, Đề luyện | `screens/doc/DanhSachDoc.tsx`, `viet/DanhSachViet.tsx`, `noi/DanhSachNoi.tsx`, `de/DanhSachDe.tsx` | dòng |
| Nghe | `screens/nghe/Nghe.tsx` | bài thư viện |
| Lộ trình | `screens/loTrinh/LoTrinh.tsx` (module), `ModuleLoTrinh.tsx` (mục) | module, mục |

**Chế độ học** (`ChonCheDo`): chế độ mà `coCheDo` false có `DauKhoa` cạnh tên; link giữ nguyên (màn Học nhận 403 và hiện `CanGoi`).

**Tải về máy:**

- `TaiVeMay`, `TaiChuong`: `coOffline` false thì thay nút bằng một dòng `goi.offlineCanGoi` kèm link `goi.xemGoi` tới `/goi?vi=offline`; gói đã tải trước đó vẫn hiện và vẫn xoá được.
- `Hoc.tsx`: gọi `tuTai` với `bat: tuTaiChuDe() && coOffline(toi)`.
- `HocNgoaiTuyen` trong `CaiDat.tsx`: `coOffline` false thì thêm dòng `goi.offlineCanGoi` ở đầu phần; không ẩn danh sách đã tải.

**Hết lượt:** đặt `<MoiNangCap loi={…} />` ngay dưới chỗ đang hiện câu báo lỗi ở: `components/ai/KetQuaAi.tsx` và `components/ai/ChamPhatAm.tsx` (hai chỗ này đã tự hiện giờ: truyền `hienGio={false}`), `screens/BoThe.tsx` (tạo bộ), `screens/nghe/Nghe.tsx` (thêm đường dẫn; tải subtitle; AI chép), `screens/de/DeLuyen.tsx` (bắt đầu), `screens/viet/BaiViet.tsx` (nộp), `screens/noi/BaiNoi.tsx` (nộp; đã tự hiện giờ thì `hienGio={false}`). Chỗ nào đang giữ lỗi dạng chuỗi thì đổi sang giữ `LoiApi` (hoặc giữ thêm) để truyền được.

**Màn Gói của tôi** (`screens/Goi.tsx`, route `goi` trong `ShellLayout`, tiêu đề `goi.tieuDe`; không thêm vào thanh điều hướng; đang ở màn này thì mục Cài đặt sáng, như cách Lộ trình làm với Hôm nay):

1. `?vi=` có giá trị: một dòng ở đầu, `goi.can.<vi>` nếu `vi` là `kind`, hoặc `goi.viHanMuc` nếu `vi` là mã quyền lợi. Giá trị lạ thì bỏ qua.
2. Gói đang dùng: `goi.dangDung` với tên gói; có `ends_at` thì `goi.toiNgay` (ngày theo múi giờ của người học, định dạng như các màn khác); `open_access` true thì thay cả hai bằng `goi.beta`.
3. Bảng "Free và Premium" (`<table>` có `<caption class="sr-only">`, tiêu đề cột `scope="col"`, tiêu đề hàng `scope="row"`; trên điện thoại vẫn là bảng ba cột, không tràn ngang): hàng đầu `goi.ql.noiDung` (Free: `goi.noiDungFree`; Premium: `goi.noiDungPremium`), rồi 11 hàng theo thứ tự: `modes` (số chế độ: `goi.soCheDo`), `offline` (`goi.co` / `goi.khong`), `custom_decks`, `dictation_links`, `exam_prep` (số, -1 là `goi.khongGioiHan`), `ai_daily`, `pron_daily`, `writing_daily`, `speaking_daily`, `transcribe_daily`, `subtitle_fetches` (số, kèm `goi.moiNgay`; 0 là `goi.khong`). Không có hàng `levels`, `sample_topics`. `compare.premium` null thì chỉ còn cột Free.
4. `offers` rỗng: dòng `goi.sapBan`. Có gói: mỗi gói một dòng tên và giá (`goi.gia`, số có dấu chấm ngăn nghìn; chu kỳ theo `period_unit`), không có nút mua; dưới cùng dòng `goi.sapMua`.
5. Khách xem thử: như trên, thêm dòng `goi.khach`.

**Cài đặt** (`CaiDat.tsx`): thêm phần `caiDat.goi` ngay trên phần Tài khoản: một dòng tên gói (hoặc `goi.betaNgan` khi `open_access`) và link `goi.xemChiTiet` tới `/goi`.

### 1.5 Chữ giao diện (thêm nhóm `goi` vào `vi.ts`, `en.ts`; `caiDat.goi`: "Gói" / "Plan")

| Khoá | Tiếng Việt | English |
| --- | --- | --- |
| `tieuDe` | Gói của tôi | My plan |
| `khoa` | Thuộc gói Premium | Premium |
| `xemGoi` | Xem gói Premium | See Premium |
| `xemChiTiet` | Xem quyền lợi của gói | See what your plan includes |
| `canGiaiThich` | Gói Free học được mọi bài cấp A1 và các bài mẫu. | The Free plan includes all A1 lessons and sample lessons. |
| `can.topic` | Chủ đề này thuộc gói Premium. | This topic is part of Premium. |
| `can.grammar` | Bài ngữ pháp này thuộc gói Premium. | This grammar lesson is part of Premium. |
| `can.exercise` | Bộ bài tập này thuộc gói Premium. | This exercise set is part of Premium. |
| `can.read` | Bài đọc này thuộc gói Premium. | This reading is part of Premium. |
| `can.listen` | Bài nghe này thuộc gói Premium. | This listening clip is part of Premium. |
| `can.write` | Đề viết này thuộc gói Premium. | This writing task is part of Premium. |
| `can.speak` | Đề nói này thuộc gói Premium. | This speaking task is part of Premium. |
| `can.exam` | Đề luyện này thuộc gói Premium. | This practice test is part of Premium. |
| `can.module` | Module này thuộc gói Premium. | This module is part of Premium. |
| `can.mode` | Chế độ học này thuộc gói Premium. | This study mode is part of Premium. |
| `can.offline` | Tải về máy để học khi mất mạng thuộc gói Premium. | Downloading for offline study is part of Premium. |
| `can.khac` | Nội dung này thuộc gói Premium. | This is part of Premium. |
| `offlineCanGoi` | Tải về máy thuộc gói Premium. | Downloads are part of Premium. |
| `nangCapDeThem` | Gói Premium có nhiều lượt hơn | Premium includes more |
| `viHanMuc` | Bạn đã dùng hết phần của gói Free cho mục này. | You have used up what the Free plan includes here. |
| `dangDung` | Bạn đang dùng gói {ten}. | You are on the {ten} plan. |
| `toiNgay` | Dùng tới hết ngày {ngay}. | Active until {ngay}. |
| `beta` | Lernbuch đang miễn phí trong thời gian beta: bạn dùng được mọi chức năng của Premium. | Lernbuch is free during the beta: you have everything in Premium. |
| `betaNgan` | Miễn phí trong thời gian beta | Free during the beta |
| `soSanh` | Free và Premium | Free and Premium |
| `cotQuyenLoi` | Quyền lợi | What you get |
| `ql.noiDung` | Nội dung | Content |
| `noiDungFree` | Mọi bài cấp A1 và các bài mẫu | All A1 lessons and sample lessons |
| `noiDungPremium` | Tất cả | Everything |
| `ql.modes` | Chế độ học | Study modes |
| `ql.offline` | Tải về máy, học khi mất mạng | Download and study offline |
| `ql.custom_decks` | Bộ thẻ tự tạo | Your own decks |
| `ql.dictation_links` | Bài nghe từ đường dẫn riêng | Listening clips from your own links |
| `ql.exam_prep` | Đề luyện | Practice tests |
| `ql.ai_daily` | Hỏi AI | Ask AI |
| `ql.pron_daily` | Chấm phát âm | Pronunciation scoring |
| `ql.writing_daily` | AI chấm bài viết | AI writing feedback |
| `ql.speaking_daily` | AI chấm bài nói | AI speaking feedback |
| `ql.transcribe_daily` | AI chép lời thoại video | AI video transcripts |
| `ql.subtitle_fetches` | Tải subtitle | Subtitle downloads |
| `soCheDo` | {n} chế độ | {n} modes |
| `moiNgay` | {n} lượt mỗi ngày | {n} a day |
| `khongGioiHan` | Không giới hạn | Unlimited |
| `co` | Có | Yes |
| `khong` | Không | No |
| `sapBan` | Gói Premium sắp mở bán. | Premium will be available soon. |
| `sapMua` | Mua gói ngay trong app: sắp có. | In-app purchase is coming soon. |
| `gia` | {gia} đ / {chuKy} | {gia} VND / {chuKy} |
| `khach` | Bạn đang xem thử. Tạo tài khoản để lưu tiến độ. | You are browsing as a guest. Create an account to save your progress. |

Chu kỳ: `month` "{n} tháng" / "{n} month||{n} months", `year` "{n} năm" / "{n} year||{n} years", `lifetime` "trọn đời" / "lifetime". Kiểm bộ dò chữ viết thẳng (`chuVietThang.test.ts`) còn đạt.

### 1.6 Dữ liệu thử

- Tài khoản 34: `TAI_KHOAN_G4_TUAN_2 = [34]`, `SO_TAI_KHOAN_HOC = 34`; làm như tài khoản 33 nhưng không cần dọn gì mỗi lần chạy. Sửa số đếm ở `NguoiHocThuSeederTest` (68 thành 70) và chú thích ở `phien.ts`.
- Vitest: thêm vào `resources/js/test` một hàm `toiFree(doi = {})` trả `Toi` có `plan` Free (`tier` 1, `open_access` false, `modes` 4 chế độ, `offline` false, số như `seed.sql`), và `toiPremium()`.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: máy chủ

- [x] 1.1: `khoaTrong`, `danhDau`; tám controller; `LoTrinh`; `PhienHoc`, `HomNay`, `HocController::conLai`.
- [x] 1.2: `Goi::bangSoSanh`, `GoiController`, route, `RouteBaoVeTest`.
- [x] Test Pest dòng 1 đến 5 ở mục 3. `php -l`, sắp `use`, đẩy, đọc CI. Test cũ không sửa kỳ vọng.

### Đợt 2: app

- [x] 1.3: `Toi.plan`, `lib/goi.ts`, `components/Goi.tsx`, `LoiTai`.
- [x] 1.4: dấu khoá ở 10 file, `ChonCheDo`, tải về máy, hết lượt, màn Gói, phần Cài đặt; chữ ở 1.5.
- [x] Test Vitest dòng 6 đến 10. `eslint`, `tsc`, `vitest`, đẩy, đọc CI.

### Đợt 3: kiểm

- [x] Seeder tài khoản 34; `tests/e2e/g4-tuan2.spec.ts` (dòng 11); thêm `/app/goi` vào `tests/e2e/bao-mat.spec.ts`. Test trình duyệt cũ còn đạt.
- [x] Lần đẩy cuối có `[anh]`; Impeccable 0 lỗi chính trên màn Gói và các màn có dấu khoá, hai cỡ; `nightly`. Không cần `dien-tap` (không migration, không lệnh dữ liệu).
- [x] `huong-dan-lam-viec.md` (bảng "Có thêm từ tuần 2 của G4"; bẫy mới nếu gặp), `lo-trinh-g4.md`, `viec-cua-nguoi-dung.md` (mục 4), dòng "Việc đang làm" của `CLAUDE.md`, ghi chú mục 5.

## 3. Tự kiểm tuần 2 và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | **Công tắc bật: không danh sách nào có `locked`** (tám route ở bảng 1.1, `lo-trinh`, `lo-trinh/{id}`, `hom-nay`), và không truy vấn nào đọc `access_tier`. Công tắc tắt, Free: mỗi route có `locked: true` đúng ở mục cấp cao hơn hoặc chủ đề Premium, mục cấp 1 và mục đặt Free không có khoá `locked`; bài nghe riêng không có; Premium không có cờ nào | `GoiDanhSachTest` (mới) |
| 2 | `khoaTrong`: bài đọc khoá là phần của đề luyện Free thì không nằm trong tập; `danhDau` đi được mảng lồng ba tầng (cây chủ đề), không đụng mảng không có cột, tập rỗng trả nguyên | `KhoaNoiDungTest` |
| 3 | Lộ trình, Free: module cấp 3 có `locked`; mục khoá trong module mở có `locked`; `next` bỏ qua module khoá và mục khoá, hết mục mở thì null; `percent`, `summary`, `skills` giống hệt lúc Premium; `GET hom-nay` `path.next` cũng vậy | `GoiDanhSachTest` |
| 4 | Hôm nay và số còn lại, Free: mọi chủ đề khoá thì `new_available` 0, `new_topic` null, `GET hoc/con-lai` `new` 0 trong khi `review` vẫn đúng; đặt một chủ đề Free thì cả ba ra số của chủ đề đó và khớp `counts.new` của `POST hoc/phien`; `con-lai?chu_de=` chủ đề khoá: `new` 0 | `GoiPhienHocTest` |
| 5 | `GET goi`: đủ ba khoá; `compare.free`, `compare.premium` đúng số trong database (sửa một số ở quản trị thì đổi theo); không gói bậc 2 công khai thì `premium` null; `offers` rỗng, đặt `premium_1m` đang bán giá 99.000 thì có một dòng đúng; khách xem thử 200. **AI theo gói:** `audience` `adults`, công tắc tắt: người Free đủ 18 tuổi đã đồng ý dùng được AI với hạn `ai_daily` của Free, người Premium với hạn của Premium (không bị `trial_daily_cap` cắt) | `GoiApiTest` (mới) |
| 6 | `lib/goi.ts`: thiếu `plan` là mở hết; `laFree`, `coCheDo`, `coOffline` đúng ở Free, Premium, công tắc bật. `DauKhoa` có chữ cho trình đọc màn hình. `CanGoi`: đúng câu theo `kind`, `kind` lạ ra câu chung, link tới `/goi?vi=`. `LoiTai` với `can_goi` vẽ `CanGoi`, không có nút "Thử lại"; lỗi khác vẫn như cũ | `components/Goi.test.tsx` (mới) |
| 7 | `MoiNangCap`: Free và mã trong `MA_HAN_MUC` thì có link tới `/goi?vi=<quyền lợi>`, có giờ khi có `reset_at` và `hienGio`; Premium, công tắc bật, mã khác, thiếu `plan` thì không vẽ gì. Một test bảng: chín mã lỗi ở chín chỗ gắn đều hiện dòng mời | `components/Goi.test.tsx` |
| 8 | Dấu khoá: mỗi màn ở bảng 1.4 có `DauKhoa` ở mục `locked`, không có ở mục thường, link không đổi; `ChonCheDo` Free có dấu ở `listening`, `mixed`, `sentence`, không có ở `quiz`. Một test bảng: mở mười màn (chủ đề, bài ngữ pháp, làm bài tập, bài đọc, bài nghe, bài viết, bài nói, đề luyện, module lộ trình, phiên học) với API trả 403 `can_goi` thì hiện `CanGoi` đúng `kind` | `screens/GoiKhoa.test.tsx` (mới) |
| 9 | Tải về máy: Free không có nút tải ở `TaiVeMay`, `TaiChuong`, có dòng và link; gói đã tải vẫn hiện, xoá được; `tuTai` không được gọi khi Free; Premium như cũ | `TaiVeMay.test.tsx`, `Hoc.test.tsx` |
| 10 | Màn Gói: ba trạng thái (Free, Premium có hạn, công tắc bật) ra đúng câu; bảng 12 hàng đúng thứ tự, đúng chữ cho -1, 0, bool, số chế độ; `premium` null thì một cột; `offers` rỗng ra "sắp mở bán", có gói ra giá có dấu chấm và chu kỳ; `?vi=read`, `?vi=ai_daily`, `?vi=la` ra đúng dòng đầu; tiếng Anh ra chữ Anh; Cài đặt có phần Gói và link | `screens/Goi.test.tsx` (mới), `CaiDat.test.tsx` |
| 11 | Trình duyệt (tài khoản 34, hai cỡ màn hình). **Thật, công tắc bật:** Cài đặt có phần "Gói" ghi "Miễn phí trong thời gian beta" → vào `/app/goi` thấy câu beta và bảng 12 hàng; danh sách Đọc không có dấu khoá nào. **Thay câu trả lời** (`GET toi` với `plan` Free; `GET doc` thêm `locked` cho bài đầu; `GET doc/{id}` của bài đó trả 403 `can_goi` `read`): danh sách Đọc có một dấu khoá → bấm vào thấy "Bài đọc này thuộc gói Premium." → "Xem gói Premium" → màn Gói có dòng đó ở đầu và câu "Bạn đang dùng gói…"; màn Chủ đề: ô chế độ Listening có dấu khoá, không có nút tải về máy. Màn Gói và danh sách có dấu khoá đạt axe WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console; `chupDu` màn Gói (beta và Free), danh sách Đọc có khoá, khối `CanGoi` | `tests/e2e/g4-tuan2.spec.ts` (mới) |

## 4. Xong tuần 2 khi

1. Mọi ô ở mục 2 đã tích.
2. `python3 tools/ci/xem_ci.py` báo php và web đạt trên commit code cuối; `nightly` đạt; Impeccable 0 lỗi chính.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/g4-tuan2`; không tắt công tắc ở đâu ngoài test.
4. Báo người dùng tối đa 8 dòng: mười một mục tự kiểm kèm số test; việc lệch ở mục 5; hỏi đưa lên `main` (không migration; nói rõ có gồm tuần 1 hay không); **sau deploy người học chỉ thấy thêm phần "Gói" trong Cài đặt**. Việc của người dùng, ghi vào `viec-cua-nguoi-dung.md`: **39** mở AI cho mọi người từ 18 tuổi khi sẵn sàng: bật bậc trả tiền của Gemini (`docs/huong-dan-ai.md` mục 6), rồi `/admin` → Cài đặt AI → "Ai được dùng" → mọi người từ 18 tuổi; **40** trả lời quyết định 11 (Azure miễn phí hay trả tiền) và 12 (làm lại giao diện trước hay sau tuần 3). Việc kế tiếp: G4 tuần 3 (cần quyết định 1 và 5: giá, tài khoản ngân hàng và SePay).

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: mục khoá **vẫn bấm được** và dẫn tới chỗ cũ; chỗ đó hiện khối "thuộc gói Premium". Làm vậy để không phải thêm luồng điều hướng riêng cho mục khoá ở mười màn, và để đường dẫn dán thẳng vào trình duyệt cũng ra đúng khối đó.
- Fable, lúc soạn: lộ trình G4 ghi tuần 2 có "màn mời nâng cấp" và "thông báo hết lượt thống nhất". Ở đây màn mời nâng cấp chính là màn Gói của tôi (`/goi?vi=…`); thông báo hết lượt giữ câu của máy chủ (đã có số lượt), chỉ thêm một dòng mời dùng chung.
- Fable, lúc soạn: phần "AI mở theo hạn mức gói" đã có sẵn từ G2 và G5 (ô `audience`); tuần này chỉ thêm test. Trần giây Azure cho bài nói cũng đã có (tự chuyển sang trình duyệt nhận giọng).
- Fable, lúc soạn: người đang Premium tải nội dung về máy rồi về Free thì bản đã tải vẫn dùng được khi mất mạng. Chưa xử lý; ghi lại để cân nhắc ở cổng mở bán.
- Fable, lúc soạn: test trình duyệt ở trạng thái Free dùng câu trả lời API giả, vì công tắc là cài đặt chung của cả database thử. Nếu sau này cần kiểm thật, phải thêm một database thử riêng cho nhóm test này.
- Fable, lúc soạn: bảng so sánh không có hàng `levels` vì theo luật tuần 1 Premium mở mọi cấp; hàng "Nội dung" thay cho nó. Nếu người dùng đổi quyết định 10 thì sửa hai câu `noiDungFree`, `canGiaiThich`.
- Opus, lúc làm: màn Học lập phiên trước khi `GET toi` về (người học chưa biết gói), nên thẻ của phiên được giữ lại và chỉ quyết định tự tải khi đã có tài khoản (`Hoc.tsx`, `choTuTai`). Không có tài khoản (test không có `TaiKhoanProvider`) thì không tự tải.
- Opus, lúc làm: `LoTrinh::banDo` đọc `access_tier` của module cả khi đã mở hết; `KiemGoiTest` bắt được. Giờ đọc cột này bằng một truy vấn riêng, sau khi biết còn module và `Goi::khiKhoa` khác null (giữ "chưa có module thì đúng một truy vấn" của `LoTrinhApiTest`).
- Opus, lúc làm: dòng mời nâng cấp ở ô hỏi AI, chấm phát âm, bài nói không lặp giờ có lượt mới (các chỗ đó đã có câu giờ); ở phụ đề, chép AI, thêm bài nghe, bộ thẻ, đề luyện thì có giờ khi máy chủ gửi `reset_at`.
- Opus, lúc làm: Impeccable 217 trang, 0 lỗi chính (`docs/impeccable-g4-tuan2.json`); nightly đạt cả năm database. `tai-khoan-app.spec.ts` cuộn về đầu trang trước axe: phần Gói làm trang dài thêm, nút sát mép trên bị thanh trên dính che một phần (target-size).
- Opus, lúc làm: `LuyenTap.test.tsx` ("trang bài…") hỏng một lần khi chạy cả bộ Vitest trên máy bận, chạy riêng ba lần đều đạt; không sửa.

