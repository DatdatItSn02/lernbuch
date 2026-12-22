# Giao diện L, đợt 18: làm lại các màn luyện tập (ô điền, Nghe, Đọc, Nói)

Viết 22/12/2026 (Fable), nhánh `work/giao-dien-l`. Chưa làm code. Người làm: Opus, khi người dùng gửi "Làm đợt 18a…" (rồi 18b…).

**Người dùng 22/12 (06:48), kèm 10 ảnh chụp điện thoại:** "lên kế hoạch làm lại toàn bộ giao diện các trang sau cho đẹp và ưu tiên cải thiện ux ui. khi có ô cần điền thì trên giao diện điện thoại hãy làm cho nút hoàn tất nằm ở trên bàn phím […] bài nghe hãy làm hiệu ứng để biết đoạn nghe đang tới đoạn nào. bài đọc các câu hỏi sau bài phải được trả lời theo từng câu thay vì trả lời hết một lần, các phần điền câu chưa có các nút để gõ ký tự đặc biệt của tiếng đức, các từ gạch chân trên bài có từ thì bấm vào không có nghĩa còn có từ bấm vào thì có 2 3 nghĩa giống nhau như bị double từ vựng. bài nói chưa có mic để nói […] hãy kiểm tra các vấn đề trên cả điện thoại, ipad, máy tính".

**Bản mẫu:** `design/mau/luyen-tap.html` (bốn màn điện thoại, một màn máy tính bảng; bấm thử được: gõ, phím ä ö ü ß, Kiểm tra, phát hội thoại, tra chữ, trả lời từng câu, micro). Bàn phím là hình vẽ; giọng đọc và micro giả lập bằng đồng hồ. Đóng gói để gửi: `python3 design/mau/dong_goi.py design/mau/luyen-tap.html <đích>`.

## 1. Đã rà được gì (nguyên nhân từng vấn đề)

| Vấn đề người dùng nêu | Nguyên nhân trong code | Đợt |
| --- | --- | --- |
| Nút Kiểm tra bị bàn phím che | Nút nằm trong dòng chảy trang, dưới ô gõ; `app.blade.php` chưa có `interactive-widget`; không màn nào theo dõi `visualViewport` | 18a |
| Ô điền ở Đọc, Nghe hiểu, Viết không có phím ä ö ü ß | Phím chỉ có ở `ChayBai.tsx` và `PhienLuyen.tsx` (mỗi nơi một bản `CHU_DAC_BIET`, bảy phím, xuống hai hàng); `CauHoiTracNghiem.tsx`, `ChepChinhTa.tsx`, `viet/*`, `CauHoiMo.tsx` không có | 18a |
| (Thấy trong ảnh, người dùng chưa nêu) bàn phím đang là "Tiếng Việt" | Gõ Telex biến `ee`, `aa`, `oo`, `w`, `dd` thành `ê`, `â`, `ô`, `ư`, `đ`: câu trả lời tiếng Đức sai mà người học không biết vì sao | 18a |
| Bài nghe không biết đang tới đâu | `BuocHoiThoai.tsx`: "Nghe cả hội thoại" (`DocLoiThoai`) không báo dòng đang đọc. `LoiThoai.tsx` có tô dòng (`bg-tim-tint`) nhưng không có mức chữ, danh sách bị nhốt trong `max-h-[50vh]` | 18b |
| Câu hỏi bài đọc phải trả lời hết mới nộp | `CauHoiTracNghiem.tsx` là một `<form>` nộp một lần; `BaiDoc::chamCauHoi` từ chối khi thiếu câu ("Cần trả lời đủ mọi câu hỏi") | 18c |
| Ghép cặp chọn trùng được (ảnh 3: hai dòng cùng "Sie kommt aus Potsdam.") | `<select>` không khoá lựa chọn đã dùng, chỉ có câu nhắc "Mỗi lựa chọn chỉ dùng một lần" | 18c |
| Bấm chữ ra hai, ba nghĩa giống nhau | `TraTu::traChu` trả tối đa 3 **thẻ**; cùng một từ có thẻ ở gói khoá học (`lw-v-…`) và gói `tu-chu-de`, không gộp | 18d |
| Bấm chữ không có nghĩa ("bin", "Kreuzberg") | Chỉ tra `word_forms` và cắt đuôi động từ có quy tắc (`DUOI_DONG_TU`); không có dạng bất quy tắc (bin, ist, hat, war…), dạng gộp (im, zum…), tên riêng | 18d |
| Bài nói chưa có mic | `BoDeNoiChiTiet.tsx` (60 bộ đề thi) không có micro, chỉ tự chấm. `BaiNoi`, `NoiDai`, `NhomDocTheo` có micro nhưng chỉ khi chấm phát âm đang bật (`CheDoPhatAm::cua()` khác `off`) và trình duyệt có `SpeechRecognition`; không thì chỉ còn dòng chữ "tạm tắt" | 18e |
| Máy tính bảng, máy tính | Mọi màn luyện tập là một cột hẹp (`Sheet`), bài đọc và câu hỏi nối dọc nên phải cuộn lên xuống để tìm dẫn chứng (ảnh CI `doc-lernweb-bai-may-tinh`). Playwright chỉ có hai cỡ `may-tinh` 1280 và `dien-thoai`; chưa có cỡ máy tính bảng | 18c, 18f |

Chưa kiểm được (ghi rõ để người làm không coi là đã kiểm): hành vi thật của bàn phím trên iPhone và iPad; cài đặt chấm phát âm đang bật hay tắt trên web thật; người dùng đã mở màn Nói nào.

## 2. Quy tắc chung của đợt

- Giữ token và thành phần của giao diện L (`DESIGN.md`): nút chính nền `nhan`, nút tiếp nền `tim`, đúng `ok`, sai `pen`, không màu mới ngoài `--ok-tint`, `--sai-tint` (thêm vào `design/tokens.css` nếu chưa có, kiểm tương phản cả bản tối).
- Không đổi luật chấm, không đổi điểm đã lưu, không xoá dữ liệu (thẻ trùng chỉ gộp lúc hiện).
- Chữ trong code qua i18n (`vi.ts`, `en.ts`); vùng bấm tối thiểu 44px; mọi hiệu ứng tắt khi `prefers-reduced-motion`.
- Thứ tự 18a, 18d, 18c, 18b, 18e, 18f (18c cần 18a). **Người dùng 22/12 (08:42): không đưa từng đợt lên `main`; làm xong tới đợt cuối (18f) rồi mới đưa cả đợt 18 lên một lần.** Không hỏi lên `main` sau từng đợt con. Cách làm từng đợt cho gọn: mục 12.
- File của phiên Nội dung và luyện tập (`screens/luyenTap/ChayBai.tsx`, `screens/khoaHoc/hocBai/*`): xem mục 9 trước khi sửa.

## 2b. Hình ảnh và chuyển động (lượt 2)

**Người dùng 22/12 (07:02), sau khi xem bản mẫu lượt 1:** "tôi thấy chức năng thì bạn làm đúng nhưng giao diện còn quá nhàm chán". Chức năng ở các mục 3 đến 8 giữ nguyên; bản mẫu `design/mau/luyen-tap.html` đã vẽ lại. Phần hình ảnh làm theo bản mẫu lượt 2 và các điều sau (chỗ nào khác mô tả ở mục 3 đến 8 thì theo mục này):

1. **Mỗi màn mở bằng một cảnh** (`.canh` trong bản mẫu) nền `box`: ảnh bìa có sẵn (`bia('lt-bai-tap')`, `bia('lt-doc')`, `bia('lt-noi')`, bài của khoá học thì `biaChuong`) chỉ là **một dải cao 104 đến 150px ở trên cùng**, tối dần ở mép trên và tan hẳn vào nền `box` ở mép dưới. **Không chữ nào nằm trên ảnh** (người dùng 22/12, 07:09: "hình background làm cho khó đọc chữ"): nhãn, tên bài, đề bài, dãy ô số đều bắt đầu từ mép dưới của dải ảnh, trên nền `box` trơn, chữ `on-box`. Trên ảnh chỉ có nút đóng hay quay lại (ô vuông 44px nền `box` 78%) và vạch tiến độ. Ảnh hiện dần và thu từ 112% về 100% một lần. Ảnh lỗi thì cảnh là khối `box` trơn. Test: mép trên của khối chữ không cao hơn mép dưới của ảnh.
2. **Ô điền (18a):** đề bài nằm trên cảnh. Đề là dãy số thì mỗi số một ô; gõ tới chữ thứ mấy thì ô thứ ấy lật sang nền `nhan` (chỉ đếm số chữ đã gõ, không báo đúng sai trước khi chấm); dưới ô gõ có "n/8 số". Chấm xong: ô đúng nền `ok`, ô sai nền `pen` và rung nhẹ; dưới ô gõ là dòng sửa từng chữ (chữ sai gạch, chữ đúng ghi cạnh, như Chép chính tả); dải kết quả trên bàn phím nền `ok` ("Chính xác") hoặc `box` ("Đúng 6/8 số"), nút "Tiếp" nền `nhan`. Đúng hết thì giấy rơi trong cảnh, phía sau chữ (cơ chế của `MungXong`, đợt 12). Đề không phải dãy số: cảnh chỉ có đề bài chữ lớn, không có dãy ô; câu trả lời nhiều chữ vẫn có dòng sửa từng chữ. Phím ä ö ü ß có viền đáy dày 3px, bấm thì lún.
3. **Nghe (18b) là màn tối kiểu lời bài hát**, luôn nền `box` ở cả bản sáng và bản tối: các câu xếp dọc, phông Display 1,25rem, mờ 38%; câu đã đọc mờ 62%; câu đang đọc lên 1,75rem màu `on-box`, chữ đã đọc sáng, **chữ đang đọc có nền `nhan` chữ `ink`**, bản dịch mở ra ngay dưới câu đang đọc (không còn công tắc). Tên người nói là ô vuông chữ cái 22px (người thứ hai nền `nhan`). Máy phát nền `box-2` bo trên 20px: vạch từng câu màu `nhan`, nút phát là ô vuông 60px bo 20px nền `nhan`, cạnh đó chín cột nhịp nhảy khi đang phát, ô tốc độ. Không dùng bong bóng trò chuyện, không ảnh đại diện tròn.
4. **Đọc (18c, 18d):** cảnh ảnh thấp (150px), chữ đầu bài lớn (Display 3,4rem, màu `ink`). Chữ đang tra có nền `nhan`; thẻ tra nền `box`, từ 1,5rem, mạo từ màu `nhan`, nghĩa dưới một vạch kẻ. Ngăn kéo câu hỏi: "Câu i/n" kèm vạch đoạn (đúng `ok`, sai `pen`, đang làm `ink`); câu hỏi phông Display; lựa chọn là ô có nhãn vuông A, B, C (chọn thì nhãn nền `ink`; chấm xong nhãn thành dấu tích nền `ok` hoặc dấu gạch chéo nền `pen`), rê chuột thì ô nhích sang phải 3px. Câu dẫn chứng được tô như bút dạ quang chạy từ trái sang phải trong 0,7 giây. Kết quả cuối là số lớn 3rem "3/4 câu đúng".
5. **Nói (18e):** thẻ gợi ý là bốn thẻ giấy có vạch `nhan` phía trên, nghiêng lệch nhau từ −4° đến 3° (rê chuột thì thẳng lại và nhấc lên). Khối thu âm nền `box` bo 20px: đồng hồ Display 2,25rem "0:08 / 1:30", dải sóng âm 44 cột màu `nhan` chạy theo mức âm thật (`AnalyserNode`), nút lớn ngang hết khối "Bấm để nói" nền `nhan`, đang ghi thì thành "Dừng" nền `on-box`, có chấm vuông "Đang ghi" nhấp nháy. Xong: hai dòng "Bài của bạn" và "Bài mẫu", mỗi dòng một nút phát vuông nền `tim` và hình sóng của bản ghi; khi phát, các cột đã qua đậm lên. Không micro tròn, không vòng lan.
6. **Máy tính bảng, máy tính:** cảnh ảnh nằm đầu cột bài; cột câu hỏi nền `sheet`, câu hỏi 1,375rem.
7. **Chuyển động chung:** nội dung dưới cảnh hiện dần lần lượt (trượt lên 14px, lệch nhau 60 ms, chỉ lúc mở màn); nút chính nhấc 2px khi rê chuột; mọi thứ tắt khi `prefers-reduced-motion` (chỉ còn đổi màu). Không dùng `pen` ngoài việc chấm (ô sai, vạch câu sai, chữ bị gạch); không ghép `tim` với `nhan` trên cùng một nút.

**Người dùng 22/12 (07:14), sau khi xem bản mẫu lượt 3: "duyệt".** Bản mẫu `design/mau/luyen-tap.html` ở commit `767bd4ab` là bản đã duyệt; làm theo bản đó và mục 2b.

## 3. Đợt 18a: thanh nhập trên bàn phím, phím ký tự Đức ở mọi ô

Bản mẫu màn 1 (điện thoại) và màn 5 (máy tính).

1. **Thanh nhập** `components/ThanhNhap.tsx`: một hàng, trái là bốn phím `ä ö ü ß` và phím chữ hoa (bật thì thành `Ä Ö Ü ẞ`, gõ một chữ xong tự tắt), phải là nút chính của bước (nhãn do màn truyền: "Kiểm tra", "Xong", "Tiếp"). Sau khi chấm, thanh đổi thành dải kết quả (đúng, sai kèm đáp án) có nút "Tiếp", vẫn nằm trên bàn phím.
   - Hiện khi ô gõ tiếng Đức đang được chọn và máy là màn chạm (`matchMedia('(pointer: coarse)')`) hoặc bàn phím ảo đang mở. Lúc đó thanh điều hướng dưới của `ShellL` ẩn đi.
   - Bấm phím trên thanh không được làm mất con trỏ: `onPointerDown={(e) => e.preventDefault()}`, chèn tại `selectionStart`.
   - Máy có bàn phím cứng (không chạm): không có thanh; bốn phím và phím chữ hoa nằm một hàng ngay dưới ô, nút chính có nhãn phím `Enter` (như `ChayBai` hiện nay).
2. **Bám bàn phím:**
   - `resources/views/app.blade.php`: `<meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">` (Chrome Android thu khung trang khi bàn phím mở, nên phần tử `fixed bottom-0` tự nằm trên bàn phím).
   - iOS không theo thẻ trên: hook `lib/banPhim.ts`

   ```ts
   /** Chiều cao phần bị bàn phím ảo che (px); 0 khi không có. Ghi vào --day-ban-phim trên <html>. */
   export function useBanPhim(): number {
       const [cao, setCao] = useState(0);
       useEffect(() => {
           const vv = window.visualViewport;
           if (!vv) return;
           const tinh = () => {
               const c = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
               document.documentElement.style.setProperty('--day-ban-phim', `${c}px`);
               setCao(c);
           };
           vv.addEventListener('resize', tinh);
           vv.addEventListener('scroll', tinh);
           tinh();
           return () => {
               vv.removeEventListener('resize', tinh);
               vv.removeEventListener('scroll', tinh);
               document.documentElement.style.removeProperty('--day-ban-phim');
           };
       }, []);
       return cao;
   }
   ```

   Thanh: `fixed inset-x-0 bottom-[var(--day-ban-phim,0px)] z-30`. Khi ô được chọn, cuộn ô vào giữa phần còn thấy (`scrollIntoView({ block: 'center' })` sau khi bàn phím mở xong).
3. **Thuộc tính ô gõ tiếng Đức** (gom vào `components/OGoDuc.tsx`): `lang="de"`, `autoComplete="off"`, `autoCapitalize="off"`, `autoCorrect="off"`, `spellCheck={false}`, `enterKeyHint="done"` (ô nhiều dòng: `"enter"`), Enter để chấm. Dải mật khẩu, thẻ, địa chỉ của Chrome phía trên bàn phím (thấy trong ảnh) là của trình duyệt, trang không tắt hẳn được; `autoComplete="off"` là mức làm được.
4. **Nhắc bàn phím tiếng Việt:** câu trả lời có `ă â ê ô ơ ư đ` hoặc dấu thanh thì hiện một dòng dưới ô: "Câu trả lời đang có dấu tiếng Việt. Hãy đổi bàn phím sang Deutsch hoặc English rồi gõ lại." Không tự sửa chữ, không chặn chấm. Hàm `coDauTiengViet(chu)` ở `lib/banPhim.ts` (chuẩn hoá NFD, bỏ `a/o/u + U+0308` trước khi tìm `U+0300–0309`, `U+031B`, `U+0323`, `đ`).
5. **Nơi dùng:** `ChayBai.tsx` (`OGo`, câu viết), `hoc/PhienLuyen.tsx` (Gõ, Câu), `nghe/ChepChinhTa.tsx`, `CauHoiTracNghiem.tsx` (ô `gap`), `viet/{BieuMau,VietLai,BaiViet}.tsx`, `doc/CauHoiMo.tsx`, `noi/NoiDai.tsx` (ô chép), `khoaHoc/XepTrinhDo.tsx` nếu có ô gõ. Bỏ hai bản `CHU_DAC_BIET`, dùng một bản ở `ThanhNhap`.
6. **Test:** `lib/banPhim.test.ts` (giả `visualViewport`: cao 300 thì biến CSS là 300px, gỡ thì xoá; `coDauTiengViet('für')` sai, `('tê')`, `('đa')`, `('muốn')` đúng); `ThanhNhap.test.tsx` (chèn đúng vị trí con trỏ, chữ hoa một lần, không mất focus, không hiện khi con trỏ chuột); mỗi màn một ca "có phím ß và nút chính"; e2e điện thoại: chọn ô thì thanh hiện, bấm `ß` rồi "Kiểm tra" chấm được, axe đạt.
7. **Việc của người dùng sau khi lên web:** thử trên Chrome Android, Safari iPhone, Safari iPad (bàn phím nổi và bàn phím tách) xem thanh có nằm sát trên bàn phím không.

## 4. Đợt 18b: bài nghe có dòng đang đọc

Bản mẫu màn 2.

1. **Máy phát báo vị trí:** `lib/mayGiongMay.ts` thêm `onCau(i)` (bắt đầu đọc dòng i) và `onChu(i, viTriKyTu)` lấy từ `SpeechSynthesisUtterance.onboundary` khi trình duyệt có bắn (Chrome máy tính, Safari có; Chrome Android thường không). Bài có file âm thanh hay YouTube: dòng theo `start_ms`, `end_ms` đã có.
2. **Hiện:** dòng đang đọc viền `ink`, nổi nhẹ, có ô vuông nhấp nháy cạnh tên người nói; dòng đã đọc mờ 80%, dòng chưa tới mờ 50% (chỉ khi đang phát). Trong dòng đang đọc, chữ đã đọc màu `ink` đậm, chữ chưa tới `ink-2`. Không có `onboundary` thì chia đều thời lượng ước tính của dòng (số ký tự × 65 ms ÷ tốc độ) cho các chữ; có `end_ms` thì chia đều khoảng `start_ms…end_ms`.
3. **Tự cuộn** dòng đang đọc vào giữa (`scrollIntoView({ block: 'center' })`); người học vừa tự cuộn trong 3 giây gần nhất thì không giành lại.
4. **Máy phát dính đáy** `components/nghe/MayPhatDay.tsx`: câu trước, phát hoặc dừng (nút tròn nền `tim`), câu sau, "Câu i/n", tốc độ `1×` hoặc `0,75×`, hàng vạch mỗi dòng một vạch đầy dần. Bấm một dòng là nghe từ dòng đó. Phím: Space phát hoặc dừng, mũi tên trái phải đổi câu (giữ phím tắt cũ của `LoiThoai`).
5. **Nơi dùng:** `khoaHoc/hocBai/BuocHoiThoai.tsx` (thay `DocLoiThoai` và các nút loa từng dòng; công tắc "Hiện bản dịch" vào đầu màn), `nghe/LoiThoai.tsx` (bỏ khung `max-h-[50vh]`, dùng cùng kiểu dòng), `nghe/NgheHieu.tsx` phần nghe trước câu hỏi. `ChepChinhTa` không hiện chữ (đang chép) nên chỉ thêm vạch tiến độ của câu đang nghe.
6. **Test:** máy phát giả bắn `onCau`, `onChu`: lớp `nay` chuyển đúng dòng, số chữ đã đọc tăng; không có `onboundary` thì ước tính chạy bằng đồng hồ giả; bấm dòng 3 thì phát từ dòng 3; `prefers-reduced-motion` không có `translate`; lỗi: máy không có giọng Đức thì vẫn hiện câu báo hiện có, không tô dòng nào.

## 5. Đợt 18c: Đọc và Nghe hiểu trả lời từng câu, hai cột trên màn rộng

Bản mẫu màn 3 (điện thoại) và màn 5 (máy tính bảng, máy tính).

1. **Máy chủ:** thêm `POST /api/v1/doc/{id}/kiem-cau` và `POST /api/v1/nghe/{id}/kiem-cau`, thân `{question_id, choice | order | pairs | text}` (cùng khuôn một phần tử của `answers` hiện nay). Trả `{correct, answer, evidence, type, items?}` của một câu, **không ghi gì**. Tách phần chấm một câu khỏi `BaiDoc::chamCauHoi` để hai đường dùng chung. Giới hạn 60 lần mỗi phút mỗi người. Đường `tra-loi` giữ nguyên: câu cuối xong thì app gửi đủ mọi câu như cũ để lưu điểm (máy chủ chấm lại, điểm lưu là điểm của máy chủ).
2. **App:** `components/CauHoiTungCau.tsx` thay `CauHoiTracNghiem` ở `BaiDoc` và `NgheHieu` (giữ file cũ tới khi không còn nơi dùng):
   - Mỗi lúc một câu; hàng chấm nhỏ cho biết câu đúng, sai, đang làm, chưa làm; "Câu i/n".
   - Chọn hoặc gõ xong thì nút "Kiểm tra" sáng; chấm xong hiện đúng sai, đáp án, nút "Xem câu dẫn chứng trong bài" (tô câu trong bài và cuộn tới, dùng `sang` đã có của `BaiDoc`), rồi "Câu tiếp". Không quay lại sửa câu đã chấm.
   - Câu cuối: "Xem kết quả" gửi `tra-loi`, hiện "Bạn đúng a/n câu", danh sách câu sai để xem lại, "Làm lại", "Bài tiếp". Mất mạng lúc gửi: giữ câu trả lời, có nút gửi lại.
   - Ô điền dùng `OGoDuc` và `ThanhNhap` của 18a. Ghép cặp: lựa chọn đã dùng ở dòng khác thì mờ và không chọn được nữa (bỏ câu nhắc "Mỗi lựa chọn chỉ dùng một lần"). Sắp xếp giữ hai nút lên xuống.
   - Câu hỏi mở (`CauHoiMo`) thành bước cuối, sau kết quả, ghi rõ "không tính điểm".
3. **Bố cục:** dưới `md`: bài đọc cuộn phía trên, câu hỏi nằm trong ngăn kéo dính đáy (bấm tay nắm để thu, mở; cao tối đa 60% màn; khi bàn phím mở thì ngăn kéo nằm trên bàn phím). Từ `md` (máy tính bảng dọc trở lên): hai cột, bài bên trái cuộn riêng, thẻ câu hỏi bên phải dính; bề rộng bài tối đa 62 ký tự. Nghe hiểu: máy phát (18b) ở cột trái thay cho bài.
4. **Bảng "Từ của bài"** và nút "Đánh dấu đã đọc" chuyển xuống cuối cột bài; nộp câu cuối vẫn tự đánh dấu đã đọc như hiện nay.
5. **Test:** PHP: `kiem-cau` đúng, sai, từng dạng câu (chọn một, điền `gap`, sắp xếp `order`, ghép `match`), câu không thuộc bài 422, bài khoá 403, không ghi `reading_progress`, quá giới hạn 429. App: đi hết bốn câu thì gọi `kiem-cau` bốn lần rồi `tra-loi` một lần; chưa chọn thì nút tắt; dẫn chứng tô đúng câu; ghép cặp không chọn trùng được; mất mạng lúc gửi. e2e điện thoại và máy tính: làm một bài tới kết quả, axe.

## 6. Đợt 18d: tra chữ gọn, đủ

1. **Gộp trùng** trong `TraTu::traChu`: gom các thẻ khớp theo khoá `mạo từ + từ` (chữ thường, bỏ phần số nhiều). Mỗi nhóm một mục: nghĩa là hợp các nghĩa đã tách theo `, ; /`, bỏ trùng không kể hoa thường, giữ thứ tự gặp ("football, soccer" + "football" + "football / soccer" thành "football, soccer"); dạng từ lấy của thẻ có; `id` là thẻ đại diện (thẻ người học đã có tiến độ, rồi thẻ Từ vựng của khoá học, rồi id nhỏ nhất), kèm `card_ids`. Tối đa 3 **mục**. Đánh sao áp vào thẻ đại diện.
2. **Dạng bất quy tắc** `app/Support/TraTu/DangBatQuyTac.php` (bảng viết tay, có test): mọi dạng hiện tại và quá khứ của `sein, haben, werden, können, müssen, dürfen, sollen, wollen, mögen (möchte…), wissen`; dạng gộp `im, am, zum, zur, vom, beim, ins, ans, aufs, fürs` (trả về giới từ, ghi "in + dem"); dạng biến cách của mạo từ và đại từ sở hữu (`dem, den, des, einem, einen, einer, eines, meine, meinem…`). Tra thêm bốn cột `verbs.form_du, form_er, preterite, perfect`. Kết quả kèm `lemma_of` để app ghi "bin → sein".
3. **Tên riêng:** không tìm thấy, chữ viết hoa, không đứng đầu câu (app gửi thêm `dau_cau=0|1`), không khớp gì kể cả bản chữ thường: trả `{kind: 'name'}`; app ghi "Tên riêng (người, nơi chốn) không có trong từ điển." thay cho "Chưa có … trong từ điển".
4. **Đo trước khi sửa và sau khi sửa:** lệnh `app:do-tra-chu` chạy `traChu` trên mọi chữ của bài đọc và lời thoại đã xuất bản, in tỉ lệ chữ có nghĩa theo cấp và 200 chữ thiếu nhiều nhất; chạy trên web thật bằng workflow, ghi `docs/do-tra-chu.md`. Mốc: bài A1, A2 từ 95% chữ có nghĩa (không kể tên riêng). Chữ còn thiếu sau bước 2 là việc dữ liệu, báo người dùng, không tự thêm thẻ.
5. **App** `components/CauBamDuoc.tsx`: bỏ gạch chấm dưới mọi chữ (rối mắt, và hứa chữ nào cũng có nghĩa); giữ câu "Bấm một chữ để tra nghĩa", chữ có nền nhạt khi rê chuột, chữ đang tra nền `tim-tint`. Bảng tra là thẻ nền `tim` nổi ngay dưới chữ (bản mẫu màn 3): từ kèm mạo từ, dòng dạng từ, nghĩa, "Lưu vào sổ tay", "Nghe"; đóng khi cuộn, bấm ra ngoài, Esc. Màn Tra từ dùng cùng cách gộp cho danh sách kết quả.
6. **Test:** ba thẻ "der Fußball" ra một mục có nghĩa gộp; "und" hai thẻ ra một; `bin`, `ist`, `war`, `hat`, `möchte`, `im`, `zur`, `einem` ra đúng từ gốc; `Kreuzberg` giữa câu là tên riêng, `Kreuzberg` đầu câu thì thử chữ thường trước; chữ lạ viết thường vẫn "chưa có"; lệnh đo trên dữ liệu thử.

## 7. Đợt 18e: micro ở mọi màn Nói

Bản mẫu màn 4.

1. **Ghi và nghe lại** `components/noi/GhiNgheLai.tsx` trên `lib/ghiAm.ts` (`batDauGhi`, `coMicro`, `LoiGhiAm` đã có): nút micro tròn 84px nền `nhan`; đang ghi đổi nền `pen`, hai vòng lan, đồng hồ `m:ss / tối đa`, cột mức âm (`AnalyserNode`); bấm lần nữa để dừng. Xong: dòng "Bài của bạn" phát lại từ `blob:` (thu hồi URL khi gỡ), dòng "Bài mẫu" (đọc bài mẫu bằng giọng của máy, `lib/speech.ts`), "Nói lại". **Bản ghi không gửi đi đâu và không lưu**; ghi câu này ngay dưới micro.
2. **Nơi dùng:**
   - `noi/BoDeNoiChiTiet.tsx`: mỗi Teil ba bước "Nói", "Nghe lại", "Tự chấm" (dùng `TuChamNhom` đã có); bài mẫu chỉ mở được sau khi đã ghi một lần hoặc bấm "Bỏ qua, xem bài mẫu".
   - `noi/NoiDai.tsx`: thêm ghi và nghe lại cạnh phần chép và chấm trên bản chép.
   - `noi/BaiNoi.tsx`, `NhomDocTheo.tsx`, `components/ai/ChamPhatAm.tsx`: khi chấm đang tắt (`mode === 'off'`) hoặc trình duyệt không có `SpeechRecognition`, thay dòng chữ "tạm tắt" bằng `GhiNgheLai` (nghe mẫu, ghi, nghe lại, tự đánh dấu đạt). Khi chấm bật thì giữ luồng chấm hiện nay, thêm nút nghe lại bản vừa ghi.
3. **Lỗi:** từ chối quyền, không có micro, trình duyệt không hỗ trợ: dùng các câu đã có (`phatAm.tuChoiMicro`, `phatAm.khongCoMicro`) kèm cách bật lại quyền; màn vẫn dùng được bằng tự chấm.
4. **Test:** `MICRO_GIA` của Playwright đã có: ghi 2 giây, dừng, có dòng "Bài của bạn", phát được; từ chối quyền thì có câu báo và nút tự chấm; chấm tắt thì `BaiNoi` có micro; gỡ màn thì dừng luồng micro (`track.stop`) và thu hồi URL.
5. **Việc của người dùng:** vào quản trị xem "Chấm phát âm" đang để nhà cung cấp nào; nếu muốn có điểm phát âm thì bật, không thì người học vẫn có ghi và nghe lại.

## 8. Đợt 18f: rà ba cỡ màn

- `playwright.config.ts` (đang do phiên Xoá nội dung giữ, xin trước): thêm cỡ `may-tinh-bang` 820 × 1180, chỉ chạy `tests/e2e/luyen-tap-ba-co.spec.ts`.
- Spec mới chụp (`[anh]`) và chạy axe trên ba cỡ: ô điền đang chọn, hội thoại đang phát ở dòng 2, bài đọc ở câu 2 có bảng tra mở, bộ đề nói sau khi ghi, chép chính tả. Kiểm không tràn ngang ở 320px, hai cột từ 768px, vùng bấm từ 44px.
- Người làm tự xem từng ảnh, so với bản mẫu `design/mau/luyen-tap.html`, sửa chỗ lệch, ghi phần còn lệch vào mục 11 trước khi báo người dùng.

## 9. Phối hợp

- Phiên Nội dung và luyện tập đang giữ `screens/luyenTap/{ChayBai,LamBai}.tsx`, `screens/khoaHoc/*` (có `hocBai/BuocHoiThoai.tsx`, `BuocBaiTap.tsx`), `lib/{baiTap,khoaHoc}.ts`. Đợt 18a và 18b cần sửa `ChayBai.tsx` (ô gõ, nút chính) và `BuocHoiThoai.tsx`. Đã ghi yêu cầu ở `docs/phoi-hop.md` mục Yêu cầu; trước khi làm, đọc `docs/phoi-hop.md` trên `origin/main` và nhánh `work/lo-trinh-hoc-5`. Phiên kia chưa nhả thì làm phần còn lại trước, phần đó để sau.
- Phiên Ví dụ tiếng Anh (`work/vi-du-tieng-anh`) sửa phần chọn tiếng của bản dịch ở `Hoc.tsx`, `TheTu.tsx`: không đụng.
- Máy chủ: `app/Support/TraTu.php`, `app/Support/Doc/BaiDoc.php`, controller Đọc và Nghe, `routes/api.php` (chỉ thêm dòng).

## 10. Thứ tự làm

- [x] 18a (22/12, lên `main` 22/12): thanh nhập, phím ký tự, nhắc bàn phím tiếng Việt.
- [x] 18d (22/12, lên `main` 22/12): tra chữ (gộp, bất quy tắc, tên riêng, đo).
- [x] 18c (22/12, lên `main` 22/12): trả lời từng câu, hai cột.
- [x] 18b (22/12, lên `main` 22/12): dòng đang đọc, máy phát dính đáy.
- [x] 18e (22/12, lên `main` 22/12): micro ở mọi màn Nói.
- [x] 18f (22/12, lên `main` 22/12): ba cỡ màn.

## 11. Ghi chú khi làm

- **18a (22/12):**
  - Thanh nhập là **một thanh cho cả app** (`ThanhNhap` gắn ở `AppRoutes`), nhận mọi ô có `data-go-duc` (rải `{...O_GO_DUC}` của `lib/banPhim.ts` vào ô, không làm `OGoDuc.tsx` riêng). Màn khai nút chính bằng `useNutNhap({ nhan, onClick, disabled })`; không khai thì thanh tự là "Ô tiếp" hoặc "Xong". Ô mới ở đợt sau: rải `O_GO_DUC`, đặt `<DuoiO>` dưới ô (ngoài `<label>`).
  - Nút đáy của màn và thanh điều hướng gắn `data-an-khi-go`: ẩn trong lúc thanh hiện.
  - Sau khi chấm ở bài tập và chế độ Gõ: tiêu điểm sang nút "Tiếp" nên bàn phím đóng, dải kết quả nằm ở đáy màn (không nằm trên bàn phím như mục 3.1). Chép chính tả giữ bàn phím, thanh đổi nút thành "Câu tiếp".
  - `coDauTiengViet` bỏ qua `é` (Café là từ tiếng Đức A1), nên chữ chỉ có `é` không bị nhắc.
  - `CanhBai` (ảnh trên, chữ dưới ảnh) dùng ở `ChayBai` và bước Bài tập của trình học; đề bài vẽ vào cảnh bằng portal nên ảnh không dựng lại khi sang câu. Các màn khác lấy cảnh ở đợt của chúng.
  - Ô số chỉ hiện khi đề toàn chữ số (3 đến 12) và đáp án có đúng bằng ấy từ (đọc từng số); không thì đề hiện như thường.
  - `NoiDai.tsx`, `XepTrinhDo.tsx` không có ô gõ tiếng Đức nên không đổi.
- **18d (22/12):**
  - Máy chủ: các bước tìm nằm ở `TraTu::timKhop` (lệnh đo dùng chung), bước sau chỉ chạy khi bước trước không có thẻ **xem được**. Động từ bất quy tắc luôn cộng vào bước 1 ("weiß": trắng và wissen). Thêm so quá khứ đã chia ("lasen" → "las").
  - Đuôi tính từ không áp cho chữ viết hoa giữa câu và không nhận danh từ ("Müller" không ra "der Müll").
  - Có từ gốc mà chưa có thẻ ("vom") thì vẫn hiện "vom = von + dem" cùng câu chưa có.
  - Nút sao trong thẻ tra đổi chữ thành "Lưu vào sổ tay" / "Đã lưu vào sổ tay". Màn Tra từ chưa gộp (lệch số `meta.total`).
  - `app:do-tra-chu` và workflow `do-tra-chu` chạy trên web thật sau khi đợt 18 lên `main`.
- **18c (22/12):**
  - `components/CauHoiTungCau.tsx` thay hẳn `CauHoiTracNghiem.tsx` (đã xoá). Lỗi mạng: chấm một câu thì bấm lại "Kiểm tra"; gửi cả bài thì nút thành "Gửi lại".
  - Điện thoại: ngăn kéo nằm chỗ thanh điều hướng (`html[data-lam-bai]` ẩn thanh ấy); bài đọc thu sẵn để đọc trước, nghe hiểu mở sẵn. Lỗi `text-success-ink`, `text-danger-ink` chưa từng có màu (token thiếu) nay đã có trong `design/tokens.css`, nên câu báo lỗi khắp app hiện màu đỏ đúng ý ban đầu.
  - Bài trái không cuộn riêng: cả trang cuộn, thẻ câu hỏi bên phải dính (cùng kết quả, không có hai thanh cuộn).
  - "Bài tiếp" thành "Bài khác" (về danh sách): API bài đọc không cho biết bài kế.
  - `CauBamDuoc` giữ dấu câu liền chữ trước (trước đây dấu chấm có thể rớt xuống đầu dòng).
- **18b (22/12):**
  - `lib/docDong.ts`: `useDoc` (vị trí câu, ký tự; có `onboundary` thì theo trình duyệt, không thì ước tính) và `useGiongMay` (máy đọc điều khiển theo câu). `LoiBaiHat` + `MayPhatDay` dùng ở Lời thoại và bước Hội thoại; nghe hiểu của bài giọng máy chỉ có `MayPhatDay` (không lộ lời thoại); Chép chính tả thêm vạch của câu đang đọc.
  - Câu chưa tới mờ 45% (bản mẫu 38%) để chữ 1,25rem đậm vẫn đạt tương phản 3:1. Dừng thì mọi câu sáng lại và câu đang chọn bấm chữ để tra được.
  - Máy phát là khối dính (`sticky`) trong khối nghe, không `fixed`: hết khối thì nhả. "Lặp lại", "Chậm" thành nút bật tắt, phím R, S giữ nguyên.
  - Hội thoại của khoá học có file âm thanh thì chưa tô câu (dữ liệu khối không có mốc); hiện mọi bài là giọng máy nên chưa gặp.
- **18e (22/12):**
  - `components/noi/GhiNgheLai.tsx`; `lib/ghiAm.ts` thêm `onMuc` (mức âm). Bài mẫu đọc bằng giọng của máy, từng câu một, nên hiện vạch từng câu thay hình sóng (không có bản ghi để vẽ sóng thật).
  - Dùng ở: bộ đề nói (ghi xong hoặc bấm "Bỏ qua" mới mở bài mẫu), nói dài (thay đồng hồ bấm tay khi không có máy chép; có máy chép thì ở mục "Chỉ ghi và nghe lại"), bài nói và đọc theo khi máy không chấm được, thẻ từ (nút mở). Chấm bằng Azure có thêm "Nghe lại bài vừa ghi".
  - Đọc theo có ô "Tôi đọc được câu này": API mới `PUT /noi/doc-theo/cau/{id}/dat`, ghi `done_at`, không đổi phần trăm máy chấm, không migration.
- **18f (22/12):**
  - Dự án Playwright `may-tinh-bang` và `tests/e2e/luyen-tap-ba-co.spec.ts` (năm màn, ba cỡ, thêm 320px).
  - Sửa khi rà: thanh nhập và máy phát ở 320px không còn chồng nút; Chép chính tả dùng cảnh ảnh như các màn khác; bộ đề nói hai cột từ 768px.
  - Lỗi thật do e2e tìm ra: đang gõ mà bấm nút khác thì thanh nhập ẩn ngay, màn xê dịch và cú bấm trượt; nay thanh ẩn sau 0,2 giây (cả khi tiêu điểm sang nút khác). Nút tốc độ luôn ghi "0,75×" và sáng lên khi đang bật.

## 12. Bàn giao sau 18a (Fable viết 22/12, 08:50): làm sao cho ít tốn

Đọc mục này, mục 2b và mục của đợt đang làm là đủ. Không cần đọc lại mục 1, mục 3, `docs/huong-dan-lam-viec.md` hay các file việc cũ.

### 12.1. Quy trình mỗi đợt con

1. Đầu lượt: `git fetch -q origin`, xem dòng của các phiên khác trong `docs/phoi-hop.md` trên `origin/main` (22/12: không phiên nào giữ file màn hình; phiên `work/a1-a2` chỉ soát nội dung; `playwright.config.ts` vẫn do phiên Xoá nội dung giữ).
2. Chỉ mở các file ghi ở "Bản đồ" của đợt (12.3 trở đi). Chỗ nào mục 4 đến 8 khác mục 2b thì **theo 2b** (đã liệt kê sẵn ở từng đợt).
3. Nhìn giao diện **tại máy** bằng `tools/xem-thu/` (README ở đó): sửa `du-lieu.ts` và mảng `CANH` trong `chup.mjs`, xem một tấm ghép `/tmp/xem-thu/tat.png`. Không đẩy CI chỉ để xem ảnh.
4. Trước khi đẩy: `npx tsc --noEmit -p . && npx eslint resources/js tests/e2e && npx vitest run 2>&1 | grep -E "FAIL|Tests "`; PHP chỉ `php -l` được, test PHP chạy ở CI.
5. Mỗi đợt con **một** commit code (thêm `[anh]`), đẩy `git push origin HEAD:work/giao-dien-l`, chờ bằng `gh run watch <id> -R DatdatItSn02/lernbuch -i 30` (mỗi lệnh tối đa 570 giây, CI khoảng 25 phút). Trong lúc chờ không đọc thêm file.
6. CI đỏ: `gh run view <id> -R … --log-failed | cut -f1,3 | grep -E "FAILED|✘|Error:"`. Ca hỏng tuỳ lúc đã biết (chạy lại bằng `gh run rerun <id> -R … --failed`, không sửa): `HieuNangAiTest` (p95 sát ngưỡng 50 ms), `HocBai.test.tsx`, `LoiThoai.test.tsx`, `ChepChinhTa.test.tsx`, `DeLuyen.test.tsx`, (`tuan8.spec.ts:74` hết từ 22/12: test chạy axe khi trang mới chưa nạp xong CSS, đã chờ `load`).
7. Xong: đánh dấu mục 10, ghi ba đến sáu dòng vào mục 11 (chỗ làm khác kế hoạch và vì sao), sửa dòng của phiên trong `docs/phoi-hop.md`, commit tài liệu `[skip ci]`. Báo người dùng tối đa mười dòng. **Không hỏi lên `main`**; người dùng đã giao cả chuỗi thì làm tiếp đợt kế.
8. Sau 18f (đợt cuối), CI xanh: người dùng đã dặn 22/12 (08:42) "khi nào làm xong tới đợt cuối thì đẩy lên main sau", tức đưa cả đợt 18 lên `main` lúc đó: `git fetch; git rebase origin/main` nếu `main` đã đi trước; commit đầu nhánh không có `[skip ci]`; `git push origin HEAD:main`; chờ php, web, deploy; log phải có "✔ Web đã chạy bản …" và "/up trả 200". Rồi nhắc người dùng việc 67 (thử bàn phím trên máy thật) và việc đo tra chữ (12.3 bước 6).

### 12.2. Đồ có sẵn từ 18a (dùng lại, đừng viết lại)

| Cần | Dùng |
| --- | --- |
| Ô gõ tiếng Đức | rải `{...O_GO_DUC}` (`lib/banPhim.ts`) vào `<input>` hay `<textarea>`; đặt `<DuoiO oRef={…} hoặc oId="…" giaTri={…} khoa={…} />` (`components/ThanhNhap.tsx`) **ngoài** `<label>` |
| Nút chính trên bàn phím của máy chạm | `useNutNhap({ nhan, onClick, disabled })` hoặc `null`; không khai thì thanh tự là "Ô tiếp" / "Xong" |
| Ẩn phần tử dính đáy khi đang gõ | thuộc tính `data-an-khi-go` |
| Máy chạm hay không | `mayCham()` (`lib/banPhim.ts`); bàn phím cao bao nhiêu: biến CSS `--day-ban-phim` |
| Cảnh đầu màn (ảnh trên, chữ dưới ảnh) | `<CanhBai ten="lt-doc" dau={nút đóng, tiến độ}>{chữ}</CanhBai>`, `NUT_TREN_CANH` (`components/CanhBai.tsx`); ảnh có sẵn: `lt-nghe`, `lt-doc`, `lt-viet`, `lt-noi`, `lt-de`, `lt-ngu-phap`, `lt-bai-tap`, `biaChuong(ma)` |
| Dải kết quả dính đáy (đúng xanh, sai nền mực, nút Tiếp) | `DaiKetQua` (`screens/hoc/chung.tsx`) |
| Sửa từng chữ | `MotManh` (`components/SuaTungChu.tsx`) với `cham(dapAn, go).manh` (`lib/chepChinhTa.ts`) |
| Giấy rơi | `Giay` (`components/MungXong.tsx`) trong khối `relative isolate`, bọc `absolute inset-0 -z-10` |
| Ô lật, ô rung | lớp `lb-lat`, `lb-lac` (`resources/css/app.css`, đã tắt khi giảm chuyển động) |
| Màu `box-2`, `on-box-2` của bản mẫu | chưa có trong `design/tokens.css`: thêm `--color-box-2: oklch(28% 0.026 268)` và `--color-on-box-2: oklch(80% 0.018 268)` vào cả bốn khối của giao diện L (cùng giá trị, vì khối `box` tối ở mọi bản), rồi chạy `python3 design/palette_check.py` |
| Màu đúng, sai trên nền tối | đúng `bg-[oklch(43%_0.09_165)]`, sai `bg-[oklch(50%_0.13_45)]`, chữ `text-[oklch(97.5%_0.008_75)]` (như `DaySo` trong `ChayBai.tsx`) |
| Test một ô gõ | `kiemOGoDuc(o)` (`resources/js/test/goDuc.ts`) |

Bẫy đã gặp ở 18a: test e2e cũ tìm đề bằng `main p[lang="de"]` (đề nay nằm trong `[data-canh-chu]`); nút bị `data-an-khi-go` ẩn thì không nhận được tiêu điểm; máy chạm đừng tự `focus()` ô lúc mở màn (thanh nhập hiện mà bàn phím không mở); hàng phím trong `<label>` làm đổi tên của ô; test phụ thuộc thứ tự tải phải `waitFor`.

### 12.3. Đợt 18d (tra chữ): cách làm cụ thể

**Bản đồ.** `app/Support/TraTu.php` (`traChu` dòng 80 đến 115, `dangTu` 204, `DUOI_DONG_TU` 28); `TraTuController::traChu` (dòng 38); `tests/Feature/TraTuApiTest.php` dòng 88 (ca hiện có, giữ đạt); `NoiDung::tomTat`, `cotTomTat` (`app/Support/NoiDung.php` 222, 370); bảng `verbs` (`card_id`, `infinitive`, `form_du`, `form_er`, `preterite`, `perfect`); `resources/js/app/components/CauBamDuoc.tsx` (154 dòng, có cả `BangTraChu`); nơi dùng: `BaiDoc`, `LoiThoai`, `ChepChinhTa`, `TheTu`, `CauHoiTracNghiem`.

1. **Máy chủ, `traChu(User, string $chu, bool $dauCau = false)`** trả `['items' => […], 'kind' => 'ok'|'name'|'none', 'lemma' => ?string, 'note' => ?string]`; controller nhận thêm `dau_cau` (boolean, không bắt buộc) và trả `data` = `items` (vẫn là danh sách như cũ, app cũ còn chạy), `meta` = ba khoá còn lại. Thứ tự tìm, dừng ở bước đầu tiên có kết quả:
   1. `word_forms` đúng chữ (như cũ).
   2. Bảng `App\Support\TraTu\DangBatQuyTac::tra($tu)` → `['lemma' => 'sein', 'note' => null]` hoặc `['lemma' => 'in', 'note' => 'in + dem']`; rồi `dangTu([lemma])` lấy kiểu `lemma`.
   3. Bảng `verbs`: `form_du`, `form_er`, `preterite` bằng chữ, hoặc `perfect` kết thúc bằng `' '.chữ` (hat gemacht); lấy `card_id` khác null; `lemma` = `infinitive`.
   4. Cắt đuôi động từ (như cũ), rồi cắt đuôi tính từ `e, en, er, es, em` (gốc từ 3 chữ, chỉ nhận kiểu `lemma`); `lemma` = từ gốc.
   5. Không có gì: chữ gốc viết hoa và không `dauCau` thì `kind = 'name'`, còn lại `'none'`.
2. **Gộp** (sau khi có danh sách thẻ, trước `take(3)`): khoá `mb_strtolower(article.' '.word)`; mỗi nhóm một mục lấy tóm tắt của thẻ đại diện (thẻ người học có tiến độ theo `TienDoThe::muc`, rồi `collection = vocab`, rồi id nhỏ nhất), `meanings` từng tiếng là hợp các nghĩa tách theo `, ; /`, bỏ trùng không kể hoa thường, giữ thứ tự gặp, tối đa 6 nghĩa; thêm `card_ids`. Khác mạo từ (der See, die See) là hai mục. Không sửa, không xoá thẻ nào.
3. **`DangBatQuyTac`**: mảng hằng viết tay như mục 6.2 (10 động từ, hiện tại và quá khứ đủ sáu ngôi, thêm `möchte…`; 10 dạng gộp; biến cách của `der, ein, kein, mein, dein, sein, ihr, unser, euer`). Chữ trùng với thẻ có sẵn (bước 1 đã ra) thì không tới bảng này, nên không cần lo trùng.
4. **Câu báo `kind = 'name'`** (sửa so với mục 6.3 vì danh từ tiếng Đức cũng viết hoa): "Chưa có „…“ trong từ điển. Có thể là tên riêng (người, nơi chốn)." `kind = 'none'`: giữ câu cũ.
5. **App, `CauBamDuoc.tsx`** (theo 2b.4, khác mục 6.5 ở màu): bỏ gạch chấm dưới chữ; rê chuột nền `tim-tint`; chữ đang tra nền `nhan` chữ `on-nhan`; gửi `dau_cau=1` khi chữ là chữ đầu của `cau` hoặc đứng sau `. ! ? :`. Thẻ tra **nổi dưới chữ**: bọc `<p>` trong `div.relative`, thẻ `absolute z-10`, `top` = `offsetTop + offsetHeight + 6` của nút chữ, rộng `min(100%, 22rem)`, `left` = `min(offsetLeft, rộng khung − rộng thẻ)`; nền `box` chữ `on-box`, bo `lg`, đổ bóng `shadow-sheet`; từ 1,5rem kèm mạo từ màu `nhan` (mạo từ của `TuDuc` đang có màu riêng: truyền lớp màu, đừng sửa `TuDuc` cho nơi khác), dòng `lemma → từ gốc` hoặc `note` nếu có, vạch kẻ, nghĩa theo `settings.langs`, hàng nút: sao "Lưu vào sổ tay" (hàm `batSao` đang có, áp vào thẻ đại diện), nghe (`AudioButton`), mở thẻ (`/tu/{id}`). Đóng: bấm lại chữ, bấm ra ngoài, Esc, cuộn trang quá 80px. `sauCau` (bản dịch) vẫn nằm dưới câu như cũ. Giữ `role="region"`, `aria-label` và `aria-expanded` đang có (test cũ dựa vào đó).
6. **Lệnh đo `app:do-tra-chu`** (`app/Console/Commands/DoTraChu.php`): chạy `traChu` trên mọi chữ của bài đọc và lời thoại đã xuất bản (tách chữ bằng cùng biểu thức với `tachChu`), in theo cấp: tổng chữ, tỉ lệ ra ở từng bước 1 đến 4, tên riêng, thiếu; và 200 chữ thiếu nhiều nhất. Bước 1 cộng phần cắt đuôi động từ là mức trước đợt này, nên một lần chạy cho cả "trước" và "sau". Workflow `do-tra-chu.yml` chép khung của `do-loi-thoai.yml` (chạy lệnh trên alwaysdata, ghi `ci-results`). **Chạy trên web thật để sau khi đợt 18 lên `main`**; lúc đó ghi `docs/do-tra-chu.md` và báo người dùng các chữ còn thiếu (việc dữ liệu, không tự thêm thẻ).
7. **Màn Tra từ** (`TraTu::tim`): không gộp ở đợt này (màn hiện tổng số thẻ `meta.total`, gộp làm lệch số); ghi vào mục 11.
8. **Việc nhỏ kèm theo:** `tests/Feature/PushTest.php` dòng 36 hỏng tuỳ lúc vì `->not->toContain('MII')` soi cả khoá công khai ngẫu nhiên. Thay bằng: lấy phần thân base64 của `$k['pem']` (bỏ các dòng `-----`), 40 ký tự đầu không được nằm trong `$dong->value`. Giữ `->not->toContain('PRIVATE KEY')`.
9. **Test** như mục 6.6, thêm: `große` ra `groß`; `gemacht` ra `machen` (nếu dữ liệu thử có); `dau_cau=1` với chữ lạ viết hoa là `none`; `meta.lemma` của `bin` là `sein`; app: thẻ tra mở dưới chữ, Esc đóng, bấm sao gọi đúng id đại diện, câu báo tên riêng. e2e: sửa các ca đang bấm chữ nếu vỡ (tìm `Tra chữ` trong `tests/e2e`).

### 12.4. Đợt 18c (trả lời từng câu, hai cột)

**Bản đồ.** `app/Support/Doc/BaiDoc.php`: `cham` 304, `chamCauHoi` 333 (vòng lặp từng câu: tách thân vòng lặp thành `chamMotCau(object $q, array $t): array`), `docTraLoi` 402; `BaiNghe::chamNgheHieu` (`app/Support/Nghe/BaiNghe.php` 262) gọi lại `chamCauHoi`; controller `BaiDocController::traLoi` 40, `NgheController::traLoi` 58; `routes/api.php` dòng 92 và 100 (thêm hai dòng `kiem-cau` ngay dưới, `throttle:60,1,doc-kiem` và `nghe-kiem`, cùng middleware `goi:`); test mẫu `tests/Feature/BaiDocTraLoiTest.php`. App: `components/CauHoiTracNghiem.tsx` (312 dòng, đọc để lấy cách vẽ từng dạng câu), `screens/doc/BaiDoc.tsx` (240; `sang`, `setSang` dòng 74 đến 84 là tô câu dẫn chứng; bài ở 145; nút đã đọc 152; câu hỏi 159), `screens/nghe/NgheHieu.tsx` (96; câu hỏi 83), `screens/doc/CauHoiMo.tsx`, `lib/doc.ts`, `lib/nghe.ts`.

Theo 2b.4 (khác mục 5): "Câu i/n" kèm vạch đoạn thay hàng chấm; lựa chọn có nhãn vuông A, B, C; câu dẫn chứng tô kiểu bút dạ quang chạy 0,7 giây (lớp CSS mới trên `data-sang`); kết quả cuối là số lớn; đầu màn là `CanhBai ten="lt-doc"` (Nghe hiểu: `lt-nghe`), chữ đầu bài lớn. Sau khi chấm một câu dùng `DaiKetQua` **trong** ngăn kéo (không `fixed` lần hai): cho `DaiKetQua` thêm prop `tinh` bỏ `fixed inset-x-0 bottom-0`.

Ngăn kéo dưới `md`: `fixed inset-x-0 bottom-[var(--day-ban-phim,0px)] z-20`, `max-h-[60dvh] overflow-y-auto`, tay nắm là `<button aria-expanded>`; bài đọc thêm `pb` bằng chiều cao ngăn kéo lúc thu (khoảng 5rem). Từ `md`: `grid grid-cols-[minmax(0,62ch)_minmax(20rem,26rem)] gap-8`, cột phải `sticky top-6 self-start max-h-[calc(100dvh-3rem)] overflow-y-auto`. Bề rộng: `<main>` của `ShellL.tsx` (dòng 171) giới hạn `max-w-[var(--sheet-max)]`; nếu hai cột không đủ chỗ thì cho riêng màn này nới bằng một lớp trên gốc màn (ví dụ `md:-mx-…` hoặc biến `--sheet-max` đặt lại trong màn), đừng đổi mặc định của mọi màn.

Dữ liệu câu trả lời giữ trong state của `CauHoiTungCau` tới khi gửi `tra-loi`; đổi dạng dữ liệu đang lưu đệm thì đổi khoá đệm. Ô `gap` dùng 12.2; khai `useNutNhap({ nhan: 'Kiểm tra' … })`.

### 12.5. Đợt 18b (dòng đang đọc)

**Bản đồ.** `lib/mayGiongMay.ts` (111 dòng; `mayGiongMay(…)` dòng 21, `CauDoc` dòng 7, `MOC_AO`), `lib/speech.ts` (`speakWith` 38: nơi tạo `SpeechSynthesisUtterance`, thêm `onboundary` ở đây qua tham số tuỳ chọn), `components/nghe/DocLoiThoai.tsx` (67; nơi dùng: `BuocHoiThoai` 41, `BuocNoiDung` 44, `PhanKhoaHoc` 173), `components/nghe/TrinhPhat.tsx` (119), `screens/khoaHoc/hocBai/BuocHoiThoai.tsx` (116; bong bóng ở dòng 83), `screens/nghe/LoiThoai.tsx` (291; danh sách câu 238, dòng đang chọn 246), `screens/nghe/NgheHieu.tsx`, `screens/nghe/ChepChinhTa.tsx`.

Theo 2b.3 (khác mục 4): màn nghe **luôn nền `box`** kiểu lời bài hát, không bong bóng; câu đang đọc 1,75rem, chữ đang đọc nền `nhan` chữ `ink`; bản dịch mở dưới câu đang đọc (bỏ công tắc); người nói là ô vuông chữ cái 22px; máy phát nền `box-2` bo trên 20px, nút phát **vuông** 60px bo 20px nền `nhan` (không tròn, không nền `tim`), chín cột nhịp, vạch từng câu màu `nhan`.

Làm một thành phần `components/nghe/LoiBaiHat.tsx` (danh sách câu + trạng thái `{cau, chu}`) và `MayPhatDay.tsx`, cả ba nơi dùng chung; `DocLoiThoai` giữ cho `BuocNoiDung` và `PhanKhoaHoc` (không đổi hai nơi đó). Tự cuộn: nhớ `Date.now()` của lần `wheel`/`touchmove` cuối trong `ref`, cách dưới 3 giây thì không cuộn. Chữ đang đọc khi không có `onboundary`: `setInterval` 100 ms tính theo thời lượng ước tính; dọn khi gỡ màn. `MayPhatDay` dính đáy cần `data-an-khi-go` và chừa `pb` cho nội dung.

### 12.6. Đợt 18e (micro)

**Bản đồ.** `lib/ghiAm.ts` (`batDauGhi` 28, `coMicro` 16, `LoiGhiAm` 7, `PhienGhi`; muốn có mức âm thì thêm `onMuc?: (0..1) => void` đọc từ `AnalyserNode` trên luồng đang ghi), `screens/noi/BoDeNoiChiTiet.tsx` (259; `TuChamNhom` 195, 241), `NoiDai.tsx` (460), `BaiNoi.tsx` (497; dòng 239 `tamTat`), `NhomDocTheo.tsx` (186), `components/ai/ChamPhatAm.tsx` (312; dòng 145 trả `null` khi tắt), `screens/noi/TuChamNoi.tsx`.

Theo 2b.5 (khác mục 7.1): **không micro tròn, không vòng lan, không nền `pen`**. Khối thu âm nền `box` bo 20px: đồng hồ Display 2,25rem "0:08 / 1:30", 44 cột sóng màu `nhan` theo mức âm thật, nút ngang hết khối "Bấm để nói" nền `nhan`, đang ghi thành "Dừng" nền `on-box` kèm chấm vuông nhấp nháy; xong có hai dòng "Bài của bạn", "Bài mẫu" với nút phát vuông nền `tim` và hình sóng (lưu 44 mức âm lúc ghi làm hình sóng, không cần giải mã lại). Thẻ gợi ý nghiêng ở `BoDeNoiChiTiet`. Đầu màn `CanhBai ten="lt-noi"`. jsdom không có `MediaRecorder`, `AudioContext`: test đơn vị giả `lib/ghiAm`; ghi thật kiểm ở e2e (`MICRO_GIA` đã bật sẵn cho cả hai cỡ).

### 12.7. Đợt 18f (ba cỡ màn, đợt cuối)

`playwright.config.ts` do phiên Xoá nội dung giữ: ghi một dòng ở mục Yêu cầu của `docs/phoi-hop.md` rồi **thêm đúng một dự án** `may-tinh-bang` (`viewport 820 × 1180`, `hasTouch: true`, `storageState`, `MICRO_GIA`, `testMatch: /luyen-tap-ba-co\.spec\.ts/`), không sửa dòng nào khác; hai dự án cũ thêm spec mới vào luồng chạy bình thường. Trước khi viết spec, chụp đủ ba cỡ bằng `tools/xem-thu` (đã có cỡ `may-tinh-bang`) và sửa lệch tại máy; spec chỉ để giữ kết quả. Xong thì làm bước 8 của 12.1.
