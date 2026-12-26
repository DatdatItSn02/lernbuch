# Prompt tìm "ảnh hôm nay" cho Lernbuch

File này để đưa cho một AI khác (có tìm kiếm web) đi tìm ảnh cho mục Ảnh hôm nay. Kết quả là một khối JSON nạp thẳng vào hệ thống.

**Cách dùng**

1. Chép **toàn bộ phần trong khung** bên dưới cho AI đó. Sửa hai dòng đầu khung: số ảnh cần và chủ đề muốn có.
2. Nhận lại khối JSON và bảng nguồn. Gửi cả hai cho Claude trong dự án này (hoặc tự dán vào `database/data/anh-ngay.json`). Cách nạp ở cuối file.
3. Danh sách "đã có" ở cuối khung được tạo từ dữ liệu thật. Nạp thêm ảnh xong thì chạy `python3 tools/anh-ngay/da_co.py` để cập nhật.

Giới hạn trong khung khớp với hệ thống: mỗi ảnh tối đa 3 từ, file JPEG, rộng từ 1600px, dưới 3 MB (`config/anh_ngay.php`, lệnh `app:nap-anh-ngay`).

```text
SỐ ẢNH CẦN: 30
CHỦ ĐỀ MUỐN CÓ: phố đêm lên đèn, mưa, mùa xuân ở làng quê, biển Bắc (đổi tuỳ ý; để trống thì tự chọn cho đa dạng)

BỐI CẢNH
Lernbuch là web học tiếng Đức cho người Việt. Mỗi ngày, đầu trang Hôm nay hiện một tấm ảnh phủ hết bề ngang màn hình. Tấm ảnh đó
phải đẹp như ảnh nghệ thuật: ánh sáng, không khí, một khoảnh khắc làm người ta muốn dừng lại nhìn. Trên ảnh gắn 2 đến 3 từ tiếng
Đức gọi tên những thứ thấy trong ảnh; người học bấm vào từ để nghe và xem nghĩa.

VIỆC CỦA BẠN
Tìm đủ số ảnh ở trên, mỗi ảnh kèm từ vựng và vị trí của từng từ, rồi trả về đúng một khối JSON theo mẫu ở cuối.
Bạn phải mở trang gốc của từng ảnh để kiểm giấy phép và kích thước. Không bịa link. Ảnh nào không mở được trang gốc thì bỏ.

A. ẢNH PHẢI ĐẠT MỌI ĐIỀU SAU
1. Giấy phép: chỉ nhận CC0, Public Domain, hoặc Unsplash License (dùng tự do, kể cả thương mại, không buộc ghi tên tác giả).
   Không nhận: CC BY, CC BY-SA và mọi giấy phép buộc ghi tên; Unsplash+; "editorial use only"; ảnh từ Google Images, Pinterest, báo
   chí, kho ảnh trả tiền; ảnh do AI tạo. Không chắc về giấy phép thì bỏ ảnh đó.
2. Nguồn nên tìm: Wikimedia Commons (lọc CC0 hoặc Public Domain; nhiều ảnh cũ của Unsplash ở đó là CC0), Unsplash.
3. Ảnh chụp thật (không phải tranh vẽ, bản đồ, ảnh ghép), khổ ngang tỉ lệ từ 4:3 tới 2:1, bản gốc rộng từ 2000px, nét.
4. Link ảnh là link TẢI TRỰC TIẾP một file JPEG rộng 1920 đến 2400px, nặng dưới 3 MB.
   - Wikimedia Commons: dùng link thu nhỏ 1920px của chính file đó (mục "Other resolutions" trên trang file).
   - Unsplash: https://images.unsplash.com/photo-…?fm=jpg&q=80&w=1920
5. ẢNH NGHỆ THUẬT, KHÔNG PHẢI ẢNH CHỤP MỘT VẬT. Tìm phong cảnh, thời tiết, bốn mùa, phố và làng lúc có ánh sáng đẹp: bình minh,
   hoàng hôn, sương, tuyết, đêm lên đèn, một người nhỏ giữa khung cảnh lớn. Ưu tiên Đức, Áo, Thuỵ Sĩ, rồi Việt Nam, rồi nơi khác.
   Không lấy: ảnh chụp cận một vật (cái ly, ổ bánh, đôi giày, con mèo), ảnh đồ ăn, ảnh sản phẩm, ảnh trong phòng, ảnh phẳng ban trưa.
6. BỐ CỤC HỢP VỚI KHUNG (điều kiện quan trọng nhất). Trên máy tính, trang web chỉ hiện MỘT DẢI NGANG của ảnh: ảnh tỉ lệ 3:2 chỉ còn
   37% chiều cao, 16:9 còn 44%, 4:3 còn 33%. Phần chính của ảnh phải nằm TRỌN trong một dải như thế: núi từ chân tới đỉnh, ngôi nhà
   từ nền tới nóc, người từ đầu tới chân, cây từ gốc tới ngọn, mặt trời cùng đường chân trời.
   Cách thử: che ảnh, chỉ chừa dải đó. Dải còn lại phải tự nó là một tấm ảnh đẹp, không có gì cụt đầu hay cụt chân.
   Hợp: đường chân trời, dãy núi xa, mặt hồ, cánh đồng, hàng cây, thành phố nhìn từ xa. Không hợp: tháp hay cây choán hết chiều cao,
   con đường chạy từ mép dưới lên giữa ảnh, chân dung, ảnh chụp từ trên xuống.
7. Không lấy ảnh có: mặt người nhận ra được ở cận cảnh; trẻ em; biển số xe; logo, biển hiệu, nhãn hiệu đọc được; nhiều chữ;
   tranh, tượng, tác phẩm nghệ thuật là vật chính; watermark; rượu bia, thuốc lá; chính trị, tôn giáo, bạo lực, tai nạn.
8. Không trùng với ảnh đã có (danh sách ở cuối) và không trùng nhau.

B. TỪ VỰNG TRÊN ẢNH
1. Mỗi ảnh 2 hoặc 3 từ, chỉ những thứ THẤY RÕ trong dải ở A6. Danh từ viết kèm mạo từ, số ít: "der See", "die Brücke", "das Dorf".
2. Kiểm chính tả và giống (der, die, das) của từng từ bằng Duden hoặc DWDS. Sai giống là lỗi nặng nhất.
3. "vi": nghĩa tiếng Việt ngắn gọn, viết thường. "en": nghĩa tiếng Anh, viết thường.
4. "x", "y": vị trí TÂM CỦA VẬT, tính bằng PHẦN TRĂM từ mép trái (x) và mép trên (y) của ảnh gốc, số nguyên 0 đến 100.
   ĐO TRÊN ẢNH THẬT: mở ảnh, tưởng tượng lưới 10 × 10 phủ lên ảnh rồi đọc toạ độ tâm của đúng vật đó. Không ước lượng từ lời tả.
5. "label": [x, y], CHỈ GHI KHI nhãn đứng ngay trên vật thì che mất vật. Khi đó nhãn đứng cạnh vật, và "label" là chỗ của MÉP NHÃN GẦN
   VẬT: từ điểm đó nhãn toả ra phía xa vật. Nhãn là một khối tối rộng chừng 12% bề ngang ảnh, cao chừng 4% chiều cao ảnh trên máy
   tính (điện thoại: rộng 45%, cao 17%; bên đó hết chỗ thì web tự đưa nhãn sang phía khác của vật).
   - Vật nhỏ hay là nhân vật của ảnh (mặt trời, mặt trăng, ngôi nhà nhỏ, một người, cái cây đứng một mình, đỉnh núi, ngọn tháp):
     phải có "label", ở phía có nền trống (trời, tuyết, nước), ngay ngoài mép vật chừng 1 tới 2:
     bên phải hay bên trái vật thì y gần bằng y của vật; bên trên hay bên dưới thì x gần bằng x của vật. Ưu tiên bên phải hay bên
     trái, về phía GIỮA ẢNH (vật ở nửa trái thì nhãn bên phải và ngược lại): màn nhỏ mới đủ chỗ cho nhãn.
     Khoảng từ tâm vật tới "label" không quá 20. Vật cao mà hẹp (người, tháp): "x", "y" lấy ở phần trên của vật (đầu, vai).
   - Mảng rộng (bầu trời, mặt hồ, khu rừng, cánh đồng, sương): không cần "label", x, y chọn một chỗ trống giữa mảng đó.
   Cả cái nhãn (tính bề rộng, bề cao ở trên) phải:
   - nằm trong ảnh, cách mép trái, mép phải ít nhất 4; tâm nhãn cách mép trên, mép dưới của dải "keep" ít nhất 3,5 (từ chính: 6,5);
   - không đè lên vật có "label" của từ khác. Tâm hai nhãn cách nhau ít nhất 25 theo x, hoặc ít nhất 11 theo y. Đẹp nhất là ba nhãn
     so le: trái, giữa, phải.
6. Đúng một từ có "main": true. Điện thoại chỉ hiện nhãn của từ này, rộng gần nửa ảnh: chọn nhân vật của ảnh khi cạnh nó còn chỗ
   trống, không thì chọn một mảng rộng, miễn nhãn không che mất cảnh đẹp.

C. CÁC TRƯỜNG KHÁC
- "code": mã riêng của ảnh, chỉ gồm chữ thường không dấu, số và gạch nối, 3 đến 40 ký tự, tả nội dung. Ví dụ: "ho-suong-som".
- "title_vi": tên ảnh tiếng Việt, tối đa 28 ký tự, gợi cảnh chứ không liệt kê, không có dấu chấm cuối. "title_en": tên tiếng Anh.
- "place": nơi chụp kèm tên nước bằng tiếng Đức nếu trang gốc ghi rõ ("Zermatt, Schweiz", "Đà Nẵng, Vietnam"). Tên ảnh đã nhắc địa danh
  thì chỉ ghi tên nước. Không biết chắc thì bỏ hẳn trường này, không đoán.
- "alt_vi", "alt_en": một câu tả ảnh cho người không nhìn thấy ảnh, tối đa 140 ký tự. Tả cái có trong ảnh, không viết "Ảnh của…".
- "keep": [y trên, y dưới], dải ngang chứa trọn phần chính của ảnh (phần trăm chiều cao ảnh). Rộng nhất: 37 với ảnh 3:2, 44 với ảnh
  16:9, 33 với ảnh 4:3. Mọi vật có tên phải nằm trong dải này. Trang web không bao giờ cắt vào dải này.
- "focus": [x, y], điểm giữ khi ảnh bị cắt: x thường là 50; y tính từ "keep": gọi v là phần nhìn thấy (37, 44 hoặc 33 như trên) thì
  y = (y trên + y dưới − v) / 2 / (100 − v) × 100, làm tròn, không nhỏ hơn 0, không lớn hơn 100.
- "url": link tải trực tiếp ở mục A4.
- "source_note": "Nguồn, tên file hoặc tác giả, link trang gốc, giấy phép (kiểm ngày/tháng/năm)".

D. CÁCH TRẢ LỜI
1. Một khối ```json duy nhất chứa một MẢNG các ảnh, đúng tên trường như mẫu, không thêm trường khác, không chú thích trong JSON.
2. Sau khối JSON, một bảng: code | link trang gốc | giấy phép đọc được trên trang | kích thước bản gốc.
3. Thiếu ảnh đạt yêu cầu thì trả ít hơn và nói rõ thiếu bao nhiêu. Không hạ điều kiện để cho đủ số.

MẪU MỘT ẢNH
[
  {
    "code": "thung-lung-tuyet",
    "title_vi": "Nắng sớm thung lũng tuyết",
    "title_en": "Morning sun in a snowy valley",
    "place": "Mittelberg, Österreich",
    "alt_vi": "Căn nhà gỗ nhỏ giữa tuyết trắng, nắng sớm rọi chéo qua rừng thông",
    "alt_en": "A small wooden hut in white snow with morning light slanting across the forest",
    "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1f/Mittelberg_Landscape_%28Unsplash%29.jpg/1920px-Mittelberg_Landscape_%28Unsplash%29.jpg",
    "source_note": "Wikimedia Commons, File:Mittelberg Landscape (Unsplash).jpg, https://commons.wikimedia.org/wiki/File:Mittelberg_Landscape_(Unsplash).jpg, CC0 (kiểm 26/12/2026)",
    "focus": [50, 90],
    "keep": [59, 91],
    "words": [
      { "front": "die Hütte", "vi": "nhà gỗ nhỏ", "en": "hut", "x": 70, "y": 80, "label": [70, 84], "main": true },
      { "front": "der Wald", "vi": "khu rừng", "en": "forest", "x": 22, "y": 70 },
      { "front": "der Schnee", "vi": "tuyết", "en": "snow", "x": 40, "y": 86 }
    ]
  }
]

TỰ KIỂM TRƯỚC KHI TRẢ (từng ảnh)
[ ] Đã mở trang gốc, giấy phép là CC0, Public Domain hoặc Unsplash License
[ ] Ảnh ngang, bản gốc rộng từ 2000px, link "url" mở ra đúng file JPEG
[ ] Là một khoảnh khắc có ánh sáng, không khí; không phải ảnh chụp một vật
[ ] Che ảnh chỉ chừa dải "keep": vẫn đẹp, không có gì cụt đầu hay cụt chân; dải không rộng quá mức ở mục C
[ ] 2 hoặc 3 từ, đúng giống, đúng chính tả, đúng một từ "main"
[ ] x, y đo trên ảnh thật, đúng tâm của đúng vật đó, và nằm trong dải "keep"
[ ] Không nhãn nào che nhân vật của ảnh (vật nhỏ thì có "label" ở ngay ngoài mép vật); các nhãn không đè nhau
[ ] "code" đúng dạng, không trùng danh sách đã có
[ ] Không có mặt người cận cảnh, trẻ em, logo, biển hiệu, biển số, rượu bia

ĐÃ CÓ TRONG HỆ THỐNG (không lấy lại ảnh cùng nội dung; từ chính thì ưu tiên từ chưa có)
Mã ảnh (191):
anh-tren-tuong, ao-phong, ba-chiec-leu, bai-bien-o-du, bai-cat-vang, ban-an-sang, ban-quan-ca-phe, bang-gia-banh-mi, banh-mi-nuong,
banh-quy-socola, banh-sung-bo, banh-xoan, ben-thuyen, bien-may, binh-minh-ben-ho, binh-minh-tren-alps, binh-minh-tren-dong,
bo-bien-co-thuyen, bo-bien-thanh-pho, bong-huong-duong, ca-voi, can-hoa-qua, can-phong-cu, canh-dong-cai, canh-dong-tulip,
canh-dong-xanh, cao-nguyen-chieu-tim, cao-tuyet, cau-go-luzern, cau-rong-da-nang, cau-tau-chieu-ta, cau-treo, cau-vong, cay-don-doc,
cay-lieu-ben-song, cheo-kayak, chim-co-do, choi-game, choi-piano, chum-nho, co-trong-nang, coi-gio-binh-minh, con-cat-chieu,
con-cuu, cua-hang-pho-mat, cua-so-vom, cuc-quang, dai-ngan-ha, dan-cuu, dao-nho-trong-suong, dau-tay, day-nha-pho, dem-trang,
di-bo-hoang-hon, di-bo-tren-bien, di-trong-rung-tuyet, dia-salad, dinh-nui-adelboden, dinh-nui-nang-vang, doc-sach-buoi-sang,
doi-hirzel-mua-dong, doi-hirzel-nang-vang, doi-lop-lop, doi-suong-som, dong-co-chieu-tim, dong-co-duoi-nui, dong-co-trong-suong,
dong-hoa-nghe-tay, duong-ham-la-vang, duong-mon-trong-rung, duong-qua-rung, duong-qua-vuon-nho, duong-uon-tren-doi,
duong-vao-thung-lung, duong-ve-adelboden, duong-xe-dap, firenze-chieu-tim, frankfurt-ve-dem, ghe-go-mua-thu, ghe-sofa, giay-da,
gio-tao, giuong-hong, hai-con-ngua, hang-cay-mua-thu, hang-rao-dong-co, ho-giua-nui, ho-giua-nui-xanh, ho-oeschinen, ho-seealpsee,
ho-suong-som, ho-va-rung, ho-xanh-giua-tuyet, hoa-dai-hoang-hon, hoa-huong-duong, hoa-sen, hoang-hon-tren-nui, huou-trong-suong,
khinh-khi-cau-soi-bong, khinh-khi-cau-tren-suong, khuc-song-uon, khung-cua-sang, la-roi-mua-thu, lang-ho-mua-dong, lang-nho,
lang-va-vuon-nho, lau-dai-neuschwanstein, leu-cam-trai, leu-tren-doi, leu-tren-tuyet, london-chang-vang, luot-song,
mat-troi-tren-nuoc, matterhorn-hoang-hon, may-cam-tren-ho, may-keo, may-ngang-nui, may-pha-ca-phe, may-tren-thanh-pho, meo-ngu,
meo-va-cua-so, mon-an-chay, nang-qua-rung-tuyet, nang-qua-vuon-cay, nang-som-trong-co, ngam-hoang-hon, ngoi-ben-ho,
ngua-trong-suong, nguoi-tren-dinh-nui, nha-ben-duong, nha-ben-ho-dem-dong, nha-do-trong-tuyet, nha-gach-cu, nha-go-giua-dong-hoa,
nha-go-len-den, nha-go-xanh, nha-kho-tren-dong-co, nha-nho-ben-ho-thu, nha-tho-ben-ho-thu, nha-tho-lang, nha-vang-ben-bien,
nhin-qua-cua-so, nui-hong-cuoi-ngay, nui-in-bong, nui-tim, nui-trong-suong-pontresina, nui-tuyet, nui-tuyet-trong-suong,
nui-vang-ben-ho, nui-xanh-mua-he, nui-xanh-noville, o-banh-chua, paris-chang-vang, phim-dan, pho-co-luc-toi, pho-mat-va-nho,
pho-thanh-pho, phong-an, phong-cho-san-bay, phong-khach, phong-ngu-co, phong-tam, quang-truong, quay-banh-mi, quay-rau-cu,
rau-ngoai-cho, rung-bang-ben-ho, rung-chim-trong-suong, rung-phu-tuyet, rung-trong-suong, rung-tuyet, sa-pa-trong-suong,
san-quan-vot-xanh, san-tennis, sap-hoa-qua, song-bang-aletsch, suong-som-bayern, suong-tren-cao-nguyen, suong-ven-rung, tach-ca-phe,
tau-dien-tren-pho, tau-dien-vang, tau-ven-song, thung-lung-tuyet, thuy-phi-co, thuyen-buom-hoang-hon, toa-thi-chinh, trang-moc,
troi-hong-tren-dong, vuon-nhat, xem-bong-da
Từ chính (116):
die Alpen, die Altstadt, der Apfel, die Badewanne, der Ball, die Bank, der Baum, der Berg, das Bett, der Bienenstock, das Bild, die
Blume, das Boot, die Brezel, das Brot, die Brücke, das Buch, das Croissant, das Dach, das Dorf, die Düne, die Erdbeere, das Fahrrad,
das Feld, der Felsen, das Fenster, die Fernbedienung, der Fernseher, das Flugzeug, der Fluss, der Fuchs, der Garten, das Gebirge,
der Gipfel, das Gras, der Hafen, die Hand, der Hang, das Haus, der Himmel, der Hirsch, der Horizont, das Hotel, der Hügel, die
Hütte, die Kaffeemaschine, die Karotte, die Katze, der Keks, die Kirche, das Klavier, der Koffer, der Käse, der Kürbis, die Laterne,
das Laub, das Licht, die Lotusblume, das Meer, der Mond, der Nebel, das Netz, das Nordlicht, die Orange, die Paprika, das Pferd, der
Platz, das Rathaus, der Rucksack, der Salat, das Sandwich, das Schaf, die Scheune, das Schloss, der Schnee, der Schuh, die Schüssel,
der See, das Segelboot, das Sofa, die Sonne, die Sonnenblume, der Sonnenschirm, die Stadt, der Stern, der Strand, die Straße, die
Straßenbahn, das T-Shirt, das Tal, die Tanne, die Tasse, der Tennisplatz, der Tisch, der Traktor, die Traube, die Tulpe, der Turm,
die Tür, das Ufer, der Vogel, der Vorhang, die Waage, der Wal, der Wald, der Wanderer, das Wasser, der Weg, der Weinberg, die Welle,
die Wiese, das Windrad, die Wolke, der Zaun, das Zelt, der Zug
```

## Nạp vào hệ thống

1. Gửi khối JSON cho Claude trong dự án Lernbuch và nói "nạp các ảnh này". Claude kiểm trùng mã, soát giống và chính tả của từ, rồi thêm vào mảng trong `database/data/anh-ngay.json` (ảnh đang dùng đứng trước, ảnh ngừng dùng đứng sau). Đẩy nhánh `work/**` có sửa file này thì workflow `soat-anh` tải từng ảnh bằng đúng link sẽ nạp, kiểm giới hạn (JPEG, dưới 3 MB, rộng từ 1600px) và vẽ tờ soát (lưới 10%, chấm số ở tâm vật, khối nhãn cạnh vật, hai vạch xanh của dải `keep`, dấu cộng ở điểm giữ) vào nhánh `ci-results`, thư mục `anh-ngay-soat/`: Claude xem tờ soát và sửa chỗ lệch trước khi nạp. Cùng lúc chép cỡ thật của ảnh mới từ `anh-ngay-soat/kich-co.json` vào `database/data/anh-ngay-kich-co.json`: test `tests/js/anhNgayDuTu.test.ts` dùng cỡ đó để kiểm **phần chính của ảnh không bao giờ bị cắt**, **mọi từ đều có nhãn** và **không nhãn nào che nhân vật của ảnh** ở mọi bề ngang; ảnh nào hỏng thì test đỏ kèm tên ảnh, bề ngang và chỗ hỏng. Phần chính cao hơn khung thì đổi ảnh, không nới số. Ảnh ngừng dùng thì không xoá khỏi file mà thêm `"status": "off"`: lệnh nạp sẽ tắt ảnh đó trên web.
2. Kiểm trên máy chủ thử: `php artisan app:nap-anh-ngay --thu` chỉ in bảng "sẽ tạo", "bỏ qua" kèm lý do, không ghi gì.
3. Sau khi file lên `main`: vào GitHub, Actions, `nap-anh`, Run workflow, chọn `chay-thu` để xem trước rồi `ghi` để nạp thật. Chạy lại không tạo trùng và không tải lại ảnh đã có.
4. Ảnh đủ điều kiện (rộng từ 1600px, có `alt_vi`, có ít nhất một từ) được bật ngay; ảnh hẹp hơn nằm ở trạng thái nháp. Lịch tự xếp 14 ngày tới và không lặp một ảnh trong 30 ngày.
5. Sửa một ảnh lẻ (kéo lại vị trí từ, đổi tên): trang quản trị, nhóm Nội dung, mục Ảnh mỗi ngày.

Ghi chú: phần giấy phép ở trên là cách dự án đang làm (bộ 26/12/2026: 59 ảnh CC0, 12 ảnh Public Domain, 20 ảnh Unsplash), không phải tư vấn pháp lý. Giấy phép nào đọc không rõ thì bỏ ảnh đó.
