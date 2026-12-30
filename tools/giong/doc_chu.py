#!/usr/bin/env python3
"""Đổi chữ hiện trong app thành chữ để giọng máy đọc (docs/viec-giong-lernbuch.md mục 4).

Tên file vẫn tính theo chữ hiện trong app; ở đây chỉ quyết định đọc thế nào: số thành chữ ("85" → "fünfundachtzig"), chữ viết tắt
("jdn." → "jemanden", "EU" → "E-U"), ký hiệu ngữ pháp ("+ Akk." không đọc), ngoặc, gạch chéo, mũi tên. Chữ nào luật chung đọc không
hay thì ghi cách đọc vào cach-doc.json.

  python3 tools/giong/doc_chu.py "Der 27. Januar" "abhängen von + Dat."        xem cách đọc
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from functools import lru_cache
from pathlib import Path

FILE_CACH_DOC = Path(__file__).with_name("cach-doc.json")

# ---------------------------------------------------------------- số

_DON = ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn",
        "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"]
_CHUC = ["", "", "zwanzig", "dreißig", "vierzig", "fünfzig", "sechzig", "siebzig", "achtzig", "neunzig"]


def so_dem(n: int) -> str:
    """85 → fünfundachtzig, 100 → hundert, 1200 → tausendzweihundert, 46000000 → sechsundvierzig Millionen."""
    if n < 20:
        return _DON[n]
    if n < 100:
        d, c = n % 10, _CHUC[n // 10]
        return c if d == 0 else ("ein" if d == 1 else _DON[d]) + "und" + c
    if n < 1000:
        t, con = divmod(n, 100)
        return ("" if t == 1 else _DON[t]) + "hundert" + (so_dem(con) if con else "")
    if n < 1_000_000:
        ng, con = divmod(n, 1000)
        dau = "" if ng == 1 else re.sub(r"eins$", "ein", so_dem(ng))
        return dau + "tausend" + (("ein" if 100 <= con < 200 else "") + so_dem(con) if con else "")
    tr, con = divmod(n, 1_000_000)
    dau = "eine Million" if tr == 1 else so_dem(tr) + " Millionen"
    return dau + (" " + so_dem(con) if con else "")


def so_nam(n: int) -> str:
    """Năm 1100 đến 1999 đọc theo trăm: 1989 → neunzehnhundertneunundachtzig; năm khác như số đếm."""
    if 1100 <= n <= 1999:
        t, con = divmod(n, 100)
        return so_dem(t) + "hundert" + (so_dem(con) if con else "")
    return so_dem(n)


def so_thu_tu(n: int) -> str:
    """Gốc của số thứ tự, chưa có đuôi: 1 → erst, 3 → dritt, 27 → siebenundzwanzigst."""
    dac_biet = {1: "erst", 3: "dritt", 7: "siebt", 8: "acht"}
    if n in dac_biet:
        return dac_biet[n]
    if n > 100 and 0 < n % 100 < 20:
        return re.sub(re.escape(so_dem(n % 100)) + "$", "", so_dem(n)) + so_thu_tu(n % 100)
    return so_dem(n) + ("t" if n < 20 else "st")


def tung_so(s: str) -> str:
    """Đọc từng chữ số (số điện thoại): 0171 → null eins sieben eins."""
    return " ".join(_DON[int(c)] for c in s)


# ---------------------------------------------------------------- chữ cái, chữ viết tắt

CHU_CAI = {"A": "A", "B": "Be", "C": "Ce", "D": "De", "E": "E", "F": "Eff", "G": "Ge", "H": "Ha", "I": "I", "J": "Jott", "K": "Ka",
           "L": "Ell", "M": "Emm", "N": "Enn", "O": "O", "P": "Peh", "Q": "Ku", "R": "Err", "S": "Ess", "T": "Te", "U": "U", "V": "Vau",
           "W": "We", "X": "Ix", "Y": "Ypsilon", "Z": "Zett", "Ä": "Ä", "Ö": "Ö", "Ü": "Ü"}

# Chữ viết hoa không đánh vần từng chữ cái, hay có cách đọc riêng
VIET_HOA = {"PIN": "Pin", "TAN": "Tan", "IBAN": "Iban", "NATO": "Nato", "UNESCO": "Unesco", "PISA": "Pisa", "ROM": "Rom", "SIM": "Sim",
            "LAN": "Lan", "WLAN": "We-Lan", "IT": "Ai-Ti", "DJ": "Di-Dschej", "DIY": "Di-Ai-Wai", "TestDaF": "Test-Daf", "PayPal": "Pay Pal",
            "MUSS": "muss", "ARZT": "Arzt", "II": "zwei", "III": "drei", "IV": "vier", "GmbH": "Ge-Emm-Be-Ha", "OK": "okay"}

VIET_TAT = [(r"\bz\. ?B\.", "zum Beispiel"), (r"\bd\. ?h\.", "das heißt"), (r"\bu\. ?v\. ?m\.", "und vieles mehr"), (r"\bu\. ?a\.", "unter anderem"),
            (r"\bbzw\.", "beziehungsweise"), (r"\busw\.", "und so weiter"), (r"\betc\.", "et cetera"), (r"\bca\.", "circa"), (r"\behem\.", "ehemalige"),
            (r"\bjdn\.?(?!\w)", "jemanden"), (r"\bjdm\.?(?!\w)", "jemandem"), (r"\bjds\.?(?!\w)", "jemandes"), (r"\bjd\.?(?!\w)", "jemand"),
            (r"\betw\.", "etwas"), (r"\bNr\.", "Nummer"), (r"\bS\. (?=\d)", "Seite "), (r"\bDr\.", "Doktor"), (r"\bProf\.", "Professor"),
            (r"\bTel\.", "Telefon"), (r"\binkl\.", "inklusive"), (r"\bevtl\.", "eventuell"), (r"\bggf\.", "gegebenenfalls"), (r"\bvgl\.", "vergleiche"),
            (r"\bStr\.", "Straße"), (r"(?<=[a-zß])str\. (?=\d)", "straße "), (r"\bD\. ?C\.", "Di Ssi"), (r"\b[Kk]\. ?-?o\.", "Ka-O"), (r"\bf\.: ?", "")]

DON_VI = {"g": "Gramm", "kg": "Kilogramm", "mg": "Milligramm", "km": "Kilometer", "m": "Meter", "cm": "Zentimeter", "mm": "Millimeter",
          "l": "Liter", "ml": "Milliliter", "qm": "Quadratmeter", "m²": "Quadratmeter", "TL": "Teelöffel", "EL": "Esslöffel", "km/h": "Kilometer pro Stunde",
          "°C": "Grad Celsius", "°": "Grad", "€": "Euro", "%": "Prozent", "$": "Dollar"}

DUOI_MANG = {"de": "De-E", "com": "komm", "org": "org", "net": "nett", "at": "A-Te", "ch": "Ce-Ha", "eu": "E-U"}

THANG = "Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember"
SAU_THU_TU = rf"{THANG}|Jahrhunderts?|Klasse|Stock|Etage|Lebensjahr|Geburtstag|Platz|Mal|Semester|Tag|Woche|Kapitel|Obergeschoss"

# Trong ngoặc là chú thích, không đọc
CHU_THICH = re.compile(r"^(?:Pl(?:ural|\.)?|Sg\.|hier:|Adj\.|Dat\.|Akk\.|auch Akk\.|salopp|Antwort|Briefanrede|Maßeinheit|Uhrzeit|Rolle|d\. ?h\.|zwo|CO2|te|ka|mo|lo)$")


# ---------------------------------------------------------------- từng bước

def _ngoac(s: str) -> str:
    """Phần trong ngoặc: ký hiệu ngữ pháp và chú thích thì bỏ, phần thuộc về câu thì đọc liền ("der (tropische) Wirbelsturm")."""
    # erste(r, s) → erste, erster, erstes
    s = re.sub(r"\b(\w+)e\(r, s\)", r"\1e, \1er, \1es", s)
    # ausruhen (sich) → sich ausruhen
    s = re.sub(r"^([a-zäöüß]\w*) \(sich\)$", r"sich \1", s)
    # (Fahr-)Rad → Fahrrad, (ein)hundert, (Sonder)angebot
    s = re.sub(r"\((\w+)-\)(\w)", lambda m: m[1] + m[2].lower(), s)
    s = re.sub(r"\((\w+)\)(?=\w)", r"\1", s)
    s = s.replace("(,)", ",")
    danh_tu = re.match(r"^(?:der|die|das)\b", s) is not None

    def thay(m: re.Match[str]) -> str:
        trong = m[1].strip()
        dau, cuoi = m.start() == 0, m.end() >= len(s.rstrip(" .!?"))
        truoc = s[: m.start()].rstrip()
        if re.match(r"^(?:\+|→|=)", trong) or CHU_THICH.match(trong) or (danh_tu and cuoi):
            return " "
        if trong[:1].isupper() and not dau and not re.search(r"(?:\.\.\.|…|\d)$", truoc):
            return " "
        return f" {trong} "

    return re.sub(r"\(([^()]*)\)", thay, s)


def _so(s: str) -> str:
    """Số thành chữ, theo chỗ đứng: giờ, tiền, tỉ số, số thứ tự, năm, số điện thoại."""
    # Ngày viết bằng số: 04.06.1998, 01.03.; sau "am, vom, bis zum" thì đuôi -en
    def ngay(m: re.Match[str]) -> str:
        if not (1 <= int(m["n"]) <= 31 and 1 <= int(m["t"]) <= 12):
            return m[0]
        duoi = "en" if re.search(r"\b(?:am|vom|zum|dem|den|ab|bis|seit)\s$", m.string[: m.start()], re.I) else "er"
        return f"{so_thu_tu(int(m['n']))}{duoi} {so_thu_tu(int(m['t']))}{duoi}" + (" " + so_nam(int(m["y"])) if m["y"] else "")

    s = re.sub(r"(?<![\d.,])(?P<n>\d{1,2})\.(?P<t>\d{1,2})\.(?P<y>\d{4})?(?!\d)", ngay, s)
    # Mã bưu điện: đọc từng số
    s = re.sub(r"(?<=Postleitzahl: )\d{5}\b|(?<=PLZ )\d{5}\b|(?<![\d.,] )(?<![\d.,])\b\d{5}(?= [A-ZÄÖÜ][a-zäöüß]+(?:$|[.,;]))(?! (?:Euro|Franken|Dollar|Menschen|Einwohner|Personen|Teilnehmer|Meter|Kilometer))", lambda m: tung_so(m[0]), s)
    # Tiền có cả phần nghìn và phần lẻ: 1.234,50 €
    s = re.sub(r"\b(\d{1,3}(?:\.\d{3})+),(\d{2}) (?:Euro|€)", lambda m: so_dem(int(m[1].replace(".", ""))) + " Euro" + ("" if m[2] == "00" else " " + so_dem(int(m[2]))), s)
    # 2 × Kabel
    s = re.sub(r"\b(\d+) ?[×x] (?=\w)", lambda m: ("ein" if m[1] == "1" else so_dem(int(m[1]))) + "mal ", s)
    # Phần nghìn viết "1.200" hay "12 000": đọc như số đếm (tausendzweihundert), không như năm
    s = re.sub(r"(?<![\d.,])\d{1,3}(?:\.\d{3})+(?![\d.]*\d)", lambda m: so_dem(int(m[0].replace(".", ""))), s)
    s = re.sub(r"(?<![\d.,] )(?<![\d.,])[1-9]\d{0,2}(?: 000| \d00)(?!\d)( €)?", lambda m: so_dem(int(re.sub(r"\D", "", m[0]))) + (" Euro" if m[1] else ""), s)
    # Số điện thoại: bắt đầu bằng 0, hay các cặp số
    s = re.sub(r"\b0\d{2,4}(?: \d{2,3})+\b", lambda m: ", ".join(tung_so(x) if x[0] == "0" else so_dem(int(x)) for x in m[0].split()), s)
    s = re.sub(r"\b\d{2}(?: \d{2}){2,}\b", lambda m: ", ".join(so_dem(int(x)) if x[0] != "0" else tung_so(x) for x in m[0].split()), s)
    s = re.sub(r"\b11([02])\b(?= (?:ist|an|wähl)|[.!?,]|$)", lambda m: "eins eins " + _DON[int(m[1])], s)
    # Giờ: 19.30 Uhr, 8:15 Uhr
    s = re.sub(r"\b(\d{1,2})[.:](\d{2})(?= (?:bis|und|oder|–|-) \d{1,2}(?:[.:]\d{2})? Uhr)", lambda m: ("ein" if int(m[1]) == 1 else so_dem(int(m[1]))) + " Uhr" + ("" if m[2] == "00" else " " + so_dem(int(m[2]))), s)
    s = re.sub(r"\b(\d{1,2})[.:](\d{2}) Uhr", lambda m: ("ein" if int(m[1]) == 1 else so_dem(int(m[1]))) + " Uhr" + ("" if m[2] == "00" else " " + so_dem(int(m[2]))), s)
    s = re.sub(r"\b1 Uhr", "ein Uhr", s)
    # Tiền: 14,50 Euro
    s = re.sub(r"\b(\d+),(\d{2}) (?:Euro|€)", lambda m: ("ein" if m[1] == "1" else so_dem(int(m[1]))) + " Euro" + ("" if m[2] == "00" else " " + so_dem(int(m[2]))), s)
    # Đơn vị
    dv = "|".join(sorted(map(re.escape, DON_VI), key=len, reverse=True))
    s = re.sub(rf"(\d) ?({dv})(?![\w/])", lambda m: f"{m[1]} {DON_VI[m[2]]}", s)
    s = re.sub(r"(?<![\d,.])1 (?=Teelöffel|Esslöffel|Euro|Liter|Meter|Kilo|Kilometer|Kilogramm|Gramm|Prozent|Grad)", "ein ", s)
    # Số thập phân, tỉ số
    s = re.sub(r"\b(\d+),(\d+)\b", lambda m: so_dem(int(m[1])) + " Komma " + tung_so(m[2]), s)
    s = re.sub(r"\b(\d{1,2}):(\d{1,2})\b", lambda m: so_dem(int(m[1])) + " zu " + so_dem(int(m[2])), s)

    # Số thứ tự: "Der 27. Januar", "am 30. wieder"; đuôi theo chữ đứng trước
    def thu_tu(m: re.Match[str]) -> str:
        truoc = (m["truoc"] or "").strip()
        goc = so_thu_tu(int(m["so"]))
        cuoi = truoc.lower().split()
        if not cuoi:
            duoi = "er"
        elif cuoi[-1] in ("der", "die", "das") and not (len(cuoi) > 1 and cuoi[-2] in ("in", "aus", "von", "mit", "seit", "nach", "zu", "an", "auf", "ab")):
            duoi = "e"
        elif cuoi[-1] in ("am", "vom", "zum", "im", "beim", "dem", "den", "des", "der", "ab", "bis"):
            duoi = "en"
        else:
            duoi = "er"
        return f"{m['truoc'] or ''}{goc}{duoi} "

    s = re.sub(rf"(?P<truoc>(?:\b\w+ )?\b\w+ )?\b(?P<so>\d{{1,3}})\. (?=(?:{SAU_THU_TU})\b)", thu_tu, s)
    s = re.sub(r"(?P<truoc>\b(?:[Aa]m|[Vv]om|[Zz]um|[Bb]is zum|[Aa]b dem) )(?P<so>\d{1,2})\. (?=[a-zäöüß])", thu_tu, s)
    # Từ ghép với số: 50-jährig, 1950er-Jahre, 7-Meter-Linie, 3D-Film, 10b
    s = re.sub(r"\b(\d+)-(?=(?:jährig|tägig|stündig|minütig|köpfig|prozentig|fach|mal|seitig|teilig))", lambda m: so_dem(int(m[1])), s)
    s = re.sub(r"\b(\d{2,4})er(?:-(?=[A-Z])| (?=Jahre))", lambda m: so_nam(int(m[1])) + "er ", s)
    s = re.sub(r"\b(\d+)er\b", lambda m: so_nam(int(m[1])) + "er", s)
    s = re.sub(r"\b(\d+)-(?=[A-ZÄÖÜ])", lambda m: so_dem(int(m[1])).capitalize() + "-", s)
    s = re.sub(r"\b(\d+)D\b", lambda m: so_dem(int(m[1])) + "-De", s)
    s = re.sub(r"\b(\d+)([a-zA-Z])\b", lambda m: so_dem(int(m[1])) + " " + CHU_CAI[m[2].upper()], s)
    # Chữ cái đứng liền số: B1, C2, A61, MP3, CO2
    s = re.sub(r"\b([A-ZÄÖÜ]{1,3})(\d+)(-?)", lambda m: "-".join(CHU_CAI[c] for c in m[1]) + ("-" if m[3] else " ") + so_dem(int(m[2])) + m[3], s)
    # Còn lại: năm hay số đếm
    s = re.sub(r"\d+", lambda m: tung_so(m[0]) if m[0][0] == "0" and len(m[0]) > 1 else so_nam(int(m[0])), s)
    return s


def _viet_hoa(s: str) -> str:
    """Chữ viết hoa đọc từng chữ cái (EU, DVD-Player), trừ chữ có cách đọc riêng."""
    # Đánh vần: "S-I-L-V-A", "K – O – F – I": mỗi chữ cái một tiếng, có nghỉ
    s = re.sub(r"\b[A-ZÄÖÜ](?: ?[-–] ?[A-ZÄÖÜ]\b){2,}", lambda m: ", ".join(CHU_CAI[c] for c in re.findall(r"[A-ZÄÖÜ]", m[0])), s)
    s = re.sub(r"\bm/w/d\b", "Emm, We, De", s)
    s = re.sub(r"\b(Konjunktiv|Partizip|Futur) I\b", r"\1 eins", s)
    # Đuôi, mảnh từ được dẫn ra: "endet auf -n", "das -s-", "-ständ-"
    s = re.sub(r"(?<![\w-])-([a-zäöü])-?(?![\w-])", lambda m: CHU_CAI[m[1].upper()], s)
    s = re.sub(r"(?<![\w-])-(?=[a-zäöüß]{2})", "", s)

    def thay(m: re.Match[str]) -> str:
        x = m[0]
        if x in VIET_HOA:
            return VIET_HOA[x]
        return "-".join(CHU_CAI[c] for c in x) if x.isupper() and len(x) >= 2 else x

    s = re.sub(r"(?<!\w)[A-Za-zÄÖÜäöüß]*[A-ZÄÖÜ][A-Za-zÄÖÜäöüß]*[A-ZÄÖÜ][A-Za-zÄÖÜäöüß]*(?!\w)", thay, s)
    # Một chữ cái đứng riêng: Größe M, Vitamin C, Typ B
    return re.sub(r"(?<![\w-])([B-HJ-NP-Z])(?![\w'-]|\.\w)", lambda m: CHU_CAI[m[1]], s)


@lru_cache(maxsize=1)
def tu_rieng() -> tuple[tuple[re.Pattern[str], str], ...]:
    """
    Từ giọng máy đọc sai (mục "tu" của cach-doc.json), thay ở mọi câu có nó. Khoá "Toast-" là mọi từ bắt đầu bằng Toast (Toaster, Toastbrot),
    "-verben" là mọi từ kết thúc bằng verben (Modalverben), không có gạch là đúng cả từ.
    """
    tu = json.loads(FILE_CACH_DOC.read_text(encoding="utf-8")).get("tu", {}) if FILE_CACH_DOC.is_file() else {}
    # Khoá dài trước: "Theaterkasse" thắng "Theater-"
    ds = sorted(tu.items(), key=lambda x: -len(x[0]))
    return tuple((re.compile((r"(?<=\w)" if k.startswith("-") else r"(?<!\w)") + re.escape(k.strip("-")) + ("" if k.endswith("-") else r"(?!\w)")), v) for k, v in ds)


def _doc(chu: str) -> str:
    s = unicodedata.normalize("NFC", chu).replace("ı", "i")
    s = re.sub(r"[®™*]", "", s)
    # Lời chú trong ngoặc vuông ("[Anrede]", phiên âm), mũi tên ngữ điệu, biểu tượng: không đọc
    s = re.sub(r"\s*\[[^\[\]]*\]|\s*[↗↘]|[\u2600-\u27bf\ufe0f\U0001f000-\U0001faff]\s*", "", s)
    s = re.sub(r"\b([\w.-]+)@([\w-]+)\.([a-z]{2,4})\b", lambda m: f"{m[1].replace('.', ' Punkt ')} ät {m[2]} Punkt {DUOI_MANG.get(m[3], m[3])}", s)
    s = s.replace("§§ ", "Paragrafen ").replace("§", "Paragraf").replace("#", "Hashtag ")
    s = re.sub(r"(?<!\w)['’](?=\d)", "", s)
    s = re.sub(r"(?<=[a-zäöüß]{3})(?=\d)", " ", s)
    s = re.sub(r"[’‘](?=\w)|(?<=\w)’", "'", s)
    for mau, doc in tu_rieng():
        s = mau.sub(doc, s)
    s = re.sub(r"[„“”\"«»‚‘]", "", s)
    s = re.sub(r"\s+", " ", s).strip()
    # Ký hiệu ngữ pháp: "(+ Dat. / Gen.)", "+ Akk.", "+ Verb"
    s = re.sub(r"\s*\(\+ [^()]*\)", "", s)
    s = re.sub(r"\s*\+ (?:Akk|Dat|Gen|Nom|Inf|Adj)\b\.?", "", s)
    s = re.sub(r"\s*\+ (?:Verb|Nomen|Ort|Tageszeit|Zeitangabe|Monat|Mengen- oder Zeitangabe)\b", "", s)
    # Đuôi số nhiều của danh từ: ", ¨-e", ", -en", ", -"
    s = re.sub(r",\s*(?:¨\s*-?|-)\s?[a-zäöüß]{0,3}(?=\s*(?:/|·|$))", "", s)
    s = _ngoac(s)
    for mau, doc in VIET_TAT:
        s = re.sub(mau, doc, s)
    s = _viet_hoa(_so(s))
    # Phép tính, gạch chéo
    s = re.sub(r"(?<=\w) \+ (?=\w)", " plus ", s)
    s = re.sub(r"\bund/oder\b", "und oder", s)
    s = re.sub(r"-/(?=\w)", "-", s)
    s = re.sub(r"-?\s*/\s*", ", ", s)
    # Mũi tên, gạch dài, dấu chấm giữa: nghỉ; sau dấu hết câu thì thôi
    s = re.sub(r"(?<=[.!?…:,])\s*(?:→|↔|=|·|—|–)\s*", " ", s)
    s = re.sub(r"\s*(?:↔|·|—|–|=)\s*", ", ", s)
    s = re.sub(r"\s*→\s*", ". ", s)
    # Ba chấm: đầu và cuối thì bỏ, giữa thì nghỉ
    s = re.sub(r"\.{3}|…", " … ", s)
    s = re.sub(r"^[\s…,]+", "", s)
    s = re.sub(r"\s*…\s*(?=[.!?,:;]|$)", "", s)
    s = re.sub(r"(?<=[.!?,:;])\s*…\s*", " ", s)
    s = re.sub(r"\s*…\s*", ", ", s)
    # Gạch nối cuối từ: "Milch-", "hell-, dunkel-"; "Vor- und Nachteile" giữ
    s = re.sub(r"(?<=\w)-(?=\s*(?:$|[,.!?])|\s+(?!und\b|oder\b|bis\b))", "", s)
    # Ngoặc lẻ còn lại (ngoặc mở ở câu trước, đóng ở câu sau)
    s = re.sub(r"[()\[\]]", "", s)
    # Dọn dấu câu
    s = s.replace(";", ",")
    s = re.sub(r"\s+([.,!?:])", r"\1", s)
    s = re.sub(r"([,:])(?:\s*[,:])+", r"\1", s)
    s = re.sub(r"[,:]\s*([.!?])", r"\1", s)
    s = re.sub(r"([.!?])\s*[.,]+", r"\1", s)
    s = re.sub(r"\s+", " ", s).strip(" ,:")
    if s and s[-1] not in ".!?":
        s += "."
    return s


def cach_doc(duong: Path = FILE_CACH_DOC) -> dict[str, str]:
    """Các chữ đã có cách đọc ghi tay: chữ hiện trong app → chữ để đọc."""
    return json.loads(duong.read_text(encoding="utf-8"))["chu"] if duong.is_file() else {}


def doc_chu(chu: str, ghi_tay: dict[str, str] | None = None) -> str:
    """Chữ để giọng máy đọc. Rỗng là không có gì để đọc."""
    goc = re.sub(r"\s+", " ", unicodedata.normalize("NFC", chu)).strip()
    tay = (cach_doc() if ghi_tay is None else ghi_tay).get(goc)
    s = tay if tay is not None else _doc(goc)
    return s if re.search(r"[^\W\d_]", s) else ""


if __name__ == "__main__":
    for x in sys.argv[1:]:
        print(f"{x}\n  → {doc_chu(x)}")
