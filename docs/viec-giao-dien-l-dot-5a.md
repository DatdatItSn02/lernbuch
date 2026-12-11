# Giao diện L, đợt 5a: một ảnh mẫu lên web thật; Thẻ từ, Chủ đề, Cài đặt gọn lại

Viết 12/12/2026, `main` ở `33fe13f` (đợt 1 đến 4b đã lên `main`, công tắc giao diện vẫn tắt). Nhánh `work/giao-dien-l`. Đọc `docs/huong-dan-lam-viec.md` và `docs/phoi-hop.md` trước; lộ trình ở `docs/viec-giao-dien-l.md`. File này đủ để làm hết đợt 5a. Không dò lại, không tra web, không bàn lại quyết định.

Đợt này có **hai phần, làm theo thứ tự**:

- **Phần A (làm và đưa lên `main` trước):** nạp **một ảnh mẫu** vào kho Ảnh mỗi ngày của web thật, để trang chủ L và Hôm nay L có ảnh ngay. Người dùng đã yêu cầu việc này và đã đồng ý trong lời giao việc: phần A được đưa lên `main` và được chạy lệnh nạp trên web thật khi CI xanh, không hỏi lại.
- **Phần B (chỉ ở giao diện L, giao diện cũ không đổi):** đầu trang Thẻ từ gọn lại; cây Chủ đề gọn lại; Cài đặt có mục lục nhảy tới từng mục. Xong thì báo và **hỏi** trước khi đưa lên `main` như mọi lần.

**Không làm đợt này:** 99 ảnh còn lại (việc 3b); các màn Luyện tập, Tra từ, Sổ tay, Bộ thẻ, Hỏi AI, Gói, Đơn, trang công khai, thư (đợt 5b trở đi, chờ người dùng duyệt mẫu vẽ); bật công tắc giao diện.

## 0. Tình trạng lúc soạn

- Phiên kia không còn giữ file nào. Đầu lượt: `git fetch -q origin && git rebase origin/main`, sửa dòng của mình trong `docs/phoi-hop.md` (đang làm đợt 5a; giữ thêm `database/data/anh-ngay.json`, `.github/workflows/nap-anh.yml`, `screens/TheTu.tsx`, `components/CayChuDe.tsx`, `components/MucLucTrang.tsx`, `screens/CaiDat.tsx`), commit, đẩy.
- Không migration. Không gói mới.
- **Không sửa test cũ nào.**
- Hai lỗi chập chờn đã gặp trên CI, không phải do code: `tuan8.spec.ts:74` (`target-size` ở trang đăng ký) và `quan-tri.spec.ts` bản điện thoại nền tối (`textareaFormComponent is not defined`); có khi job không kéo được ảnh `mariadb` từ Docker Hub. Chỉ gặp các lỗi này thì `gh run rerun <id> --failed`, không sửa code.

## 1. Phần A: một ảnh mẫu

### A.1 Ảnh đã chọn (Fable kiểm 12/12/2026, không tra lại)

Ảnh trên Unsplash, ghi "Free to use under the Unsplash License" (không buộc ghi tên tác giả). Ghi `database/data/anh-ngay.json` đúng như sau:

```json
[
    {
        "code": "suong-som-bayern",
        "title_vi": "Buổi sáng sương mù",
        "title_en": "Foggy morning",
        "place": "Bayern",
        "alt_vi": "Một chiếc ghế dài bằng gỗ màu xanh trên bãi cỏ cạnh một cái cây, trong sương sớm",
        "alt_en": "A blue wooden bench on grass near a tree on a foggy morning",
        "url": "https://images.unsplash.com/photo-1510731998552-80a59c730173?fm=jpg&q=80&w=2400",
        "source_note": "Unsplash, Dominik Inmann, https://unsplash.com/photos/1bg7tYzg6BA, Unsplash License (kiểm 12/12/2026)",
        "focus": [50, 55],
        "words": [
            { "front": "der Nebel", "vi": "sương mù", "en": "fog", "x": 50, "y": 22, "main": true },
            { "front": "der Baum", "vi": "cái cây", "en": "tree", "x": 68, "y": 45 },
            { "front": "die Bank", "vi": "ghế dài", "en": "bench", "x": 38, "y": 72 }
        ]
    }
]
```

- Toạ độ nhãn là ước lượng (Fable không xem được ảnh). Không chỉnh mò; ghi trong báo cáo để người dùng kéo lại ở trang quản trị "Ảnh mỗi ngày" (form có xem trước).
- **Ảnh dự phòng**, chỉ dùng khi lệnh nạp báo tải ảnh lỗi: `code` `canh-dong-mua-dong`; `title_vi` "Cánh đồng mùa đông", `title_en` "Winter in the fields", `place` "Wesseling"; `alt_vi` "Cánh đồng phủ sương giá lúc mặt trời mọc, hàng cây ở phía xa", `alt_en` "A frosty field at sunrise with a row of trees in the distance"; `url` `https://images.unsplash.com/photo-1481364562875-bd1af760f2be?fm=jpg&q=80&w=2400`; `source_note` "Unsplash, Stephan Widua, https://unsplash.com/photos/d5SALKdoGb4, Unsplash License (kiểm 12/12/2026)"; từ: `das Feld` cánh đồng / field (chính, 50, 70), `der Himmel` bầu trời / sky (50, 20), `der Frost` sương giá / frost (30, 85).
- Test `AnhNgayNapTest` ca "file mặc định … là mảng hợp lệ" chạy `--thu` trên file này: `--thu` không tải ảnh nên vẫn xanh.

### A.2 Workflow `nap-anh.yml`

Chép `.github/workflows/dien-goi.yml`, đổi:

- `name: nap-anh`; chú thích đầu file: nạp `database/data/anh-ngay.json` vào kho Ảnh mỗi ngày của web thật; `chay-thu` chỉ in sẽ làm gì; `ghi` tải ảnh, tạo bản ghi và bật ảnh đủ điều kiện (chạy lại không tạo thêm, không tải lại).
- Bước chạy: `co="--thu"; [ "$CHE_DO" = ghi ] && co="--bat"`; lệnh `php ~/lernbuch/current/artisan app:nap-anh-ngay $co -n`; log `/tmp/nap-anh.log`.
- Thêm vào log trước lệnh nạp: máy chủ có GD không (`ssh … "php -r 'echo extension_loaded(\"gd\") ? \"GD: co\" : \"GD: khong\";'"`).
- Sau lệnh nạp, khi `ghi`: `curl -sS --max-time 20 -H 'Cookie: giao_dien=l' https://lernbuch.alwaysdata.net/` rồi (1) đếm `data-tu-anh` (phải ≥ 1), (2) lấy đường dẫn `/anh-ngay/…jpg` đầu tiên trong trang và `curl -o /dev/null -w '%{http_code}'` nó (phải 200). Sai thì bước này thoát mã 1. Ghi cả hai kết quả vào log.
- Báo cáo: `bash .github/scripts/report.sh nap-anh "${{ job.status }}" /tmp/nap-anh.log`.

Giữ nguyên: `workflow_dispatch`, `concurrency: deploy-production`, bước nạp khoá SSH, quyền.

### A.3 Thứ tự làm phần A

1. Commit A.1, A.2 và một dòng trong `docs/huong-dan-lam-viec.md` (bảng "Có thêm từ đợt 3 của giao diện L", dòng "Lịch và hai lệnh": thêm "workflow `nap-anh` nạp file dữ liệu lên web thật"). Đẩy nhánh, CI xanh.
2. Đưa lên `main` (tiến thẳng; thông điệp commit **không** có chữ `skip ci`). Chờ job deploy xong.
3. `gh workflow run nap-anh.yml --ref main -f che_do=chay-thu`; đọc log: phải có "sẽ tạo".
4. `gh workflow run nap-anh.yml --ref main -f che_do=ghi`; đọc log: "Tạo mới 1", `data-tu-anh` ≥ 1, ảnh trả 200. Báo "tải ảnh lỗi" thì đổi sang ảnh dự phòng (commit, đưa lên `main`, chạy lại bước 3, 4); vẫn lỗi thì dừng, báo người dùng.
5. Báo người dùng ngay (3 dòng): ảnh đã lên; xem bằng cách mở `https://lernbuch.alwaysdata.net/giao-dien/l` (bật xem thử giao diện L trên trình duyệt đó) rồi về trang chủ và vào Hôm nay; máy chủ có GD hay không; vị trí nhãn là ước lượng, chỉnh ở quản trị. Rồi làm tiếp phần B, không chờ trả lời.

## 2. Phần B: ba màn gọn lại (chỉ khi `laGiaoDienL()`)

Nguyên tắc như đợt 4b: chỉ đổi phần vẽ và thứ tự; **không đổi** props, hàm xử lý, tên đọc ra (`aria-label`, chữ trên nút, `role`).

### B.1 Đầu trang Thẻ từ (`screens/TheTu.tsx`, khối `<header>` trong `WordSheet`, dòng 138 đến 203)

Tách các khối đang có trong `<header>` thành biến (`nutSao`, `loiSaoBao`, `theRieng`, `dongLoai`, `hanhDong`…) rồi xếp hai thứ tự: giao diện cũ giữ đúng thứ tự hiện nay; giao diện L (thêm `data-dau-the-l` vào `<header>`) xếp:

1. Một hàng `flex flex-wrap items-start gap-3`: `h1` như cũ trong `min-w-0 flex-1 basis-56`; bên phải `flex shrink-0 gap-2`: hai `AudioButton` có `iconOnly` (thường, chậm; không có `shortcut`) rồi nút sao (thêm `rounded-pill` thay `rounded-md`).
2. `<DangTungDong the={word} />` thay cho dòng `DongDang`.
3. Báo lỗi lưu sao (như cũ).
4. Dòng loại từ, cấp, sắc thái (như cũ).
5. `NutPhatAm` (như cũ).
6. Khối thẻ tự viết (nhãn, nút Sửa thẻ, `SuaTheRieng`) (như cũ).
7. Hàng việc phụ, ở cuối: `<div className="mt-4 flex flex-wrap items-start gap-x-2 border-t border-line pt-1">` chứa `NutTamNgung`, `NutBaoLoi` (khi không phải thẻ tự viết), `ThemVaoBo` (để cuối vì nó mở khung bên dưới).

Tab và nội dung tab không đổi.

### B.2 Cây chủ đề (`components/CayChuDe.tsx`, dùng ở Chủ đề, Giao tiếp, Cấp độ)

Khi `laGiaoDienL()`:

- Dải "Đến nhóm": mỗi ô `rounded-pill` thay `rounded-md`.
- `taiMuc`: `<TaiVeMay slugs=… />` vẽ **sau** danh sách chủ đề nhỏ (`ul`) thay vì trước, để việc chính (chọn chủ đề) đứng trên.
- Dòng chủ đề nhỏ: `min-h-14`; số thẻ thành nhãn `inline-flex min-h-7 items-center rounded-pill bg-sunken px-2.5` (chữ như cũ).
- `CachXem` không đổi.

### B.3 Mục lục ở Cài đặt (`components/MucLucTrang.tsx` mới, `screens/CaiDat.tsx`)

Màn Cài đặt dài hơn 10 màn hình điện thoại. Ở giao diện L thêm một dải link nhảy tới từng mục, ngay dưới `h1` và câu mô tả.

```tsx
export function MucLucTrang({ goc, nhan }: { goc: RefObject<HTMLElement | null>; nhan: string })
```

- Sau khi vẽ và mỗi khi cây DOM dưới `goc` đổi (`MutationObserver`, `childList` và `subtree`; ngắt khi gỡ), gom mọi `h2` **có `id`** dưới `goc` thành danh sách `{ id, chu }` (chữ là `textContent` đã cắt khoảng trắng); danh sách không đổi thì không đặt lại state.
- Ít hơn 3 mục thì không vẽ gì. Vẽ `<nav aria-label={nhan} data-muc-luc>` với `<ul className="flex gap-1.5 overflow-x-auto pb-1 md:flex-wrap">`, mỗi mục `<a href={'#' + id}>` lớp như ô "Đến nhóm" ở B.2 (bo tròn, `min-h-11`, `whitespace-nowrap`).
- Bấm: `preventDefault`; lấy phần tử theo `id`; `el.tabIndex = -1`; `el.scrollIntoView?.({ block: 'start' })`; `el.focus({ preventScroll: true })`.
- `CaiDat.tsx`: ở nhánh vẽ chính (dòng 76), bọc toàn bộ nội dung của `Sheet` trong `<div ref={goc}>` (không đổi gì khác) và khi `laGiaoDienL()` chèn `<MucLucTrang goc={goc} nhan={t('caiDat.denMuc')} />` ngay sau đoạn mô tả dưới `h1`. Mục lục tự nó không chứa `h2`.
- Chữ mới, thêm vào nhóm `caiDat` của `vi.ts`, `en.ts`: `denMuc` "Đến mục" / "Jump to section".

## 3. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Phần A

- [x] 1. `docs/phoi-hop.md`.
- [x] 2. `database/data/anh-ngay.json`, `.github/workflows/nap-anh.yml`, dòng tài liệu. Đẩy, CI xanh.
- [x] 3. Đưa lên `main`, chờ deploy; chạy `nap-anh` `chay-thu` rồi `ghi`; đọc log (A.3). Báo người dùng 3 dòng.

### Phần B

- [x] 4. B.1 và `screens/TheTuL.test.tsx`.
- [x] 5. B.2 và `components/CayChuDeL.test.tsx`.
- [x] 6. B.3 và `components/MucLucTrang.test.tsx`. Đẩy, đọc CI.
- [x] 7. `tests/e2e/giao-dien-l.spec.ts` (mục 4).
- [ ] 8. Tài liệu: bảng "**Có thêm từ đợt 5a của giao diện L**" trong `docs/huong-dan-lam-viec.md` (hai dòng: đầu trang Thẻ từ và cây Chủ đề; `MucLucTrang`), bảng đợt trong `docs/viec-giao-dien-l.md`, `docs/phoi-hop.md`. Đẩy với `[anh]`, đọc CI.

## 4. Test

Vitest mới đặt `document.documentElement.dataset.skin = 'l'` ở `beforeEach`, xoá ở `afterEach`.

**`TheTuL.test.tsx`** (dựng như `TheTu.test.tsx` dòng 9, 10: `giaNoiDung`, `tuyenThe`): ở L có `[data-dau-the-l]`; có nút tên "Nghe" và "Nghe chậm"; nút sao bấm được (`aria-pressed` đổi, gọi `PUT /the/1/so-tay`); trong `header`, nút "Nghe" đứng trước nút Tạm ngưng trong DOM (`compareDocumentPosition`); danh từ có dòng "Số nhiều:"; giao diện cũ không có `[data-dau-the-l]` và thứ tự như cũ (Tạm ngưng trước "Nghe").

**`CayChuDeL.test.tsx`** (dựng như `ChuDeIndex.test.tsx`): ở L, trong một mục, danh sách chủ đề đứng trước nút "Tải cả mục về máy"; giao diện cũ thì ngược lại. `ChuDeIndex.test.tsx` đã có ca thấy nút "Tải cả mục về máy": dựng y như ca đó.

**`MucLucTrang.test.tsx`:** dựng một `div` có 4 `h2` có `id` và 1 `h2` không `id`: có 4 link đúng chữ, đúng `href`; bấm link thì tiêu điểm vào `h2` đó; thêm một `h2` vào DOM sau khi vẽ thì mục lục có thêm link (`waitFor`); chỉ 2 `h2` thì không có `nav`. Và một ca cho Cài đặt (dựng như `CaiDatL.test.tsx`): ở L có `nav` tên "Đến mục" chứa link "Lịch học"; giao diện cũ không có.

**Trình duyệt (`giao-dien-l.spec.ts`, thêm một test, người học thử):** ở L mở một thẻ từ: `[data-dau-the-l]` hiện, `kiemMan`, khung 320px `kiemMan`; mở `/app/cai-dat`: bấm một link trong "Đến mục", tiêu điểm vào đúng `h2`, `kiemMan` ở 320px; mở `/app/chu-de`: `kiemMan`. Chỉ đọc, không đổi cài đặt.

## 5. Xong đợt 5a khi

1. Mọi ô ở mục 3 đã tích.
2. Ảnh mẫu hiện trên web thật (log `nap-anh` đạt).
3. CI: php và web đạt trên commit code cuối; không test cũ nào bị sửa.
4. Báo người dùng tối đa 6 dòng: phần B xong gì, CI, số test mới, việc lệch ở mục 6; không migration, giao diện cũ không đổi, công tắc vẫn tắt; hỏi đưa phần B lên `main`.

## 6. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- Fable, lúc soạn: việc 3b (100 ảnh) chưa làm; người dùng muốn có ngay một ảnh để xem giao diện, nên nạp trước một ảnh bằng đúng đường của 3b (file dữ liệu và lệnh nạp), thêm workflow để chạy lệnh trên web thật.
- Fable, lúc soạn: đợt 0 của lộ trình (vẽ mẫu các màn còn lại để người dùng duyệt) chưa xong, nên phần B chỉ làm ba chỗ đã thấy rõ là rối trong ảnh chụp CI ngày 12/12 (đầu trang Thẻ từ xếp năm nút thành cột; nút tải đứng trên mỗi danh sách chủ đề; Cài đặt dài hơn 10 màn hình điện thoại) và không đổi bố cục lớn.
- Opus, lúc làm: phần A đưa lên `main` riêng (đẩy đúng commit của phần A), phần B chưa lên.
- Opus, lúc làm: Cài đặt ở giao diện L đang có **hai** ô số từ mới mỗi lượt: ô cũ "Từ mới mỗi lượt học" ở phần đầu (có từ trước) và ô "Số từ mới mỗi lượt" đợt 4 thêm vào mục Lịch học. Không sửa trong đợt này (ngoài phạm vi, phải sửa test đợt 4); đề xuất đợt sau bỏ ô của đợt 4, chuyển dòng giải thích sang ô cũ.
