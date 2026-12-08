# Thử model thật (app:ai-thu)

Model: `gemini-3.1-flash-lite` · lúc 09/12/2026 00:10 (giờ Việt Nam)

- ✘ Chưa chạy hết: mới 6/12 câu (lần chạy bị dừng giữa chừng)
- ✔ Đúng khuôn: 6/6 (cần tất cả)
- ✔ Bài có lỗi cố ý mà AI nêu được lỗi: 3/3

## Chi phí một lượt theo loại (USD, theo giá trong Cài đặt AI)

| Loại | Lượt | Token vào TB | Token ra TB | Trung vị | Lớn nhất |
| --- | --- | --- | --- | --- | --- |
| extract | 3 | 784 | 833 | 0,00172 | 0,00188 |
| write | 3 | 582 | 644 | 0,00118 | 0,00119 |

## 10 câu để đọc

Câu đầu tiên của mỗi loại.

### extract-1 (extract)

đúng khuôn · 2405 ms · 450/418 token · 0,00074 USD · thử lại 2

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
        }
    ]
}
```

### write-1 (write)

đúng khuôn · 1703 ms · 526/553 token · 0,00096 USD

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
            "comment": "Cấu trúc thư có lời chào và lời kết phù hợp với trình độ A1."
        },
        {
            "code": "C3",
            "score": 9,
            "comment": "Từ vựng sử dụng tốt và phù hợp với ngữ cảnh mời tiệc."
        },
        {
            "code": "C4",
            "score": 7,
            "comment": "Có lỗi chia động từ và lỗi cách (Dativ) sau giới từ 'in'."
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
            "why": "Giới từ 'in' chỉ vị trí cần dùng cách Dativ, 'meine' chuyển thành 'meiner'."
        },
        {
            "wrong": "ein Salat",
            "right": "einen Salat",
            "why": "Salat là giống đực (der), làm tân ngữ trực tiếp (Akkusativ) nên dùng 'einen'."
        }
    ],
    "corrected": "Liebe Lena, ich habe am Samstag Geburtstag und ich mache eine Party. Die Party ist um 19 Uhr in meiner Wohnung. Kannst du einen Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel. Viele Grüße, Anna",
    "summary": "Bài viết của bạn rất tốt, diễn đạt rõ ràng và đầy đủ các yêu cầu của đề bài. Bạn đã sử dụng đúng cấu trúc thư mời cơ bản.",
    "tips": [
        "Chú ý chia động từ theo chủ ngữ (ich mache).",
        "Nhớ quy tắc biến đổi mạo từ ở cách Dativ sau giới từ chỉ vị trí (in meiner Wohnung).",
        "Kiểm tra lại cách Akkusativ cho các danh từ giống đực (einen Salat)."
    ]
}
```

## Toàn bộ 6 câu đã chạy

### extract-1 (extract)

đúng khuôn · 2405 ms · 450/418 token · 0,00074 USD · thử lại 2

Đầu vào:

```json
{"text":"Hallo, ich heiße Mia. Ich wohne in Hamburg. Jeden Morgen stehe ich um sieben Uhr auf. Ich trinke einen Kaffee und esse ein Brot mit Käse. Dann fahre ich mit dem Bus zur Arbeit. Ich arbeite in einem Supermarkt. Die Arbeit fängt um acht Uhr an. Am Mittag mache ich eine Pause. Ich gehe oft mit meiner Kollegin in die Kantine. Am Nachmittag kaufe ich ein. Ich brauche Milch, Eier und Tomaten. Am Abend koche ich gern. Heute koche ich Suppe. Mein Freund Tom kommt um sieben. Wir essen zusammen und sehen einen Film. Am Wochenende schlafe ich lange. Am Sonntag rufe ich meine Mutter an. Sie wohnt in Köln. Wir sprechen eine Stunde. Das ist schön."}
```

Trả lời:

```json
{"items":[{"de":"aufstehen","type":"separable","article":"","forms":"steht auf, stand auf, ist aufgestanden","vi":"thức dậy","example_de":"Jeden Morgen stehe ich um sieben Uhr auf.","example_vi":"Mỗi sáng tôi thức dậy lúc bảy giờ."},{"de":"anfangen","type":"separable","article":"","forms":"fängt an, fing an, hat angefangen","vi":"bắt đầu","example_de":"Die Arbeit fängt um acht Uhr an.","example_vi":"Công việc bắt đầu lúc tám giờ."},{"de":"einkaufen","type":"separable","article":"","forms":"kauft ein, kaufte ein, hat eingekauft","vi":"mua sắm","example_de":"Am Nachmittag kaufe ich ein.","example_vi":"Vào buổi chiều tôi đi mua sắm."},{"de":"anrufen","type":"separable","article":"","forms":"ruft an, rief an, hat angerufen","vi":"gọi điện thoại","example_de":"Am Sonntag rufe ich meine Mutter an.","example_vi":"Vào chủ nhật tôi gọi điện cho mẹ tôi."},{"de":"Kantine","type":"word","article":"die","forms":"die Kantinen","vi":"nhà ăn","example_de":"Ich gehe oft mit meiner Kollegin in die Kantine.","example_vi":"Tôi thường đi cùng đồng nghiệp đến nhà ăn."},{"de":"Kollegin","type":"word","article":"die","forms":"die Kolleginnen","vi":"đồng nghiệp nữ","example_de":"Ich gehe oft mit meiner Kollegin in die Kantine.","example_vi":"Tôi thường đi cùng đồng nghiệp đến nhà ăn."},{"de":"Wochenende","type":"word","article":"das","forms":"die Wochenenden","vi":"cuối tuần","example_de":"Am Wochenende schlafe ich lange.","example_vi":"Vào cuối tuần tôi ngủ nướng."}]}
```

### extract-2 (extract)

đúng khuôn · 5317 ms · 860/1111 token · 0,00188 USD

Đầu vào:

```json
{"text":"Sprecherin: Guten Tag, hier ist die Hausverwaltung Becker. Sie haben uns gestern eine Nachricht geschrieben. Es geht um Ihre Heizung, richtig? Mieter: Ja, genau. Seit Montag funktioniert die Heizung im Wohnzimmer nicht mehr. Im Schlafzimmer ist alles in Ordnung, aber im Wohnzimmer bleibt es kalt. Sprecherin: Das tut mir leid. Haben Sie schon versucht, die Heizung zu entlüften? Manchmal ist Luft im System. Mieter: Nein, das habe ich noch nicht gemacht. Ich wusste nicht, wie das geht. Ich wohne erst seit drei Wochen in der Wohnung. Sprecherin: Kein Problem. Wir schicken Ihnen einen Techniker. Wann sind Sie denn zu Hause? Mieter: Am Vormittag arbeite ich, aber ab zwei Uhr bin ich meistens da. Am Donnerstag habe ich frei, da bin ich den ganzen Tag zu Hause. Sprecherin: Dann passt Donnerstag sehr gut. Der Techniker kommt zwischen neun und zwölf Uhr. Er ruft Sie vorher an. Können Sie mir bitte Ihre Telefonnummer sagen? Mieter: Natürlich. Meine Handynummer ist null eins sieben sechs, zwei drei vier fünf sechs sieben acht. Sprecherin: Danke. Noch eine Frage: Ist die Wohnung im dritten oder im vierten Stock? Auf der Liste steht beides. Mieter: Im dritten Stock, links. Mein Name steht an der Tür, Nguyen. Die Klingel funktioniert leider auch nicht richtig. Der Techniker soll bitte klopfen. Sprecherin: Gut, das schreibe ich auf. Dann kann er die Klingel gleich mit reparieren. Brauchen Sie sonst noch etwas? Mieter: Ja, im Badezimmer tropft der Wasserhahn. Das ist nicht so schlimm, aber es nervt in der Nacht. Sprecherin: Das sage ich dem Techniker auch. Er bringt das richtige Werkzeug mit. Wenn er am Donnerstag nicht alles schafft, vereinbaren wir einen zweiten Termin. Mieter: Vielen Dank. Muss ich für die Reparatur etwas bezahlen? Sprecherin: Nein, die Heizung und der Wasserhahn gehören zur Wohnung. Das bezahlt der Vermieter. Nur wenn etwas kaputtgeht, weil Sie es falsch benutzt haben, müssen Sie zahlen. Mieter: Alles klar. Und wie lange dauert die Reparatur ungefähr? Sprecherin: Normalerweise eine oder zwei Stunden. Bei der Heizung kann es länger dauern, wenn ein Teil fehlt. Dann bestellt der Techniker das Teil und kommt noch einmal. Mieter: Okay. Dann warte ich am Donnerstag auf den Anruf. Sprecherin: Sehr gut. Und bis dahin: Ziehen Sie sich warm an! Auf Wiederhören, Herr Nguyen. Mieter: Danke, auf Wiederhören."}
```

Trả lời:

```json
{"items":[{"de":"Hausverwaltung","type":"word","article":"die","forms":"-en","vi":"ban quản lý tòa nhà","example_de":"Guten Tag, hier ist die Hausverwaltung Becker.","example_vi":"Xin chào, đây là ban quản lý tòa nhà Becker."},{"de":"Heizung","type":"word","article":"die","forms":"-en","vi":"hệ thống sưởi","example_de":"Es geht um Ihre Heizung, richtig?","example_vi":"Vấn đề là về hệ thống sưởi của ông, đúng không?"},{"de":"entlüften","type":"word","article":"","forms":"entlüftet, entlüftete, hat entlüftet","vi":"xả khí (trong đường ống)","example_de":"Haben Sie schon versucht, die Heizung zu entlüften?","example_vi":"Ông đã thử xả khí hệ thống sưởi chưa?"},{"de":"Techniker","type":"word","article":"der","forms":"-","vi":"kỹ thuật viên","example_de":"Wir schicken Ihnen einen Techniker.","example_vi":"Chúng tôi sẽ cử một kỹ thuật viên đến chỗ ông."},{"de":"Vormittag","type":"word","article":"der","forms":"-e","vi":"buổi sáng","example_de":"Am Vormittag arbeite ich, aber ab zwei Uhr bin ich meistens da.","example_vi":"Vào buổi sáng tôi làm việc, nhưng từ hai giờ trở đi tôi thường có nhà."},{"de":"Stock","type":"word","article":"der","forms":"Stöcke","vi":"tầng (nhà)","example_de":"Ist die Wohnung im dritten oder im vierten Stock?","example_vi":"Căn hộ ở tầng ba hay tầng bốn?"},{"de":"Klingel","type":"word","article":"die","forms":"-n","vi":"chuông cửa","example_de":"Die Klingel funktioniert leider auch nicht richtig.","example_vi":"Chuông cửa không may cũng không hoạt động đúng cách."},{"de":"klopfen","type":"word","article":"","forms":"klopft, klopfte, hat geklopft","vi":"gõ cửa","example_de":"Der Techniker soll bitte klopfen.","example_vi":"Kỹ thuật viên làm ơn hãy gõ cửa."},{"de":"reparieren","type":"word","article":"","forms":"repariert, reparierte, hat repariert","vi":"sửa chữa","example_de":"Dann kann er die Klingel gleich mit reparieren.","example_vi":"Sau đó anh ấy có thể sửa luôn cả chuông cửa."},{"de":"Wasserhahn","type":"word","article":"der","forms":"-hähne","vi":"vòi nước","example_de":"Im Badezimmer tropft der Wasserhahn.","example_vi":"Vòi nước trong phòng tắm bị rò rỉ."},{"de":"tropfen","type":"word","article":"","forms":"tropft, tropfte, hat getropft","vi":"nhỏ giọt","example_de":"Im Badezimmer tropft der Wasserhahn.","example_vi":"Vòi nước trong phòng tắm bị nhỏ giọt."},{"de":"Werkzeug","type":"word","article":"das","forms":"-e","vi":"dụng cụ","example_de":"Er bringt das richtige Werkzeug mit.","example_vi":"Anh ấy mang theo đúng dụng cụ cần thiết."},{"de":"Termin","type":"word","article":"der","forms":"-e","vi":"cuộc hẹn","example_de":"Vereinbaren wir einen zweiten Termin.","example_vi":"Chúng ta sẽ sắp xếp một cuộc hẹn thứ hai."},{"de":"Vermieter","type":"word","article":"der","forms":"-","vi":"chủ nhà (cho thuê)","example_de":"Das bezahlt der Vermieter.","example_vi":"Chủ nhà sẽ trả khoản đó."},{"de":"kaputtgehen","type":"separable","article":"","forms":"geht kaputt, ging kaputt, ist kaputtgegangen","vi":"bị hỏng","example_de":"Nur wenn etwas kaputtgeht, weil Sie es falsch benutzt haben, müssen Sie zahlen.","example_vi":"Chỉ khi có thứ gì đó bị hỏng do ông sử dụng sai cách, ông mới phải trả tiền."},{"de":"warten auf + Akk","type":"verb_prep","article":"","forms":"","vi":"chờ đợi ai/cái gì","example_de":"Dann warte ich am Donnerstag auf den Anruf.","example_vi":"Vậy tôi sẽ chờ cuộc gọi vào thứ Năm."},{"de":"mitbringen","type":"separable","article":"","forms":"bringt mit, brachte mit, hat mitgebracht","vi":"mang theo","example_de":"Er bringt das richtige Werkzeug mit.","example_vi":"Anh ấy mang theo đúng dụng cụ."},{"de":"sich anziehen","type":"separable","article":"","forms":"zieht sich an, zog sich an, hat sich angezogen","vi":"mặc quần áo","example_de":"Ziehen Sie sich warm an!","example_vi":"Hãy mặc ấm vào!"}]}
```

### extract-3 (extract)

đúng khuôn · 2786 ms · 1043/971 token · 0,00172 USD

Đầu vào:

```json
{"text":"Willkommen zu unserem Podcast über das Leben in Deutschland. Heute sprechen wir über ein Thema, das viele neue Mitarbeiterinnen und Mitarbeiter beschäftigt: den ersten Monat in einem deutschen Betrieb. Mein Gast ist Linh. Sie ist vor zwei Jahren aus Vietnam gekommen und arbeitet als Pflegefachkraft in einem Krankenhaus in Stuttgart. Linh, erinnerst du dich noch an deinen ersten Arbeitstag? Ja, sehr gut sogar. Ich war unglaublich nervös, weil ich Angst hatte, dass ich die Kolleginnen nicht verstehe. In der Sprachschule haben alle langsam und deutlich gesprochen, aber im Krankenhaus redet man schnell, benutzt viele Abkürzungen und manchmal auch Dialekt. Am ersten Tag habe ich vielleicht die Hälfte verstanden. Was hat dir in dieser Zeit am meisten geholfen? Ehrlich gesagt waren es zwei Dinge. Erstens hatte ich eine Mentorin, die sich viel Zeit für mich genommen hat. Sie hat mir nicht nur die Abläufe erklärt, sondern auch gesagt, welche Wörter wirklich wichtig sind. Zweitens habe ich mir jeden Abend ein kleines Heft gemacht. Darin habe ich alle neuen Ausdrücke aufgeschrieben, zum Beispiel Wörter für Medikamente oder Sätze, die man bei der Übergabe benutzt. Die Übergabe ist ja ein wichtiger Moment im Krankenhaus. Kannst du kurz erklären, was das ist? Bei der Übergabe erzählt die Schicht, die nach Hause geht, der neuen Schicht, was mit den Patientinnen und Patienten passiert ist. Wer hat Schmerzen, wer muss nüchtern bleiben, wer bekommt heute Besuch vom Arzt. Am Anfang war das für mich der schwierigste Teil des Tages, weil alles sehr schnell geht und man trotzdem nichts falsch verstehen darf. Gab es auch kulturelle Unterschiede, die dich überrascht haben? Ja, auf jeden Fall. In Deutschland sagt man sehr direkt, wenn etwas nicht gut ist. Am Anfang habe ich das persönlich genommen. Eine Kollegin hat einmal gesagt: Das war so nicht richtig, mach es bitte anders. Ich war den ganzen Abend traurig. Später habe ich verstanden, dass sie nicht unfreundlich sein wollte. Sie wollte nur, dass die Arbeit sicher und korrekt ist. Heute finde ich diese Direktheit sogar praktisch, weil ich immer genau weiß, woran ich bin. Und wie ist es mit der Pünktlichkeit? Das Klischee stimmt, zumindest bei uns. Wenn die Schicht um sechs Uhr beginnt, sind alle um Viertel vor sechs da, damit man sich umziehen kann. Wer zu spät kommt, muss sich entschuldigen, auch wenn es nur fünf Minuten sind. Ich komme lieber zehn Minuten zu früh, dann habe ich noch Zeit für einen Kaffee. Was würdest du Menschen raten, die bald in Deutschland anfangen? Ich würde sagen: Habt keine Angst, Fragen zu stellen. Viele neue Kolleginnen sagen lieber nichts, weil sie sich schämen. Aber es ist viel besser, zweimal zu fragen, als einen Fehler zu machen. Außerdem sollte man die Sprache nicht nur in der Arbeit lernen. Ich habe zum Beispiel in einem Chor gesungen und dort viele Leute kennengelernt. Dadurch ist mein Deutsch im Alltag viel natürlicher geworden. Zum Schluss noch eine persönliche Frage: Fühlst du dich heute in Stuttgart zu Hause? Das ist schwer zu beantworten. Ich vermisse meine Familie und das Essen von meiner Mutter, das wird sich wohl nie ändern. Aber ich habe hier Freunde, eine Arbeit, die mir Spaß macht, und ich kenne mich in der Stadt gut aus. Ich glaube, man kann zwei Orte haben, an denen man sich zu Hause fühlt. Vielen Dank, Linh, für das offene Gespräch. Und Ihnen, liebe Hörerinnen und Hörer, vielen Dank fürs Zuhören. Bis zur nächsten Folge!"}
```

Trả lời:

```json
{"items":[{"de":"Pflegefachkraft","type":"word","article":"die","forms":"Pflegefachkräfte","vi":"điều dưỡng viên","example_de":"Sie ist vor zwei Jahren aus Vietnam gekommen und arbeitet als Pflegefachkraft in einem Krankenhaus in Stuttgart.","example_vi":"Cô ấy đến từ Việt Nam hai năm trước và làm điều dưỡng viên tại một bệnh viện ở Stuttgart."},{"de":"sich erinnern an + Akk","type":"verb_prep","article":"","forms":"erinnert sich, erinnerte sich, hat sich erinnert","vi":"nhớ về cái gì/ai","example_de":"Linh, erinnerst du dich noch an deinen ersten Arbeitstag?","example_vi":"Linh, bạn còn nhớ ngày làm việc đầu tiên của mình không?"},{"de":"Angst haben vor + Dat","type":"verb_prep","article":"","forms":"hat Angst, hatte Angst, hat Angst gehabt","vi":"sợ cái gì","example_de":"Ich war unglaublich nervös, weil ich Angst hatte, dass ich die Kolleginnen nicht verstehe.","example_vi":"Tôi đã vô cùng lo lắng vì tôi sợ rằng mình không hiểu các đồng nghiệp."},{"de":"Ablauf","type":"word","article":"der","forms":"Abläufe","vi":"quy trình","example_de":"Sie hat mir nicht nur die Abläufe erklärt, sondern auch gesagt, welche Wörter wirklich wichtig sind.","example_vi":"Cô ấy không chỉ giải thích cho tôi các quy trình mà còn nói cho tôi biết những từ nào thực sự quan trọng."},{"de":"aufschreiben","type":"separable","article":"","forms":"schreibt auf, schrieb auf, hat aufgeschrieben","vi":"ghi chép lại","example_de":"Darin habe ich alle neuen Ausdrücke aufgeschrieben, zum Beispiel Wörter für Medikamente oder Sätze, die man bei der Übergabe benutzt.","example_vi":"Trong đó tôi đã ghi chép lại tất cả các cụm từ mới, ví dụ như từ vựng về thuốc hoặc các câu được dùng trong lúc bàn giao ca."},{"de":"Übergabe","type":"word","article":"die","forms":"Übergaben","vi":"sự bàn giao ca","example_de":"Die Übergabe ist ja ein wichtiger Moment im Krankenhaus.","example_vi":"Bàn giao ca là một thời điểm quan trọng trong bệnh viện."},{"de":"nüchtern","type":"word","article":"","forms":"","vi":"nhịn ăn/uống (trước khi phẫu thuật/xét nghiệm)","example_de":"Wer hat Schmerzen, wer muss nüchtern bleiben, wer bekommt heute Besuch vom Arzt.","example_vi":"Ai bị đau, ai phải nhịn ăn, ai hôm nay có bác sĩ đến thăm."},{"de":"etwas persönlich nehmen","type":"phrase","article":"","forms":"","vi":"để bụng, coi là chuyện cá nhân","example_de":"Am Anfang habe ich das persönlich genommen.","example_vi":"Lúc đầu tôi đã coi đó là chuyện cá nhân (để bụng)."},{"de":"Pünktlichkeit","type":"word","article":"die","forms":"-","vi":"sự đúng giờ","example_de":"Und wie ist es mit der Pünktlichkeit?","example_vi":"Còn về sự đúng giờ thì sao?"},{"de":"sich entschuldigen","type":"word","article":"","forms":"entschuldigt sich, entschuldigte sich, hat sich entschuldigt","vi":"xin lỗi","example_de":"Wer zu spät kommt, muss sich entschuldigen, auch wenn es nur fünf Minuten sind.","example_vi":"Ai đến muộn phải xin lỗi, dù chỉ là năm phút."},{"de":"sich schämen","type":"word","article":"","forms":"schämt sich, schämte sich, hat sich geschämt","vi":"xấu hổ","example_de":"Viele neue Kolleginnen sagen lieber nichts, weil sie sich schämen.","example_vi":"Nhiều đồng nghiệp mới thà không nói gì vì họ cảm thấy xấu hổ."},{"de":"sich auskennen in + Dat","type":"verb_prep","article":"","forms":"kennt sich aus, kannte sich aus, hat sich ausgekannt","vi":"thông thạo, biết rõ về nơi nào","example_de":"Aber ich habe hier Freunde, eine Arbeit, die mir Spaß macht, und ich kenne mich in der Stadt gut aus.","example_vi":"Nhưng tôi có bạn bè ở đây, một công việc tôi yêu thích và tôi biết rõ thành phố này."}]}
```

### write-1 (write)

đúng khuôn · 1703 ms · 526/553 token · 0,00096 USD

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
      "comment": "Cấu trúc thư có lời chào và lời kết phù hợp với trình độ A1."
    },
    {
      "code": "C3",
      "score": 9,
      "comment": "Từ vựng sử dụng tốt và phù hợp với ngữ cảnh mời tiệc."
    },
    {
      "code": "C4",
      "score": 7,
      "comment": "Có lỗi chia động từ và lỗi cách (Dativ) sau giới từ 'in'."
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
      "why": "Giới từ 'in' chỉ vị trí cần dùng cách Dativ, 'meine' chuyển thành 'meiner'."
    },
    {
      "wrong": "ein Salat",
      "right": "einen Salat",
      "why": "Salat là giống đực (der), làm tân ngữ trực tiếp (Akkusativ) nên dùng 'einen'."
    }
  ],
  "corrected": "Liebe Lena, ich habe am Samstag Geburtstag und ich mache eine Party. Die Party ist um 19 Uhr in meiner Wohnung. Kannst du einen Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel. Viele Grüße, Anna",
  "summary": "Bài viết của bạn rất tốt, diễn đạt rõ ràng và đầy đủ các yêu cầu của đề bài. Bạn đã sử dụng đúng cấu trúc thư mời cơ bản.",
  "tips": [
    "Chú ý chia động từ theo chủ ngữ (ich mache).",
    "Nhớ quy tắc biến đổi mạo từ ở cách Dativ sau giới từ chỉ vị trí (in meiner Wohnung).",
    "Kiểm tra lại cách Akkusativ cho các danh từ giống đực (einen Salat)."
  ]
}
```

### write-2 (write)

đúng khuôn · 5868 ms · 565/699 token · 0,00119 USD · thử lại 2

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
      "comment": "Bài viết mạch lạc, các câu nối khá tốt, tuy nhiên thiếu lời chào và kết bài."
    },
    {
      "code": "C3",
      "score": 9,
      "comment": "Từ vựng phù hợp trình độ A2, sử dụng tốt các từ chỉ không gian và cảm xúc."
    },
    {
      "code": "C4",
      "score": 7,
      "comment": "Còn lỗi chia cách (in eine), trật tự từ (dort ich trinke) và liên từ (Trotzdem ich bin)."
    }
  ],
  "errors": [
    {
      "wrong": "in eine kleine Wohnung",
      "right": "in einer kleinen Wohnung",
      "why": "Sau 'in' chỉ vị trí (nơi chốn) dùng Dativ, Wohnung là giống cái nên 'eine' thành 'einer'."
    },
    {
      "wrong": "weil es hat ein großes Fenster",
      "right": "weil es ein großes Fenster hat",
      "why": "Trong mệnh đề phụ với 'weil', động từ phải đứng cuối câu."
    },
    {
      "wrong": "dort ich trinke",
      "right": "trinke ich dort",
      "why": "Động từ phải đứng vị trí thứ 2 trong câu chính."
    },
    {
      "wrong": "Trotzdem ich bin",
      "right": "Trotzdem bin ich",
      "why": "Trotzdem là trạng từ, sau đó phải đảo ngữ (động từ đứng trước chủ ngữ)."
    }
  ],
  "corrected": "Ich wohne seit zwei Jahren in einer kleinen Wohnung in Leipzig. Die Wohnung hat zwei Zimmer, eine Küche und ein Bad. Das Wohnzimmer ist hell, weil es ein großes Fenster hat. Mir gefällt besonders der Balkon, dort trinke ich jeden Morgen Kaffee. Die Küche ist leider sehr klein und ich kann nicht mit Freunden zusammen kochen. Das Bad ist alt, aber sauber. Die Miete ist nicht so teuer. Was mir nicht gefällt: die Nachbarn sind manchmal laut in der Nacht. Trotzdem bin ich zufrieden.",
  "summary": "Bạn viết rất tốt, diễn đạt rõ ràng và đúng chủ đề. Điểm làm tốt nhất là cách sử dụng từ vựng để mô tả căn hộ. Cần chú ý thêm về trật tự từ trong mệnh đề phụ và cấu trúc đảo ngữ.",
  "tips": [
    "Ghi nhớ quy tắc động từ đứng cuối trong mệnh đề phụ (weil, dass, wenn).",
    "Luôn kiểm tra vị trí động từ sau các trạng từ như 'dort' hoặc 'trotzdem'.",
    "Ôn tập lại cách chia đuôi tính từ trong Dativ."
  ]
}
```

### write-3 (write)

đúng khuôn · 10223 ms · 655/680 token · 0,00118 USD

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
      "comment": "Bạn đã trình bày đầy đủ quan điểm, ưu nhược điểm và đưa ra ví dụ cá nhân rõ ràng."
    },
    {
      "code": "C2",
      "score": 8,
      "comment": "Bài viết mạch lạc, sử dụng từ nối tốt. Tuy nhiên, thiếu lời chào và lời kết trang trọng."
    },
    {
      "code": "C3",
      "score": 9,
      "comment": "Từ vựng phong phú, phù hợp trình độ B1."
    },
    {
      "code": "C4",
      "score": 7,
      "comment": "Có lỗi trật tự từ trong câu phụ (weil) và câu chính (So man lernt)."
    }
  ],
  "errors": [
    {
      "wrong": "man kann lernen",
      "right": "man lernen kann",
      "why": "Trong mệnh đề với 'weil', động từ phải đứng cuối câu."
    },
    {
      "wrong": "niemand kontrollieren",
      "right": "niemand kontrolliert",
      "why": "Chia động từ theo ngôi thứ ba số ít (niemand)."
    },
    {
      "wrong": "So man lernt",
      "right": "So lernt man",
      "why": "Sau trạng từ 'So', động từ phải đứng trước chủ ngữ."
    }
  ],
  "corrected": "Hallo zusammen, ich finde, dass beide Möglichkeiten Vorteile haben. Online lernen ist sehr flexibel, weil man lernen kann, wann man Zeit hat. Zum Beispiel arbeite ich im Schichtdienst und deshalb ist es für mich schwierig, jede Woche zur gleichen Zeit in einen Kurs zu gehen. Mit einer App lerne ich jeden Abend zwanzig Minuten Vokabeln. Aber ein Kurs hat auch viele Vorteile. Man hat eine Lehrerin, die die Fehler korrigiert, und man kann mit anderen Teilnehmern sprechen. Online fehlt mir manchmal die Motivation, weil niemand kontrolliert, ob ich wirklich lerne. Letztes Jahr habe ich einen Abendkurs besucht und ich habe dort viele nette Leute kennengelernt. Meiner Meinung nach ist die beste Lösung eine Mischung: zu Hause online üben und einmal pro Woche einen Kurs besuchen, wo man sprechen kann. So lernt man schnell und hat trotzdem Kontakt zu anderen Menschen. Viele Grüße.",
  "summary": "Bài viết của bạn rất tốt, lập luận logic và ví dụ thực tế. Bạn đã sử dụng từ nối rất hiệu quả để kết nối các ý.",
  "tips": [
    "Luôn chú ý vị trí động từ trong câu phụ có 'weil' hoặc 'dass'.",
    "Nhớ thêm lời chào (Hallo/Liebe Leute) và lời kết (Viele Grüße) để bài viết hoàn chỉnh hơn.",
    "Kiểm tra lại trật tự từ khi bắt đầu câu bằng các trạng từ như 'So' hoặc 'Dann'."
  ]
}
```

