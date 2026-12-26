# Prompt tìm "ảnh hôm nay" cho Lernbuch

File này để đưa cho một AI khác (có tìm kiếm web) đi tìm ảnh cho mục Ảnh hôm nay. Kết quả là một khối JSON nạp thẳng vào hệ thống.

**Cách dùng**

1. Chép **toàn bộ phần trong khung** bên dưới cho AI đó. Sửa hai dòng đầu khung: số ảnh cần và chủ đề muốn có.
2. Nhận lại khối JSON và bảng nguồn. Gửi cả hai cho Claude trong dự án này (hoặc tự dán vào `database/data/anh-ngay.json`). Cách nạp ở cuối file.
3. Danh sách "đã có" ở cuối khung được tạo từ dữ liệu thật. Nạp thêm ảnh xong thì chạy `python3 tools/anh-ngay/da_co.py` để cập nhật.

Giới hạn trong khung khớp với hệ thống: mỗi ảnh tối đa 3 từ, file JPEG, rộng từ 1600px, dưới 3 MB (`config/anh_ngay.php`, lệnh `app:nap-anh-ngay`).

```text
SỐ ẢNH CẦN: 30
CHỦ ĐỀ MUỐN CÓ: mùa đông và Giáng sinh, tàu xe, bữa tối, trường học (đổi tuỳ ý; để trống thì tự chọn cho đa dạng)

BỐI CẢNH
Lernbuch là web học tiếng Đức cho người Việt. Mỗi ngày trang Hôm nay hiện một tấm ảnh chụp đời thường ở Đức, Áo hoặc Thuỵ Sĩ.
Trên ảnh gắn 2 đến 3 từ tiếng Đức, mỗi từ nằm đúng chỗ của vật đó trong ảnh. Người học nhìn ảnh, bấm vào từ để nghe và xem nghĩa.

VIỆC CỦA BẠN
Tìm đủ số ảnh ở trên, mỗi ảnh kèm từ vựng và vị trí của từng từ, rồi trả về đúng một khối JSON theo mẫu ở cuối.
Bạn phải mở trang gốc của từng ảnh để kiểm giấy phép và kích thước. Không bịa link. Ảnh nào không mở được trang gốc thì bỏ.

A. ẢNH PHẢI ĐẠT MỌI ĐIỀU SAU
1. Giấy phép: chỉ nhận CC0, Public Domain, hoặc Unsplash License (dùng tự do, kể cả thương mại, không buộc ghi tên tác giả).
   Không nhận: CC BY, CC BY-SA và mọi giấy phép buộc ghi tên; "editorial use only"; ảnh từ Google Images, Pinterest, báo chí,
   kho ảnh trả tiền; ảnh do AI tạo. Không chắc về giấy phép thì bỏ ảnh đó.
2. Nguồn nên tìm: Wikimedia Commons (lọc CC0 hoặc Public Domain), Unsplash.
3. Ảnh chụp thật (không phải tranh vẽ, bản đồ, ảnh ghép), khổ ngang, bản gốc rộng từ 2000px, nét, đủ sáng.
4. Link ảnh là link TẢI TRỰC TIẾP một file JPEG rộng 1920 đến 2400px, nặng dưới 3 MB.
   - Wikimedia Commons: dùng link thu nhỏ 1920px của chính file đó (mục "Other resolutions" trên trang file).
   - Unsplash: https://images.unsplash.com/photo-…?fm=jpg&q=80&w=2400
5. Nội dung: đời sống thường ngày ở các nước nói tiếng Đức: đồ ăn, nhà cửa, đường phố, tàu xe, thiên nhiên, bốn mùa, nghề nghiệp,
   lễ hội. Ảnh sáng sủa, dễ chịu. Các vật trong ảnh rõ ràng và gọi tên được bằng từ vựng trình độ A1 đến B1.
6. Bố cục chịu được cắt ngang: trang web cắt ảnh thành một dải ngang (điện thoại 16:10; màn hình rộng chỉ còn một phần ba chiều
   cao ảnh), và cả 2 hoặc 3 vật được gắn từ phải cùng nằm trong dải đó. Hãy chọn ảnh có 2 đến 3 vật gọi tên được nằm ngang hàng
   nhau, trải từ trái sang phải. Không chọn ảnh có vật chính sát mép trên hoặc mép dưới, ảnh dọc, ảnh mà các vật đáng gọi tên xếp
   chồng từ trên xuống dưới (ví dụ: trời ở trên, nhà ở giữa, đường ở dưới).
7. Không lấy ảnh có: mặt người nhận ra được ở cận cảnh; trẻ em; biển số xe; logo, nhãn hiệu, bao bì thương hiệu nổi bật; nhiều chữ;
   tranh, tượng, tác phẩm nghệ thuật là vật chính; watermark; rượu bia, thuốc lá; chính trị, tôn giáo, bạo lực, tai nạn.
8. Không trùng với ảnh đã có (danh sách ở cuối) và không trùng nhau. Mỗi từ chính chỉ dùng cho một ảnh.

B. TỪ VỰNG TRÊN ẢNH
1. Mỗi ảnh 2 hoặc 3 từ, chỉ những vật THẤY RÕ trong ảnh. Danh từ viết kèm mạo từ, số ít: "der Tisch", "die Tasse", "das Brot".
   Có thể dùng một động từ hoặc tính từ nếu ảnh thể hiện rõ ("schwimmen", "kalt").
2. Kiểm chính tả và giống (der, die, das) của từng từ bằng Duden hoặc DWDS. Sai giống là lỗi nặng nhất.
3. "vi": nghĩa tiếng Việt ngắn gọn, viết thường. "en": nghĩa tiếng Anh, viết thường.
4. "x", "y": vị trí tâm của vật, tính bằng PHẦN TRĂM từ mép trái (x) và mép trên (y) của ảnh gốc, số nguyên 0 đến 100.
   - ĐO TRÊN ẢNH THẬT: mở ảnh, tưởng tượng lưới 10 × 10 phủ lên ảnh rồi đọc toạ độ tâm của đúng vật đó. Không ước lượng từ
     lời tả ảnh. Vị trí lệch thì nhãn chỉ nhầm sang vật khác;
   - cách mọi mép ít nhất 10;
   - BẮT BUỘC, mọi từ của một ảnh nằm gọn trong một dải ngang: y lớn nhất trừ y nhỏ nhất không quá 25 với ảnh tỉ lệ 3:2, không
     quá 22 với ảnh 4:3, không quá 30 với ảnh 16:9. Trên máy tính ảnh chỉ hiện một dải ngang cao chừng một phần ba chiều cao ảnh
     và mọi từ phải cùng hiện trong dải đó. Vật nào nằm ngoài dải thì không gắn từ cho nó: chọn một vật khác nằm trong dải;
   - hai từ cách nhau ít nhất 25 theo x, hoặc ít nhất 11 theo y, để hai nhãn không đè lên nhau (nhãn rộng chừng 15 đến 25 phần
     trăm bề ngang ảnh trên màn hẹp). Đẹp nhất là ba từ so le: trái, giữa, phải, cao thấp khác nhau một chút.
5. Đúng một từ có "main": true: vật nổi bật nhất, cũng là từ đáng học nhất của ảnh.

C. CÁC TRƯỜNG KHÁC
- "code": mã riêng của ảnh, chỉ gồm chữ thường không dấu, số và gạch nối, 3 đến 40 ký tự, tả nội dung. Ví dụ: "cho-giang-sinh-nuernberg".
- "title_vi": tên ảnh tiếng Việt, tối đa 40 ký tự, không có dấu chấm cuối. "title_en": tên tiếng Anh.
- "place": địa danh nếu trang gốc ghi rõ ("Bayern", "Wien", "Zürich"). Không biết chắc thì bỏ hẳn trường này, không đoán.
- "alt_vi", "alt_en": một câu tả ảnh cho người không nhìn thấy ảnh, tối đa 140 ký tự. Tả cái có trong ảnh, không viết "Ảnh của…".
- "focus": [x, y], tâm của vùng phải giữ lại khi ảnh bị cắt, cùng đơn vị phần trăm như trên. y của "focus" lấy ở giữa y nhỏ nhất
  và y lớn nhất của các từ; nếu ngay trên hoặc ngay dưới dải đó có một vật mà bị cắt ngang thì xấu (một cái ghế chỉ còn phần
  lưng), dời y về phía bên kia tối đa 10 để vật đó nằm hẳn ngoài khung.
- "url": link tải trực tiếp ở mục A4.
- "source_note": "Nguồn, tên file hoặc tác giả, link trang gốc, giấy phép (kiểm ngày/tháng/năm)".

D. CÁCH TRẢ LỜI
1. Một khối ```json duy nhất chứa một MẢNG các ảnh, đúng tên trường như mẫu, không thêm trường khác, không chú thích trong JSON.
2. Sau khối JSON, một bảng: code | link trang gốc | giấy phép đọc được trên trang | kích thước bản gốc.
3. Thiếu ảnh đạt yêu cầu thì trả ít hơn và nói rõ thiếu bao nhiêu. Không hạ điều kiện để cho đủ số.

MẪU MỘT ẢNH
[
  {
    "code": "suong-som-bayern",
    "title_vi": "Buổi sáng sương mù",
    "title_en": "Foggy morning",
    "place": "Bayern",
    "alt_vi": "Mặt trời lên trong sương sớm sau một cái cây, trên bãi cỏ có chiếc ghế dài màu xanh",
    "alt_en": "The sun rising through morning fog behind a tree, with a blue bench on the grass",
    "url": "https://images.unsplash.com/photo-1510731998552-80a59c730173?fm=jpg&q=80&w=2400",
    "source_note": "Unsplash, Dominik Inmann, https://unsplash.com/photos/1bg7tYzg6BA, Unsplash License (kiểm 12/12/2026)",
    "focus": [50, 35],
    "words": [
      { "front": "der Nebel", "vi": "sương mù", "en": "fog", "x": 22, "y": 47, "main": true },
      { "front": "die Sonne", "vi": "mặt trời", "en": "sun", "x": 53, "y": 53 },
      { "front": "der Baum", "vi": "cái cây", "en": "tree", "x": 73, "y": 38 }
    ]
  }
]

TỰ KIỂM TRƯỚC KHI TRẢ (từng ảnh)
[ ] Đã mở trang gốc, giấy phép là CC0, Public Domain hoặc Unsplash License
[ ] Ảnh ngang, bản gốc rộng từ 2000px, link "url" mở ra đúng file JPEG
[ ] Vật chính nằm trên một dải ngang, không sát mép trên dưới
[ ] 2 hoặc 3 từ, đúng giống, đúng chính tả, đúng một từ "main"
[ ] x, y nằm trong 10 đến 90, các từ không đè nhau
[ ] y lớn nhất trừ y nhỏ nhất của các từ: không quá 25 (ảnh 3:2), 22 (ảnh 4:3), 30 (ảnh 16:9)
[ ] x, y của từng từ đã đo lại trên ảnh thật: đúng tâm của đúng vật đó
[ ] "code" đúng dạng, không trùng danh sách đã có
[ ] Không có mặt người cận cảnh, trẻ em, logo, biển số, rượu bia

ĐÃ CÓ TRONG HỆ THỐNG (không lấy lại ảnh cùng nội dung, không dùng lại các từ chính này)
Mã ảnh (100):
anh-tren-tuong, ao-phong, ba-chiec-leu, bai-bien-o-du, bai-cat-vang, ban-an-sang, ban-quan-ca-phe, bang-gia-banh-mi, banh-mi-nuong,
banh-quy-socola, banh-sung-bo, banh-xoan, ben-thuyen, bo-bien-co-thuyen, bo-bien-thanh-pho, bong-huong-duong, ca-voi, can-hoa-qua,
can-phong-cu, canh-dong-cai, canh-dong-tulip, canh-dong-xanh, cao-tuyet, cau-treo, chim-co-do, choi-game, choi-piano, chum-nho,
con-cuu, cua-hang-pho-mat, cua-so-vom, dan-cuu, dau-tay, day-nha-pho, di-bo-hoang-hon, dia-salad, doc-sach-buoi-sang,
dong-co-duoi-nui, duong-mon-trong-rung, duong-qua-rung, duong-xe-dap, ghe-go-mua-thu, ghe-sofa, giay-da, gio-tao, giuong-hong,
hai-con-ngua, hang-rao-dong-co, ho-giua-nui, ho-va-rung, hoa-huong-duong, hoa-sen, khung-cua-sang, la-roi-mua-thu, lang-nho,
lang-va-vuon-nho, lau-dai-neuschwanstein, leu-cam-trai, leu-tren-doi, may-keo, may-pha-ca-phe, may-tren-thanh-pho, meo-ngu,
meo-va-cua-so, mon-an-chay, ngua-trong-suong, nha-ben-duong, nha-gach-cu, nha-go-xanh, nha-tho-lang, nhin-qua-cua-so, nui-in-bong,
nui-tuyet, o-banh-chua, phim-dan, pho-co-luc-toi, pho-mat-va-nho, pho-thanh-pho, phong-an, phong-cho-san-bay, phong-khach,
phong-ngu-co, phong-tam, quang-truong, quay-banh-mi, quay-rau-cu, rau-ngoai-cho, rung-trong-suong, san-quan-vot-xanh, san-tennis,
sap-hoa-qua, suong-som-bayern, tach-ca-phe, tau-dien-tren-pho, tau-dien-vang, tau-ven-song, thuy-phi-co, toa-thi-chinh, vuon-nhat,
xem-bong-da
Từ chính (80):
die Altstadt, der Apfel, die Badewanne, der Ball, die Bank, der Berg, das Bett, der Bienenstock, das Bild, das Boot, die Brezel, das
Brot, die Brücke, das Buch, das Croissant, das Dach, das Dorf, die Erdbeere, das Fahrrad, das Feld, das Fenster, die Fernbedienung,
der Fernseher, das Flugzeug, der Fuchs, der Garten, der Hafen, die Hand, das Haus, das Hotel, die Kaffeemaschine, die Karotte, die
Katze, der Keks, die Kirche, das Klavier, der Koffer, der Käse, der Kürbis, das Laub, die Lotusblume, der Nebel, das Netz, die
Orange, die Paprika, das Pferd, der Platz, das Rathaus, der Rucksack, der Salat, das Sandwich, das Schaf, das Schloss, der Schnee,
der Schuh, die Schüssel, der See, das Sofa, die Sonnenblume, der Sonnenschirm, die Straße, die Straßenbahn, das T-Shirt, die Tasse,
der Tennisplatz, der Tisch, der Traktor, die Traube, die Tulpe, die Tür, der Vogel, der Vorhang, die Waage, der Wal, der Weg, der
Weinberg, die Wolke, der Zaun, das Zelt, der Zug
```

## Nạp vào hệ thống

1. Gửi khối JSON cho Claude trong dự án Lernbuch và nói "nạp các ảnh này". Claude kiểm trùng mã, mở thử từng link, soát giống và chính tả của từ, rồi thêm vào cuối mảng trong `database/data/anh-ngay.json`. Đẩy nhánh `work/**` có sửa file này thì workflow `soat-anh` tự tải từng ảnh và vẽ tờ soát (lưới 10%, chấm số ở vị trí từng từ, dấu cộng ở điểm giữ) vào nhánh `ci-results`, thư mục `anh-ngay-soat/`: Claude xem tờ soát và sửa vị trí lệch trước khi nạp (26/12/2026: soát 99 ảnh, 37 ảnh có từ đặt lệch vật, trong đó có ảnh mẫu ở trên). Cùng lúc chép cỡ thật của ảnh mới từ `anh-ngay-soat/kich-co.json` vào `database/data/anh-ngay-kich-co.json`: test `tests/js/anhNgayDuTu.test.ts` dùng cỡ đó để kiểm **mọi từ của mọi ảnh đều hiện được** ở đầu màn Hôm nay trên máy tính (từ 768px tới 2560px, hai thứ tiếng) và ở màn Ảnh hôm nay; ảnh nào có từ nằm ngoài dải nhìn thấy thì test đỏ kèm tên ảnh và từ bị thiếu, phải đặt lại từ (hoặc đổi sang một vật nằm trong dải) trước khi nạp. Ảnh ngừng dùng (nguồn đã mất, không đạt) thì không xoá khỏi file mà thêm `"status": "off"`: lệnh nạp sẽ tắt ảnh đó trên web.
2. Kiểm trên máy chủ thử: `php artisan app:nap-anh-ngay --thu` chỉ in bảng "sẽ tạo", "bỏ qua" kèm lý do, không ghi gì.
3. Sau khi file lên `main`: vào GitHub, Actions, `nap-anh`, Run workflow, chọn `chay-thu` để xem trước rồi `ghi` để nạp thật. Chạy lại không tạo trùng và không tải lại ảnh đã có.
4. Ảnh đủ điều kiện (rộng từ 1600px, có `alt_vi`, có ít nhất một từ) được bật ngay; ảnh hẹp hơn nằm ở trạng thái nháp. Lịch tự xếp 14 ngày tới và không lặp một ảnh trong 30 ngày.
5. Sửa một ảnh lẻ (kéo lại vị trí từ, đổi tên): trang quản trị, nhóm Nội dung, mục Ảnh mỗi ngày.

Ghi chú: phần giấy phép ở trên là cách dự án đang làm (98 ảnh CC0, 1 ảnh Public Domain, 1 ảnh Unsplash), không phải tư vấn pháp lý. Giấy phép nào đọc không rõ thì bỏ ảnh đó.
