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
- Mỗi đợt con tự lên `main` được, theo thứ tự 18a, 18d, 18c, 18b, 18e, 18f (18c cần 18a).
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
- Fable xem từng ảnh, ghi lệch so với bản mẫu vào file này trước khi báo người dùng.

## 9. Phối hợp

- Phiên Nội dung và luyện tập đang giữ `screens/luyenTap/{ChayBai,LamBai}.tsx`, `screens/khoaHoc/*` (có `hocBai/BuocHoiThoai.tsx`, `BuocBaiTap.tsx`), `lib/{baiTap,khoaHoc}.ts`. Đợt 18a và 18b cần sửa `ChayBai.tsx` (ô gõ, nút chính) và `BuocHoiThoai.tsx`. Đã ghi yêu cầu ở `docs/phoi-hop.md` mục Yêu cầu; trước khi làm, đọc `docs/phoi-hop.md` trên `origin/main` và nhánh `work/lo-trinh-hoc-5`. Phiên kia chưa nhả thì làm phần còn lại trước, phần đó để sau.
- Phiên Ví dụ tiếng Anh (`work/vi-du-tieng-anh`) sửa phần chọn tiếng của bản dịch ở `Hoc.tsx`, `TheTu.tsx`: không đụng.
- Máy chủ: `app/Support/TraTu.php`, `app/Support/Doc/BaiDoc.php`, controller Đọc và Nghe, `routes/api.php` (chỉ thêm dòng).

## 10. Thứ tự làm

- [x] 18a (22/12, trên nhánh): thanh nhập, phím ký tự, nhắc bàn phím tiếng Việt.
- [ ] 18d: tra chữ (gộp, bất quy tắc, tên riêng, đo).
- [ ] 18c: trả lời từng câu, hai cột.
- [ ] 18b: dòng đang đọc, máy phát dính đáy.
- [ ] 18e: micro ở mọi màn Nói.
- [ ] 18f: ba cỡ màn.

## 11. Ghi chú khi làm

- **18a (22/12):**
  - Thanh nhập là **một thanh cho cả app** (`ThanhNhap` gắn ở `AppRoutes`), nhận mọi ô có `data-go-duc` (rải `{...O_GO_DUC}` của `lib/banPhim.ts` vào ô, không làm `OGoDuc.tsx` riêng). Màn khai nút chính bằng `useNutNhap({ nhan, onClick, disabled })`; không khai thì thanh tự là "Ô tiếp" hoặc "Xong". Ô mới ở đợt sau: rải `O_GO_DUC`, đặt `<DuoiO>` dưới ô (ngoài `<label>`).
  - Nút đáy của màn và thanh điều hướng gắn `data-an-khi-go`: ẩn trong lúc thanh hiện.
  - Sau khi chấm bài tập: tiêu điểm sang nút "Tiếp" nên bàn phím đóng, dải kết quả nằm ở đáy màn (không nằm trên bàn phím như mục 3.1). Chép chính tả và chế độ Gõ giữ bàn phím, thanh đổi nút thành "Câu tiếp" / "Tiếp".
  - `coDauTiengViet` bỏ qua `é` (Café là từ tiếng Đức A1), nên chữ chỉ có `é` không bị nhắc.
  - `CanhBai` (ảnh trên, chữ dưới ảnh) dùng ở `ChayBai` và bước Bài tập của trình học; đề bài vẽ vào cảnh bằng portal nên ảnh không dựng lại khi sang câu. Các màn khác lấy cảnh ở đợt của chúng.
  - Ô số chỉ hiện khi đề toàn chữ số (3 đến 12) và đáp án có đúng bằng ấy từ (đọc từng số); không thì đề hiện như thường.
  - `NoiDai.tsx`, `XepTrinhDo.tsx` không có ô gõ tiếng Đức nên không đổi.
