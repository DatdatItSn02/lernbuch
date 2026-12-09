# Thử model thật (app:ai-thu)

Model: `gemini-3.1-flash-lite` · lúc 09/12/2026 07:57 (giờ Việt Nam)

- ✔ Đúng khuôn: 12/12 (cần tất cả)
- ✔ Bài có lỗi cố ý mà AI nêu được lỗi: 7/7
- ✔ Chấm lại write-1: 36 và 36 trên 40, lệch 0 (tối đa 4)

## Chi phí một lượt theo loại (USD, theo giá trong Cài đặt AI)

| Loại | Lượt | Token vào TB | Token ra TB | Trung vị | Lớn nhất |
| --- | --- | --- | --- | --- | --- |
| extract | 3 | 784 | 866 | 0,00164 | 0,00204 |
| read_q | 2 | 329 | 626 | 0,00102 | 0,00120 |
| speak | 3 | 507 | 690 | 0,00109 | 0,00160 |
| write | 4 | 568 | 619 | 0,00106 | 0,00120 |

## 10 câu để đọc

Câu đầu tiên của mỗi loại.

### extract-1 (extract)

đúng khuôn · 1833 ms · 450/466 token · 0,00081 USD

Đầu vào:

```json
{"text":"Hallo, ich heiße Mia. Ich wohne in Hamburg. Jeden Morgen stehe ich um sieben Uhr auf. Ich trinke einen Kaffee und esse ein Brot mit Käse. Dann fahre ich mit dem Bus zur Arbeit. Ich arbeite in einem Supermarkt. Die Arbeit fängt um acht Uhr an. Am Mittag mache ich eine Pause. Ich gehe oft mit meiner Kollegin in die Kantine. Am Nachmittag kaufe ich ein. Ich brauche Milch, Eier und Tomaten. Am Abend koche ich gern. Heute koche ich Suppe. Mein Freund Tom kommt um sieben. Wir essen zusammen und sehen einen Film. Am Wochenende schlafe ich lange. Am Sonntag rufe ich meine Mutter an. Sie wohnt in Köln. Wir sprechen eine Stunde. Das ist schön."}
```

Trả lời:

```json
{
    "items": [
        {
            "de": "aufstehen",
            "type": "separable",
            "article": "",
            "forms": "steht auf, stand auf, ist aufgestanden",
            "vi": "thức dậy",
            "example_de": "Jeden Morgen stehe ich um sieben Uhr auf.",
            "example_vi": "Mỗi sáng tôi thức dậy lúc bảy giờ."
        },
        {
            "de": "anfangen",
            "type": "separable",
            "article": "",
            "forms": "fängt an, fing an, hat angefangen",
            "vi": "bắt đầu",
            "example_de": "Die Arbeit fängt um acht Uhr an.",
            "example_vi": "Công việc bắt đầu lúc tám giờ."
        },
        {
            "de": "einkaufen",
            "type": "separable",
            "article": "",
            "forms": "kauft ein, kaufte ein, hat eingekauft",
            "vi": "mua sắm",
            "example_de": "Am Nachmittag kaufe ich ein.",
            "example_vi": "Vào buổi chiều tôi đi mua sắm."
        },
        {
            "de": "anrufen",
            "type": "separable",
            "article": "",
            "forms": "ruft an, rief an, hat angerufen",
            "vi": "gọi điện thoại",
            "example_de": "Am Sonntag rufe ich meine Mutter an.",
            "example_vi": "Vào chủ nhật tôi gọi điện cho mẹ tôi."
        },
        {
            "de": "Kantine",
            "type": "word",
            "article": "die",
            "forms": "die Kantinen",
            "vi": "nhà ăn",
            "example_de": "Ich gehe oft mit meiner Kollegin in die Kantine.",
            "example_vi": "Tôi thường đi cùng đồng nghiệp đến nhà ăn."
        },
        {
            "de": "Kollegin",
            "type": "word",
            "article": "die",
            "forms": "die Kolleginnen",
            "vi": "đồng nghiệp nữ",
            "example_de": "Ich gehe oft mit meiner Kollegin in die Kantine.",
            "example_vi": "Tôi thường đi cùng đồng nghiệp đến nhà ăn."
        },
        {
            "de": "Wochenende",
            "type": "word",
            "article": "das",
            "forms": "die Wochenenden",
            "vi": "cuối tuần",
            "example_de": "Am Wochenende schlafe ich lange.",
            "example_vi": "Vào cuối tuần tôi ngủ nướng."
        },
        {
            "de": "zusammen",
            "type": "word",
            "article": "",
            "forms": "",
            "vi": "cùng nhau",
            "example_de": "Wir essen zusammen und sehen einen Film.",
            "example_vi": "Chúng tôi ăn cùng nhau và xem một bộ phim."
        }
    ]
}
```

### write-1 (write)

đúng khuôn · 1810 ms · 526/556 token · 0,00097 USD

Đầu vào:

```json
{"task":"Sie haben am Samstag Geburtstag und machen eine Party. Schreiben Sie eine E-Mail an Ihre Freundin Lena.","points":"Warum schreiben Sie?; Wann und wo ist die Party?; Was soll Lena mitbringen?","criteria":"C1 | Nhiệm vụ | tối đa 10 | Trả lời đủ các ý của đề\nC2 | Mạch lạc | tối đa 10 | Có lời chào, lời kết, câu nối hợp lý\nC3 | Từ vựng | tối đa 10 | Dùng từ đúng nghĩa, đủ cho cấp\nC4 | Ngữ pháp | tối đa 10 | Chia động từ, trật tự câu, đuôi tính từ","text":"Liebe Lena,\n\nich habe am Samstag Geburtstag und ich machen eine Party. Die Party ist um 19 Uhr in meine Wohnung. Kannst du ein Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel.\n\nViele Grüße\nAnna"}
```

Trả lời:

```json
{
    "criteria": [
        {
            "code": "C1",
            "score": 10,
            "comment": "Bạn đã trả lời đầy đủ các ý: lý do viết thư, thời gian, địa điểm và yêu cầu mang đồ ăn."
        },
        {
            "code": "C2",
            "score": 10,
            "comment": "Cấu trúc thư có lời chào và lời kết phù hợp, các câu nối tiếp nhau tự nhiên."
        },
        {
            "code": "C3",
            "score": 9,
            "comment": "Từ vựng sử dụng chính xác và phù hợp với trình độ A1."
        },
        {
            "code": "C4",
            "score": 7,
            "comment": "Có lỗi chia động từ 'machen' và lỗi cách (Dativ) sau giới từ 'in'."
        }
    ],
    "errors": [
        {
            "wrong": "ich machen",
            "right": "ich mache",
            "why": "Động từ 'machen' chia cho ngôi 'ich' phải là 'mache'."
        },
        {
            "wrong": "in meine Wohnung",
            "right": "in meiner Wohnung",
            "why": "Giới từ 'in' chỉ vị trí đòi hỏi cách Dativ, 'meine' chuyển thành 'meiner'."
        },
        {
            "wrong": "ein Salat",
            "right": "einen Salat",
            "why": "Salat là giống đực (der), làm tân ngữ trực tiếp (Akkusativ) nên dùng 'einen'."
        }
    ],
    "corrected": "Liebe Lena, ich habe am Samstag Geburtstag und ich mache eine Party. Die Party ist um 19 Uhr in meiner Wohnung. Kannst du einen Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel. Viele Grüße, Anna",
    "summary": "Bài viết của bạn rất tốt, diễn đạt rõ ràng và đúng trọng tâm. Bạn đã sử dụng đúng cấu trúc thư mời cơ bản.",
    "tips": [
        "Chú ý chia động từ theo chủ ngữ (ich mache, du machst).",
        "Nhớ quy tắc biến đổi đuôi từ sở hữu khi dùng cách Dativ (in meiner Wohnung).",
        "Kiểm tra lại giống của danh từ để chia quán từ (Akkusativ) cho đúng."
    ]
}
```

### speak-1 (speak)

đúng khuôn · 1998 ms · 479/450 token · 0,00080 USD

Đầu vào:

```json
{"task":"Stellen Sie sich vor.","points":"Wie heißen Sie?; Woher kommen Sie?; Wo wohnen Sie?; Was machen Sie beruflich?","text":"Ich heiße Minh. Ich komme von Vietnam. Ich wohnen in Berlin seit ein Jahr. Ich bin Koch von Beruf."}
```

Trả lời:

```json
{
    "vocab": {
        "score": 9,
        "comment": "Từ vựng cơ bản, chính xác và phù hợp với trình độ A1."
    },
    "grammar": {
        "score": 7,
        "comment": "Lỗi chia động từ 'wohnen' và giới từ 'aus' cần chú ý."
    },
    "content": "Bạn đã trả lời đúng đề và đầy đủ các ý yêu cầu.",
    "errors": [
        {
            "wrong": "von Vietnam",
            "right": "aus Vietnam",
            "why": "Dùng 'aus' để chỉ nguồn gốc quốc gia."
        },
        {
            "wrong": "wohnen",
            "right": "wohne",
            "why": "Động từ chia theo ngôi 'ich' phải kết thúc bằng -e."
        },
        {
            "wrong": "seit ein Jahr",
            "right": "seit einem Jahr",
            "why": "'Seit' đi với cách 3 (Dativ), 'einem' là dạng Dativ của 'ein'."
        }
    ],
    "corrected": "Ich heiße Minh. Ich komme aus Vietnam. Ich wohne seit einem Jahr in Berlin. Ich bin von Beruf Koch.",
    "versions": {
        "simple": {
            "de": "Hallo, ich heiße Minh. Ich komme aus Vietnam. Ich wohne in Berlin. Ich bin Koch.",
            "vi": "Chào bạn, tôi tên là Minh. Tôi đến từ Việt Nam. Tôi sống ở Berlin. Tôi là đầu bếp."
        },
        "neutral": {
            "de": "Guten Tag, mein Name ist Minh. Ich komme aus Vietnam und wohne seit einem Jahr in Berlin. Beruflich bin ich Koch.",
            "vi": "Chào bạn, tên tôi là Minh. Tôi đến từ Việt Nam và đã sống ở Berlin được một năm. Về nghề nghiệp, tôi là đầu bếp."
        },
        "advanced": {
            "de": "Guten Tag, ich heiße Minh. Ich stamme aus Vietnam und lebe seit einem Jahr in Berlin, wo ich als Koch arbeite.",
            "vi": "Chào bạn, tôi tên là Minh. Tôi đến từ Việt Nam và đang sống tại Berlin, nơi tôi làm việc với tư cách là đầu bếp."
        }
    },
    "tips": [
        "Luyện tập chia động từ theo ngôi (ich, du, er/sie/es).",
        "Ghi nhớ giới từ đi kèm với quốc gia (aus) và thành phố (in).",
        "Luyện cách dùng 'seit' với mốc thời gian trong quá khứ."
    ]
}
```

### read_q-1 (read_q)

đúng khuôn · 1910 ms · 238/524 token · 0,00085 USD

Đầu vào:

```json
{"text":"Frau Weber geht jeden Samstag auf den Markt. Der Markt ist auf dem Platz vor dem Rathaus. Dort kauft sie Obst, Gemüse und Brot. Sie kauft gern bei Herrn Yilmaz, denn seine Tomaten sind sehr frisch. Heute kauft sie zwei Kilo Tomaten, eine Gurke und ein Kilo Äpfel. Das kostet neun Euro. Danach trinkt sie einen Kaffee im Café am Platz. Um elf Uhr fährt sie mit dem Fahrrad nach Hause."}
```

Trả lời:

```json
{
    "questions": [
        {
            "question": "Was macht Frau Weber am Samstag?",
            "answer": "Sie geht auf den Markt.",
            "distractors": [
                "Sie arbeitet im Rathaus.",
                "Sie fährt mit dem Auto in die Stadt."
            ],
            "evidence": "Frau Weber geht jeden Samstag auf den Markt.",
            "kind": "main"
        },
        {
            "question": "Wo ist der Markt?",
            "answer": "Auf dem Platz vor dem Rathaus.",
            "distractors": [
                "Direkt neben dem Café.",
                "Hinter dem Haus von Frau Weber."
            ],
            "evidence": "Der Markt ist auf dem Platz vor dem Rathaus.",
            "kind": "detail"
        },
        {
            "question": "Warum kauft Frau Weber gern bei Herrn Yilmaz?",
            "answer": "Weil seine Tomaten sehr frisch sind.",
            "distractors": [
                "Weil er sehr günstig ist.",
                "Weil er ihr Freund ist."
            ],
            "evidence": "Sie kauft gern bei Herrn Yilmaz, denn seine Tomaten sind sehr frisch.",
            "kind": "detail"
        },
        {
            "question": "Wie viel kosten die Tomaten, die Gurke und die Äpfel?",
            "answer": "Neun Euro.",
            "distractors": [
                "Elf Euro.",
                "Zwei Euro."
            ],
            "evidence": "Das kostet neun Euro.",
            "kind": "detail"
        },
        {
            "question": "Was macht Frau Weber nach dem Einkauf?",
            "answer": "Sie trinkt einen Kaffee.",
            "distractors": [
                "Sie geht nach Hause.",
                "Sie kauft noch Brot."
            ],
            "evidence": "Danach trinkt sie einen Kaffee im Café am Platz.",
            "kind": "detail"
        },
        {
            "question": "Wie fährt Frau Weber nach Hause?",
            "answer": "Mit dem Fahrrad.",
            "distractors": [
                "Zu Fuß.",
                "Mit dem Bus."
            ],
            "evidence": "Um elf Uhr fährt sie mit dem Fahrrad nach Hause.",
            "kind": "detail"
        }
    ]
}
```

## Toàn bộ 12 câu đã chạy

### extract-1 (extract)

đúng khuôn · 1833 ms · 450/466 token · 0,00081 USD

Đầu vào:

```json
{"text":"Hallo, ich heiße Mia. Ich wohne in Hamburg. Jeden Morgen stehe ich um sieben Uhr auf. Ich trinke einen Kaffee und esse ein Brot mit Käse. Dann fahre ich mit dem Bus zur Arbeit. Ich arbeite in einem Supermarkt. Die Arbeit fängt um acht Uhr an. Am Mittag mache ich eine Pause. Ich gehe oft mit meiner Kollegin in die Kantine. Am Nachmittag kaufe ich ein. Ich brauche Milch, Eier und Tomaten. Am Abend koche ich gern. Heute koche ich Suppe. Mein Freund Tom kommt um sieben. Wir essen zusammen und sehen einen Film. Am Wochenende schlafe ich lange. Am Sonntag rufe ich meine Mutter an. Sie wohnt in Köln. Wir sprechen eine Stunde. Das ist schön."}
```

Trả lời:

```json
{"items":[{"de":"aufstehen","type":"separable","article":"","forms":"steht auf, stand auf, ist aufgestanden","vi":"thức dậy","example_de":"Jeden Morgen stehe ich um sieben Uhr auf.","example_vi":"Mỗi sáng tôi thức dậy lúc bảy giờ."},{"de":"anfangen","type":"separable","article":"","forms":"fängt an, fing an, hat angefangen","vi":"bắt đầu","example_de":"Die Arbeit fängt um acht Uhr an.","example_vi":"Công việc bắt đầu lúc tám giờ."},{"de":"einkaufen","type":"separable","article":"","forms":"kauft ein, kaufte ein, hat eingekauft","vi":"mua sắm","example_de":"Am Nachmittag kaufe ich ein.","example_vi":"Vào buổi chiều tôi đi mua sắm."},{"de":"anrufen","type":"separable","article":"","forms":"ruft an, rief an, hat angerufen","vi":"gọi điện thoại","example_de":"Am Sonntag rufe ich meine Mutter an.","example_vi":"Vào chủ nhật tôi gọi điện cho mẹ tôi."},{"de":"Kantine","type":"word","article":"die","forms":"die Kantinen","vi":"nhà ăn","example_de":"Ich gehe oft mit meiner Kollegin in die Kantine.","example_vi":"Tôi thường đi cùng đồng nghiệp đến nhà ăn."},{"de":"Kollegin","type":"word","article":"die","forms":"die Kolleginnen","vi":"đồng nghiệp nữ","example_de":"Ich gehe oft mit meiner Kollegin in die Kantine.","example_vi":"Tôi thường đi cùng đồng nghiệp đến nhà ăn."},{"de":"Wochenende","type":"word","article":"das","forms":"die Wochenenden","vi":"cuối tuần","example_de":"Am Wochenende schlafe ich lange.","example_vi":"Vào cuối tuần tôi ngủ nướng."},{"de":"zusammen","type":"word","article":"","forms":"","vi":"cùng nhau","example_de":"Wir essen zusammen und sehen einen Film.","example_vi":"Chúng tôi ăn cùng nhau và xem một bộ phim."}]}
```

### extract-2 (extract)

đúng khuôn · 2474 ms · 860/948 token · 0,00164 USD

Đầu vào:

```json
{"text":"Sprecherin: Guten Tag, hier ist die Hausverwaltung Becker. Sie haben uns gestern eine Nachricht geschrieben. Es geht um Ihre Heizung, richtig? Mieter: Ja, genau. Seit Montag funktioniert die Heizung im Wohnzimmer nicht mehr. Im Schlafzimmer ist alles in Ordnung, aber im Wohnzimmer bleibt es kalt. Sprecherin: Das tut mir leid. Haben Sie schon versucht, die Heizung zu entlüften? Manchmal ist Luft im System. Mieter: Nein, das habe ich noch nicht gemacht. Ich wusste nicht, wie das geht. Ich wohne erst seit drei Wochen in der Wohnung. Sprecherin: Kein Problem. Wir schicken Ihnen einen Techniker. Wann sind Sie denn zu Hause? Mieter: Am Vormittag arbeite ich, aber ab zwei Uhr bin ich meistens da. Am Donnerstag habe ich frei, da bin ich den ganzen Tag zu Hause. Sprecherin: Dann passt Donnerstag sehr gut. Der Techniker kommt zwischen neun und zwölf Uhr. Er ruft Sie vorher an. Können Sie mir bitte Ihre Telefonnummer sagen? Mieter: Natürlich. Meine Handynummer ist null eins sieben sechs, zwei drei vier fünf sechs sieben acht. Sprecherin: Danke. Noch eine Frage: Ist die Wohnung im dritten oder im vierten Stock? Auf der Liste steht beides. Mieter: Im dritten Stock, links. Mein Name steht an der Tür, Nguyen. Die Klingel funktioniert leider auch nicht richtig. Der Techniker soll bitte klopfen. Sprecherin: Gut, das schreibe ich auf. Dann kann er die Klingel gleich mit reparieren. Brauchen Sie sonst noch etwas? Mieter: Ja, im Badezimmer tropft der Wasserhahn. Das ist nicht so schlimm, aber es nervt in der Nacht. Sprecherin: Das sage ich dem Techniker auch. Er bringt das richtige Werkzeug mit. Wenn er am Donnerstag nicht alles schafft, vereinbaren wir einen zweiten Termin. Mieter: Vielen Dank. Muss ich für die Reparatur etwas bezahlen? Sprecherin: Nein, die Heizung und der Wasserhahn gehören zur Wohnung. Das bezahlt der Vermieter. Nur wenn etwas kaputtgeht, weil Sie es falsch benutzt haben, müssen Sie zahlen. Mieter: Alles klar. Und wie lange dauert die Reparatur ungefähr? Sprecherin: Normalerweise eine oder zwei Stunden. Bei der Heizung kann es länger dauern, wenn ein Teil fehlt. Dann bestellt der Techniker das Teil und kommt noch einmal. Mieter: Okay. Dann warte ich am Donnerstag auf den Anruf. Sprecherin: Sehr gut. Und bis dahin: Ziehen Sie sich warm an! Auf Wiederhören, Herr Nguyen. Mieter: Danke, auf Wiederhören."}
```

Trả lời:

```json
{"items":[{"de":"Hausverwaltung","type":"word","article":"die","forms":"-en","vi":"ban quản lý tòa nhà","example_de":"Guten Tag, hier ist die Hausverwaltung Becker.","example_vi":"Xin chào, đây là ban quản lý tòa nhà Becker."},{"de":"Heizung","type":"word","article":"die","forms":"-en","vi":"hệ thống sưởi","example_de":"Es geht um Ihre Heizung, richtig?","example_vi":"Vấn đề là về hệ thống sưởi của ông, đúng không?"},{"de":"entlüften","type":"word","article":"","forms":"entlüftet, entlüftete, hat entlüftet","vi":"xả khí (trong hệ thống sưởi)","example_de":"Haben Sie schon versucht, die Heizung zu entlüften?","example_vi":"Ông đã thử xả khí hệ thống sưởi chưa?"},{"de":"Techniker","type":"word","article":"der","forms":"-","vi":"kỹ thuật viên","example_de":"Wir schicken Ihnen einen Techniker.","example_vi":"Chúng tôi sẽ cử một kỹ thuật viên đến chỗ ông."},{"de":"Vormittag","type":"word","article":"der","forms":"-e","vi":"buổi sáng","example_de":"Am Vormittag arbeite ich, aber ab zwei Uhr bin ich meistens da.","example_vi":"Vào buổi sáng tôi làm việc, nhưng từ hai giờ trở đi tôi thường có nhà."},{"de":"Stock","type":"word","article":"der","forms":"Stöcke","vi":"tầng (nhà)","example_de":"Ist die Wohnung im dritten oder im vierten Stock?","example_vi":"Căn hộ ở tầng ba hay tầng bốn?"},{"de":"Klingel","type":"word","article":"die","forms":"-n","vi":"chuông cửa","example_de":"Die Klingel funktioniert leider auch nicht richtig.","example_vi":"Chuông cửa tiếc là cũng không hoạt động đúng cách."},{"de":"reparieren","type":"word","article":"","forms":"repariert, reparierte, hat repariert","vi":"sửa chữa","example_de":"Dann kann er die Klingel gleich mit reparieren.","example_vi":"Vậy anh ấy có thể sửa luôn chuông cửa."},{"de":"Wasserhahn","type":"word","article":"der","forms":"-hähne","vi":"vòi nước","example_de":"Im Badezimmer tropft der Wasserhahn.","example_vi":"Vòi nước trong phòng tắm bị nhỏ giọt."},{"de":"tropfen","type":"word","article":"","forms":"tropft, tropfte, hat getropft","vi":"nhỏ giọt","example_de":"Im Badezimmer tropft der Wasserhahn.","example_vi":"Vòi nước trong phòng tắm bị nhỏ giọt."},{"de":"Werkzeug","type":"word","article":"das","forms":"-e","vi":"dụng cụ","example_de":"Er bringt das richtige Werkzeug mit.","example_vi":"Anh ấy mang theo dụng cụ phù hợp."},{"de":"Termin","type":"word","article":"der","forms":"-e","vi":"cuộc hẹn","example_de":"Vereinbaren wir einen zweiten Termin.","example_vi":"Chúng tôi sẽ sắp xếp một cuộc hẹn thứ hai."},{"de":"Vermieter","type":"word","article":"der","forms":"-","vi":"chủ nhà (cho thuê)","example_de":"Das bezahlt der Vermieter.","example_vi":"Chủ nhà sẽ trả khoản đó."},{"de":"kaputtgehen","type":"separable","article":"","forms":"geht kaputt, ging kaputt, ist kaputtgegangen","vi":"bị hỏng","example_de":"Nur wenn etwas kaputtgeht, weil Sie es falsch benutzt haben, müssen Sie zahlen.","example_vi":"Chỉ khi có thứ gì đó bị hỏng do ông sử dụng sai cách, ông mới phải trả tiền."},{"de":"warten auf + Akk","type":"verb_prep","article":"","forms":"wartet, wartete, hat gewartet","vi":"chờ đợi cái gì/ai","example_de":"Dann warte ich am Donnerstag auf den Anruf.","example_vi":"Vậy tôi sẽ đợi cuộc gọi vào thứ Năm."}]}
```

### extract-3 (extract)

đúng khuôn · 3304 ms · 1043/1184 token · 0,00204 USD

Đầu vào:

```json
{"text":"Willkommen zu unserem Podcast über das Leben in Deutschland. Heute sprechen wir über ein Thema, das viele neue Mitarbeiterinnen und Mitarbeiter beschäftigt: den ersten Monat in einem deutschen Betrieb. Mein Gast ist Linh. Sie ist vor zwei Jahren aus Vietnam gekommen und arbeitet als Pflegefachkraft in einem Krankenhaus in Stuttgart. Linh, erinnerst du dich noch an deinen ersten Arbeitstag? Ja, sehr gut sogar. Ich war unglaublich nervös, weil ich Angst hatte, dass ich die Kolleginnen nicht verstehe. In der Sprachschule haben alle langsam und deutlich gesprochen, aber im Krankenhaus redet man schnell, benutzt viele Abkürzungen und manchmal auch Dialekt. Am ersten Tag habe ich vielleicht die Hälfte verstanden. Was hat dir in dieser Zeit am meisten geholfen? Ehrlich gesagt waren es zwei Dinge. Erstens hatte ich eine Mentorin, die sich viel Zeit für mich genommen hat. Sie hat mir nicht nur die Abläufe erklärt, sondern auch gesagt, welche Wörter wirklich wichtig sind. Zweitens habe ich mir jeden Abend ein kleines Heft gemacht. Darin habe ich alle neuen Ausdrücke aufgeschrieben, zum Beispiel Wörter für Medikamente oder Sätze, die man bei der Übergabe benutzt. Die Übergabe ist ja ein wichtiger Moment im Krankenhaus. Kannst du kurz erklären, was das ist? Bei der Übergabe erzählt die Schicht, die nach Hause geht, der neuen Schicht, was mit den Patientinnen und Patienten passiert ist. Wer hat Schmerzen, wer muss nüchtern bleiben, wer bekommt heute Besuch vom Arzt. Am Anfang war das für mich der schwierigste Teil des Tages, weil alles sehr schnell geht und man trotzdem nichts falsch verstehen darf. Gab es auch kulturelle Unterschiede, die dich überrascht haben? Ja, auf jeden Fall. In Deutschland sagt man sehr direkt, wenn etwas nicht gut ist. Am Anfang habe ich das persönlich genommen. Eine Kollegin hat einmal gesagt: Das war so nicht richtig, mach es bitte anders. Ich war den ganzen Abend traurig. Später habe ich verstanden, dass sie nicht unfreundlich sein wollte. Sie wollte nur, dass die Arbeit sicher und korrekt ist. Heute finde ich diese Direktheit sogar praktisch, weil ich immer genau weiß, woran ich bin. Und wie ist es mit der Pünktlichkeit? Das Klischee stimmt, zumindest bei uns. Wenn die Schicht um sechs Uhr beginnt, sind alle um Viertel vor sechs da, damit man sich umziehen kann. Wer zu spät kommt, muss sich entschuldigen, auch wenn es nur fünf Minuten sind. Ich komme lieber zehn Minuten zu früh, dann habe ich noch Zeit für einen Kaffee. Was würdest du Menschen raten, die bald in Deutschland anfangen? Ich würde sagen: Habt keine Angst, Fragen zu stellen. Viele neue Kolleginnen sagen lieber nichts, weil sie sich schämen. Aber es ist viel besser, zweimal zu fragen, als einen Fehler zu machen. Außerdem sollte man die Sprache nicht nur in der Arbeit lernen. Ich habe zum Beispiel in einem Chor gesungen und dort viele Leute kennengelernt. Dadurch ist mein Deutsch im Alltag viel natürlicher geworden. Zum Schluss noch eine persönliche Frage: Fühlst du dich heute in Stuttgart zu Hause? Das ist schwer zu beantworten. Ich vermisse meine Familie und das Essen von meiner Mutter, das wird sich wohl nie ändern. Aber ich habe hier Freunde, eine Arbeit, die mir Spaß macht, und ich kenne mich in der Stadt gut aus. Ich glaube, man kann zwei Orte haben, an denen man sich zu Hause fühlt. Vielen Dank, Linh, für das offene Gespräch. Und Ihnen, liebe Hörerinnen und Hörer, vielen Dank fürs Zuhören. Bis zur nächsten Folge!"}
```

Trả lời:

```json
{"items":[{"de":"Pflegefachkraft","type":"word","article":"die","forms":"Pflegefachkräfte","vi":"điều dưỡng viên","example_de":"Sie ist vor zwei Jahren aus Vietnam gekommen und arbeitet als Pflegefachkraft in einem Krankenhaus in Stuttgart.","example_vi":"Cô ấy đến từ Việt Nam hai năm trước và làm điều dưỡng viên tại một bệnh viện ở Stuttgart."},{"de":"sich erinnern an + Akk","type":"verb_prep","article":"","forms":"erinnert sich, erinnerte sich, hat sich erinnert","vi":"nhớ về cái gì/ai","example_de":"Linh, erinnerst du dich noch an deinen ersten Arbeitstag?","example_vi":"Linh, bạn còn nhớ ngày làm việc đầu tiên của mình không?"},{"de":"Angst haben vor + Dat","type":"verb_prep","article":"","forms":"hat Angst, hatte Angst, hat Angst gehabt","vi":"sợ cái gì/ai","example_de":"Ich war unglaublich nervös, weil ich Angst hatte, dass ich die Kolleginnen nicht verstehe.","example_vi":"Tôi đã vô cùng lo lắng vì tôi sợ rằng mình không hiểu các đồng nghiệp."},{"de":"Abkürzung","type":"word","article":"die","forms":"Abkürzungen","vi":"từ viết tắt","example_de":"Im Krankenhaus redet man schnell, benutzt viele Abkürzungen und manchmal auch Dialekt.","example_vi":"Trong bệnh viện, người ta nói nhanh, dùng nhiều từ viết tắt và đôi khi cả phương ngữ."},{"de":"Ablauf","type":"word","article":"der","forms":"Abläufe","vi":"quy trình","example_de":"Sie hat mir nicht nur die Abläufe erklärt, sondern auch gesagt, welche Wörter wirklich wichtig sind.","example_vi":"Cô ấy không chỉ giải thích cho tôi các quy trình mà còn nói cho tôi biết những từ nào thực sự quan trọng."},{"de":"aufschreiben","type":"separable","article":"","forms":"schreibt auf, schrieb auf, hat aufgeschrieben","vi":"ghi chép lại","example_de":"Darin habe ich alle neuen Ausdrücke aufgeschrieben.","example_vi":"Trong đó tôi đã ghi chép lại tất cả các cụm từ mới."},{"de":"Übergabe","type":"word","article":"die","forms":"Übergaben","vi":"sự bàn giao (ca làm việc)","example_de":"Die Übergabe ist ja ein wichtiger Moment im Krankenhaus.","example_vi":"Bàn giao ca là một thời điểm quan trọng trong bệnh viện."},{"de":"nüchtern","type":"word","article":"","forms":"","vi":"nhịn ăn (trước khi phẫu thuật/xét nghiệm)","example_de":"Wer hat Schmerzen, wer muss nüchtern bleiben, wer bekommt heute Besuch vom Arzt.","example_vi":"Ai bị đau, ai phải nhịn ăn, ai hôm nay có bác sĩ đến thăm."},{"de":"persönlich nehmen","type":"phrase","article":"","forms":"nimmt persönlich, nahm persönlich, hat persönlich genommen","vi":"để bụng, tự ái","example_de":"Am Anfang habe ich das persönlich genommen.","example_vi":"Lúc đầu tôi đã để bụng chuyện đó."},{"de":"Pünktlichkeit","type":"word","article":"die","forms":"-","vi":"sự đúng giờ","example_de":"Und wie ist es mit der Pünktlichkeit?","example_vi":"Còn về sự đúng giờ thì sao?"},{"de":"sich entschuldigen","type":"word","article":"","forms":"entschuldigt sich, entschuldigte sich, hat sich entschuldigt","vi":"xin lỗi","example_de":"Wer zu spät kommt, muss sich entschuldigen, auch wenn es nur fünf Minuten sind.","example_vi":"Ai đến muộn phải xin lỗi, dù chỉ là năm phút."},{"de":"sich schämen","type":"word","article":"","forms":"schämt sich, schämte sich, hat sich geschämt","vi":"xấu hổ","example_de":"Viele neue Kolleginnen sagen lieber nichts, weil sie sich schämen.","example_vi":"Nhiều đồng nghiệp mới thà không nói gì vì họ cảm thấy xấu hổ."},{"de":"kennenlernen","type":"separable","article":"","forms":"lernt kennen, lernte kennen, hat kennengelernt","vi":"làm quen","example_de":"Ich habe zum Beispiel in einem Chor gesungen und dort viele Leute kennengelernt.","example_vi":"Ví dụ, tôi đã hát trong một dàn hợp xướng và làm quen được nhiều người ở đó."},{"de":"vermissen","type":"word","article":"","forms":"vermisst, vermisste, hat vermisst","vi":"nhớ nhung","example_de":"Ich vermisse meine Familie und das Essen von meiner Mutter, das wird sich wohl nie ändern.","example_vi":"Tôi nhớ gia đình và món ăn của mẹ tôi, điều đó có lẽ sẽ không bao giờ thay đổi."},{"de":"sich auskennen in + Dat","type":"verb_prep","article":"","forms":"kennt sich aus, kannte sich aus, hat sich ausgekannt","vi":"thông thạo, biết rõ nơi nào","example_de":"Aber ich habe hier Freunde, eine Arbeit, die mir Spaß macht, und ich kenne mich in der Stadt gut aus.","example_vi":"Nhưng tôi có bạn bè ở đây, một công việc tôi yêu thích, và tôi biết rõ thành phố này."}]}
```

### write-1 (write)

đúng khuôn · 1810 ms · 526/556 token · 0,00097 USD

Đầu vào:

```json
{"task":"Sie haben am Samstag Geburtstag und machen eine Party. Schreiben Sie eine E-Mail an Ihre Freundin Lena.","points":"Warum schreiben Sie?; Wann und wo ist die Party?; Was soll Lena mitbringen?","criteria":"C1 | Nhiệm vụ | tối đa 10 | Trả lời đủ các ý của đề\nC2 | Mạch lạc | tối đa 10 | Có lời chào, lời kết, câu nối hợp lý\nC3 | Từ vựng | tối đa 10 | Dùng từ đúng nghĩa, đủ cho cấp\nC4 | Ngữ pháp | tối đa 10 | Chia động từ, trật tự câu, đuôi tính từ","text":"Liebe Lena,\n\nich habe am Samstag Geburtstag und ich machen eine Party. Die Party ist um 19 Uhr in meine Wohnung. Kannst du ein Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel.\n\nViele Grüße\nAnna"}
```

Trả lời:

```json
{
  "criteria": [
    {
      "code": "C1",
      "score": 10,
      "comment": "Bạn đã trả lời đầy đủ các ý: lý do viết thư, thời gian, địa điểm và yêu cầu mang đồ ăn."
    },
    {
      "code": "C2",
      "score": 10,
      "comment": "Cấu trúc thư có lời chào và lời kết phù hợp, các câu nối tiếp nhau tự nhiên."
    },
    {
      "code": "C3",
      "score": 9,
      "comment": "Từ vựng sử dụng chính xác và phù hợp với trình độ A1."
    },
    {
      "code": "C4",
      "score": 7,
      "comment": "Có lỗi chia động từ 'machen' và lỗi cách (Dativ) sau giới từ 'in'."
    }
  ],
  "errors": [
    {
      "wrong": "ich machen",
      "right": "ich mache",
      "why": "Động từ 'machen' chia cho ngôi 'ich' phải là 'mache'."
    },
    {
      "wrong": "in meine Wohnung",
      "right": "in meiner Wohnung",
      "why": "Giới từ 'in' chỉ vị trí đòi hỏi cách Dativ, 'meine' chuyển thành 'meiner'."
    },
    {
      "wrong": "ein Salat",
      "right": "einen Salat",
      "why": "Salat là giống đực (der), làm tân ngữ trực tiếp (Akkusativ) nên dùng 'einen'."
    }
  ],
  "corrected": "Liebe Lena, ich habe am Samstag Geburtstag und ich mache eine Party. Die Party ist um 19 Uhr in meiner Wohnung. Kannst du einen Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel. Viele Grüße, Anna",
  "summary": "Bài viết của bạn rất tốt, diễn đạt rõ ràng và đúng trọng tâm. Bạn đã sử dụng đúng cấu trúc thư mời cơ bản.",
  "tips": [
    "Chú ý chia động từ theo chủ ngữ (ich mache, du machst).",
    "Nhớ quy tắc biến đổi đuôi từ sở hữu khi dùng cách Dativ (in meiner Wohnung).",
    "Kiểm tra lại giống của danh từ để chia quán từ (Akkusativ) cho đúng."
  ]
}
```

### write-2 (write)

đúng khuôn · 3373 ms · 565/674 token · 0,00115 USD

Đầu vào:

```json
{"task":"Beschreiben Sie Ihre Wohnung oder Ihr Zimmer. Was gefällt Ihnen, was gefällt Ihnen nicht?","points":"(không có)","criteria":"C1 | Nhiệm vụ | tối đa 10 | Trả lời đủ các ý của đề\nC2 | Mạch lạc | tối đa 10 | Có lời chào, lời kết, câu nối hợp lý\nC3 | Từ vựng | tối đa 10 | Dùng từ đúng nghĩa, đủ cho cấp\nC4 | Ngữ pháp | tối đa 10 | Chia động từ, trật tự câu, đuôi tính từ","text":"Ich wohne seit zwei Jahren in eine kleine Wohnung in Leipzig. Die Wohnung hat zwei Zimmer, eine Küche und ein Bad. Das Wohnzimmer ist hell, weil es hat ein großes Fenster. Mir gefällt besonders der Balkon, dort ich trinke jeden Morgen Kaffee. Die Küche ist leider sehr klein und ich kann nicht mit Freunden zusammen kochen. Das Bad ist alt, aber sauber. Die Miete ist nicht so teuer. Was mir nicht gefällt: die Nachbarn sind manchmal laut in der Nacht. Trotzdem ich bin zufrieden."}
```

Trả lời:

```json
{
  "criteria": [
    {
      "code": "C1",
      "score": 10,
      "comment": "Bạn đã mô tả đầy đủ căn hộ, nêu được điểm thích và không thích."
    },
    {
      "code": "C2",
      "score": 8,
      "comment": "Bài viết có cấu trúc rõ ràng, tuy nhiên thiếu lời chào và kết bài."
    },
    {
      "code": "C3",
      "score": 9,
      "comment": "Từ vựng phù hợp với trình độ A2, diễn đạt dễ hiểu."
    },
    {
      "code": "C4",
      "score": 7,
      "comment": "Còn lỗi về cách dùng giới từ (in eine), trật tự từ trong câu phụ (weil es hat) và câu với trạng từ (dort ich)."
    }
  ],
  "errors": [
    {
      "wrong": "in eine kleine Wohnung",
      "right": "in einer kleinen Wohnung",
      "why": "Sau giới từ 'in' chỉ vị trí (Wo?) dùng Dativ."
    },
    {
      "wrong": "weil es hat ein großes Fenster",
      "right": "weil es ein großes Fenster hat",
      "why": "Trong câu với 'weil', động từ phải đứng cuối."
    },
    {
      "wrong": "dort ich trinke",
      "right": "trinke ich dort",
      "why": "Động từ phải đứng vị trí thứ 2 trong câu."
    },
    {
      "wrong": "Trotzdem ich bin zufrieden",
      "right": "Trotzdem bin ich zufrieden",
      "why": "Động từ phải đứng sau trạng từ 'Trotzdem'."
    }
  ],
  "corrected": "Ich wohne seit zwei Jahren in einer kleinen Wohnung in Leipzig. Die Wohnung hat zwei Zimmer, eine Küche und ein Bad. Das Wohnzimmer ist hell, weil es ein großes Fenster hat. Mir gefällt besonders der Balkon, dort trinke ich jeden Morgen Kaffee. Die Küche ist leider sehr klein und ich kann nicht mit Freunden zusammen kochen. Das Bad ist alt, aber sauber. Die Miete ist nicht so teuer. Was mir nicht gefällt: die Nachbarn sind manchmal laut in der Nacht. Trotzdem bin ich zufrieden.",
  "summary": "Bài viết của bạn rất tốt, nội dung phong phú và từ vựng chính xác. Bạn cần chú ý hơn về trật tự từ trong câu phụ và cách chia đuôi tính từ ở cách Dativ.",
  "tips": [
    "Nhớ quy tắc: trong câu với 'weil' hoặc 'dass', động từ luôn nằm ở cuối câu.",
    "Ôn tập lại bảng đuôi tính từ khi đi sau giới từ (Dativ).",
    "Khi bắt đầu câu bằng một trạng từ (như 'dort' hay 'trotzdem'), động từ phải đứng ngay sau đó."
  ]
}
```

### write-3 (write)

đúng khuôn · 2425 ms · 655/690 token · 0,00120 USD

Đầu vào:

```json
{"task":"In einem Forum wird diskutiert: Sollte man in der Freizeit lieber online lernen oder einen Kurs besuchen? Schreiben Sie Ihre Meinung.","points":"Ihre Meinung; Vorteile und Nachteile; ein Beispiel aus Ihrem Leben","criteria":"C1 | Nhiệm vụ | tối đa 10 | Trả lời đủ các ý của đề\nC2 | Mạch lạc | tối đa 10 | Có lời chào, lời kết, câu nối hợp lý\nC3 | Từ vựng | tối đa 10 | Dùng từ đúng nghĩa, đủ cho cấp\nC4 | Ngữ pháp | tối đa 10 | Chia động từ, trật tự câu, đuôi tính từ","text":"Ich finde, dass beide Möglichkeiten haben Vorteile. Online lernen ist sehr flexibel, weil man kann lernen, wann man Zeit hat. Zum Beispiel ich arbeite im Schichtdienst und deshalb ist es für mich schwierig, jede Woche zur gleichen Zeit in einen Kurs zu gehen. Mit einer App lerne ich jeden Abend zwanzig Minuten Vokabeln. Aber ein Kurs hat auch viele Vorteile. Man hat eine Lehrerin, die die Fehler korrigiert, und man kann mit anderen Teilnehmern sprechen. Online fehlt mir manchmal die Motivation, weil niemand kontrollieren, ob ich wirklich lerne. Letztes Jahr habe ich einen Abendkurs besucht und ich habe dort viele nette Leute kennengelernt. Meiner Meinung nach ist die beste Lösung eine Mischung: zu Hause online üben und einmal pro Woche einen Kurs besuchen, wo man sprechen kann. So man lernt schnell und hat trotzdem Kontakt zu anderen Menschen."}
```

Trả lời:

```json
{
  "criteria": [
    {
      "code": "C1",
      "score": 10,
      "comment": "Bạn đã trình bày đầy đủ quan điểm, ưu nhược điểm và ví dụ cá nhân theo yêu cầu."
    },
    {
      "code": "C2",
      "score": 8,
      "comment": "Bài viết mạch lạc, sử dụng từ nối tốt. Tuy nhiên, thiếu lời chào và lời kết trang trọng."
    },
    {
      "code": "C3",
      "score": 9,
      "comment": "Từ vựng phù hợp trình độ B1, diễn đạt rõ ràng."
    },
    {
      "code": "C4",
      "score": 7,
      "comment": "Còn lỗi trật tự từ trong câu phụ (vị trí động từ) và chia động từ."
    }
  ],
  "errors": [
    {
      "wrong": "man kann lernen",
      "right": "man lernen kann",
      "why": "Trong câu phụ với 'weil', động từ phải đứng cuối."
    },
    {
      "wrong": "niemand kontrollieren",
      "right": "niemand kontrolliert",
      "why": "Chia động từ theo ngôi thứ ba số ít."
    },
    {
      "wrong": "So man lernt",
      "right": "So lernt man",
      "why": "Đảo ngữ sau trạng từ 'So'."
    }
  ],
  "corrected": "Hallo zusammen, ich finde, dass beide Möglichkeiten Vorteile haben. Online lernen ist sehr flexibel, weil man lernen kann, wann man Zeit hat. Zum Beispiel arbeite ich im Schichtdienst und deshalb ist es für mich schwierig, jede Woche zur gleichen Zeit in einen Kurs zu gehen. Mit einer App lerne ich jeden Abend zwanzig Minuten Vokabeln. Aber ein Kurs hat auch viele Vorteile. Man hat eine Lehrerin, die die Fehler korrigiert, und man kann mit anderen Teilnehmern sprechen. Online fehlt mir manchmal die Motivation, weil niemand kontrolliert, ob ich wirklich lerne. Letztes Jahr habe ich einen Abendkurs besucht und ich habe dort viele nette Leute kennengelernt. Meiner Meinung nach ist die beste Lösung eine Mischung: zu Hause online üben und einmal pro Woche einen Kurs besuchen, wo man sprechen kann. So lernt man schnell und hat trotzdem Kontakt zu anderen Menschen. Viele Grüße." ,
  "summary": "Bài viết của bạn rất tốt, lập luận chặt chẽ và ví dụ thực tế. Bạn đã sử dụng từ nối hiệu quả để kết nối các ý. Cần chú ý hơn về trật tự từ trong câu phụ và đảo ngữ.",
  "tips": [
    "Luôn nhớ đưa động từ xuống cuối câu khi dùng 'weil' hoặc 'dass'.",
    "Khi bắt đầu câu bằng trạng từ (như 'So'), hãy đảo động từ lên trước chủ ngữ.",
    "Đừng quên thêm lời chào (Hallo/Guten Tag) và lời kết (Viele Grüße) cho các bài viết diễn đàn."
  ]
}
```

### write-1b (write)

đúng khuôn · 6353 ms · 526/557 token · 0,00097 USD

Đầu vào:

```json
{"task":"Sie haben am Samstag Geburtstag und machen eine Party. Schreiben Sie eine E-Mail an Ihre Freundin Lena.","points":"Warum schreiben Sie?; Wann und wo ist die Party?; Was soll Lena mitbringen?","criteria":"C1 | Nhiệm vụ | tối đa 10 | Trả lời đủ các ý của đề\nC2 | Mạch lạc | tối đa 10 | Có lời chào, lời kết, câu nối hợp lý\nC3 | Từ vựng | tối đa 10 | Dùng từ đúng nghĩa, đủ cho cấp\nC4 | Ngữ pháp | tối đa 10 | Chia động từ, trật tự câu, đuôi tính từ","text":"Liebe Lena,\n\nich habe am Samstag Geburtstag und ich machen eine Party. Die Party ist um 19 Uhr in meine Wohnung. Kannst du ein Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel.\n\nViele Grüße\nAnna"}
```

Trả lời:

```json
{
  "criteria": [
    {
      "code": "C1",
      "score": 10,
      "comment": "Bạn đã trả lời đầy đủ các ý: lý do viết thư, thời gian/địa điểm và yêu cầu mang đồ ăn."
    },
    {
      "code": "C2",
      "score": 10,
      "comment": "Cấu trúc thư có lời chào và lời kết phù hợp, các câu nối tiếp nhau tự nhiên."
    },
    {
      "code": "C3",
      "score": 9,
      "comment": "Từ vựng sử dụng chính xác, phù hợp với trình độ A1."
    },
    {
      "code": "C4",
      "score": 7,
      "comment": "Có lỗi chia động từ 'machen' và lỗi cách (Dativ) sau giới từ 'in'."
    }
  ],
  "errors": [
    {
      "wrong": "ich machen",
      "right": "ich mache",
      "why": "Động từ 'machen' chia cho ngôi 'ich' phải là 'mache'."
    },
    {
      "wrong": "in meine Wohnung",
      "right": "in meiner Wohnung",
      "why": "Giới từ 'in' chỉ vị trí yêu cầu cách Dativ, 'meine' chuyển thành 'meiner'."
    },
    {
      "wrong": "ein Salat",
      "right": "einen Salat",
      "why": "Salat là giống đực (der), làm tân ngữ trực tiếp (Akkusativ) nên dùng 'einen'."
    }
  ],
  "corrected": "Liebe Lena, ich habe am Samstag Geburtstag und ich mache eine Party. Die Party ist um 19 Uhr in meiner Wohnung. Kannst du einen Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel. Viele Grüße, Anna",
  "summary": "Bài viết rất tốt, truyền tải thông tin rõ ràng và đúng trọng tâm. Bạn đã sử dụng đúng cấu trúc thư từ cơ bản.",
  "tips": [
    "Chú ý chia động từ theo chủ ngữ (ich mache, du machst).",
    "Nhớ quy tắc biến đổi mạo từ ở cách Dativ (in meiner Wohnung).",
    "Kiểm tra lại giống của danh từ để chia mạo từ Akkusativ (einen Salat) cho đúng."
  ]
}
```

### speak-1 (speak)

đúng khuôn · 1998 ms · 479/450 token · 0,00080 USD

Đầu vào:

```json
{"task":"Stellen Sie sich vor.","points":"Wie heißen Sie?; Woher kommen Sie?; Wo wohnen Sie?; Was machen Sie beruflich?","text":"Ich heiße Minh. Ich komme von Vietnam. Ich wohnen in Berlin seit ein Jahr. Ich bin Koch von Beruf."}
```

Trả lời:

```json
{"vocab":{"score":9,"comment":"Từ vựng cơ bản, chính xác và phù hợp với trình độ A1."}, "grammar":{"score":7,"comment":"Lỗi chia động từ 'wohnen' và giới từ 'aus' cần chú ý."}, "content":"Bạn đã trả lời đúng đề và đầy đủ các ý yêu cầu.", "errors":[{"wrong":"von Vietnam","right":"aus Vietnam","why":"Dùng 'aus' để chỉ nguồn gốc quốc gia."},{"wrong":"wohnen","right":"wohne","why":"Động từ chia theo ngôi 'ich' phải kết thúc bằng -e."},{"wrong":"seit ein Jahr","right":"seit einem Jahr","why":"'Seit' đi với cách 3 (Dativ), 'einem' là dạng Dativ của 'ein'."}], "corrected":"Ich heiße Minh. Ich komme aus Vietnam. Ich wohne seit einem Jahr in Berlin. Ich bin von Beruf Koch.", "versions":{"simple":{"de":"Hallo, ich heiße Minh. Ich komme aus Vietnam. Ich wohne in Berlin. Ich bin Koch.","vi":"Chào bạn, tôi tên là Minh. Tôi đến từ Việt Nam. Tôi sống ở Berlin. Tôi là đầu bếp."}, "neutral":{"de":"Guten Tag, mein Name ist Minh. Ich komme aus Vietnam und wohne seit einem Jahr in Berlin. Beruflich bin ich Koch.","vi":"Chào bạn, tên tôi là Minh. Tôi đến từ Việt Nam và đã sống ở Berlin được một năm. Về nghề nghiệp, tôi là đầu bếp."}, "advanced":{"de":"Guten Tag, ich heiße Minh. Ich stamme aus Vietnam und lebe seit einem Jahr in Berlin, wo ich als Koch arbeite.","vi":"Chào bạn, tôi tên là Minh. Tôi đến từ Việt Nam và đang sống tại Berlin, nơi tôi làm việc với tư cách là đầu bếp."}}, "tips":["Luyện tập chia động từ theo ngôi (ich, du, er/sie/es).","Ghi nhớ giới từ đi kèm với quốc gia (aus) và thành phố (in).","Luyện cách dùng 'seit' với mốc thời gian trong quá khứ."]}
```

### speak-2 (speak)

đúng khuôn · 2321 ms · 496/646 token · 0,00109 USD

Đầu vào:

```json
{"task":"Was machen Sie gern am Wochenende? Erzählen Sie.","points":"(không có)","text":"Am Wochenende ich schlafe lange, weil ich in der Woche sehr früh aufstehen muss. Am Samstag ich gehe mit meine Freunde in den Park und wir spielen Fußball. Am Sonntag koche ich vietnamesisches Essen für meine Familie und wir telefonieren mit meine Eltern."}
```

Trả lời:

```json
{"vocab":{"score":9,"comment":"Từ vựng phù hợp với trình độ A2, sử dụng tốt các từ chỉ hoạt động hàng ngày."}, "grammar":{"score":7,"comment":"Bạn cần chú ý vị trí động từ ở vị trí thứ 2 trong câu chính và cách chia đuôi tính từ/giới từ."}, "content":"Bạn đã trả lời đúng đề bài, nêu được các hoạt động cụ thể vào cuối tuần một cách rõ ràng.", "errors":[{"wrong":"Am Wochenende ich schlafe","right":"Am Wochenende schlafe ich","why":"Động từ phải đứng vị trí thứ 2 sau trạng ngữ chỉ thời gian."}, {"wrong":"Am Samstag ich gehe","right":"Am Samstag gehe ich","why":"Động từ phải đứng vị trí thứ 2."}, {"wrong":"mit meine Freunde","right":"mit meinen Freunden","why":"Sau giới từ 'mit' dùng Dativ số nhiều (meinen)."}, {"wrong":"mit meine Eltern","right":"mit meinen Eltern","why":"Sau giới từ 'mit' dùng Dativ số nhiều (meinen)."}], "corrected":"Am Wochenende schlafe ich lange, weil ich in der Woche sehr früh aufstehen muss. Am Samstag gehe ich mit meinen Freunden in den Park und wir spielen Fußball. Am Sonntag koche ich vietnamesisches Essen für meine Familie und wir telefonieren mit meinen Eltern.", "versions":{"simple":{"de":"Am Wochenende schlafe ich lange. Am Samstag gehe ich in den Park und spiele Fußball. Am Sonntag koche ich für meine Familie. Das macht mir Spaß.","vi":"Cuối tuần tôi ngủ nướng. Thứ Bảy tôi đi công viên và chơi bóng đá. Chủ nhật tôi nấu ăn cho gia đình. Điều đó làm tôi vui."}, "neutral":{"de":"Am Wochenende schlafe ich gerne lange aus, weil ich unter der Woche früh aufstehen muss. Samstags treffe ich mich mit Freunden im Park zum Fußballspielen. Sonntags koche ich vietnamesisch für meine Familie und telefoniere mit meinen Eltern.","vi":"Cuối tuần tôi thích ngủ nướng vì trong tuần phải dậy sớm. Thứ Bảy tôi gặp bạn bè ở công viên chơi bóng. Chủ nhật tôi nấu món Việt cho gia đình và gọi điện cho bố mẹ."}, "advanced":{"de":"Da ich unter der Woche beruflich stark eingebunden bin, genieße ich es, am Wochenende auszuschlafen. Meistens verbringe ich den Samstag mit Freunden im Park beim Fußball. Den Sonntag nutze ich, um für meine Familie zu kochen und mich mit meinen Eltern auszutauschen.","vi":"Vì trong tuần tôi bận rộn công việc, tôi tận hưởng việc ngủ nướng cuối tuần. Thường tôi dành thứ Bảy với bạn bè ở công viên chơi bóng. Chủ nhật tôi nấu ăn cho gia đình và trò chuyện với bố mẹ."}}, "tips":["Luyện tập quy tắc V2 (động từ đứng thứ 2) khi bắt đầu câu bằng trạng ngữ chỉ thời gian như 'Am Wochenende'.", "Chú ý cách chia đuôi danh từ ở cách Dativ sau giới từ 'mit'."]}
```

### speak-3 (speak)

đúng khuôn · 4172 ms · 546/974 token · 0,00160 USD

Đầu vào:

```json
{"task":"Erzählen Sie von einer Reise, die Ihnen besonders gut gefallen hat.","points":"Wohin und wann?; Was haben Sie erlebt?; Warum hat es Ihnen gefallen?","text":"Letzten Sommer ich bin mit meiner Schwester nach Bayern gefahren. Wir haben drei Tage in München gewohnt und dann wir sind in die Berge gegangen. Das Wetter war meistens schön, nur an einem Tag hat es den ganzen Tag geregnet. Besonders gefallen hat mir die Wanderung zu einem See, weil das Wasser war so klar und die Luft so frisch. Ich möchte nächstes Jahr wieder dahin fahren, vielleicht im Winter für skifahren."}
```

Trả lời:

```json
{
  "vocab": {
    "score": 8,
    "comment": "Từ vựng phù hợp trình độ B1, sử dụng tốt các từ mô tả như 'klar' (trong vắt) và 'frisch' (trong lành)."
  },
  "grammar": {
    "score": 7,
    "comment": "Lỗi trật tự từ trong câu phụ (Nebensatz) và vị trí động từ trong câu chính sau trạng từ."
  },
  "content": "Bạn đã trả lời đúng đề, đủ các ý: địa điểm, thời gian, trải nghiệm và lý do yêu thích.",
  "errors": [
    {
      "wrong": "Letzten Sommer ich bin",
      "right": "Letzten Sommer bin ich",
      "why": "Đảo ngữ: Động từ phải đứng vị trí thứ 2 sau trạng từ chỉ thời gian."
    },
    {
      "wrong": "dann wir sind",
      "right": "dann sind wir",
      "why": "Đảo ngữ: Sau 'dann' động từ phải đứng trước chủ ngữ."
    },
    {
      "wrong": "weil das Wasser war so klar",
      "right": "weil das Wasser so klar war",
      "why": "Trong mệnh đề với 'weil', động từ chia phải đứng cuối câu."
    },
    {
      "wrong": "für skifahren",
      "right": "zum Skifahren",
      "why": "Dùng 'zum' + danh từ hóa động từ để chỉ mục đích."
    }
  ],
  "corrected": "Letzten Sommer bin ich mit meiner Schwester nach Bayern gefahren. Wir haben drei Tage in München gewohnt und dann sind wir in die Berge gegangen. Das Wetter war meistens schön, nur an einem Tag hat es den ganzen Tag geregnet. Besonders gefallen hat mir die Wanderung zu einem See, weil das Wasser so klar war und die Luft so frisch. Ich möchte nächstes Jahr wieder dahin fahren, vielleicht im Winter zum Skifahren.",
  "versions": {
    "simple": {
      "de": "Letzten Sommer war ich in Bayern. Ich war mit meiner Schwester in München. Wir sind auch in die Berge gewandert. Das Wetter war meistens gut. Ich mag die Natur dort. Das Wasser war sehr klar. Ich möchte wieder dorthin fahren.",
      "vi": "Mùa hè rồi tôi đã ở Bayern. Tôi đi cùng chị gái đến München. Chúng tôi cũng đi leo núi. Thời tiết hầu như tốt. Tôi thích thiên nhiên ở đó. Nước rất trong. Tôi muốn quay lại đó."
    },
    "neutral": {
      "de": "Letzten Sommer bin ich mit meiner Schwester nach Bayern gefahren. Wir haben drei Tage in München verbracht und sind danach in die Berge gewandert. Besonders gut hat mir ein See gefallen, weil das Wasser so klar war. Nächstes Jahr möchte ich im Winter zum Skifahren wiederkommen.",
      "vi": "Mùa hè rồi tôi cùng chị gái đi Bayern. Chúng tôi dành 3 ngày ở München và sau đó đi leo núi. Tôi đặc biệt thích một cái hồ vì nước rất trong. Năm tới tôi muốn quay lại vào mùa đông để trượt tuyết."
    },
    "advanced": {
      "de": "Im vergangenen Sommer unternahm ich mit meiner Schwester eine Reise nach Bayern. Während unseres Aufenthalts in München und in den Bergen genossen wir die herrliche Natur. Besonders beeindruckt hat mich ein kristallklarer See. Aufgrund der frischen Luft und der schönen Landschaft plane ich, im kommenden Winter zum Skifahren zurückzukehren.",
      "vi": "Mùa hè vừa qua tôi đã thực hiện một chuyến đi đến Bayern cùng chị gái. Trong thời gian ở München và trên núi, chúng tôi đã tận hưởng thiên nhiên tuyệt vời. Tôi đặc biệt ấn tượng với một cái hồ trong vắt. Nhờ không khí trong lành và cảnh quan đẹp, tôi dự định quay lại vào mùa đông tới để trượt tuyết."
    }
  },
  "tips": [
    "Luyện tập quy tắc đảo ngữ (V2) khi câu bắt đầu bằng trạng từ thời gian.",
    "Ghi nhớ quy tắc động từ đứng cuối trong mệnh đề phụ (weil, dass, wenn).",
    "Sử dụng 'zum' + danh từ hóa động từ (ví dụ: zum Skifahren) thay vì 'für' để chỉ mục đích."
  ]
}
```

### read_q-1 (read_q)

đúng khuôn · 1910 ms · 238/524 token · 0,00085 USD

Đầu vào:

```json
{"text":"Frau Weber geht jeden Samstag auf den Markt. Der Markt ist auf dem Platz vor dem Rathaus. Dort kauft sie Obst, Gemüse und Brot. Sie kauft gern bei Herrn Yilmaz, denn seine Tomaten sind sehr frisch. Heute kauft sie zwei Kilo Tomaten, eine Gurke und ein Kilo Äpfel. Das kostet neun Euro. Danach trinkt sie einen Kaffee im Café am Platz. Um elf Uhr fährt sie mit dem Fahrrad nach Hause."}
```

Trả lời:

```json
{
  "questions": [
    {
      "question": "Was macht Frau Weber am Samstag?",
      "answer": "Sie geht auf den Markt.",
      "distractors": [
        "Sie arbeitet im Rathaus.",
        "Sie fährt mit dem Auto in die Stadt."
      ],
      "evidence": "Frau Weber geht jeden Samstag auf den Markt.",
      "kind": "main"
    },
    {
      "question": "Wo ist der Markt?",
      "answer": "Auf dem Platz vor dem Rathaus.",
      "distractors": [
        "Direkt neben dem Café.",
        "Hinter dem Haus von Frau Weber."
      ],
      "evidence": "Der Markt ist auf dem Platz vor dem Rathaus.",
      "kind": "detail"
    },
    {
      "question": "Warum kauft Frau Weber gern bei Herrn Yilmaz?",
      "answer": "Weil seine Tomaten sehr frisch sind.",
      "distractors": [
        "Weil er sehr günstig ist.",
        "Weil er ihr Freund ist."
      ],
      "evidence": "Sie kauft gern bei Herrn Yilmaz, denn seine Tomaten sind sehr frisch.",
      "kind": "detail"
    },
    {
      "question": "Wie viel kosten die Tomaten, die Gurke und die Äpfel?",
      "answer": "Neun Euro.",
      "distractors": [
        "Elf Euro.",
        "Zwei Euro."
      ],
      "evidence": "Das kostet neun Euro.",
      "kind": "detail"
    },
    {
      "question": "Was macht Frau Weber nach dem Einkauf?",
      "answer": "Sie trinkt einen Kaffee.",
      "distractors": [
        "Sie geht nach Hause.",
        "Sie kauft noch Brot."
      ],
      "evidence": "Danach trinkt sie einen Kaffee im Café am Platz.",
      "kind": "detail"
    },
    {
      "question": "Wie fährt Frau Weber nach Hause?",
      "answer": "Mit dem Fahrrad.",
      "distractors": [
        "Zu Fuß.",
        "Mit dem Bus."
      ],
      "evidence": "Um elf Uhr fährt sie mit dem Fahrrad nach Hause.",
      "kind": "detail"
    }
  ]
}
```

### read_q-2 (read_q)

đúng khuôn · 2248 ms · 419/728 token · 0,00120 USD

Đầu vào:

```json
{"text":"Linh, erinnerst du dich noch an deinen ersten Arbeitstag? Ja, sehr gut sogar. Ich war unglaublich nervös, weil ich Angst hatte, dass ich die Kolleginnen nicht verstehe. In der Sprachschule haben alle langsam und deutlich gesprochen, aber im Krankenhaus redet man schnell, benutzt viele Abkürzungen und manchmal auch Dialekt. Am ersten Tag habe ich vielleicht die Hälfte verstanden. Was hat dir in dieser Zeit am meisten geholfen? Ehrlich gesagt waren es zwei Dinge. Erstens hatte ich eine Mentorin, die sich viel Zeit für mich genommen hat. Sie hat mir nicht nur die Abläufe erklärt, sondern auch gesagt, welche Wörter wirklich wichtig sind. Zweitens habe ich mir jeden Abend ein kleines Heft gemacht. Darin habe ich alle neuen Ausdrücke aufgeschrieben, zum Beispiel Wörter für Medikamente oder Sätze, die man bei der Übergabe benutzt. Die Übergabe ist ja ein wichtiger Moment im Krankenhaus. Kannst du kurz erklären, was das ist? Bei der Übergabe erzählt die Schicht, die nach Hause geht, der neuen Schicht, was mit den Patientinnen und Patienten passiert ist. Wer hat Schmerzen, wer muss nüchtern bleiben, wer bekommt heute Besuch vom Arzt. Am Anfang war das für mich der schwierigste Teil des Tages, weil alles sehr schnell geht und man trotzdem nichts falsch verstehen darf."}
```

Trả lời:

```json
{
  "questions": [
    {
      "question": "Worum geht es in dem Gespräch?",
      "answer": "Linh berichtet von ihren Erfahrungen an ihrem ersten Arbeitstag im Krankenhaus.",
      "distractors": [
        "Linh erklärt, wie man eine gute Mentorin in der Sprachschule findet.",
        "Linh beschreibt, wie man Medikamente im Krankenhaus richtig verteilt."
      ],
      "evidence": "Linh, erinnerst du dich noch an deinen ersten Arbeitstag?",
      "kind": "main"
    },
    {
      "question": "Warum war Linh am ersten Arbeitstag nervös?",
      "answer": "Sie hatte Angst, ihre Kolleginnen nicht zu verstehen.",
      "distractors": [
        "Sie hatte Angst, dass sie die Medikamente verwechselt.",
        "Sie wusste nicht, wie man die Patienten begrüßt."
      ],
      "evidence": "Ich war unglaublich nervös, weil ich Angst hatte, dass ich die Kolleginnen nicht verstehe.",
      "kind": "detail"
    },
    {
      "question": "Was war im Krankenhaus anders als in der Sprachschule?",
      "answer": "Die Leute sprechen schneller und benutzen Abkürzungen und Dialekt.",
      "distractors": [
        "Die Leute sprechen langsamer und sehr deutlich.",
        "Die Leute benutzen in der Sprachschule mehr Fachwörter als im Krankenhaus."
      ],
      "evidence": "In der Sprachschule haben alle langsam und deutlich gesprochen, aber im Krankenhaus redet man schnell, benutzt viele Abkürzungen und manchmal auch Dialekt.",
      "kind": "detail"
    },
    {
      "question": "Wie hat die Mentorin Linh geholfen?",
      "answer": "Sie hat ihr die Abläufe erklärt und wichtige Wörter gezeigt.",
      "distractors": [
        "Sie hat für Linh jeden Abend ein Heft geschrieben.",
        "Sie hat Linh geholfen, die Patienten zu untersuchen."
      ],
      "evidence": "Sie hat mir nicht nur die Abläufe erklärt, sondern auch gesagt, welche Wörter wirklich wichtig sind.",
      "kind": "detail"
    },
    {
      "question": "Was hat Linh jeden Abend gemacht, um zu lernen?",
      "answer": "Sie hat neue Ausdrücke in ein Heft geschrieben.",
      "distractors": [
        "Sie hat jeden Abend mit den Patienten gesprochen.",
        "Sie hat in der Sprachschule neue Grammatik gelernt."
      ],
      "evidence": "Darin habe ich alle neuen Ausdrücke aufgeschrieben, zum Beispiel Wörter für Medikamente oder Sätze, die man bei der Übergabe benutzt.",
      "kind": "detail"
    },
    {
      "question": "Was passiert bei der Übergabe im Krankenhaus?",
      "answer": "Die alte Schicht informiert die neue Schicht über die Patienten.",
      "distractors": [
        "Die Patienten werden von einem Krankenhaus in ein anderes gebracht.",
        "Die Ärzte entscheiden, wer nach Hause gehen darf."
      ],
      "evidence": "Bei der Übergabe erzählt die Schicht, die nach Hause geht, der neuen Schicht, was mit den Patientinnen und Patienten passiert ist.",
      "kind": "detail"
    }
  ]
}
```

