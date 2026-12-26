"""So chữ định đọc với chữ máy nghe chép lại được, để bắt chỗ giọng máy đọc sai, bỏ từ, lặp từ (docs/viec-giong-lernbuch.md mục 5).

Máy nghe hay viết khác chính tả ở từ đứng lẻ ("der Teig" chép thành "der Teich", "die Jeans" thành "die Jeans"), nên so cả hai cách:
từng chữ cái, và mã âm tiếng Đức (Kölner Phonetik: các chữ nghe giống nhau có cùng mã).
"""
from __future__ import annotations

import re
import unicodedata

from doc_chu import doc_chu


def gon(s: str) -> str:
    """Chỉ còn chữ cái không dấu: "Größe" → "groesse"."""
    s = unicodedata.normalize("NFC", s).lower()
    for a, b in (("ß", "ss"), ("ä", "ae"), ("ö", "oe"), ("ü", "ue")):
        s = s.replace(a, b)
    s = "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.combining(c))
    return re.sub(r"[^a-z]", "", s)


def ma_am(s: str) -> str:
    """Mã Kölner Phonetik của cả chuỗi (đã gọn): nguyên âm chỉ tính ở đầu, phụ âm nghe giống nhau cùng một số."""
    ra: list[str] = []
    for i, c in enumerate(s):
        truoc, sau = s[i - 1] if i else "", s[i + 1] if i + 1 < len(s) else ""
        if c in "aeijouy":
            m = "0"
        elif c == "h":
            continue
        elif c == "b" or (c == "p" and sau != "h"):
            m = "1"
        elif c in "dt":
            m = "8" if sau in ("c", "s", "z") else "2"
        elif c in "fvw" or c == "p":
            m = "3"
        elif c in "gkq":
            m = "4"
        elif c == "c":
            if i == 0:
                m = "4" if sau in tuple("ahkloqrux") else "8"
            else:
                m = "4" if sau in tuple("ahkoqux") and truoc not in ("s", "z") else "8"
        elif c == "x":
            m = "8" if truoc in ("c", "k", "q") else "48"
        elif c == "l":
            m = "5"
        elif c in "mn":
            m = "6"
        elif c == "r":
            m = "7"
        else:
            m = "8"
        ra.append(m)
    gop = re.sub(r"(\d)\1+", r"\1", "".join(ra))
    return gop[:1] + gop[1:].replace("0", "")


def khac(a: str, b: str) -> int:
    """Số chữ phải thêm, bỏ, đổi (Levenshtein)."""
    p = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        q = [i]
        for j, y in enumerate(b, 1):
            q.append(min(p[j] + 1, q[-1] + 1, p[j - 1] + (x != y)))
        p = q
    return p[-1]


def lech(dinh_doc: str, nghe_duoc: str) -> float:
    """0 là nghe đúng (kể cả chỉ khác chính tả); càng lớn càng lệch. Chữ máy nghe chép ("85", "EU") đổi về chữ đọc rồi mới so."""
    a, b = gon(dinh_doc), gon(doc_chu(nghe_duoc, {}))
    if not a:
        return 0.0
    chu = khac(a, b) / len(a)
    am_a, am_b = ma_am(a), ma_am(b)
    am = khac(am_a, am_b) / max(1, len(am_a))
    # Mã âm bỏ qua nguyên âm: chỉ tin khi chữ cũng gần giống (từ ngắn được lệch nhiều hơn)
    if am == 0 and chu <= (0.5 if len(a) <= 14 else 0.2):
        return 0.0
    return round((chu + am) / 2, 4)


# Câu dài máy nghe sai một hai chữ cái là thường: lệch dưới mức này coi như đúng
DAT = 0.02


def muc_dat(dinh_doc: str) -> float:
    """Mức lệch còn coi là đúng của một khúc: khúc dài thì chặt hơn, để một từ ngắn bị lặp hay chèn thêm vẫn bị bắt."""
    return min(DAT, 1.6 / max(1, len(gon(dinh_doc))))
