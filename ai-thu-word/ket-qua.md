# Thử model thật (app:ai-thu)

Model: `gemini-3.1-flash-lite` · lúc 01/01/2027 19:38 (giờ Việt Nam)

- ✔ Đúng khuôn: 4/4 (cần tất cả)
- ✔ Bài có lỗi cố ý mà AI nêu được lỗi: 0/0

## Chi phí một lượt theo loại (USD, theo giá trong Cài đặt AI)

| Loại | Lượt | Token vào TB | Token ra TB | Trung vị | Lớn nhất |
| --- | --- | --- | --- | --- | --- |
| word | 4 | 195 | 187 | 0,00033 | 0,00034 |

## 10 câu để đọc

Câu đầu tiên của mỗi loại.

### word-1 (word)

đúng khuôn · 2374 ms · 186/196 token · 0,00034 USD

Đầu vào:

```json
{"word":"die Wolke","meaning":"mây"}
```

Trả lời:

```json
{
    "meaning": "Die Wolke là danh từ giống cái chỉ đám mây trên bầu trời. Trong thời đại số, nó còn dùng để chỉ 'điện toán đám mây' (Cloud computing).",
    "usage": "Thường đi với các động từ như 'am Himmel sein' (ở trên bầu trời) hoặc 'sich zuziehen' (trời kéo mây). Ví dụ: Die Wolken sind weiß (Những đám mây màu trắng).",
    "common_mistakes": [
        "Nhầm giống của từ (dùng 'der' thay vì 'die').",
        "Phát âm sai âm 'w' (đọc thành 'v' thay vì âm 'v' nhẹ của tiếng Đức).",
        "Sử dụng từ này để chỉ sương mù (người Đức dùng 'der Nebel' cho sương mù)."
    ]
}
```

## Toàn bộ 4 câu đã chạy

### word-1 (word)

đúng khuôn · 2374 ms · 186/196 token · 0,00034 USD

Đầu vào:

```json
{"word":"die Wolke","meaning":"mây"}
```

Trả lời:

```json
{
  "meaning": "Die Wolke là danh từ giống cái chỉ đám mây trên bầu trời. Trong thời đại số, nó còn dùng để chỉ 'điện toán đám mây' (Cloud computing).",
  "usage": "Thường đi với các động từ như 'am Himmel sein' (ở trên bầu trời) hoặc 'sich zuziehen' (trời kéo mây). Ví dụ: Die Wolken sind weiß (Những đám mây màu trắng).",
  "common_mistakes": [
    "Nhầm giống của từ (dùng 'der' thay vì 'die').",
    "Phát âm sai âm 'w' (đọc thành 'v' thay vì âm 'v' nhẹ của tiếng Đức).",
    "Sử dụng từ này để chỉ sương mù (người Đức dùng 'der Nebel' cho sương mù)."
  ]
}
```

### word-2 (word)

đúng khuôn · 888 ms · 185/187 token · 0,00033 USD

Đầu vào:

```json
{"word":"bekommen","meaning":"nhận được"}
```

Trả lời:

```json
{
  "meaning": "Bekommen có nghĩa là nhận được, có được hoặc mua được cái gì đó. Nó diễn tả việc chuyển giao quyền sở hữu hoặc trải nghiệm một trạng thái.",
  "usage": "Thường dùng với tân ngữ trực tiếp (Akkusativ). Ví dụ: Ich bekomme ein Geschenk (Tôi nhận được một món quà). Nó cũng dùng để diễn tả việc mua hàng: Ich bekomme einen Kaffee (Tôi lấy một ly cà phê).",
  "common_mistakes": [
    "Nhầm lẫn với từ 'werden' khi dùng làm trợ động từ bị động.",
    "Dùng sai trong ngữ cảnh 'trở nên' (trong tiếng Đức phải dùng 'werden' thay vì 'bekommen').",
    "Quên chia động từ ở ngôi thứ 3 số ít (er/sie/es bekommt)."
  ]
}
```

### word-3 (word)

đúng khuôn · 1102 ms · 185/188 token · 0,00033 USD

Đầu vào:

```json
{"word":"eigentlich","meaning":"thật ra"}
```

Trả lời:

```json
{
  "meaning": "Dùng để diễn tả sự thật, thực tế hoặc dùng như từ đệm để làm câu hỏi nhẹ nhàng hơn. Nó tương đương với 'thật ra' hoặc 'thực sự là'.",
  "usage": "Thường đứng sau động từ hoặc ở vị trí thứ ba trong câu trần thuật. Trong câu hỏi, nó làm giảm bớt sự trực diện, ví dụ: 'Was machst du eigentlich?' (Thật ra thì bạn đang làm gì vậy?).",
  "common_mistakes": [
    "Đặt sai vị trí trong câu (thường đặt quá xa động từ chính).",
    "Lạm dụng trong mọi câu hỏi khiến người nghe cảm thấy bị chất vấn.",
    "Nhầm lẫn với 'wirklich' (thực sự) khi muốn nhấn mạnh tính xác thực của một sự việc."
  ]
}
```

### word-4 (word)

đúng khuôn · 837 ms · 223/177 token · 0,00032 USD

Đầu vào:

```json
{"word":"die Wolke","meaning":"cloud","lang":"en"}
```

Trả lời:

```json
{
  "meaning": "The German word 'die Wolke' refers to a visible mass of condensed water vapor floating in the atmosphere. It is used exclusively for meteorological clouds.",
  "usage": "It is a feminine noun (die). It is commonly used with verbs like 'sehen' (to see) or 'am Himmel' (in the sky). Example: 'Ich sehe eine Wolke am Himmel' (I see a cloud in the sky).",
  "common_mistakes": [
    "Confusing it with 'der Nebel' (fog), which is on the ground level.",
    "Using the wrong article; remember it is always 'die'.",
    "Trying to use it for digital 'cloud storage' in casual speech, where Germans often prefer the English loanword 'die Cloud'."
  ]
}
```

