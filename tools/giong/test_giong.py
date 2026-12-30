"""Test bộ tạo file giọng Lernbuch: cách đọc số, chữ viết tắt, ký hiệu; so lời máy nghe; chia phần, gộp báo cáo.

  python3 -m unittest tools/giong/test_giong.py
"""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from unittest import mock
from pathlib import Path

GOC = Path(__file__).resolve().parent
sys.path[:0] = [str(GOC), str(GOC.parent / "audio")]

import tao  # noqa: E402
from da_co import con_dung  # noqa: E402
from doc_chu import cach_doc, doc_chu, so_dem, so_nam, so_thu_tu  # noqa: E402
from giong import hash_audio  # noqa: E402
from kiem import DAT, gon, lech, ma_am, muc_dat, nghe_khac  # noqa: E402
from tong_ket import tong_ket  # noqa: E402
from tu_ghep import KhoTu, kho_tu  # noqa: E402

try:
    import numpy as np
    import scipy  # noqa: F401
except ImportError:
    np = None


class CachDoc(unittest.TestCase):
    def cap(self, cap: dict[str, str]):
        for chu, doc in cap.items():
            with self.subTest(chu):
                self.assertEqual(doc_chu(chu, {}), doc)

    def test_so_dem(self):
        self.assertEqual([so_dem(n) for n in (0, 1, 21, 31, 100, 101, 212, 1000, 1100, 1040, 21000, 100000, 1_000_000, 46_000_000)],
                         ["null", "eins", "einundzwanzig", "einunddreißig", "hundert", "hunderteins", "zweihundertzwölf", "tausend", "tausendeinhundert", "tausendvierzig",
                          "einundzwanzigtausend", "hunderttausend", "eine Million", "sechsundvierzig Millionen"])
        self.assertEqual([so_nam(n) for n in (1989, 1900, 2024, 1066)], ["neunzehnhundertneunundachtzig", "neunzehnhundert", "zweitausendvierundzwanzig", "tausendsechsundsechzig"])
        self.assertEqual([so_thu_tu(n) for n in (1, 3, 7, 8, 19, 20, 31, 101)], ["erst", "dritt", "siebt", "acht", "neunzehnt", "zwanzigst", "einunddreißigst", "hunderterst"])

    def test_so_trong_cau(self):
        self.cap({
            "Meine Großmutter ist mit 85 noch rüstig.": "Meine Großmutter ist mit fünfundachtzig noch rüstig.",
            "Leipzig hat über 600.000 Einwohner.": "Leipzig hat über sechshunderttausend Einwohner.",
            "Sie erwartet 12 000 Arbeitsplätze.": "Sie erwartet zwölftausend Arbeitsplätze.",
            "Ich verdiene 2 000 € netto.": "Ich verdiene zweitausend Euro netto.",
            "Das macht 14,50 Euro.": "Das macht vierzehn Euro fünfzig.",
            "Die Quote liegt bei 2,2 Prozent.": "Die Quote liegt bei zwei Komma zwei Prozent.",
            "Der Zug fährt um 9.12 Uhr ab.": "Der Zug fährt um neun Uhr zwölf ab.",
            "Um 8:00 Uhr.": "Um acht Uhr.",
            "Wir haben 3:1 gewonnen.": "Wir haben drei zu eins gewonnen.",
            "Moment. 45 12 36.": "Moment. fünfundvierzig, zwölf, sechsunddreißig.",
            "Sie ist 0171 23 45 67.": "Sie ist null eins sieben eins, dreiundzwanzig, fünfundvierzig, siebenundsechzig.",
            "Rufen Sie die 112 an.": "Rufen Sie die eins eins zwei an.",
            "Teil 2, 3 und 4": "Teil zwei, drei und vier.",
        })

    def test_ngay_gio_tien_viet_bang_so(self):
        self.cap({
            "Geburtsdatum: 04.06.1998": "Geburtsdatum: vierter sechster neunzehnhundertachtundneunzig.",
            "die Rechnung vom 12.05.2026": "die Rechnung vom zwölften fünften zweitausendsechsundzwanzig.",
            "frei ab 01.03.": "frei ab ersten dritten.",
            "Version 45.13.": "Version fünfundvierzig.dreizehn.",
            "von 18.30 bis 20 Uhr": "von achtzehn Uhr dreißig bis zwanzig Uhr.",
            "von 8.00 bis 12.30 Uhr": "von acht Uhr bis zwölf Uhr dreißig.",
            "Das macht 1.234,50 €.": "Das macht tausendzweihundertvierunddreißig Euro fünfzig.",
            "1 × Kabel, 2 x Tee": "einmal Kabel, zweimal Tee.",
            "Postleitzahl: 50667": "Postleitzahl: fünf null sechs sechs sieben.",
            "12000 Euro": "zwölftausend Euro.",
        })

    def test_bieu_tuong_va_loi_chu_khong_doc(self):
        self.cap({
            "Liebe Jana, [Anrede]": "Liebe Jana.",
            "Suppe ↗ und Salat ↘": "Suppe und Salat.",
            "🌬 Es ist windig.": "Es ist windig.",
            "(Die Bayern sind katholisch.": "Die Bayern sind katholisch.",
            "yuki@beispiel.de": "yuki ät beispiel Punkt De-E.",
            "Nach § 5 verboten": "Nach Paragraf fünf verboten.",
            "Baujahr ’35!": "Baujahr fünfunddreißig!",
            "Passwort123": "Passwort hundertdreiundzwanzig.",
        })

    def test_so_thu_tu_theo_cho_dung(self):
        self.cap({
            "Der 27. Januar ist ein Gedenktag.": "Der siebenundzwanzigste Januar ist ein Gedenktag.",
            "Am 3. Oktober 1990.": "Am dritten Oktober neunzehnhundertneunzig.",
            "Sie reist am 30. wieder ab.": "Sie reist am dreißigsten wieder ab.",
            "das Gedenken des 9. November": "das Gedenken des neunten November.",
            "im 19. Jahrhundert": "im neunzehnten Jahrhundert.",
            # Số đếm rồi hết câu: không phải số thứ tự
            "Nummer 3. Wir warten auf Gleis 5. Der Zug kommt.": "Nummer drei. Wir warten auf Gleis fünf. Der Zug kommt.",
        })

    def test_tu_ghep_voi_so(self):
        self.cap({
            "die B1-Prüfung": "die Be-eins-Prüfung.", "Niveau C1.": "Niveau Ce eins.", "der MP3-Player": "der Emm-Peh-drei-Player.", "viel CO2": "viel Ce-O zwei.",
            "ihr 50-jähriges Jubiläum": "ihr fünfzigjähriges Jubiläum.", "in den 1950er Jahren": "in den neunzehnhundertfünfziger Jahren.",
            "Ende der 1950er-Jahre": "Ende der neunzehnhundertfünfziger Jahre.", "eine 3-Zimmer-Wohnung": "eine Drei-Zimmer-Wohnung.", "die 10b": "die zehn Be.",
        })

    def test_chu_viet_tat(self):
        self.cap({
            "die EU": "die E-U.", "der ÖPNV": "der Ö-Peh-Enn-Vau.", "die PIN": "die Pin.", "das WLAN": "das We-Lan.", "der DVD-Player": "der De-Vau-De-Player.",
            "jdm. danken für + Akk.": "jemandem danken für.", "sich über jdn./etw. lustig machen": "sich über jemanden, etwas lustig machen.",
            "Ich mag Obst, z. B. Äpfel.": "Ich mag Obst, zum Beispiel Äpfel.", "Frau Prof. Dr. Köhler": "Frau Professor Doktor Köhler.",
            "Konjunktiv II": "Konjunktiv zwei.", "Das ist der Konjunktiv I.": "Das ist der Konjunktiv eins.", "Größe M": "Größe Emm.", "S-I-L-V-A.": "Ess, I, Ell, Vau, A.",
            "Er muss zum ARZT.": "Er muss zum Arzt.",
        })

    def test_ky_hieu_ngu_phap_va_ngoac(self):
        self.cap({
            "abhängen von + Dat.": "abhängen von.", "aufpassen (auf + Akk.)": "aufpassen auf.", "fern (+ Dat. / Gen.)": "fern.", "ausruhen (sich)": "sich ausruhen.",
            "erste(r, s)": "erste, erster, erstes.", "der (tropische) Wirbelsturm": "der tropische Wirbelsturm.", "das Gros (größter Teil)": "das Gros.",
            "die Dielen (Plural)": "die Dielen.", "(Fahr-)Rad fahren": "Fahrrad fahren.", "Ich bin 24 (Jahre alt).": "Ich bin vierundzwanzig Jahre alt.",
            "der Anwalt, ¨-e / die Anwältin": "der Anwalt, die Anwältin.", "der Dozent, -en · f.: die Dozentin": "der Dozent, die Dozentin.",
            "der/die Angestellte": "der, die Angestellte.", "groß ↔ klein": "groß, klein.", "das Babyfon®": "das Babyfon.", "Vor- und Nachteile": "Vor- und Nachteile.", "Milch-": "Milch.",
        })

    def test_dau_cau(self):
        self.cap({
            "von ... bis": "von, bis.", "Gibt es hier …?": "Gibt es hier?", "... in einer Viertelstunde.": "in einer Viertelstunde.",
            "Kommst du mit? – Ja, gern!": "Kommst du mit? Ja, gern!", "„Wie geht’s?“, fragt sie.": "Wie geht's? fragt sie.", "Kein Punkt": "Kein Punkt.",
        })
        self.assertEqual(doc_chu(" … – ", {}), "")

    def test_ten_rieng_goc_nuoc_ngoai_thay_o_moi_cau(self):
        self.cap({"Phở ist eine Spezialität.": "Fö ist eine Spezialität.", "Herr Nguyen, bitte!": "Herr Nujen, bitte!", "Côte d’Ivoire": "Kot Diwoar.", "Ayşe Aydın": "Ayşe Aydin."})
        self.assertEqual(doc_chu("Nguyens Haus", {}), "Nguyens Haus.")  # khoá không có gạch: chỉ thay cả từ

    def test_khoa_co_gach_thay_dau_tu_hay_cuoi_tu(self):
        self.cap({
            "Der Toaster und das Toastbrot": "Der Tohster und das Tohstbrot.", "die Modalverben und die Verben": "die Modalwerben und die Werben.",
            "das Verb": "das Verb.", "Der Raum muss gereinigt werden.": "Der Raum muss ge-reinigt werden.", "die Regierungschefin": "die Regierungsscheffin.",
            "Das Stadttheater hat eine Theaterkasse, das Theater nicht.": "Das Stadt-Te-ater hat eine Te-ater-Kasse, das Te-ater nicht.",  # khoá dài thắng khoá ngắn
        })

    def test_ghi_tay_thang_luat_chung(self):
        self.assertEqual(doc_chu("bzw.  (beziehungsweise)"), "beziehungsweise.")
        for chu, doc in cach_doc().items():
            self.assertEqual(chu, " ".join(chu.split()), "khoá phải gộp khoảng trắng")
            self.assertRegex(doc, r"[.!?]$")


class MayNghe(unittest.TestCase):
    def test_nghe_dung(self):
        for dinh, nghe in [("der Teig.", "Der Teich."), ("Das kostet fünfundachtzig Euro.", "Das kostet 85 Euro."), ("die E-U.", "Die EU."), ("das Rad.", "Das Rat."), ("die Größe.", "Die Grösse.")]:
            self.assertLessEqual(lech(dinh, nghe), DAT, dinh)

    def test_nghe_lech(self):
        for dinh, nghe in [("der Hahn.", "The Han."), ("Ich gehe nach Hause.", "Ich gehe."), ("die Woche.", "die Wolle."), ("Guten Morgen.", ""), ("Er kommt morgen.", "Er kommt kommt morgen.")]:
            self.assertGreater(lech(dinh, nghe), DAT, dinh)

    def test_tim_tu_nghe_thanh_tu_khac(self):
        self.assertEqual(nghe_khac("Lerne die Werben mit Dativ.", "lerne die Färben mit Dativ ."), [("Werben", "Färben")])
        self.assertEqual(nghe_khac("Der Hund schläft heute.", "Der Hund heute."), [("schläft", "(không nghe thấy)")])
        # Viết khác mà đọc như nhau, từ ghép viết rời, số viết bằng chữ số: không phải đọc sai
        for dinh, nghe in [("Tohst-Brot mit Käse.", "Toastbrot mit Käse."), ("Das macht achtzehn Euro.", "das macht 18 Euro"), ("Herr Maier kommt.", "Herr Meyer kommt.")]:
            self.assertEqual(nghe_khac(dinh, nghe), [], dinh)

    def test_ma_am(self):
        self.assertEqual(ma_am(gon("Müller-Lüdenscheidt")), "65752682")
        self.assertEqual(ma_am(gon("Wikipedia")), "3412")


    def test_khuc_dai_thi_chat_hon(self):
        dai = "Das Problem war klar und die Stadt hatte lange keinen Plan, eine alte Idee kam dann aus dem Rathaus zu uns zurück nach vorn."
        self.assertEqual(muc_dat("das Haus."), DAT)
        self.assertLess(muc_dat(dai), DAT)
        # Một từ ngắn bị lặp trong câu dài vẫn là lệch
        self.assertGreater(lech(dai, dai.replace("eine alte", "eine eine alte")), muc_dat(dai))
        self.assertLessEqual(lech(dai, dai.lower()), muc_dat(dai))


class TuGhep(unittest.TestCase):
    KHO = KhoTu(["Abfall", "Eimer", "Geburt", "Urkunde", "Eis", "schnell", "Lauf", "auf", "führen", "Schule", "Fest", "ein", "Hund"])

    def test_gach_noi(self):
        for tu, mong in {"Abfalleimer": ["Abfall-Eimer"], "Geburtsurkunde": ["Geburts-Urkunde"], "Eisschnelllauf": ["Eis-Schnell-Lauf"], "aufführen": ["auf-führen"],
                         "Schulfest": ["Schul-Fest"], "Eimer": [], "Theater": [], "Hundeschnell": [], "Hut-Eimer": []}.items():
            self.assertEqual(self.KHO.gach_noi(tu), mong, tu)

    def test_kho_tu_biet_danh_tu(self):
        kho = kho_tu(["Der Eimer ist voll.", "Laufen macht Spaß.", "laufen", "Guten Tag! Komm rein.", "USA"])
        self.assertIn("Eimer", kho)
        self.assertIn("Spaß", kho)
        self.assertIn("laufen", kho)  # viết hoa chỉ vì đứng đầu câu
        self.assertIn("komm", kho)
        self.assertIn("usa", kho)


class Chay(unittest.TestCase):
    def test_tach_khuc(self):
        self.assertEqual(tao.tach_khuc("Guten Tag! Was darf es sein?"), ["Guten Tag! Was darf es sein?"])
        a, b, c = "Ja, gern.", "Der erste Satz ist schon recht lang, aber er passt noch gut hinein.", "Dann kommt noch ein zweiter Satz, der auch nicht kurz ist, und endet hier."
        self.assertEqual(tao.tach_khuc(f"{a} {b} {c}"), [f"{a} {b}", c])
        cau = "Ein Satz " + "mit sehr vielen Wörtern " * 6 + "endet hier."
        self.assertEqual(tao.tach_khuc(f"{cau} Ende."), [cau, "Ende."])  # câu dài hơn một khúc thì đứng một mình, không cắt giữa câu

    def test_bo_cau_nen(self):
        for nghe in ("Das deutsche Wort heißt der Zorn.", "das deutsche Wort heisst: der Zorn.", " Das deutsche Wort heißt, der Zorn."):
            self.assertEqual(tao.bo_nen(nghe), "der Zorn.")
        self.assertEqual(tao.bo_nen("Der Zorn."), "Der Zorn.")

    def test_chia_phan_du_va_khong_trung(self):
        ds = [{"giong": "st3-f4", "chu": "x" * (i % 17 + 1), "ma": f"{i:040x}"} for i in range(103)]
        phan = [tao.chia_phan(ds, f"{i}/5") for i in range(1, 6)]
        self.assertEqual(sorted(x["ma"] for p in phan for x in p), sorted(x["ma"] for x in ds))
        dai = [sum(len(x["chu"]) for x in p) for p in phan]
        self.assertLess(max(dai) - min(dai), 25)
        with self.assertRaises(SystemExit):
            tao.chia_phan(ds, "6/5")

    def test_ma_sai_va_chu_trong_thi_bao_loi(self):
        tao._may["tay"] = {}
        self.assertIn("không khớp", tao.mot({"giong": "st3-f4", "chu": "Hallo", "ma": "0" * 40}, "/tmp", 1)["loi"])
        self.assertIn("không có gì", tao.mot({"giong": "st3-f4", "chu": "…", "ma": hash_audio("st3-f4", "…")}, "/tmp", 1)["loi"])

    def test_doi_cach_doc_thi_tao_lai(self):
        cu = {"text": "die EU", "doc": "die E-U.", "hash": "a"}
        self.assertTrue(con_dung(cu, {}))
        self.assertFalse(con_dung(cu, {"die EU": "die Europäische Union."}))
        self.assertTrue(con_dung({"text": "das Haus", "hash": "b"}, {}))
        # --bo-sai: file còn từ nghe thành từ khác cũng tạo lại
        sai = {"text": "der Abfalleimer", "hash": "c", "chep": "der Apfelleimer."}
        self.assertTrue(con_dung(sai, {}))
        self.assertFalse(con_dung(sai, {}, bo_sai=True))
        self.assertTrue(con_dung({**sai, "chep": "Der Abfalleimer"}, {}, bo_sai=True))

    def test_hai_luot_thi_luot_sau_de(self):
        with tempfile.TemporaryDirectory() as d:
            goc = Path(d)
            for luot, byte in (("101", 700), ("102", 900)):
                (goc / "so" / luot).mkdir(parents=True)
                (goc / "so" / luot / "manifest-1.jsonl").write_text(json.dumps({"hash": "a" * 40, "text": "eins", "voice": "st3-f4", "bytes": byte, "duration_ms": 1000, "lech": 0}) + "\n", encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(tong_ket(goc / "so", goc / "bc"), 0)
            self.assertEqual([json.loads(x)["bytes"] for x in (goc / "bc" / "manifest.jsonl").read_text(encoding="utf-8").splitlines()], [900])

    def test_tong_ket(self):
        with tempfile.TemporaryDirectory() as d:
            goc = Path(d)
            dong = [{"hash": c * 40, "path": f"st3-f4/{c * 2}/{c * 40}.mp3", "text": t, "voice": "st3-f4", "speed": "normal", "bytes": 1000, "duration_ms": 1000, "lech": le, "lan": 1} for c, t, le in [("a", "eins", 0), ("b", "zwei", 0.3)]]
            (goc / "so").mkdir()
            (goc / "so" / "manifest-1.jsonl").write_text("".join(json.dumps(x) + "\n" for x in dong), encoding="utf-8")
            (goc / "can.jsonl").write_text("".join(json.dumps({"ma": c * 40}) + "\n" for c in "ab"), encoding="utf-8")
            ra = io.StringIO()
            with contextlib.redirect_stdout(ra):
                self.assertEqual(tong_ket(goc / "so", goc / "bc", goc / "can.jsonl"), 0)
                (goc / "can.jsonl").write_text(json.dumps({"ma": "c" * 40}) + "\n", encoding="utf-8")
                self.assertEqual(tong_ket(goc / "so", goc / "bc", goc / "can.jsonl"), 1)
                # Chữ lỗi mà đã có file (lượt sau tạo được) thì không tính; chữ lỗi chưa có file thì báo
                (goc / "so" / "loi-1.jsonl").write_text(json.dumps({"ma": "b" * 40, "giong": "st3-f4", "chu": "zwei", "loi": "x"}) + "\n", encoding="utf-8")
                self.assertEqual(tong_ket(goc / "so", goc / "bc"), 0)
                (goc / "so" / "loi-1.jsonl").write_text(json.dumps({"ma": "d" * 40, "giong": "st3-f4", "chu": "drei", "loi": "x"}) + "\n", encoding="utf-8")
                self.assertEqual(tong_ket(goc / "so", goc / "bc"), 1)
            self.assertIn("2 file", ra.getvalue())
            self.assertIn("thiếu 1 file", ra.getvalue())
            self.assertEqual([json.loads(x)["text"] for x in (goc / "bc" / "nghi.jsonl").read_text(encoding="utf-8").splitlines()], ["zwei"])


@unittest.skipIf(np is None, "không có numpy, scipy")
class DocLai(unittest.TestCase):
    """Giọng máy và máy nghe giả: xem khi nào đọc lại, giữ lần nào, file nhiều khúc nối thế nào."""

    def chay(self, chep, chu="Guten Morgen.", lan=4):
        tieng = 0.1 * np.sin(2 * np.pi * 220 * np.arange(tao.TAN_SO) / tao.TAN_SO).astype(np.float32)
        da_doc = []

        def doc(c, giong):
            da_doc.append(c)
            return tieng, tao.TAN_SO

        with mock.patch.object(tao, "doc", doc), mock.patch.object(tao, "chep", chep), mock.patch.dict(tao._may, {"tay": {}, "kho_tu": KhoTu(["Abfall", "Eimer"])}, clear=True):
            return tao.doc_khuc(chu, "st3-f4", lan), [c for c in da_doc if c != tao.NEN]

    def test_nghe_dung_ngay_thi_doc_mot_lan(self):
        (d, _, loi, lan, _, _), da_doc = self.chay(lambda may, y: "Das deutsche Wort heißt, guten Morgen.")
        self.assertEqual((d, loi, lan, da_doc), (0.0, "guten Morgen.", 1, ["Guten Morgen."]))

    def test_nghe_lech_thi_doc_lai_roi_giu_lan_tot_nhat(self):
        loi = iter(["Guten Tag."] * 4 + ["Guten Morgen."])
        (d, _, nghe, lan, sai, _), da_doc = self.chay(lambda may, y: next(loi))
        self.assertEqual((d, nghe, lan, sai, len(da_doc)), (0.0, "Guten Morgen.", 2, [], 2))
        (d, _, _, lan, sai, _), da_doc = self.chay(lambda may, y: "Hallo.", lan=3)
        self.assertGreater(d, tao.DAT)
        self.assertEqual((lan, sai, len(da_doc)), (3, ["Guten", "Morgen"], 3))

    def test_cung_ma_am_ma_nghe_thanh_tu_khac_thi_doc_them_mot_lan(self):
        # "Färben" cùng mã âm với "Werben" nên cả khúc coi là đúng, nhưng từng từ thì khác: đọc lại một lần rồi thôi, ghi từ đó vào báo cáo
        (d, _, _, lan, sai, _), da_doc = self.chay(lambda may, y: "die Färben", chu="die Werben.", lan=5)
        self.assertEqual((d, lan, sai, len(da_doc)), (0.0, 2, ["Werben"], 2))

    def test_tu_ghep_ngat_sai_cho_thi_viet_co_gach_noi(self):
        dang = []
        nghe = {"der Abfalleimer.": "der Apfelleimer", "der Abfall-Eimer.": "der Abfalleimer"}
        tieng = 0.1 * np.sin(2 * np.pi * 220 * np.arange(tao.TAN_SO) / tao.TAN_SO).astype(np.float32)
        with mock.patch.object(tao, "doc", lambda c, g: (dang.append(c) if c != tao.NEN else None, (tieng, tao.TAN_SO))[1]), \
                mock.patch.object(tao, "chep", lambda may, y: nghe[dang[-1]]), mock.patch.dict(tao._may, {"tay": {}, "kho_tu": KhoTu(["Abfall", "Eimer"])}, clear=True):
            d, _, loi, lan, sai, viet = tao.doc_khuc("der Abfalleimer.", "st3-f4", 5)
        self.assertEqual((d, loi, lan, sai, viet), (0.0, "der Abfalleimer", 2, [], "der Abfall-Eimer."))

    def test_chu_dai_noi_nhieu_khuc_va_bao_khuc_lech(self):
        cau = ["Der erste Satz ist schon recht lang und er steht hier ganz allein am Anfang vom Text.", "Der zweite Satz ist auch nicht kurz und er kommt gleich nach dem ersten Satz im Text."]
        tieng = 0.1 * np.sin(2 * np.pi * 220 * np.arange(tao.TAN_SO * 4) / tao.TAN_SO).astype(np.float32)
        dang = []
        chu = " ".join(cau)
        with tempfile.TemporaryDirectory() as d, mock.patch.object(tao, "ghi_mp3", lambda y, duong: 1234), mock.patch.dict(tao._may, {"tay": {}, "kho_tu": KhoTu([])}, clear=True), \
                mock.patch.object(tao, "doc", lambda c, g: (dang.append(c), (tieng, tao.TAN_SO))[1]):
            muc = {"giong": "st3-f4", "chu": chu, "ma": hash_audio("st3-f4", chu)}
            with mock.patch.object(tao, "chep", lambda may, y: dang[-1]):
                r = tao.mot(muc, d, 3)
            self.assertEqual((dang, r["lech"], r["chep"]), (cau, 0.0, chu))
            self.assertAlmostEqual(r["duration_ms"], 8000 + tao.NGHI * 1000, delta=60)
            # Khúc thứ hai lặp một từ: cả file là còn lệch, và chỉ khúc đó đọc lại
            dang.clear()
            with mock.patch.object(tao, "chep", lambda may, y: dang[-1].replace("nicht kurz", "nicht nicht kurz")):
                r = tao.mot(muc, d, 3)
            self.assertGreater(r["lech"], tao.DAT)
            self.assertEqual(dang, [cau[0], *[cau[1]] * 3])


@unittest.skipIf(np is None, "không có numpy, scipy")
class AmThanh(unittest.TestCase):
    def test_nhip_la(self):
        giay = lambda s: [0] * int(s * tao.TAN_SO)  # noqa: E731
        self.assertFalse(tao.nhip_la(giay(1.0), "das Haus."))
        self.assertTrue(tao.nhip_la(giay(6.0), "das Haus."))
        self.assertTrue(tao.nhip_la(giay(0.6), "Das ist ein ganz langer Satz mit vielen Wörtern."))

    def test_lang_lau_giua_cau_la_la(self):
        t = 0.1 * np.sin(2 * np.pi * 220 * np.arange(tao.TAN_SO) / tao.TAN_SO)
        lang = lambda s: np.zeros(int(tao.TAN_SO * s))  # noqa: E731
        self.assertAlmostEqual(tao.lang_dai_nhat(np.concatenate([t, lang(0.5), t])), 0.5, delta=0.03)
        chu = "Das ist ein Satz mit einer Pause darin."
        self.assertFalse(tao.nhip_la(np.concatenate([t, lang(0.5), t]), chu))
        self.assertTrue(tao.nhip_la(np.concatenate([t, lang(1.4), t]), chu))

    def test_cat_lang_va_do_to(self):
        sr = 44100
        t = np.arange(sr) / sr
        x = np.concatenate([np.zeros(sr), 0.05 * np.sin(2 * np.pi * 440 * t), np.zeros(sr)]).astype(np.float32)
        y = tao.xu_ly(x, sr)
        self.assertAlmostEqual(len(y) / tao.TAN_SO, 1.16, delta=0.03)
        self.assertAlmostEqual(tao.do_to(y, tao.TAN_SO), tao.DO_TO, delta=0.6)
        self.assertLessEqual(float(np.abs(y).max()), tao.DINH + 1e-3)


if __name__ == "__main__":
    unittest.main()
