# Thử model thật (app:ai-thu)

Model: `gemini-3.1-flash-lite` · lúc 09/12/2026 00:41 (giờ Việt Nam)

- ✘ Đúng khuôn: 7/12 (cần tất cả)
- ✔ Bài có lỗi cố ý mà AI nêu được lỗi: 5/5
- ✔ Chấm lại write-1: 37 và 36 trên 40, lệch 1 (tối đa 4)

## Chi phí một lượt theo loại (USD, theo giá trong Cài đặt AI)

| Loại | Lượt | Token vào TB | Token ra TB | Trung vị | Lớn nhất |
| --- | --- | --- | --- | --- | --- |
| read_q | 2 | 329 | 636 | 0,00104 | 0,00123 |
| speak | 2 | 488 | 640 | 0,00108 | 0,00132 |
| write | 3 | 539 | 597 | 0,00097 | 0,00118 |

## 10 câu để đọc

Câu đầu tiên của mỗi loại.

### extract-1 (extract)

không đúng khuôn · — ms · 0/0 token · 0,00000 USD · thử lại 2 · lỗi: tam_thoi: Gemini: HTTP 503 UNAVAILABLE

Đầu vào:

```json
{"text":"Hallo, ich heiße Mia. Ich wohne in Hamburg. Jeden Morgen stehe ich um sieben Uhr auf. Ich trinke einen Kaffee und esse ein Brot mit Käse. Dann fahre ich mit dem Bus zur Arbeit. Ich arbeite in einem Supermarkt. Die Arbeit fängt um acht Uhr an. Am Mittag mache ich eine Pause. Ich gehe oft mit meiner Kollegin in die Kantine. Am Nachmittag kaufe ich ein. Ich brauche Milch, Eier und Tomaten. Am Abend koche ich gern. Heute koche ich Suppe. Mein Freund Tom kommt um sieben. Wir essen zusammen und sehen einen Film. Am Wochenende schlafe ich lange. Am Sonntag rufe ich meine Mutter an. Sie wohnt in Köln. Wir sprechen eine Stunde. Das ist schön."}
```

Trả lời:

```json

```

### write-1 (write)

đúng khuôn · 2334 ms · 526/539 token · 0,00094 USD · thử lại 1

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
            "comment": "Cấu trúc thư rất tốt, có lời chào và lời kết phù hợp với trình độ A1."
        },
        {
            "code": "C3",
            "score": 9,
            "comment": "Từ vựng sử dụng chính xác, phù hợp ngữ cảnh."
        },
        {
            "code": "C4",
            "score": 8,
            "comment": "Có lỗi chia động từ và chia đuôi danh từ (in meiner Wohnung)."
        }
    ],
    "errors": [
        {
            "wrong": "ich machen",
            "right": "ich mache",
            "why": "Động từ machen chia cho ngôi ich phải là mache."
        },
        {
            "wrong": "in meine Wohnung",
            "right": "in meiner Wohnung",
            "why": "Sau giới từ in chỉ vị trí (Dativ), giống cái (die) đổi thành der, đuôi sở hữu là -er."
        },
        {
            "wrong": "ein Salat",
            "right": "einen Salat",
            "why": "Salat là giống đực (der), làm tân ngữ trực tiếp (Akkusativ) nên ein thành einen."
        }
    ],
    "corrected": "Liebe Lena, ich habe am Samstag Geburtstag und ich mache eine Party. Die Party ist um 19 Uhr in meiner Wohnung. Kannst du einen Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel. Viele Grüße, Anna",
    "summary": "Bài viết của bạn rất tốt, diễn đạt rõ ràng và đúng trọng tâm. Bạn đã sử dụng cấu trúc câu đơn giản nhưng hiệu quả cho trình độ A1.",
    "tips": [
        "Chú ý chia động từ theo chủ ngữ (ich mache).",
        "Ôn tập lại cách chia đuôi danh từ trong Dativ (in meiner Wohnung).",
        "Nhớ quy tắc Akkusativ cho giống đực (einen Salat)."
    ]
}
```

### speak-1 (speak)

đúng khuôn · 1985 ms · 479/481 token · 0,00084 USD · thử lại 1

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
    "content": "Bạn đã trả lời đầy đủ các ý yêu cầu: tên, quê quán, nơi ở và nghề nghiệp.",
    "errors": [
        {
            "wrong": "von Vietnam",
            "right": "aus Vietnam",
            "why": "Dùng 'aus' để chỉ quốc gia/thành phố xuất thân."
        },
        {
            "wrong": "wohnen",
            "right": "wohne",
            "why": "Động từ chia theo ngôi 'ich' phải kết thúc bằng đuôi -e."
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
            "vi": "Xin chào, tôi tên là Minh. Tôi đến từ Việt Nam. Tôi sống ở Berlin. Tôi là đầu bếp."
        },
        "neutral": {
            "de": "Guten Tag, mein Name ist Minh. Ich komme aus Vietnam, aber ich wohne seit einem Jahr in Berlin. Beruflich bin ich Koch.",
            "vi": "Chào bạn, tên tôi là Minh. Tôi đến từ Việt Nam, nhưng tôi đã sống ở Berlin được một năm. Về nghề nghiệp, tôi là đầu bếp."
        },
        "advanced": {
            "de": "Guten Tag, darf ich mich vorstellen? Ich heiße Minh und stamme aus Vietnam. Aktuell lebe ich seit einem Jahr in Berlin und arbeite als Koch.",
            "vi": "Chào bạn, cho phép tôi tự giới thiệu nhé? Tôi tên là Minh và đến từ Việt Nam. Hiện tại tôi đã sống ở Berlin được một năm và làm nghề đầu bếp."
        }
    },
    "tips": [
        "Luyện tập chia động từ theo ngôi 'ich' (đuôi -e).",
        "Nhớ quy tắc 'aus' cho quê quán và 'in' cho nơi ở hiện tại.",
        "Sử dụng 'seit' + Dativ để nói về thời gian sống tại một nơi."
    ]
}
```

### read_q-1 (read_q)

đúng khuôn · 1893 ms · 238/518 token · 0,00084 USD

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
                "Sie fährt mit dem Auto in den Urlaub."
            ],
            "evidence": "Frau Weber geht jeden Samstag auf den Markt.",
            "kind": "main"
        },
        {
            "question": "Wo ist der Markt?",
            "answer": "Auf dem Platz vor dem Rathaus.",
            "distractors": [
                "In einem großen Supermarkt.",
                "Hinter dem Café am Platz."
            ],
            "evidence": "Der Markt ist auf dem Platz vor dem Rathaus.",
            "kind": "detail"
        },
        {
            "question": "Warum kauft Frau Weber gern bei Herrn Yilmaz?",
            "answer": "Weil seine Tomaten sehr frisch sind.",
            "distractors": [
                "Weil er sehr billig ist.",
                "Weil er ihr Freund ist."
            ],
            "evidence": "Sie kauft gern bei Herrn Yilmaz, denn seine Tomaten sind sehr frisch.",
            "kind": "detail"
        },
        {
            "question": "Wie viel kosten die Einkäufe?",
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
                "Sie isst ein Brot.",
                "Sie kauft eine Gurke."
            ],
            "evidence": "Danach trinkt sie einen Kaffee im Café am Platz.",
            "kind": "detail"
        },
        {
            "question": "Wie fährt Frau Weber nach Hause?",
            "answer": "Mit dem Fahrrad.",
            "distractors": [
                "Mit dem Bus.",
                "Zu Fuß."
            ],
            "evidence": "Um elf Uhr fährt sie mit dem Fahrrad nach Hause.",
            "kind": "detail"
        }
    ]
}
```

## Toàn bộ 12 câu đã chạy

### extract-1 (extract)

không đúng khuôn · — ms · 0/0 token · 0,00000 USD · thử lại 2 · lỗi: tam_thoi: Gemini: HTTP 503 UNAVAILABLE

Đầu vào:

```json
{"text":"Hallo, ich heiße Mia. Ich wohne in Hamburg. Jeden Morgen stehe ich um sieben Uhr auf. Ich trinke einen Kaffee und esse ein Brot mit Käse. Dann fahre ich mit dem Bus zur Arbeit. Ich arbeite in einem Supermarkt. Die Arbeit fängt um acht Uhr an. Am Mittag mache ich eine Pause. Ich gehe oft mit meiner Kollegin in die Kantine. Am Nachmittag kaufe ich ein. Ich brauche Milch, Eier und Tomaten. Am Abend koche ich gern. Heute koche ich Suppe. Mein Freund Tom kommt um sieben. Wir essen zusammen und sehen einen Film. Am Wochenende schlafe ich lange. Am Sonntag rufe ich meine Mutter an. Sie wohnt in Köln. Wir sprechen eine Stunde. Das ist schön."}
```

Trả lời:

```json

```

### extract-2 (extract)

không đúng khuôn · — ms · 0/0 token · 0,00000 USD · thử lại 2 · lỗi: tam_thoi: Gemini: HTTP 503 UNAVAILABLE

Đầu vào:

```json
{"text":"Sprecherin: Guten Tag, hier ist die Hausverwaltung Becker. Sie haben uns gestern eine Nachricht geschrieben. Es geht um Ihre Heizung, richtig? Mieter: Ja, genau. Seit Montag funktioniert die Heizung im Wohnzimmer nicht mehr. Im Schlafzimmer ist alles in Ordnung, aber im Wohnzimmer bleibt es kalt. Sprecherin: Das tut mir leid. Haben Sie schon versucht, die Heizung zu entlüften? Manchmal ist Luft im System. Mieter: Nein, das habe ich noch nicht gemacht. Ich wusste nicht, wie das geht. Ich wohne erst seit drei Wochen in der Wohnung. Sprecherin: Kein Problem. Wir schicken Ihnen einen Techniker. Wann sind Sie denn zu Hause? Mieter: Am Vormittag arbeite ich, aber ab zwei Uhr bin ich meistens da. Am Donnerstag habe ich frei, da bin ich den ganzen Tag zu Hause. Sprecherin: Dann passt Donnerstag sehr gut. Der Techniker kommt zwischen neun und zwölf Uhr. Er ruft Sie vorher an. Können Sie mir bitte Ihre Telefonnummer sagen? Mieter: Natürlich. Meine Handynummer ist null eins sieben sechs, zwei drei vier fünf sechs sieben acht. Sprecherin: Danke. Noch eine Frage: Ist die Wohnung im dritten oder im vierten Stock? Auf der Liste steht beides. Mieter: Im dritten Stock, links. Mein Name steht an der Tür, Nguyen. Die Klingel funktioniert leider auch nicht richtig. Der Techniker soll bitte klopfen. Sprecherin: Gut, das schreibe ich auf. Dann kann er die Klingel gleich mit reparieren. Brauchen Sie sonst noch etwas? Mieter: Ja, im Badezimmer tropft der Wasserhahn. Das ist nicht so schlimm, aber es nervt in der Nacht. Sprecherin: Das sage ich dem Techniker auch. Er bringt das richtige Werkzeug mit. Wenn er am Donnerstag nicht alles schafft, vereinbaren wir einen zweiten Termin. Mieter: Vielen Dank. Muss ich für die Reparatur etwas bezahlen? Sprecherin: Nein, die Heizung und der Wasserhahn gehören zur Wohnung. Das bezahlt der Vermieter. Nur wenn etwas kaputtgeht, weil Sie es falsch benutzt haben, müssen Sie zahlen. Mieter: Alles klar. Und wie lange dauert die Reparatur ungefähr? Sprecherin: Normalerweise eine oder zwei Stunden. Bei der Heizung kann es länger dauern, wenn ein Teil fehlt. Dann bestellt der Techniker das Teil und kommt noch einmal. Mieter: Okay. Dann warte ich am Donnerstag auf den Anruf. Sprecherin: Sehr gut. Und bis dahin: Ziehen Sie sich warm an! Auf Wiederhören, Herr Nguyen. Mieter: Danke, auf Wiederhören."}
```

Trả lời:

```json

```

### extract-3 (extract)

không đúng khuôn · — ms · 0/0 token · 0,00000 USD · thử lại 2 · lỗi: tam_thoi: Gemini: HTTP 503 UNAVAILABLE

Đầu vào:

```json
{"text":"Willkommen zu unserem Podcast über das Leben in Deutschland. Heute sprechen wir über ein Thema, das viele neue Mitarbeiterinnen und Mitarbeiter beschäftigt: den ersten Monat in einem deutschen Betrieb. Mein Gast ist Linh. Sie ist vor zwei Jahren aus Vietnam gekommen und arbeitet als Pflegefachkraft in einem Krankenhaus in Stuttgart. Linh, erinnerst du dich noch an deinen ersten Arbeitstag? Ja, sehr gut sogar. Ich war unglaublich nervös, weil ich Angst hatte, dass ich die Kolleginnen nicht verstehe. In der Sprachschule haben alle langsam und deutlich gesprochen, aber im Krankenhaus redet man schnell, benutzt viele Abkürzungen und manchmal auch Dialekt. Am ersten Tag habe ich vielleicht die Hälfte verstanden. Was hat dir in dieser Zeit am meisten geholfen? Ehrlich gesagt waren es zwei Dinge. Erstens hatte ich eine Mentorin, die sich viel Zeit für mich genommen hat. Sie hat mir nicht nur die Abläufe erklärt, sondern auch gesagt, welche Wörter wirklich wichtig sind. Zweitens habe ich mir jeden Abend ein kleines Heft gemacht. Darin habe ich alle neuen Ausdrücke aufgeschrieben, zum Beispiel Wörter für Medikamente oder Sätze, die man bei der Übergabe benutzt. Die Übergabe ist ja ein wichtiger Moment im Krankenhaus. Kannst du kurz erklären, was das ist? Bei der Übergabe erzählt die Schicht, die nach Hause geht, der neuen Schicht, was mit den Patientinnen und Patienten passiert ist. Wer hat Schmerzen, wer muss nüchtern bleiben, wer bekommt heute Besuch vom Arzt. Am Anfang war das für mich der schwierigste Teil des Tages, weil alles sehr schnell geht und man trotzdem nichts falsch verstehen darf. Gab es auch kulturelle Unterschiede, die dich überrascht haben? Ja, auf jeden Fall. In Deutschland sagt man sehr direkt, wenn etwas nicht gut ist. Am Anfang habe ich das persönlich genommen. Eine Kollegin hat einmal gesagt: Das war so nicht richtig, mach es bitte anders. Ich war den ganzen Abend traurig. Später habe ich verstanden, dass sie nicht unfreundlich sein wollte. Sie wollte nur, dass die Arbeit sicher und korrekt ist. Heute finde ich diese Direktheit sogar praktisch, weil ich immer genau weiß, woran ich bin. Und wie ist es mit der Pünktlichkeit? Das Klischee stimmt, zumindest bei uns. Wenn die Schicht um sechs Uhr beginnt, sind alle um Viertel vor sechs da, damit man sich umziehen kann. Wer zu spät kommt, muss sich entschuldigen, auch wenn es nur fünf Minuten sind. Ich komme lieber zehn Minuten zu früh, dann habe ich noch Zeit für einen Kaffee. Was würdest du Menschen raten, die bald in Deutschland anfangen? Ich würde sagen: Habt keine Angst, Fragen zu stellen. Viele neue Kolleginnen sagen lieber nichts, weil sie sich schämen. Aber es ist viel besser, zweimal zu fragen, als einen Fehler zu machen. Außerdem sollte man die Sprache nicht nur in der Arbeit lernen. Ich habe zum Beispiel in einem Chor gesungen und dort viele Leute kennengelernt. Dadurch ist mein Deutsch im Alltag viel natürlicher geworden. Zum Schluss noch eine persönliche Frage: Fühlst du dich heute in Stuttgart zu Hause? Das ist schwer zu beantworten. Ich vermisse meine Familie und das Essen von meiner Mutter, das wird sich wohl nie ändern. Aber ich habe hier Freunde, eine Arbeit, die mir Spaß macht, und ich kenne mich in der Stadt gut aus. Ich glaube, man kann zwei Orte haben, an denen man sich zu Hause fühlt. Vielen Dank, Linh, für das offene Gespräch. Und Ihnen, liebe Hörerinnen und Hörer, vielen Dank fürs Zuhören. Bis zur nächsten Folge!"}
```

Trả lời:

```json

```

### write-1 (write)

đúng khuôn · 2334 ms · 526/539 token · 0,00094 USD · thử lại 1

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
      "comment": "Cấu trúc thư rất tốt, có lời chào và lời kết phù hợp với trình độ A1."
    },
    {
      "code": "C3",
      "score": 9,
      "comment": "Từ vựng sử dụng chính xác, phù hợp ngữ cảnh."
    },
    {
      "code": "C4",
      "score": 8,
      "comment": "Có lỗi chia động từ và chia đuôi danh từ (in meiner Wohnung)."
    }
  ],
  "errors": [
    {
      "wrong": "ich machen",
      "right": "ich mache",
      "why": "Động từ machen chia cho ngôi ich phải là mache."
    },
    {
      "wrong": "in meine Wohnung",
      "right": "in meiner Wohnung",
      "why": "Sau giới từ in chỉ vị trí (Dativ), giống cái (die) đổi thành der, đuôi sở hữu là -er."
    },
    {
      "wrong": "ein Salat",
      "right": "einen Salat",
      "why": "Salat là giống đực (der), làm tân ngữ trực tiếp (Akkusativ) nên ein thành einen."
    }
  ],
  "corrected": "Liebe Lena, ich habe am Samstag Geburtstag und ich mache eine Party. Die Party ist um 19 Uhr in meiner Wohnung. Kannst du einen Salat mitbringen? Ich freue mich sehr auf dich und wir tanzen viel. Viele Grüße, Anna",
  "summary": "Bài viết của bạn rất tốt, diễn đạt rõ ràng và đúng trọng tâm. Bạn đã sử dụng cấu trúc câu đơn giản nhưng hiệu quả cho trình độ A1.",
  "tips": [
    "Chú ý chia động từ theo chủ ngữ (ich mache).",
    "Ôn tập lại cách chia đuôi danh từ trong Dativ (in meiner Wohnung).",
    "Nhớ quy tắc Akkusativ cho giống đực (einen Salat)."
  ]
}
```

### write-2 (write)

đúng khuôn · 2111 ms · 565/691 token · 0,00118 USD · thử lại 1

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
      "comment": "Từ vựng phù hợp trình độ A2, sử dụng tốt các từ chỉ không gian."
    },
    {
      "code": "C4",
      "score": 7,
      "comment": "Còn lỗi về cách dùng giới từ (in eine), trật tự từ (dort ich) và liên từ (Trotzdem ich)."
    }
  ],
  "errors": [
    {
      "wrong": "in eine kleine Wohnung",
      "right": "in einer kleinen Wohnung",
      "why": "Sau giới từ 'in' chỉ vị trí cần dùng cách 3 (Dativ)."
    },
    {
      "wrong": "weil es hat ein großes Fenster",
      "right": "weil es ein großes Fenster hat",
      "why": "Trong mệnh đề với 'weil', động từ phải đứng cuối câu."
    },
    {
      "wrong": "dort ich trinke",
      "right": "trinke ich dort",
      "why": "Động từ phải đứng vị trí thứ 2 trong câu chính."
    },
    {
      "wrong": "Trotzdem ich bin zufrieden",
      "right": "Trotzdem bin ich zufrieden",
      "why": "Sau 'Trotzdem' (trạng từ), động từ phải đứng ngay sau đó."
    }
  ],
  "corrected": "Ich wohne seit zwei Jahren in einer kleinen Wohnung in Leipzig. Die Wohnung hat zwei Zimmer, eine Küche und ein Bad. Das Wohnzimmer ist hell, weil es ein großes Fenster hat. Mir gefällt besonders der Balkon, dort trinke ich jeden Morgen Kaffee. Die Küche ist leider sehr klein und ich kann nicht mit Freunden zusammen kochen. Das Bad ist alt, aber sauber. Die Miete ist nicht so teuer. Was mir nicht gefällt: die Nachbarn sind manchmal laut in der Nacht. Trotzdem bin ich zufrieden.",
  "summary": "Bài viết của bạn rất tốt, diễn đạt tự nhiên và đúng trọng tâm đề bài. Bạn đã sử dụng tốt các từ nối như 'weil' và 'aber'. Cần chú ý thêm về trật tự từ trong câu và cách chia cách (Dativ) sau giới từ.",
  "tips": [
    "Luôn kiểm tra vị trí động từ trong mệnh đề phụ (weil, dass).",
    "Nhớ quy tắc đảo ngữ khi bắt đầu câu bằng trạng từ (dort, trotzdem).",
    "Luyện tập thêm về cách chia đuôi tính từ và cách 3 (Dativ) sau giới từ chỉ vị trí."
  ]
}
```

### write-3 (write)

không đúng khuôn · — ms · 0/0 token · 0,00000 USD · thử lại 2 · lỗi: tam_thoi: Gemini: HTTP 503 UNAVAILABLE

Đầu vào:

```json
{"task":"In einem Forum wird diskutiert: Sollte man in der Freizeit lieber online lernen oder einen Kurs besuchen? Schreiben Sie Ihre Meinung.","points":"Ihre Meinung; Vorteile und Nachteile; ein Beispiel aus Ihrem Leben","criteria":"C1 | Nhiệm vụ | tối đa 10 | Trả lời đủ các ý của đề\nC2 | Mạch lạc | tối đa 10 | Có lời chào, lời kết, câu nối hợp lý\nC3 | Từ vựng | tối đa 10 | Dùng từ đúng nghĩa, đủ cho cấp\nC4 | Ngữ pháp | tối đa 10 | Chia động từ, trật tự câu, đuôi tính từ","text":"Ich finde, dass beide Möglichkeiten haben Vorteile. Online lernen ist sehr flexibel, weil man kann lernen, wann man Zeit hat. Zum Beispiel ich arbeite im Schichtdienst und deshalb ist es für mich schwierig, jede Woche zur gleichen Zeit in einen Kurs zu gehen. Mit einer App lerne ich jeden Abend zwanzig Minuten Vokabeln. Aber ein Kurs hat auch viele Vorteile. Man hat eine Lehrerin, die die Fehler korrigiert, und man kann mit anderen Teilnehmern sprechen. Online fehlt mir manchmal die Motivation, weil niemand kontrollieren, ob ich wirklich lerne. Letztes Jahr habe ich einen Abendkurs besucht und ich habe dort viele nette Leute kennengelernt. Meiner Meinung nach ist die beste Lösung eine Mischung: zu Hause online üben und einmal pro Woche einen Kurs besuchen, wo man sprechen kann. So man lernt schnell und hat trotzdem Kontakt zu anderen Menschen."}
```

Trả lời:

```json

```

### write-1b (write)

đúng khuôn · 2321 ms · 526/561 token · 0,00097 USD · thử lại 1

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
      "why": "Động từ 'machen' chia với ngôi 'ich' phải là 'mache'."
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
  "summary": "Bài viết của bạn rất tốt, diễn đạt rõ ràng và đầy đủ thông tin yêu cầu. Bạn đã sử dụng đúng cấu trúc thư từ cơ bản.",
  "tips": [
    "Chú ý chia động từ theo chủ ngữ (ich mache, du machst).",
    "Nhớ quy tắc biến đổi mạo từ/tính từ sở hữu ở cách Dativ (in meiner Wohnung).",
    "Kiểm tra lại giống của danh từ để chia Akkusativ chính xác (einen Salat)."
  ]
}
```

### speak-1 (speak)

đúng khuôn · 1985 ms · 479/481 token · 0,00084 USD · thử lại 1

Đầu vào:

```json
{"task":"Stellen Sie sich vor.","points":"Wie heißen Sie?; Woher kommen Sie?; Wo wohnen Sie?; Was machen Sie beruflich?","text":"Ich heiße Minh. Ich komme von Vietnam. Ich wohnen in Berlin seit ein Jahr. Ich bin Koch von Beruf."}
```

Trả lời:

```json
{"vocab":{"score":9,"comment":"Từ vựng cơ bản, chính xác và phù hợp với trình độ A1."}, "grammar":{"score":7,"comment":"Lỗi chia động từ 'wohnen' và giới từ 'aus' cần chú ý."}, "content":"Bạn đã trả lời đầy đủ các ý yêu cầu: tên, quê quán, nơi ở và nghề nghiệp.", "errors":[{"wrong":"von Vietnam","right":"aus Vietnam","why":"Dùng 'aus' để chỉ quốc gia/thành phố xuất thân."},{"wrong":"wohnen","right":"wohne","why":"Động từ chia theo ngôi 'ich' phải kết thúc bằng đuôi -e."},{"wrong":"seit ein Jahr","right":"seit einem Jahr","why":"'Seit' đi với cách 3 (Dativ), 'einem' là dạng Dativ của 'ein'."}], "corrected":"Ich heiße Minh. Ich komme aus Vietnam. Ich wohne seit einem Jahr in Berlin. Ich bin von Beruf Koch.", "versions":{"simple":{"de":"Hallo, ich heiße Minh. Ich komme aus Vietnam. Ich wohne in Berlin. Ich bin Koch.","vi":"Xin chào, tôi tên là Minh. Tôi đến từ Việt Nam. Tôi sống ở Berlin. Tôi là đầu bếp."}, "neutral":{"de":"Guten Tag, mein Name ist Minh. Ich komme aus Vietnam, aber ich wohne seit einem Jahr in Berlin. Beruflich bin ich Koch.","vi":"Chào bạn, tên tôi là Minh. Tôi đến từ Việt Nam, nhưng tôi đã sống ở Berlin được một năm. Về nghề nghiệp, tôi là đầu bếp."}, "advanced":{"de":"Guten Tag, darf ich mich vorstellen? Ich heiße Minh und stamme aus Vietnam. Aktuell lebe ich seit einem Jahr in Berlin und arbeite als Koch.","vi":"Chào bạn, cho phép tôi tự giới thiệu nhé? Tôi tên là Minh và đến từ Việt Nam. Hiện tại tôi đã sống ở Berlin được một năm và làm nghề đầu bếp."}}, "tips":["Luyện tập chia động từ theo ngôi 'ich' (đuôi -e).","Nhớ quy tắc 'aus' cho quê quán và 'in' cho nơi ở hiện tại.","Sử dụng 'seit' + Dativ để nói về thời gian sống tại một nơi."]}
```

### speak-2 (speak)

đúng khuôn · 4250 ms · 496/799 token · 0,00132 USD · thử lại 2

Đầu vào:

```json
{"task":"Was machen Sie gern am Wochenende? Erzählen Sie.","points":"(không có)","text":"Am Wochenende ich schlafe lange, weil ich in der Woche sehr früh aufstehen muss. Am Samstag ich gehe mit meine Freunde in den Park und wir spielen Fußball. Am Sonntag koche ich vietnamesisches Essen für meine Familie und wir telefonieren mit meine Eltern."}
```

Trả lời:

```json
{
  "vocab": {
    "score": 8,
    "comment": "Từ vựng khá tốt và phù hợp với trình độ A2."
  },
  "grammar": {
    "score": 7,
    "comment": "Cần chú ý vị trí động từ ở vị trí thứ 2 trong câu chính và cách chia đuôi tính từ/giới từ."
  },
  "content": "Bạn đã trả lời đúng đề bài, nêu được các hoạt động cụ thể vào cuối tuần.",
  "errors": [
    {
      "wrong": "Am Wochenende ich schlafe",
      "right": "Am Wochenende schlafe ich",
      "why": "Động từ phải đứng thứ 2 trong câu."
    },
    {
      "wrong": "Am Samstag ich gehe",
      "right": "Am Samstag gehe ich",
      "why": "Động từ phải đứng thứ 2."
    },
    {
      "wrong": "mit meine Freunde",
      "right": "mit meinen Freunden",
      "why": "Giới từ 'mit' đi với Dativ số nhiều."
    },
    {
      "wrong": "mit meine Eltern",
      "right": "mit meinen Eltern",
      "why": "Giới từ 'mit' đi với Dativ số nhiều."
    }
  ],
  "corrected": "Am Wochenende schlafe ich lange, weil ich in der Woche sehr früh aufstehen muss. Am Samstag gehe ich mit meinen Freunden in den Park und wir spielen Fußball. Am Sonntag koche ich vietnamesisches Essen für meine Familie und wir telefonieren mit meinen Eltern.",
  "versions": {
    "simple": {
      "de": "Am Wochenende schlafe ich lange. Am Samstag gehe ich in den Park. Ich spiele Fußball mit Freunden. Am Sonntag koche ich für meine Familie.",
      "vi": "Cuối tuần tôi ngủ nướng. Thứ Bảy tôi đi công viên. Tôi chơi bóng đá với bạn bè. Chủ nhật tôi nấu ăn cho gia đình."
    },
    "neutral": {
      "de": "Am Wochenende schlafe ich gern lange, weil ich unter der Woche früh aufstehen muss. Samstags treffe ich Freunde im Park zum Fußballspielen. Sonntags koche ich für meine Familie und telefoniere mit meinen Eltern.",
      "vi": "Cuối tuần tôi thích ngủ nướng vì trong tuần phải dậy sớm. Thứ Bảy tôi gặp bạn ở công viên để đá bóng. Chủ nhật tôi nấu ăn cho gia đình và gọi điện cho bố mẹ."
    },
    "advanced": {
      "de": "Da ich unter der Woche früh aufstehen muss, schlafe ich am Wochenende gerne aus. Meistens verbringe ich den Samstag mit Freunden im Park beim Fußballspielen. Den Sonntag nutze ich, um für meine Familie zu kochen und mit meinen Eltern zu telefonieren.",
      "vi": "Vì trong tuần phải dậy sớm nên cuối tuần tôi thích ngủ bù. Tôi thường dành thứ Bảy cùng bạn bè đá bóng ở công viên. Chủ nhật tôi dành thời gian nấu ăn cho gia đình và gọi điện cho bố mẹ."
    }
  },
  "tips": [
    "Luyện tập quy tắc đảo ngữ khi bắt đầu câu bằng trạng từ thời gian (Vị trí động từ luôn là thứ 2).",
    "Ôn tập lại cách chia đuôi danh từ ở cách Dativ (đặc biệt là sau giới từ mit).",
    "Tập nói trôi chảy hơn bằng cách nối các câu đơn bằng liên từ như 'und', 'weil', 'denn'."
  ]
}
```

### speak-3 (speak)

không đúng khuôn · — ms · 0/0 token · 0,00000 USD · thử lại 2 · lỗi: tam_thoi: Gemini: HTTP 503 UNAVAILABLE

Đầu vào:

```json
{"task":"Erzählen Sie von einer Reise, die Ihnen besonders gut gefallen hat.","points":"Wohin und wann?; Was haben Sie erlebt?; Warum hat es Ihnen gefallen?","text":"Letzten Sommer ich bin mit meiner Schwester nach Bayern gefahren. Wir haben drei Tage in München gewohnt und dann wir sind in die Berge gegangen. Das Wetter war meistens schön, nur an einem Tag hat es den ganzen Tag geregnet. Besonders gefallen hat mir die Wanderung zu einem See, weil das Wasser war so klar und die Luft so frisch. Ich möchte nächstes Jahr wieder dahin fahren, vielleicht im Winter für skifahren."}
```

Trả lời:

```json

```

### read_q-1 (read_q)

đúng khuôn · 1893 ms · 238/518 token · 0,00084 USD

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
        "Sie fährt mit dem Auto in den Urlaub."
      ],
      "evidence": "Frau Weber geht jeden Samstag auf den Markt.",
      "kind": "main"
    },
    {
      "question": "Wo ist der Markt?",
      "answer": "Auf dem Platz vor dem Rathaus.",
      "distractors": [
        "In einem großen Supermarkt.",
        "Hinter dem Café am Platz."
      ],
      "evidence": "Der Markt ist auf dem Platz vor dem Rathaus.",
      "kind": "detail"
    },
    {
      "question": "Warum kauft Frau Weber gern bei Herrn Yilmaz?",
      "answer": "Weil seine Tomaten sehr frisch sind.",
      "distractors": [
        "Weil er sehr billig ist.",
        "Weil er ihr Freund ist."
      ],
      "evidence": "Sie kauft gern bei Herrn Yilmaz, denn seine Tomaten sind sehr frisch.",
      "kind": "detail"
    },
    {
      "question": "Wie viel kosten die Einkäufe?",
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
        "Sie isst ein Brot.",
        "Sie kauft eine Gurke."
      ],
      "evidence": "Danach trinkt sie einen Kaffee im Café am Platz.",
      "kind": "detail"
    },
    {
      "question": "Wie fährt Frau Weber nach Hause?",
      "answer": "Mit dem Fahrrad.",
      "distractors": [
        "Mit dem Bus.",
        "Zu Fuß."
      ],
      "evidence": "Um elf Uhr fährt sie mit dem Fahrrad nach Hause.",
      "kind": "detail"
    }
  ]
}
```

### read_q-2 (read_q)

đúng khuôn · 4171 ms · 419/753 token · 0,00123 USD · thử lại 2

Đầu vào:

```json
{"text":"Linh, erinnerst du dich noch an deinen ersten Arbeitstag? Ja, sehr gut sogar. Ich war unglaublich nervös, weil ich Angst hatte, dass ich die Kolleginnen nicht verstehe. In der Sprachschule haben alle langsam und deutlich gesprochen, aber im Krankenhaus redet man schnell, benutzt viele Abkürzungen und manchmal auch Dialekt. Am ersten Tag habe ich vielleicht die Hälfte verstanden. Was hat dir in dieser Zeit am meisten geholfen? Ehrlich gesagt waren es zwei Dinge. Erstens hatte ich eine Mentorin, die sich viel Zeit für mich genommen hat. Sie hat mir nicht nur die Abläufe erklärt, sondern auch gesagt, welche Wörter wirklich wichtig sind. Zweitens habe ich mir jeden Abend ein kleines Heft gemacht. Darin habe ich alle neuen Ausdrücke aufgeschrieben, zum Beispiel Wörter für Medikamente oder Sätze, die man bei der Übergabe benutzt. Die Übergabe ist ja ein wichtiger Moment im Krankenhaus. Kannst du kurz erklären, was das ist? Bei der Übergabe erzählt die Schicht, die nach Hause geht, der neuen Schicht, was mit den Patientinnen und Patienten passiert ist. Wer hat Schmerzen, wer muss nüchtern bleiben, wer bekommt heute Besuch vom Arzt. Am Anfang war das für mich der schwierigste Teil des Tages, weil alles sehr schnell geht und man trotzdem nichts falsch verstehen darf."}
```

Trả lời:

```json
{
  "questions": [
    {
      "question": "Worum geht es in diesem Gespräch?",
      "answer": "Linh berichtet von ihren Erfahrungen und Herausforderungen an ihrem ersten Arbeitstag im Krankenhaus.",
      "distractors": [
        "Linh erklärt, wie man in einer Sprachschule am besten Deutsch lernt.",
        "Linh beschreibt, wie man Medikamente richtig an Patienten verteilt."
      ],
      "evidence": "Linh, erinnerst du dich noch an deinen ersten Arbeitstag?",
      "kind": "main"
    },
    {
      "question": "Warum war Linh an ihrem ersten Arbeitstag nervös?",
      "answer": "Sie hatte Angst, die Kolleginnen nicht zu verstehen.",
      "distractors": [
        "Sie hatte Angst, dass sie zu spät zur Arbeit kommt.",
        "Sie wusste nicht, wie man die Medikamente vorbereitet."
      ],
      "evidence": "Ich war unglaublich nervös, weil ich Angst hatte, dass ich die Kolleginnen nicht verstehe.",
      "kind": "detail"
    },
    {
      "question": "Was war im Krankenhaus anders als in der Sprachschule?",
      "answer": "Die Leute sprechen schneller, benutzen Abkürzungen und Dialekte.",
      "distractors": [
        "Die Leute sprechen langsamer und sehr deutlich.",
        "Die Leute benutzen in der Sprachschule mehr Fachwörter als im Krankenhaus."
      ],
      "evidence": "In der Sprachschule haben alle langsam und deutlich gesprochen, aber im Krankenhaus redet man schnell, benutzt viele Abkürzungen und manchmal auch Dialekt.",
      "kind": "detail"
    },
    {
      "question": "Was hat Linh geholfen, die neue Arbeit besser zu verstehen?",
      "answer": "Eine Mentorin und ein Heft für neue Ausdrücke.",
      "distractors": [
        "Sie hat jeden Tag in der Sprachschule geübt.",
        "Sie hat sich mit den Patienten über ihre Schmerzen unterhalten."
      ],
      "evidence": "Ehrlich gesagt waren es zwei Dinge. Erstens hatte ich eine Mentorin, die sich viel Zeit für mich genommen hat. Zweitens habe ich mir jeden Abend ein kleines Heft gemacht.",
      "kind": "detail"
    },
    {
      "question": "Was passiert bei der Übergabe im Krankenhaus?",
      "answer": "Die Schicht, die geht, informiert die neue Schicht über die Patienten.",
      "distractors": [
        "Die Patienten werden von einem Zimmer in ein anderes gebracht.",
        "Die Ärzte kommen zu Besuch und untersuchen die Patienten."
      ],
      "evidence": "Bei der Übergabe erzählt die Schicht, die nach Hause geht, der neuen Schicht, was mit den Patientinnen und Patienten passiert ist.",
      "kind": "detail"
    },
    {
      "question": "Warum war die Übergabe für Linh am Anfang so schwierig?",
      "answer": "Weil alles sehr schnell geht und man keine Fehler machen darf.",
      "distractors": [
        "Weil sie die Patienten nicht kannte.",
        "Weil die Ärzte bei der Übergabe zu viele Fragen gestellt haben."
      ],
      "evidence": "Am Anfang war das für mich der schwierigste Teil des Tages, weil alles sehr schnell geht und man trotzdem nichts falsch verstehen darf.",
      "kind": "detail"
    }
  ]
}
```

