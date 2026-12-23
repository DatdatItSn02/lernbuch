# Giao diện L, đợt 27: dọn chỗ thừa và làm lại Hôm nay, Lộ trình, Ngữ pháp, Thẻ từ, Chủ đề, Cài đặt

**Trạng thái:** Fable soạn 23/12/2026 theo yêu cầu của người dùng (23/12, 11:36); **sửa lần 2 cùng ngày (12:46)** theo góp ý: màn Chủ đề gọn hơn (mục 7.1 viết lại), bỏ dãy A1 … C2 ở mọi nơi (mục 13), thêm "cảm giác" khi chạm (mục 14, bước 27k). **Người dùng duyệt 23/12, 14:04** (và chọn bỏ luôn chữ nhỏ ở màn Kỹ năng trong app). Opus làm xong mọi bước, **lên `main` và web thật 23/12**, bản `a7132c2` (người dùng đồng ý 23:10; `/up` trả 200; xem lại trên web thật bằng tài khoản xem thử: Hôm nay, Ảnh hôm nay, Tra từ, Lộ trình, chương 1, Chủ đề, Ngữ pháp, Nghe, Kỹ năng đều đúng); ghi chú từng bước ở mục 15.

**Bản mẫu (chuẩn về bố cục, khoảng cách, màu):** `design/mau/dot-27/*.html`, dùng chung `chung.css`, `chung.js`, `icon.js`. Mở thẳng file bằng trình duyệt, hoặc chụp cả bộ ở 390px và 1280px: `node design/mau/dot-27/chup.mjs` (ảnh ra `/tmp/dot-27`, lệnh báo lỗi khi có phần tử tràn ngang). Chữ trong bản mẫu là chữ minh hoạ; chữ thật lấy từ dữ liệu và `i18n`.

| Bản mẫu | Màn thật | Bước |
| --- | --- | --- |
| `hom-nay.html` (`?mo=chuoi`: phiếu chuỗi mở) | `/hom-nay`, thanh trên `ShellL` | 27b |
| `lo-trinh.html` (`?mo=phieu-cap-lt`: phiếu chọn chặng) | `/khoa-hoc` | 27c |
| `chuong.html` | `/khoa-hoc/:chuong` | 27c |
| `ngu-phap.html` | `/ngu-phap/:slug`, bước Ngữ pháp của trình học, trang cả bài | 27d |
| `nghe.html` | `/nghe/:id/loi-thoai`, chép chính tả, nghe hiểu, bước Hội thoại | 27e |
| `the-tu.html` (`?mo=ghi&anh=1`: có ảnh, khung ghi âm mở) | `/tu/:ma` | 27f |
| `chu-de.html` (`?mo=phieu-cap`: phiếu trình độ; `?mo=phieu-chuong`: tất cả chương), `chu-de-bai.html` | `/chu-de`, `/giao-tiep`, `/chu-de/:ma` | 27g |
| `cai-dat.html` (`?xem=muc`: màn một nhóm trên điện thoại) | `/cai-dat`, `/cai-dat/:nhom` | 27h |

**Bản thử chạm trên điện thoại:** `python3 design/mau/dot-27/dong_goi.py <thư mục>` gộp ba màn Hôm nay, Lộ trình, Chủ đề thành một trang nhiều màn (đã gửi người dùng dưới dạng một trang xem được trên điện thoại). Lớp cảm giác nằm ở cuối `chung.css` (từ dòng "Bổ sung 23/12 chiều") và trong `chung.js`: đó là chuẩn về thời lượng, đường cong và khoảng kéo.

## 0. Luật của đợt

1. **Luật thiết kế mới của người dùng (23/12), áp dụng từ đợt này cho mọi màn:** thiết kế đi vào từng chi tiết, chỉnh chu; người học không bị rối, dễ học, nhưng vẫn bắt mắt. Cụ thể hoá ở `DESIGN.md`, mục "Luật thiết kế từ 23/12". Trước khi giao một màn, tự soát đủ sáu câu hỏi của mục đó.
2. Nhánh `work/giao-dien-l`. Thứ tự: 27a, **27k (lớp cảm giác, nền chung cho các bước sau)**, rồi 27b đến 27i. Mỗi bước một commit riêng, CI xanh rồi mới sang bước sau, báo người dùng một câu sau mỗi bước. **Đợt này đổi màn hình: đưa lên `main` phải hỏi người dùng** (ngoại lệ 22/12 chỉ cho các đợt thêm đề).
3. Không có migration. Máy chủ chỉ đổi một chỗ: `/toi` thêm hai trường (27b).
4. File của phiên khác: xem mục 10. Đầu lượt làm đọc lại `docs/phoi-hop.md`.
5. `vi.ts`, `en.ts`: chỉ thêm khoá ở cuối nhóm; khoá cũ không còn dùng thì để nguyên. Không có chữ tiếng Việt trong code React.
6. Màu mới (mục 9) thêm vào **đủ bốn khối** `[data-skin="l"…]` của `design/tokens.css` rồi chạy `palette_check.py`. Bản mẫu chỉ vẽ bản sáng; bản tối và tương phản cao tự suy theo cách các màu cùng họ đang được suy.
7. Mỗi chỗ bấm cao từ 44px, có tên cho trình đọc màn hình; màu không bao giờ là dấu hiệu duy nhất (luôn kèm chữ, icon hoặc vị trí); mọi hiệu ứng tắt khi người dùng bật Giảm chuyển động.
8. Test: mỗi bước có vitest cho thành phần sửa (có trường hợp lỗi và trạng thái rỗng), sửa e2e đang chụp các màn đó, commit cuối của mỗi bước mang `[anh]` để có ảnh ở nhánh `ci-results`. Soát ảnh điện thoại và máy tính, bản sáng và tối, trước khi báo xong.
9. Không bỏ chức năng nào ngoài những thứ người dùng đã nêu đích danh (mục 1). Chức năng nằm trong khối bị bỏ thì chuyển chỗ, không mất.

## 1. Bước 27a: dọn chỗ thừa (không đổi bố cục lớn)

| # | Chỗ | Việc | File |
| --- | --- | --- | --- |
| 1 | Trang chủ, khối chương | Bỏ câu `:n chương, từ :dau tới :cap` (và bản `bắt đầu với`) cùng đoạn "Mỗi chương là một chuyện đời thường…". `h2#h-lo` giữ lại cho trình đọc màn hình bằng lớp ẩn chữ (`sr-only`) với nội dung "Các chương"; hai nút mũi tên và dải ảnh chương giữ nguyên, căn lại để hàng đầu khối không trống. | `resources/views/trang-chu-l.blade.php` dòng 227 đến 238, CSS của `lb-tc-lo-dau` |
| 2 | Trang chủ, lưới kỹ năng | Bỏ dòng chú thích dưới tên từng kỹ năng (phần tử thứ tư của `$kyNang`, thẻ `<span>` thứ hai trong `lb-tc-ten`). Ô chỉ còn ảnh và tên. | cùng file, dòng 73 đến 80 và 278 |
| 3 | Hôm nay, khối thẻ | Bỏ dòng chi tiết có tên chủ đề của thẻ (`d.new_topic`). | `screens/HomNayL.tsx` (`TheChinh`) |
| 4 | Hôm nay | Bỏ link `homNayL.xemTienDo`. | `screens/HomNayL.tsx` |
| 5 | Khối Tiến độ | Bỏ mục Chuỗi ngày (`tt-chuoi`) khỏi khối Tiến độ; nội dung của nó chuyển vào phiếu chuỗi ở 27b (làm 27b xong mới xoá mục này, để không có lúc nào mất số đóng băng). Ẩn mục Huy hiệu (`tt-huy-hieu`) bằng hằng `HIEN_HUY_HIEU = false` ở đầu file, **không xoá code**: người dùng sẽ bảo bật lại. | `screens/ThanhTich.tsx` |
| 6 | Lộ trình | Bỏ `khoaHoc.changThu`, `khoaHoc.changTomTat`, dòng phụ của giai đoạn (số chương, số giờ), dòng phụ của từng chương (`phu`: mã, tên phụ, số giờ), câu mô tả của mốc và của ô về đích. Bỏ hẳn khối `<details>` "Lọc theo chủ đề" và việc đọc tham số `tuyen` ở màn này (API giữ nguyên). | `screens/khoaHoc/KhoaHoc.tsx` |
| 7 | Thẻ từ | Bỏ ba ô bật tắt VI / EN / 中 trong `MeaningTab`; nghĩa hiện theo `settings.langs` như cũ. | `screens/TheTu.tsx` |
| 8 | Cài đặt | Bỏ mục "Cành theo mùa ở Hôm nay" (giữ trường `settings.season` trong kho, không xoá dữ liệu). | `screens/CaiDat.tsx` dòng 119 đến 130 |
| 9 | Mọi dải tab cuộn ngang | Dải `overflow-x-auto` có nút `-mb-px` làm hiện **thanh cuộn dọc thừa** trên Windows (lỗi người dùng tả là "phải kéo lên kéo xuống" ở thẻ từ và trang khác). Thêm `overflow-y-hidden` cho cả 7 chỗ. | `components/{KhoiNguPhap,MucLucTrang,VanBanMd}.tsx`, `screens/ai/HoiAi.tsx`, `screens/TheTu.tsx`, `screens/luyenTap/{chung,DongTu}.tsx` |
| 10 | Markdown | `manhMd` không đọc được chữ đậm chứa chữ nghiêng: `**2. *haben* or *sein*?**` hiện nguyên dấu sao. Sửa để đậm bọc nghiêng (và ngược lại) ra đúng mảnh `dam`, `nghieng`; thêm test cho `**a *b* c**`, `*a **b** c*`, `**3. *sein*.**`, dấu sao lẻ vẫn để nguyên. | `lib/md.ts`, test của nó |

Xong khi: ảnh CI của trang chủ, Hôm nay, Lộ trình, thẻ từ, Cài đặt không còn các dòng trên; test cũ đang tìm các dòng đó được sửa theo (không xoá cả test).

## 2. Bước 27b: lửa chuỗi trên thanh trên, màn Hôm nay mới

### 2.1 Lửa chuỗi (`components/LuaChuoi.tsx`, đặt trong `ShellL` ngay trước `OTaiKhoan`)

- Nút: icon `Flame` và con số, cao 44px. Đã học hôm nay: lửa tô màu `lua-nen`, nét `lua`, số màu `ink`. Chưa học hôm nay: lửa chỉ có nét màu `ink-2`, số màu `ink-2`. Trên 999 ghi `999+`. Tên cho trình đọc: "Chuỗi {n} ngày, bấm để xem".
- Dữ liệu: `GET /api/v1/toi` thêm `streak` (số nguyên, `Chuoi::dongBo($user)['streak']`) và `streak_today` (bool: hôm nay đã chấm ít nhất một thẻ, tính đầu ngày như `HomNay`). Kiểu `Toi` thêm hai trường. Sau mỗi lượt chấm, phản hồi đã có `today.streak`: cập nhật ngay số trên thanh (thêm `datChuoi` vào `state/taiKhoan.tsx`), không gọi lại `/toi`. Khách xem thử: không hiện nút.
- Bấm mở phiếu (không chặn màn, `role="dialog"`, Esc và bấm ra ngoài thì đóng, tiêu điểm quay về nút). Mở mới gọi `/thanh-tich`: "{n} ngày liên tiếp", bảy ô của tuần này bắt đầu từ thứ Hai (ngày có học: ô `lua-nen` có dấu tích; hôm nay chưa học: viền nét đứt màu `lua`), "Chuỗi dài nhất", "Đóng băng chuỗi: còn {n} lần". Nếu mục Chuỗi cũ đang có nút mua đóng băng thì chuyển nguyên nút đó vào phiếu. Hôm nay chưa học: thêm một dòng nhắc "Hôm nay chưa học. Ôn một thẻ là giữ được chuỗi." Mất mạng: hiện số đã biết, phần còn lại báo cần mạng.
- Test PHP: `/toi` có hai trường, `streak_today` đổi sau một lượt chấm; khách không có. Vitest: hai trạng thái lửa, mở đóng phiếu, lỗi tải.

### 2.2 Ảnh hôm nay phủ hết bề ngang (`AnhCuaNgay` thêm `kieu="ngang"`)

- Khung ảnh rộng bằng cả màn hình, sát mép, ngay dưới thanh trên. Điện thoại: tỉ lệ 16:10. Từ 900px: cao `clamp(280px, 31vw, 420px)`. Ảnh `object-fit: cover`, điểm giữ là `focus_x`, `focus_y` của ảnh.
- Để tràn mép trong `ShellL`: phần tử ảnh `relative left-1/2 w-screen -translate-x-1/2`, gốc `ShellL` thêm `overflow-x-clip` (không dùng `overflow-x-hidden`: thanh trên đang `sticky`).
- Nhãn từ vẫn nằm đúng vật trong ảnh khi ảnh bị cắt: làm như bản mẫu (`.hn-anh-khung` là `container-type: size`; lớp `.hn-anh-lop` có đúng tỉ lệ của ảnh, tự tính rộng, cao, lệch bằng đơn vị `cqw`, `cqh`; nhãn đặt theo `x`, `y` phần trăm của lớp đó). Nhãn nào có tâm cách mép khung nhìn thấy dưới 24px thì ẩn (tính bằng `ResizeObserver`), không để nhãn bị cắt nửa.
- Điện thoại: chỉ hiện nhãn của từ chính; dòng dưới ảnh có tên ảnh, nơi chụp và link "{n} từ trong ảnh" tới `/anh-hom-nay`. Máy tính: hiện mọi nhãn còn trong khung; có nhãn bị ẩn thì cũng hiện link đó. Bấm nhãn mở `PhieuTu` như cũ.
- Hôm nay không có ảnh: bỏ cả khối, lời chào lên đầu. Ảnh chưa tải xong: khung mang màu trung bình của ảnh như đang làm.

### 2.3 Hai khối việc: không thể bấm nhầm

Lý do rối hiện nay: hai thẻ cùng dáng, hai nút gần nghĩa ("Học tiếp", "Bắt đầu học"). Cách sửa: mỗi khối một thế giới riêng, tên việc là tiêu đề, nút gọi đúng việc.

| | Học bài mới (lộ trình) | Ôn thẻ từ (thẻ đến hạn và từ mới) |
| --- | --- | --- |
| Nền | khối tối `box`, bóng lớn | khối sáng `sheet`, viền `line` |
| Hình | ảnh bìa chương (không có bìa: ô số chương nền `tim-tint`) | hình chồng thẻ có con số |
| Tiêu đề `h2` | icon `Route` trong ô màu `nhan` + "Học bài mới" | icon `Layers` trong ô màu `tim` + "Ôn thẻ từ" |
| Nội dung | tên chương tiếng Đức (chữ lớn), "Chương {x} · bài {y} trên {n}", thanh đoạn theo số bài | "{n} thẻ hôm nay", "{a} từ mới · {b} thẻ ôn lại", thanh mục tiêu ngày "{x}/{y} mục tiêu ngày" |
| Nút | "Vào bài học" + mũi tên, màu `nhan` (nút chính duy nhất của màn); link "Xem lộ trình" | "Ôn {n} thẻ", màu `tim`; nút vuông chỉ có icon để đổi chế độ học (mở `ChonCheDo`, tên đọc "Chế độ học: {tên}. Bấm để đổi") |

- Thứ tự: bài mới trước, ôn thẻ sau. Điện thoại xếp dọc, ảnh chương là ô 88px bên phải tiêu đề để **cả hai khối cùng lọt màn đầu**. Từ 900px: hai cột 3fr và 2fr, ảnh chương 220px cao hết khối.
- Mọi trạng thái đang có của `TheChinh` và thẻ lộ trình giữ nguyên logic, chỉ đổi hình: chưa chọn trình độ (khối bài mới thành lời mời "Chọn trình độ", nút tới `/khoa-hoc`); học hết lộ trình hoặc cấp bị khoá (ẩn khối bài mới, khi đó nút "Ôn {n} thẻ" mang màu `nhan`); hết thẻ hôm nay (khối ôn thẻ thu gọn còn dấu tích và câu đang có, nút phụ "Học thêm" nếu logic cũ có); ngày nghỉ; khách xem thử; mất mạng.
- Bỏ dòng tên chủ đề và link Xem tiến độ (đã làm ở 27a). Khối Tiến độ bên dưới giữ nguyên, trừ hai mục đã bỏ, đã ẩn.
- Vitest cho từng trạng thái ở bảng; e2e: bấm "Vào bài học" tới `/khoa-hoc/…/hoc`, bấm "Ôn {n} thẻ" tới `/hoc`.

## 3. Bước 27c: Lộ trình và trang chương

### 3.1 Bản đồ lộ trình (`screens/khoaHoc/KhoaHoc.tsx`)

- Đầu chặng (khối tối): **không còn dãy A1 … C2** (mục 13). Mặc định mở chặng đang học; tên chặng `h1`; một nút "Đổi" (`nut-cap`) mở phiếu "Xem chặng"; một thanh đoạn, mỗi đoạn một chương (xong: `nhan`; đang học: `on-box`). Phiếu: sáu ô trình độ (chặng đang học ghi "Đang học", chặng cần gói có ổ khoá), bấm một ô là **xem** chặng đó (`?cap=`, không lưu); cuối phiếu có "Làm bài xếp trình độ" và, khi đang xem chặng khác chặng của mình, nút "Học từ chặng này" (chính là việc "Đổi trình độ" đang có, lưu vào tài khoản). Đang xem chặng khác: dưới tên chặng có một dòng "Bạn đang học A1" kèm link về chặng của mình.
- Giai đoạn đang học: mở. Đầu khối: "Giai đoạn {n}", nhãn `A1.1`, thanh đoạn nhỏ. Mỗi chương một dòng cao 72px: ảnh bìa 56px (không có bìa: ô số), số thứ tự, **chỉ tên tiếng Đức**, trạng thái ở cuối dòng: ô tích xanh (xong), nút "Học tiếp" màu `nhan` trên dòng nền `tim-tint` (đang học), mũi tên nhạt (chưa học), ổ khoá (cần gói). Tên cho trình đọc của dòng vẫn đủ: "Chương 3, Im Büro, đang học". Từ 900px: hai cột, xếp theo cột (1 đến 3 bên trái, 4 đến 6 bên phải).
- Giai đoạn khác: gập, thay dòng chữ nhỏ bằng dãy ảnh bìa 30px của các chương (điện thoại 4 ảnh, máy tính đủ).
- Mốc giữa hai giai đoạn: một vạch nét đứt có cờ và chữ "Mốc A1.1".
- Về đích (thay nút "Sang chặng A2"): cả dòng là một link; trái là cờ và "Về đích A1", **phải là nút mũi tên** nền `tim` ghi tên chặng kế ("A2 →"). Chặng kế cần gói: nút thành ổ khoá, bấm tới `/goi`. Chặng cuối: không có nút, chỉ còn cờ và chữ.
- Bỏ mục Lọc theo chủ đề (27a). Ảnh bìa chương: dùng đúng cách màn Chủ đề đang tìm bìa (`public/anh/bia/bia.json`), không thêm dữ liệu mới.

### 3.2 Trang chương (`screens/khoaHoc/ChuongKhoaHoc.tsx`)

- Đầu trang hai cột trên nền tối. **Cột trái:** ô số chương màu `nhan`, tên tiếng Đức `h1`, tên dịch, thanh đoạn theo bài kèm "{x}/{n} bài". **Cột phải:** ô "Ngữ pháp" (icon bảng, nền `box-2`), mỗi điểm ngữ pháp của `c.grammar` một dòng có chấm vuông màu `nhan` (thay câu dài nối bằng dấu phẩy); từ 900px xếp hai cột con. Chương không có ngữ pháp: cột trái chiếm cả hàng.
- Điện thoại vẫn hai cột (tỉ lệ 1,05 : 1), chữ `h1` 1,32rem, cho phép ngắt từ tiếng Đức (`hyphens: auto`, `lang="de"`).
- Dưới hai cột: một nút chính "Học tiếp bài {n}" (màu `nhan`, điện thoại rộng hết hàng) tới bài chưa xong đầu tiên (`…/hoc`). Chương xong: nút phụ "Ôn lại chương".
- Bỏ dòng "Chương 1 trên 12 · K13 · 12 giờ" và dòng "đang ở giai đoạn 2".
- Danh sách bốn giai đoạn của chương giữ cấu trúc; chỉ chỉnh cho khớp bản mẫu: tiêu đề giai đoạn có ô số (xong: ô tích xanh), bài đang học viền `ink` và có dãy bước, bài khác một dòng.

## 4. Bước 27d: bài ngữ pháp có màu

Nội dung là Markdown không có ngữ nghĩa, nên màu suy ra từ cấu trúc. Làm trong `components/VanBanMd.tsx` (và `KhoiNguPhap.tsx`) để **mọi nơi hiện ngữ pháp cùng đổi**: trang bài, bước Ngữ pháp của trình học, trang cả bài.

| Cấu trúc trong Markdown | Hiện thành |
| --- | --- |
| Tiêu đề `##` | tiêu đề có ô số nền `tim` (1, 2, 3 theo thứ tự trong bài); cùng số ở dải mục lục đầu bài |
| Đoạn mở đầu bằng chữ đậm có số (`**1. …**`) | ô quy tắc: nền `sheet`, viền, bóng nhẹ, số trong ô vuông màu `nhan`; các dòng ví dụ ngay sau nằm trong ô |
| Bảng | khung bo 12px, hàng đầu nền `tim-tint`, cột đầu đậm màu `ink-2`, hàng chẵn nền nhạt; trên điện thoại các cột trừ cột cuối không xuống dòng |
| Cột bảng có tiêu đề bắt đầu bằng một trong các chữ `verb`, `position 2`, `haben`, `sein`, `werden`, `hilfsverb`, `partizip`, `konjugation` (không phân biệt hoa thường) | cột động từ: nền `gp-verb-nen`, chữ `gp-verb` đậm |
| Cột có tiêu đề là `der`, `die`, `das` hoặc bắt đầu bằng `maskulin`/`masculine`, `feminin`/`feminine`, `neutr`/`neuter` | đầu cột nền `der-nen`, `die-nen`, `das-nen`; chữ trong cột màu `der`, `die`, `das` |
| Chữ đậm trong ô bảng và trong dòng ví dụ tiếng Đức | "bút dạ quang": nền `but-da`, chữ `ink` đậm, bo 4px, đệm ngang 2px (đánh dấu được cả một phần của từ: `ge`mach`t`) |
| Khối trích bắt đầu bằng `Tip`, `Tipp`, `Mẹo` | ô Mẹo: nền `gp-meo-nen`, icon `Lightbulb` |
| Khối trích bắt đầu bằng `Achtung`, `Vorsicht`, `Careful`, `Note`, `Lưu ý`, `Chú ý` | ô Chú ý: nền `gp-chu-y-nen`, icon `TriangleAlert` |
| Khối trích bắt đầu bằng `Merke`, `Regel`, `Remember`, `Rule`, `Nhớ` | ô Nhớ: nền `gp-nho-nen`, icon `Bookmark` |
| Khối trích khác | ô ví dụ nền `sunken` |
| Dòng danh sách dạng `*câu tiếng Đức* – nghĩa` | dòng ví dụ: câu Đức đậm vừa, nghĩa nhỏ màu `ink-2` bên dưới, nút nghe ở cuối dòng |

- Ba loại ô ghi chú luôn có icon và nhãn chữ (Mẹo, Chú ý, Nhớ) theo ngôn ngữ giao diện; chữ nhận dạng ở đầu khối trích được bỏ khỏi nội dung để không lặp.
- Trang bài (`screens/luyenTap/NguPhap.tsx`): dưới tiêu đề còn hai nhãn (cấp, chương) thay dòng "A1 · K01 · Hallo! · Hello!"; một dòng chú giải màu chỉ hiện các màu bài đó có dùng; dải mục lục là các ô có số; nút "Luyện tập bài này" chuyển xuống cuối bài thành khối tối có nút `nhan` ("Luyện bài này · {n} câu"), đầu bài không còn nút.
- Không tự tô màu chữ `der`, `die`, `das` trong câu thường (dễ sai cách), chỉ tô theo tiêu đề cột.
- Test: mỗi dòng của bảng trên một ca; bảng không có hàng tiêu đề; khối trích không có chữ nhận dạng; bài không có `##`.

## 5. Bước 27e: mốc tốc độ nghe, và quay về đúng bài đang học

### 5.1 Mốc tốc độ

- Năm mốc: 0,5× · 0,75× · 1× · 1,25× · 1,5×. Thành phần `components/nghe/ChonTocDo.tsx`: `role="radiogroup"`, phím mũi tên trái phải đổi mốc, mỗi nút cao 40px trở lên; hai cỡ (trong máy phát nền tối như `nghe.html`, và bản gọn cạnh nút nghe).
- Mốc đang chọn lưu trên máy (`localStorage`, khoá `lb-toc-do-nghe`, mặc định 1), dùng chung cho mọi bài nghe.
- Thay vào: công tắc "Chậm (0,75×)" ở `screens/nghe/LoiThoai.tsx`; nút "Nghe chậm" ở `ChepChinhTa.tsx`; `NgheHieu.tsx`; nút "0,75×" ở `screens/khoaHoc/hocBai/BuocHoiThoai.tsx`. Phím tắt "nghe chậm" đang có giữ lại: bấm thì đổi qua lại giữa mốc đang chọn và 0,75×.
- Máy phát: `lib/youtube.ts` `datTocDo` nhận cả năm mốc (YouTube và thẻ `audio` đều có các mốc này). Giọng của máy (`lib/mayGiongMay.ts`): bảng `TOC_DO` thành `{0.5: 0.5, 0.75: 0.7, 1: 0.95, 1.25: 1.15, 1.5: 1.35}`; nhịp mốc ảo ở `lib/docDong.ts` (`nhip`) chia theo mốc thay cho hai giá trị; `useGiongMay` đổi `cham` thành `tocDo`.
- Nút "Nghe chậm" của thẻ từ (`AudioButton slow`) không đổi.
- Test: đổi mốc gọi `datTocDo` đúng số; mốc được nhớ sau khi vào bài khác; `localStorage` bị chặn thì vẫn chạy với mốc 1.

### 5.2 Quay về bài đang học

Lỗi: trong trình học (`/khoa-hoc/K13/S02/hoc?b=3`) bấm "Mở bài ngữ pháp", "Học từ của bài", "Luyện chép chính tả bài này" rồi bấm nút quay lại của màn đó thì về danh sách, không về bài.

- Mọi link rời trình học và trang cả bài mang `?ve=` là đường hiện tại (đường và tham số, đã mã hoá): `hocBai/BuocNoiDung.tsx` (dòng 46, 133, 140), `BuocTuVung.tsx` (184), `BuocHoiThoai.tsx` (86), `PhanKhoaHoc.tsx` (175, 199, 200).
- Màn đích đọc `ve` bằng `duongVe` có sẵn (`screens/luyenTap/chung.tsx`, chỉ nhận đường trong app): `NguPhap.tsx` (bài), `ChuDe.tsx` (`TopicPage`), `nghe/{ChepChinhTa,LoiThoai,NgheHieu}.tsx`. Có `ve` bắt đầu bằng `/khoa-hoc/` thì nút quay lại ghi "Về bài đang học" và trỏ tới `ve`.
- Từ trang chủ đề sang thẻ từ rồi quay lại: `ve` đi theo (`/tu/:ma?ve=…`, link về chủ đề giữ `ve`).
- Test: `ve` hợp lệ, `ve` ngoài app (`//x`, `https://…`) bị bỏ; e2e đi từ bước Ngữ pháp sang bài ngữ pháp và về đúng bước.

## 6. Bước 27f: thẻ từ (`screens/TheTu.tsx`, nhánh giao diện L)

- **Không phải kéo:** điện thoại, một từ có hai ví dụ lọt trong một màn (bản mẫu 846px kể cả thanh dưới). Từ 900px: thẻ hai cột (trái 380px: ảnh nếu có, từ, dạng, nút; phải: tab và nội dung), cả thẻ lọt 800px, không có vùng cuộn lồng nhau. Nội dung dài hơn thì cả trang cuộn.
- Dòng trên cùng: link về chủ đề (hoặc "Về bài đang học" khi có `ve`) và cụm chuyển từ "‹ 12/42 ›" (tên đọc: "Từ trước: …", "Từ sau: …"). **Bỏ thanh chuyển từ ở cuối trang.** Phím mũi tên trái phải vẫn chuyển từ.
- Đầu thẻ: từ (mạo từ mang màu giống), dòng "số nhiều · phiên âm", hai nhãn (cấp, loại từ). Có ảnh: điện thoại ô 92px bên phải từ; máy tính ảnh 16:10 trên đầu cột trái. Không ảnh: không chừa chỗ.
- **Một hàng nút:** "Nghe" (nền `tim`, có chữ), nghe chậm (icon), **ghi âm (icon micro)**, khoảng trống, sao, nút ba chấm.
- **Ghi âm gọn:** nút micro mở một khung nhỏ ngay dưới hàng nút (nút ghi màu `pen`, sóng âm, "Bạn", "Mẫu"); bấm lại thì đóng. Dòng chữ "Ghi âm và nghe lại" không còn. **Chỉ hiện nút micro khi có bài mẫu để phát:** `word.audio` có file, hoặc máy có giọng tiếng Đức (`germanVoice()`; giọng nạp trễ nên dùng một hook nghe `voiceschanged`). Không có mẫu thì không hiện nút. Máy không có micro: không hiện, như cũ. Khi chấm phát âm bằng AI đang bật, khung này là giao diện chấm phát âm đang có.
- Nút ba chấm mở danh sách: Thêm vào bộ, Tạm ngưng thẻ này, Báo lỗi (ba chức năng đang nằm thành một hàng dưới đầu thẻ). Thẻ riêng và trạng thái đang tạm ngưng vẫn hiện như cũ.
- Tab: gạch chân 3px màu `ink`; `overflow-y-hidden` (27a). Tab Nghĩa: nghĩa chính chữ lớn, nghĩa tiếng khác theo Cài đặt, "Cụm từ thường gặp" là các nhãn, ví dụ là các ô nền `sunken` có nút nghe.
- Phiên "Ví dụ tiếng Anh" có kế hoạch sửa phần chọn tiếng trong `TheTu.tsx`: đọc mục Yêu cầu của `docs/phoi-hop.md` trước khi sửa.

## 7. Bước 27g: Chủ đề

### 7.1 Trang Chủ đề và Giao tiếp (`screens/ChuDeIndex.tsx`, `components/CayChuDe.tsx`), bản 2

Người dùng (23/12, 12:46): màn chính phải gọn hơn, không có dãy A1 … C2. Ý của bản 2: **mỗi lúc chỉ hiện một chương**, mặc định là chương đang học của trình độ đang học; mọi thứ khác cách một cử chỉ.

- Hàng đầu (một hàng duy nhất): dãy chọn "Từ vựng | Giao tiếp" (ô vuông bo, chỉ hiện khi cả hai có thẻ) và nút trình độ `nut-cap` ghi "A1" kèm mũi tên xuống. `h1` "Chủ đề" chỉ cho trình đọc màn hình.
- Nút trình độ mở phiếu "Trình độ" (mục 13): sáu ô A1 … C2 và, dưới tiêu đề nhỏ "Theo chủ đề", các nhóm theo chủ đề lấy từ dữ liệu. Chọn xong phiếu đóng, nút ghi tên vừa chọn.
- **Điện thoại:** một dải ảnh bìa vuốt ngang có khớp (`scroll-snap-type: x mandatory`, mỗi ảnh rộng 76% màn, tỉ lệ 16:9, bo 16px; ảnh hai bên ló ra, mờ 55% và nhỏ 94%). Ảnh nào vào giữa thì chương đó được chọn. Góc ảnh có ô số chương (chương xong: ô xanh). Chương chưa có bìa: ô sọc chéo màu mơ với số lớn. Dưới dải: một thanh đoạn, mỗi đoạn một chương (đoạn đang chọn dài gấp 2,6 lần, màu `ink`; chương xong màu `nhan`).
- Dưới thanh đoạn là nội dung của chương đang chọn: tên chương `h2` và "{x}/{n} từ"; các chủ đề con, mỗi chủ đề một dòng (`cd2-hang`: ô chữ A, B, C; tên; thanh tiến độ; "{x}/{n}" và mũi tên, hoặc dấu tích khi xong). Chủ đề đang học: viền `ink`, ô chữ màu `nhan`, **nút "Học tiếp" màu `nhan`** (nút chính duy nhất của màn; dải "Học tiếp" riêng không còn). Đổi chương thì tên và các dòng đổi bằng chuyển động ngắn (mờ dần và nhích lên 10px, lệch nhau 40ms) kèm rung nhẹ.
- Hàng cuối: nút "Tất cả chương" (mở phiếu danh sách chương: ảnh 44px, số, tên, thanh tiến độ; bấm một dòng thì đóng phiếu và dải ảnh cuộn tới chương đó), hai nút mũi tên chương trước, chương sau (cho người không vuốt được; phím mũi tên trái phải khi dải đang có tiêu điểm), nút tải chương về máy.
- Cả màn lọt một màn hình điện thoại (bản mẫu: 844px kể cả hai thanh).
- **Từ 900px:** hai cột. Trái: danh sách chương (chính là nội dung của phiếu "Tất cả chương", đứng yên, chương đang chọn nền `tim-tint`). Phải: ảnh bìa lớn 16:9 của chương đang chọn, thanh đoạn, tên, các chủ đề con. Không có dải vuốt.
- Trạng thái: khoá theo gói (chủ đề con có ổ khoá, bấm tới `/goi`), nhóm chỉ có một tầng (không có chủ đề con thì dòng duy nhất là chính chương đó), nhóm rỗng, đang tải (khung xương đúng hình), mất mạng (chương đã tải vẫn mở được).
- Link cũ `?nhom=…&muc=…` vẫn chạy: `nhom` chọn trình độ hoặc nhóm, `muc` chọn chương. Màn riêng của một chương (`ManMuc`: banner lớn và ba dòng trơ trọi) không còn.
- Test: mặc định chọn đúng chương đang học; vuốt (đổi `scrollLeft`) đổi chương; nút trước, sau và phím mũi tên; chọn trong phiếu; link cũ; nhóm không có ảnh bìa.

### 7.2 Trang một chủ đề (`screens/ChuDe.tsx`, `TopicPage`)

- Đầu trang: link về (tên chương), tên chủ đề `h1`, tên dịch; **một thanh ba màu** (đã thuộc `pen`, đang học `nhan`, chưa học `line`) và chú giải ba con số; nút chính "Học {n} từ mới" hoặc "Ôn {n} thẻ" theo logic đang có, cạnh nút vuông đổi chế độ học. Nếu API chỉ có số đã học thì thanh hai màu, không bịa số.
- Thanh công cụ dính dưới thanh trên: "{n} từ", ba nút icon (tìm, che nghĩa để tự kiểm, tải về máy). Mọi chức năng lọc và che đang có vẫn còn, chỉ gom về đây.
- Danh sách từ thành các ô (điện thoại 1 cột, từ 900px 3 cột): từ có mạo từ mang màu giống, nghĩa, năm vạch mức thuộc; ảnh từ 48px ở **cuối dòng**, trước nút nghe; từ không có ảnh thì dòng chỉ có chữ (giữ quyết định đợt 14: không có ô hay hình thay thế). Link tới thẻ từ và nút nghe là hai phần tử cạnh nhau (không lồng nút trong link). Phân trang "‹ 1/3 ›" ở cuối.

## 8. Bước 27h: Cài đặt theo nhóm

- Thay một trang dài bằng sáu nhóm. Điện thoại: `/cai-dat` là danh sách nhóm, mỗi dòng có icon, tên và **giá trị đang đặt** ("Tiếng Việt · Sáng · Chữ vừa"); bấm vào mở `/cai-dat/:nhom` có link "‹ Cài đặt". Từ 900px: hai khung, danh sách bên trái (dính), nhóm đang chọn bên phải; `/cai-dat` tự vào `hien-thi`.
- Nhóm và các mục đang có (chỉ chuyển chỗ, không đổi logic):
  - `hien-thi` Hiển thị: Ngôn ngữ giao diện, Giao diện (ba ô có hình xem trước: Sáng, Tối, Theo máy), Cỡ chữ (ba mốc kèm câu mẫu), Trợ năng (hai công tắc).
  - `viec-hoc` Việc học: Nghĩa hiện trên thẻ, Từ mới mỗi lượt học, Lịch học (mục tiêu mỗi ngày, ngày học trong tuần, số thẻ ôn tối đa), Mục tiêu học, mục AI nếu đang có.
  - `nhac-hoc` Nhắc học.
  - `tai-khoan` Gói và tài khoản: Gói, Tài khoản (tên, email, múi giờ, liên kết Google), Máy đang đăng nhập.
  - `app` App và dữ liệu: Cài app lên máy, Học khi mất mạng, Dữ liệu của bạn (tải dữ liệu, xoá tài khoản).
  - `tro-giup` Trợ giúp: hướng dẫn, góp ý.
  - Đăng xuất: một dòng riêng dưới danh sách, màu `pen`.
- **Bỏ mục Cành theo mùa** (27a). Các link cũ có dấu `#` tới từng mục (`/cai-dat#…`) chuyển sang nhóm tương ứng.
- Mỗi mục là một ô `sheet` bo 20px; chọn một trong vài giá trị dùng dãy ô (`chon-doan`), bật tắt dùng công tắc vuông bo (không tròn). Dòng "Đã lưu. Cài đặt lưu theo tài khoản." ở cuối nhóm thay cho thông báo rải rác.
- Tách file 1.092 dòng thành `screens/caiDat/` mỗi nhóm một file; test cũ của từng mục chuyển theo, thêm test danh sách nhóm (giá trị tóm tắt, điều hướng, link `#` cũ).

## 9. Màu và hình mới

| Tên | Bản sáng | Dùng cho |
| --- | --- | --- |
| `lua`, `lua-nen` | `oklch(58% 0.17 45)`, `oklch(82% 0.14 75)` | nét và nền của lửa chuỗi |
| `der-nen`, `die-nen`, `das-nen` | `oklch(94.5% 0.03 255)`, `oklch(95% 0.03 350)`, `oklch(94.5% 0.035 165)` | nền đầu cột theo giống, ô chữ cái của từ |
| `gp-verb`, `gp-verb-nen` | `oklch(48% 0.16 35)`, `oklch(94% 0.04 45)` | động từ trong bài ngữ pháp |
| `gp-meo`, `gp-meo-nen` | `oklch(38% 0.09 165)`, `oklch(95% 0.035 165)` | ô Mẹo |
| `gp-chu-y`, `gp-chu-y-nen` | `oklch(43% 0.13 45)`, `oklch(94.5% 0.05 62)` | ô Chú ý |
| `gp-nho`, `gp-nho-nen` | `oklch(38% 0.13 255)`, `oklch(95% 0.028 255)` | ô Nhớ |
| `but-da` | `oklch(91% 0.1 88)` | nền bút dạ quang |

Chữ trên mỗi nền trên đều phải đạt 4,5:1 (thêm cặp vào `palette_check.py`). Không hình tròn: ô trình độ, công tắc, dãy chọn đều vuông bo.

## 10. File của phiên khác

- Phiên Nội dung và luyện tập đang giữ `screens/khoaHoc/*`, `screens/luyenTap/NguPhap.tsx`, `components/{KhoiNguPhap,VanBanMd}.tsx`, `lib/{md,khoaHoc}.ts`. Nhánh của phiên đó không có commit nào chưa lên `main` từ 21/12 và người dùng (23/12) giao thẳng các thay đổi này cho phiên Giao diện L: đã ghi ở mục Yêu cầu của `docs/phoi-hop.md`. Trước khi sửa mỗi file: `git fetch` và `git log origin/main..origin/work/lo-trinh-hoc-5 -- <file>`; có commit mới thì dừng, hỏi người dùng.
- Phiên Ví dụ tiếng Anh (kế hoạch, chưa có code) định sửa phần chọn tiếng ở `Hoc.tsx`, `TheTu.tsx`: 27a và 27f bỏ ba ô chọn tiếng trên thẻ từ, đã báo ở mục Yêu cầu.
- `ShellL.tsx`, `App.tsx`, `routes/api.php` (không đổi), `vi.ts`, `en.ts`: file dùng chung, chỉ thêm.

## 11. Bước 27i: các màn khác đã rà (việc nhỏ, mỗi việc một commit)

Fable đã xem ảnh CI của các màn dưới đây ngày 23/12. Mỗi việc kiểm lại trên code trước khi sửa (ảnh có thể cũ hơn code).

| # | Màn | Thấy gì | Sửa |
| --- | --- | --- | --- |
| 1 | Trình học từng bước | Trên tiêu đề có dòng nhỏ "K01A · Bước 2 · Từ vựng" lặp lại tiêu đề và thanh bước; ở bước bài tập có tới ba dòng nhỏ chồng nhau trước câu hỏi. | Bỏ dòng nhỏ (mã bài và số bước đưa vào tên đọc của thanh bước); bước bài tập còn một dòng yêu cầu, viết thường. |
| 2 | Trình học, link "Xem cả bài" | Tên không nói sẽ đi đâu. | Đổi thành nút icon mục lục có tên đọc "Xem cả bài trên một trang". |
| 3 | Phiên học thẻ (`/hoc`) | Điện thoại: thẻ nằm sát trên, giữa thẻ và nút "Lật thẻ" trống hơn nửa màn. | Căn thẻ vào giữa khoảng trống theo chiều dọc; từ đang học to thêm một cỡ. |
| 4 | Sổ tay | Câu mô tả dưới tiêu đề, sáu ô lọc hình viên thuốc xuống ba hàng. | Bỏ câu mô tả; ô lọc vuông bo, một hàng cuộn ngang (`overflow-y-hidden`). |
| 5 | Tra từ | Nhãn dài trên ô tìm, năm ô lọc viên thuốc hai hàng. | Nhãn thành `placeholder` kèm tên đọc; ô lọc như Sổ tay. |
| 6 | Bài đọc, Nghe (danh sách) | Banner ảnh có tên trang đè lên ảnh; ô lọc viên thuốc. | Tên trang xuống dưới ảnh hoặc ảnh nhỏ bên cạnh như trang Chủ đề mới; ô lọc vuông bo. |
| 7 | Danh sách bài ngữ pháp | 220 link liền nhau. | Gom theo chương, mở ra tại chỗ như lưới Chủ đề (7.1); giữ ô tìm. |
| 8 | Tên việc trong cả app | "Học tiếp", "Bắt đầu học", "Vào bài học" dùng lẫn cho lộ trình và thẻ. | Lộ trình luôn là "Học bài" ("Vào bài học", "Học tiếp bài {n}"); thẻ luôn là "Ôn thẻ" ("Ôn {n} thẻ", "Học {n} từ mới"). Soát `vi.ts`, `en.ts`. |
| 9 | Ngữ pháp, Bài đọc, Nghe, Viết, Nói (danh sách) | Dãy tab A1 … C2 (có nơi kèm "Mọi cấp") luôn hiện. | Theo mục 13: mặc định trình độ đang học, một nút `nut-cap` mở phiếu trình độ (phiếu có thêm "Mọi cấp" ở nơi đang có). |

**Màn Kỹ năng trong app (người dùng 23/12, 14:04: "bỏ chữ nhỏ"):** bỏ tên theo ngôn ngữ giao diện dưới "Hören", "Lesen", "Schreiben", "Sprechen" (vẫn đọc được bằng trình đọc màn hình), câu mô tả dưới tiêu đề và câu mô tả trong ô Prüfung. Nhãn "Nên luyện" giữ lại vì đó là gợi ý, không phải chú thích. Làm cùng 27a.

## 12. Không làm ở đợt này

Không đổi API ngoài `/toi`; không đổi cách chấm, lịch ôn, dữ liệu; không tạo file giọng đọc; không thêm ảnh bìa A2 đến C2 (đợt 13); không đụng trang quản trị, trang Gói, đề thi thử.


## 13. Trình độ: mặc định theo lộ trình, đổi bằng một menu ẩn (người dùng 23/12, 12:46)

- Không màn nào còn dãy tab hay dãy ô A1 … C2 hiện sẵn. Mặc định là **trình độ đang học**: cấp của chương mà lộ trình đang đề nghị học tiếp (`course.next`); chưa có thì `toi.level`; khách xem thử thì cấp thấp nhất có nội dung.
- Muốn xem cấp khác: bấm nút trình độ (`nut-cap`: tên cấp và mũi tên xuống) để mở phiếu trình độ. Thành phần dùng chung `components/PhieuTrinhDo.tsx`: lưới ba cột, mỗi ô cao 76px có tên cấp và một dòng nhỏ ("Đang học", số chương hoặc số từ, "Premium" kèm ổ khoá); ô đang chọn viền `ink`, nền `tim-tint`. Điện thoại là phiếu trượt từ dưới lên, từ 900px là hộp nhỏ.
- Lựa chọn chỉ có hiệu lực cho lần xem đó (nằm trên địa chỉ: `?cap=`, `?nhom=`), **không lưu**: lần sau vào lại vẫn về trình độ đang học. Việc đổi hẳn trình độ của mình chỉ có ở Lộ trình ("Học từ chặng này") và trong Cài đặt, mục Việc học.
- Áp dụng: Lộ trình (27c), Chủ đề (27g), các danh sách ở 27i việc 9. Danh sách đề thi thử xếp theo kỳ thi, không đổi.

## 14. Bước 27k: "cảm giác" khi chạm, nhất là trên điện thoại (người dùng 23/12, 12:46)

Làm ngay sau 27a vì các bước sau dùng lại. Chuẩn về số liệu là bản thử (`chung.css` phần cuối, `chung.js`).

| # | Việc | Chi tiết |
| --- | --- | --- |
| 1 | Chạm là thấy | Mọi thứ bấm được có trạng thái nhấn hiện trong 60ms: nút, ô, nhãn thu còn 0,95; dòng danh sách và thẻ lớn thu còn 0,98 và nền đậm lên `sunken`. Nhả ra thì nảy nhẹ 320ms, đường cong `cubic-bezier(.34, 1.56, .64, 1)` (thêm biến `--ease-lo-xo`). Hai lớp dùng chung trong CSS của giao diện L (`lb-nhan`, `lb-nhan-lon`), gắn vào nút, `NutLink`, dòng danh sách, ô chọn. `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`. Hiệu ứng rê chuột chỉ trong `@media (hover: hover)` để không dính lại sau khi chạm. |
| 2 | Rung nhẹ | `lib/rung.ts`: `rung('cham' \| 'chon' \| 'mo' \| 'dung' \| 'sai' \| 'xong')` gọi `navigator.vibrate` với 8ms; 12ms; 6-30-10; 10-40-12; 30; 12-60-12-60-24. Chỉ gọi sau khi người dùng đã chạm vào trang, bọc `try`. Dùng ở: đổi ô chọn, tab, mốc tốc độ, công tắc (`chon`); mở phiếu (`mo`); lật thẻ, vuốt sang chương hoặc từ khác, đổi mục ở thanh dưới (`cham`); chấm đúng, chấm sai ở phiên học và bài tập; đánh dấu sao (`dung`); xong phiên, xong bài (`xong`). Không rung ở link thường và khi cuộn. **Chỉ Android có**: Safari trên iPhone không có API rung (mẹo dùng ô công tắc đã bị chặn từ iOS 26.5), nên iPhone chỉ có phản hồi bằng hình; không cài thư viện vá. Cài đặt, nhóm Hiển thị: công tắc "Rung khi chạm", mặc định bật, chỉ hiện khi máy có `navigator.vibrate`. |
| 3 | Phiếu trượt từ dưới lên | `components/Phieu.tsx` cho mọi menu ẩn trên điện thoại: trình độ, tất cả chương, chế độ học (`ChonCheDo`), từ trong ảnh (`PhieuTu`), menu ba chấm của thẻ từ, phiếu chuỗi. Bo 22px hai góc trên, có vạch nắm; trượt lên 450ms; **kéo đầu phiếu xuống quá 110px hoặc vuốt nhanh thì đóng**, kéo ít thì bật lại; nền mờ theo tay. Bấm nền, nút Đóng, Esc đều đóng; tiêu điểm vào phiếu khi mở và trả về nút khi đóng; `role="dialog"`, `aria-modal`, giữ tiêu điểm trong phiếu, nội dung dài cuộn trong phiếu (`overscroll-behavior: contain`). Từ 900px: hộp 420px giữa màn, không kéo. Dựng trên hộp thoại đang có của `PhieuTu`, không viết hai bộ. |
| 4 | Thanh dưới | Một viên nền `tim-tint` duy nhất trượt tới mục đang mở (lò xo 500ms) thay cho nền riêng của từng mục; icon của mục đang nhấn thu còn 0,88. |
| 5 | Chuyển màn có hướng | Đổi mục ở thanh dưới: màn mới vào từ phía của mục đó (lệch 26px, mờ dần, 340ms). Vào sâu (danh sách sang chi tiết) vào từ phải, quay lại vào từ trái. Dùng `viewTransition` của React Router nếu bản đang dùng có và trình duyệt hỗ trợ; không thì một lớp CSS khi `pathname` đổi. Thanh trên và thanh dưới đứng yên. |
| 6 | Vuốt ngang có khớp | Dải chương ở Chủ đề (7.1). Thẻ từ: vuốt trái, phải để sang từ sau, từ trước, thẻ đi theo ngón tay; hai nút mũi tên vẫn còn. Dùng cuộn có khớp của trình duyệt, không tự tính quán tính. |
| 7 | Số và thanh "sống" | Thanh tiến độ đổi độ dài trong 400ms; ngôi sao nảy khi bật (450ms); lửa chuỗi nảy khi số tăng; nội dung đổi tại chỗ (đổi chương, đổi tab) mờ dần và nhích lên 10px. |
| 8 | Nút chính trong tầm ngón cái | Điện thoại, màn có một việc chính và dài hơn một màn (trang một chủ đề, trang chương, bài ngữ pháp): khi nút chính trôi khỏi màn thì một bản của nó dính ở đáy, ngay trên thanh dưới (`IntersectionObserver`), trượt lên 300ms. |
| 9 | Đang tải | Khung xương đúng hình nội dung thay chữ "Đang tải…" ở Hôm nay, Lộ trình, Chủ đề, trang một chủ đề. |

- Bật Giảm chuyển động thì mọi chuyển động ở trên tắt hẳn (đổi trạng thái tức thì), rung theo công tắc riêng.
- Không thêm âm thanh. Không thêm gói npm.
- Test: `rung` (máy không có API, chưa có thao tác, đã tắt trong Cài đặt, mẫu rung đúng theo tên); `Phieu` (mở, đóng bằng nền, Esc, nút; kéo 60px thì bật lại, kéo 150px thì đóng; trả tiêu điểm; không kéo được từ 900px); thanh dưới (chỉ số của viên nền theo đường dẫn); Giảm chuyển động.

## 15. Tiến độ và ghi chú khi làm (Opus)

- [x] **27a** (23/12): trang chủ, huy hiệu (`lib/huyHieu.ts`, `HIEN_HUY_HIEU`), ba ô chọn tiếng ở thẻ từ, cành theo mùa, thanh cuộn thừa, Markdown, chữ nhỏ ở màn Kỹ năng. Ba việc làm chung với bước sau vì cùng viết lại một màn: dòng tên chủ đề và link Xem tiến độ (việc 3, 4) cùng 27b; mục Chuỗi ngày (việc 5) cùng 27b; Lộ trình (việc 6) cùng 27c.
  - Hai nút mũi tên của dải chương ở trang chủ chuyển xuống dưới dải, vì hàng đầu khối không còn chữ.
  - Huy hiệu ẩn thì dòng "Huy hiệu mới" ở Hôm nay và ở màn Xong phiên cũng ẩn theo (link của nó dẫn tới khối đang ẩn). Bật lại cả ba bằng một hằng số.
  - Tắt cả ba thứ tiếng của nghĩa: thẻ từ nhắc bật lại và dẫn tới Cài đặt (trước nhắc bấm nút ở trên, nay nút không còn).
- [x] **27k** (23/12): `lib/rung.ts` (kèm nghe chung cho tab, ô chọn, công tắc), `lib/huongMan.ts`, `components/{Phieu,NutDinh,KhungXuong,HinhSao}.tsx`, khối CSS cuối `app.css` (`--ease-lo-xo`, `.lb-hang`, `.lb-nay`, `.lb-doi`, `.lb-bung`, `.lb-vao-*`, `.lb-vien`, `.lb-phieu`, `.lb-nut-dinh`), viên nền trượt ở thanh dưới, công tắc "Rung khi chạm" (lưu trên từng máy, khoá `lb-rung`).
  - Trạng thái nhấn viết một lần cho mọi `button`, `summary`, link có bo góc hoặc có chiều cao, nhãn bọc ô chọn; không phải gắn lớp vào từng nút. Thứ không muốn lún: lớp `lb-yen`.
  - Chuyển màn dùng lớp CSS theo `pathname` (không dùng `viewTransition` để thanh trên, thanh dưới chắc chắn đứng yên). Màn có phần cố định ở đáy (bài đọc, nghe, viết, nói, đề, hỏi AI) chỉ mờ dần.
  - Rung nhẹ (`cham`, `chon`) tự nhường khi cùng lần chạm đã rung kiểu khác.
  - `NutDinh`, `KhungXuong` mới có thành phần và test; gắn vào màn cùng bước viết lại màn đó (27b, 27c, 27d, 27g). Vuốt thẻ từ và menu ba chấm: 27f.
  - Test e2e chạy với Giảm chuyển động (`playwright.config.ts`, một dòng) để không chờ chuyển động.
- [x] **27b** (23/12): `components/{LuaChuoi,MuaDongBang,ThanhDoan}.tsx`, `screens/homNay/{KhoiBaiMoi,KhoiOnThe,OBieuTuong}.tsx`, `lib/{gioHoc,chuoiNgay}.ts`, `lib/anhNgay.ts` (`diemTrongKhung`, `xepNhan`), `AnhCuaNgay kieu="ngang"`, `ChonCheDo hang`, màu mới ở `tokens.css` (cả các màu cho 27c, 27d).
  - Máy chủ: `/toi` có `streak`, `streak_today` (`Chuoi::hocHomNay`); `/hom-nay` thêm `course.level` (trình độ đã chọn, null thì mời chọn) và `course.next.{level,no,lessons}` (`KhoaHocChuong::viTriBai`; phần không có khối nào, như Überblick, không tính là một bài). File việc ghi "chỉ đổi một chỗ" nhưng thanh đoạn và dòng "bài 3 trên 8" cần hai trường này.
  - Phiếu chuỗi lấy tuần này từ `/hom-nay` (đã có dải ngày), không gọi `/thanh-tich`; nút mua đóng băng tách ra `MuaDongBang`, chỉ hiện khi bật xu. Không có lượt đóng băng thì không nhắc tới đóng băng. Khối Tiến độ khi xu và huy hiệu đều ẩn thì không gọi `/thanh-tich` nữa.
  - App mở qua đêm: quay lại vào ngày mới thì tải lại `/toi` để lửa không còn sáng của hôm qua (`TaiKhoanProvider`).
  - Nhãn trên ảnh: thay vì chỉ ẩn nhãn sát mép, nhãn được đẩy vào cho đủ chữ và tránh nhau; vật bị cắt mất thì ẩn.
  - Nút Ôn và ô biểu tượng của nó dùng màu mực (nền tối là màu ngà), không dùng `tim`: ở nền tối `tim` trùng màu mơ của nút Vào bài học. Khối bài mới ở nền tối mang nền ấm `tim-tint`.
  - Khối Tiến độ: máy tính hai cột thẳng hàng với hai khối việc; bỏ câu "Dấu tích đỏ…" (giao diện L không có dấu tích), "đã thành quả" (hình cây cũ), rút ngắn mô tả Đường lên đỉnh.
  - Bật Giảm chuyển động: các hiệu ứng cũ (`lb-len`, `lb-bat`, `lb-reveal`…) cũng tắt hẳn thay vì mờ dần 200ms.
- [x] **27c** (23/12): `components/{TranNgang,PhieuTrinhDo,AnhBia}.tsx`, viết lại `screens/khoaHoc/{KhoaHoc,ChuongKhoaHoc,ChonTrinhDo}.tsx`, xoá `DuongDi.tsx` (hết nơi dùng); `ThanhDoan` nhận `xong: boolean[]` và dùng chung cho Hôm nay, Lộ trình, trang chương, trình học, bài xếp trình độ (xong màu mơ, đang học đậm nhất).
  - Nút "Học từ {trình độ}" nằm ngay ở khối tối khi đang xem chặng khác, không nằm trong phiếu: người dùng xem chặng rồi mới quyết, phiếu đã đóng. Khách và chặng bị khoá không có nút này.
  - Số trên dòng là số của chương (chương 13 là 13, không đếm lại từ 1 ở mỗi chặng). Chặng chưa có ảnh bìa (A2 trở lên) thì ô bìa mang số, dòng không lặp lại số nữa.
  - Điện thoại: nút "Học tiếp" xuống dòng riêng dưới tên chương để tên dài không bị ép.
  - Chương xong hết: nút chính là "Sang chương n", nút phụ "Ôn lại chương". Trang chương trên máy tính: giai đoạn 1, 2 cột trái, 3, 4 cột phải.
  - Phần không có khối nào (Überblick) chỉ tính là xong khi chương đã bắt đầu; trước đây chương chưa học đã có một bài xong.
  - Ngắt từ tiếng Đức: từ dưới 12 chữ không bị ngắt (`hyphenate-limit-chars`), tránh "Nachbarscha-ft".
- [x] **27d** (23/12): `lib/mauNguPhap.ts` (màu suy ra từ cấu trúc: cột động từ, cột và nhãn theo giống, nhãn ghi chú), `lib/soanMd.ts` (Markdown thành khối để vẽ), `components/nguPhap/*` (bảng, câu ví dụ có nút nghe, ô ghi chú, tiêu đề có số, thuật ngữ, chú giải màu); viết lại `VanBanMd`, `KhoiNguPhap`, trang bài trong `NguPhap.tsx`. Kiểm trên cả 216 khối ngữ pháp thật (595 bảng): không mất chữ nào ngoài nhãn đã đổi thành ô.
  - Làm thêm so với bảng ở mục 4, vì nội dung thật là đoạn dài trộn lời giảng tiếng Anh với câu tiếng Đức: câu tiếng Đức in nghiêng đứng riêng (sau dấu hai chấm, đầu đoạn…) tách thành dòng ví dụ có nút nghe, nghĩa trong ngoặc xuống dòng nhỏ; câu sai dẫn ra để tránh ("Not: …", "✗ …") thì giữ trong đoạn.
  - Bảng chia theo ngôi (ich, du, er…) tô mọi cột dạng động từ, không chỉ `haben`, `sein`; bảng vị trí có động từ in đậm thì tô theo chữ đậm ("**Stehst** | du"). Bảng mà cột nào cũng là động từ (Infinitiv, Präteritum, Partizip II) thì không tô, vì màu không giúp phân biệt.
  - Bảng rộng được xếp lại cho điện thoại: nhóm cột lặp chồng xuống dưới; bảng nhiều cột một hàng đổi hàng thành cột; bảng giống × hai, ba cách có bản đọc dọc dưới `md`. Bảng vẫn phải cuộn ngang thì có vệt mờ ở mép phải và nhận tiêu điểm bàn phím.
  - "Ô quy tắc" ở mục 4 không dùng: điểm có số trong dữ liệu thật là các phần của bài nên thành tiêu đề có số; danh sách có số thì số nằm trong ô màu mơ.
  - Bài B2 trở lên: dòng `*Fachwörter: …*` thành bảng thuật ngữ, `*In short: …*` thành ô Tóm tắt.
  - Bài của khoá học lấy tên bài học làm tiêu đề ("Guten Tag!") với nhãn cấp, chương, bài; API `/ngu-phap/{slug}` thêm trường `course` (`KhoaHocChuong::cuaBaiNguPhap`). Nút Hỏi AI thành ô hình cuối hàng tiêu đề.
  - Không gắn `NutDinh` vào trang bài: nút luyện nằm cuối bài, đọc tới cuối là thấy.
  - Làm luôn việc 1 và 2 của 27i (đầu trình học): bỏ dòng "K01A · Bước 2 · Từ vựng" (vào tên đọc của thanh), nút hình "Xem cả bài trên một trang", tiêu đề bước theo tiếng giao diện trùng chữ trên nút "Tiếp: …", trang ngữ pháp lấy tên điểm làm tiêu đề. Còn lại của việc 1: các dòng nhỏ trên câu hỏi ở bước bài tập.
  - `tools/xem-thu/lay_that.py`: nạp nội dung thật của khoá học vào trang xem thử (không commit dữ liệu).
- [x] **27e** (23/12): năm mốc tốc độ và đường về bài đang học.
  - Tốc độ: `lib/tocDo.ts` (một mốc chung, nhớ trên máy), `components/nghe/ChonTocDo.tsx` (dãy mốc, ô nền trượt, phím mũi tên), `NgheFile.tsx` (file âm thanh của khoá học, bài tập kèm dãy mốc). Có ở: Lời thoại, Chép chính tả, Nghe hiểu, bước Hội thoại, nút "Nghe lời thoại" ở trang cả bài và ở bộ câu hỏi nghe. Bài mẫu của Nói (`GhiNgheLai`) không theo mốc này vì màn đó không có dãy mốc.
  - Giọng máy không đổi tốc độ giữa câu được, nên bấm mốc mới thì đọc lại câu đang đọc ở mốc đó. Ở Chép chính tả, bấm một mốc là nghe ngay câu này ở mốc đó và ô đang gõ vẫn giữ bàn phím; Ctrl+Enter nghe chậm hơn mốc đang chọn một lần, không đổi mốc.
  - Bỏ câu nhỏ "Đọc bằng giọng có sẵn của máy bạn." ở các màn nghe; máy không có giọng Đức thì vẫn báo.
  - Nghe hiểu trên điện thoại: bỏ dải ảnh và câu hướng dẫn, tên bài và máy phát thành một khối nằm trọn trên khay câu hỏi (trước đây khay che mất nút phát ở máy thấp).
  - Đường về: `lib/duongVe.ts`, `components/NutVe.tsx`. Từ trình học và trang cả bài thì màn kế mang `?ve=`; giữa các màn khác thì mang trong trạng thái của lịch sử (`state.tu`, không hiện trên địa chỉ). Màn trước đứng ngay trước trong lịch sử thì nút quay lại lùi một bước, nên nút lùi của điện thoại không đưa ngược lại màn vừa rời.
  - Làm thêm so với mục 5.2: trang của bước Ngữ pháp nằm trên địa chỉ (`&t=2`) nên về đúng trang; phiên học mở từ chủ đề của bài thì xong phiên nút chính là "Về bài đang học"; trang cả bài mở từ một bước thì về đúng bước; `ShellL` không lên đầu trang khi lùi (trình duyệt trả lại chỗ đang cuộn), và luôn lên đầu trang khi vào từ trình học hay phiên học.
  - Để dành cho 27i: ba cách luyện của một bài nghe (Lời thoại, Chép chính tả, Câu hỏi) đang nối với nhau bằng link chữ ở đầu mỗi màn; nên thành một hàng tab chung.
- [x] **27f** (23/12): thẻ từ viết lại trong `screens/TheTu.tsx` (một thiết kế, bỏ nhánh giao diện cũ), `components/theTu/{GhiGon,PhieuCuaThe}.tsx`, `lib/{coMau,vuot,useNghe}.ts`, `components/noi/useGhiNghe.ts` (phần ghi âm dùng chung với `GhiNgheLai`), `components/LinkThe.tsx`.
  - Điện thoại 390 × 844: từ có hai câu ví dụ, một tiếng nghĩa thì lọt một màn; bật thêm tiếng thứ hai và câu dài thì câu ví dụ cuối thò xuống dưới thanh dưới khoảng 26px. Máy tính 1280 × 800: mọi thẻ thử đều lọt.
  - Cỡ chữ của từ co theo bề ngang cột (`100cqi` chia cho chữ dài nhất) nên từ dài không bị ngắt giữa chừng khi có ảnh bên cạnh; quá dài mới ngắt theo vần.
  - Nút micro chỉ có khi có bài mẫu (file của thẻ, hoặc máy có giọng tiếng Đức; giọng nạp trễ thì nút hiện sau). Bấm là ghi luôn. Áp dụng cho cả lúc máy chấm phát âm đang bật và cho nút đọc theo ở câu ví dụ. Bảng điểm phát âm vẽ lại: điểm chung là một ô số, từ sai là nhãn có màu, bấm thì xem điểm từng âm.
  - Báo lỗi gom về một chỗ trong phiếu ba chấm, hỏi "Lỗi nằm ở đâu?" (từ, hay câu ví dụ nào); trước đây mỗi câu ví dụ có một nút riêng. Thẻ đang tạm ngưng có một dòng kèm nút Học lại ngay trên thẻ.
  - Vuốt ngang (thẻ theo ngón tay), phím mũi tên và hai nút trên cùng đều sang từ trước, từ sau; hai thẻ bên cạnh tải sẵn. Tab Ngữ pháp không hiện khi thẻ không có gì để nói (câu, cụm từ).
  - Mọi link mở thẻ từ dùng `LinkThe` nên nút quay lại ở thẻ về đúng nơi đã mở (Tra từ, Sổ tay, Bộ thẻ, câu đang đọc…), trước đây luôn về chủ đề.
  - Mốc tốc độ nghe (27e) nới từ 40 lên 44px cho đủ chỗ chạm.
- [x] **27g** (23/12): trang Chủ đề và Giao tiếp mỗi lúc một chương (`components/CayChuDe.tsx`, `components/chuDe/{BiaLon,DaiChuong,DanhSachChuong,DongChuDe}.tsx`, `lib/cayChuDe.ts`), trang một chủ đề mới (`screens/ChuDe.tsx`, `components/chuDe/{ThanhThuoc,NutHoc,OTu}.tsx`, `components/DayLoc.tsx`).
  - Chương mở sẵn do máy chủ trả: `/chu-de?bo=vocab` thêm `current: {group, parent}` (`KhoaHocChuong::chuDeDangHoc`, chương lộ trình đề nghị học tiếp). Chưa học lộ trình thì theo chủ đề đang học dở như trước.
  - Dải bìa trên điện thoại rộng 60% màn (bản mẫu ghi 76%): để cả màn, gồm nút Học tiếp, lọt trên 844px. Quán tính và chỗ dừng là của trình duyệt; bìa vào giữa thì chọn chương đó. Địa chỉ chỉ ghi sau khi ngừng đổi 250ms và thay tại chỗ, nên nút lùi của điện thoại ra khỏi trang chứ không lùi qua từng chương.
  - Nhóm gom theo chủ đề ("Wortschatz nach Themen", "Wörter mit Präpositionen", Giao tiếp) mượn 23 ảnh đang có hợp nghĩa (`lib/bia.ts`, bảng `MUON`); mục không có ảnh hợp thì là ô sọc màu mơ với số. Số trên ô là số chương của lộ trình; mục từ thêm là dấu "+".
  - Chủ đề cần gói: bấm thẳng tới màn Gói (trước đây vào trang chủ đề rồi mới báo).
  - Trang một chủ đề: nút học ghi đúng việc sẽ làm ("Ôn 7 · học 10 từ mới"); bảy chế độ nằm trong phiếu. Thanh công cụ dính dưới thanh trên: kính lúp mở ô tìm và một hàng ô lọc vuốt ngang (chỉ bày mức, cấp, loại từ đang có từ), con mắt che nghĩa bằng một chạm.
  - Đang che thì chạm cả ô để hiện (ô không đổi chiều cao, danh sách không nhảy), chạm nữa mới mở thẻ.
  - Màu "đang học" ở nền tối là màu mơ nhạt nửa, vì ở nền tối `pen` và `nhan` gần giống nhau.
  - Trang Bộ thẻ dùng chung thanh ba màu và nút học này; danh sách thẻ của Bộ thẻ còn là bảng cũ, sẽ xem ở 27i.
  - CSDL của test e2e không có chương nào của lộ trình trong cây chủ đề, nên test vuốt dùng cây giả (`giao-dien-l.spec.ts`, `cayChuDeGia`).
- [x] **27h** (23/12): Cài đặt sáu nhóm trong `screens/caiDat/*` (`CaiDat.tsx` là khung và danh sách, `nhom.ts` là sáu nhóm và giá trị đang đặt), `components/{DayChon,CongTac}.tsx`, `lib/khopMan.ts`.
  - Điện thoại và máy tính bảng dọc: `/cai-dat` là danh sách, `/cai-dat/:nhom` là một nhóm. Từ 56rem: hai cột, danh sách đứng yên, mặc định mở Hiển thị; đổi nhóm không chuyển màn, tiêu điểm bàn phím ở lại danh sách. Địa chỉ nhóm lạ, hay nhóm tài khoản này không có, thì về danh sách.
  - "Theo máy" ở mục Giao diện: `theme = 'auto'` trong `prefs` của `user_settings` (không có migration), đổi theo máy ngay khi máy đổi sáng hay tối; đoạn mã đầu trang (`app.blade.php`) cũng hiểu `auto` nên không nháy màu.
  - Nhóm hiện theo loại tài khoản: khách và lúc mất mạng không có Nhắc học, Gói và tài khoản. Các link cũ dạng `#` là mã tự sinh của trình duyệt nên không có gì để chuyển; link từ thẻ từ tới mục Nghĩa hiện trên thẻ nay dẫn tới `/cai-dat/viec-hoc`.
  - Có hai "trình độ" trong dữ liệu: trình độ của lộ trình (nằm ở ô Trình độ, đổi bằng phiếu) và trình độ tự khai chỉ AI dùng; cái thứ hai chuyển vào khối AI, tên mới "AI giải thích theo trình độ".
  - Lưu xong chỉ có một dòng nhỏ cuối nhóm; lưu hỏng thì có thanh đỏ dính trên đầu, kèm nút thử lại. Không tải được phần Nhắc học thì có câu báo và nút "Thử lại" (trước đây khối biến mất).
  - Mục lục trang dài (`MucLucTrang`) hết nơi dùng nên xoá.
  - Sửa thêm ở thẻ từ (27f): thẻ có `overflow-hidden` nên khi bảng tra chữ mở ra dưới mép thẻ, trình duyệt cuộn bên trong thẻ và đẩy mất tên từ, hàng nút. CI báo dưới dạng `target-size`; bỏ lớp đó là hết.
- [x] **27i** (23/12), phần 1: các danh sách. `components/thuVien/*` (`TrangThuVien`, `KhoiTiep`, `DauThuVien`, `ChonCapXem`, `OTim`), `components/chuDe/{XemChuong,DongMuc}.tsx`, `lib/{capXem,theoChuong,dongTu}.ts`, `components/nghe/DauNghe.tsx`, `screens/luyenTap/{DanhSachNguPhap,DongTu}.tsx`.
  - Đọc, Viết, Nói, Bộ đề nói, Đọc theo, Đề luyện: trên cùng là bài nên làm lúc này với nút chính của trang, dưới là mọi bài của trình độ đang xem, một dòng một bài. Nghe, Ngữ pháp: mỗi lúc một chương như trang Chủ đề.
  - Trình độ mở sẵn do máy chủ trả (`meta.current` ở `index` của mười controller); đổi trong phiếu, ghi trên địa chỉ (`?cap=`), không lưu. Nút quay lại ở từng bài về đúng trình độ đang xem.
  - Lời thoại, Chép chính tả, Câu hỏi của một bài nghe là một hàng tab chung (việc để dành từ 27e); Rút từ vựng, Sửa lời thoại nằm trong phiếu ba chấm.
  - Bảng động từ: ba dạng ba màu, tiền tố tách có màu, điện thoại xếp ba dạng thành ô nên không kéo ngang.
- [x] **27i** (23/12), phần 2: phiên học và các màn tra cứu.
  - Phiên học thẻ (`screens/hoc/{CardL,KhungTheL,PhienLuyen,chung}.tsx`, `components/theTu/TuLon.tsx`): thẻ cao gần hết khoảng giữa hai thanh, từ ở giữa thẻ và trượt lên khi lật (`lb-the-hoc`, `lb-gian`, `lb-anh-hoc`, `lb-mo` ở `app.css`). Bốn nút chấm bốn màu cố định (đỏ, cam, xanh lá nền đặc, xanh dương). Đúng xanh, sai đỏ, gần đúng cam ở mọi chế độ. Bỏ: tên chủ đề trên thẻ, câu "Tự nhớ nghĩa…", câu hỏi trên hàng nút chấm từ thẻ thứ hai, phần đáp án lặp lại đề. Hết nhánh giao diện cũ (`CardCu`, `KhungTheCu`).
  - Tra từ, Sổ tay, Câu sai, Bộ thẻ: `components/theTu/DongThe.tsx` (cùng dáng ô từ của trang chủ đề, bấm cả ô), `components/{PhanTrang,DongPhieu}.tsx`. Tra từ: từ khớp đúng chữ là một ô lớn đủ dạng, nghĩa, ảnh; hàng lọc chỉ hiện khi có hơn một kết quả; nút micro ở danh sách bỏ (chấm phát âm nằm ở thẻ từ). Câu sai: mỗi câu một ô, hàng đỏ và hàng xanh; "Đã hiểu" đổi ô thành dòng Hoàn tác ngay tại chỗ. Bộ thẻ: dòng như một chủ đề; viết thẻ, sửa thẻ, đổi tên, xoá đều trong phiếu; viết xong form trống lại để viết tiếp.
  - Ảnh hôm nay (`screens/AnhHomNay.tsx`): máy tính ảnh bên trái, nút học và các từ bên phải, xem hết trong một màn. Nhãn trên ảnh lớn cũng dùng `xepNhan`: nhích sang chỗ trống gần nhất theo cả bốn phía, phải đi quá 72px thì ẩn (danh sách bên dưới luôn đủ từ). Điện thoại nhãn chỉ có chữ Đức.
  - Chữ ra khỏi ảnh ở hai chỗ cuối cùng còn sót trong app học: phiếu chặng leo núi (`PhieuChang`, dùng `Phieu` chung) và đầu màn Xong phiên, Xong bài (`MungXong`). Còn màn Gói (đợt 17c, đã duyệt riêng) có tên gói trên ảnh nền tối.
  - Bài tập (`ChayBai`): một dòng yêu cầu làm tiêu đề, tiếng Đức đậm rồi tiếng Anh; không có lời dặn thì là tên dạng bài. Tên bộ chỉ hiện khi lượt trộn nhiều bộ. Bước bài tập của trình học: ảnh, con số lớn, dấu tích; bỏ dòng lặp "Đã làm xong" ở thanh dưới.
  - Mỗi màn một nút màu mơ (`LOP_NUT_CHINH`, `NUT_AI`, `NUT_CHINH` của viết, chép chính tả): trước đây các màn viết, nói, chép chính tả, AI, góp ý, bài tập có nút chính màu mực. Nút AI nằm trong màn đã có nút chính khác thì dùng `NUT_AI_CANH` (nền mực). Chép chính tả: chưa gõ thì nút màu mơ là Nghe, đã gõ thì là Kiểm tra. Thanh tiến độ ở mọi nơi là `nhan-strong` trên `line`.
  - Tên việc (việc 8): lộ trình là "Vào bài học", "Học tiếp"; thẻ là "Ôn", "Học từ", "Học câu", "Học thêm". Không còn "Học tiếp" cho thẻ.
  - Bộ đếm ký tự ở ô hỏi AI và form góp ý chỉ hiện khi đã dùng 80% chỗ (trình đọc màn hình luôn đọc được).
  - Chưa làm lại, chỉ đổi nút và bỏ chữ thừa: màn làm bài Viết, Nói, Hỏi AI, Góp ý, Trợ giúp. Các màn này gọn và không rối, nhưng còn trơn; muốn có ảnh thì cần bản mẫu riêng.
