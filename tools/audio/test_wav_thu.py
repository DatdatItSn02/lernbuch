import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tao_wav_thu  # noqa: E402


class TaoWavThu(unittest.TestCase):
    def test_tao_du_8_file_va_danh_sach(self):
        doc, sinh = [], []
        with tempfile.TemporaryDirectory() as t:
            ds = tao_wav_thu.tao(Path(t), lambda chu: doc.append(chu) or b"W",
                                 luu=lambda b, d: d.write_bytes(b), sinh=lambda n, d: sinh.append(n) or d.write_bytes(b"N"))
            self.assertEqual([d["id"] for d in ds], ["dung-cau", "dung-tu", "sai-tu", "bo-tu", "im-lang", "on", "khong-mau", "dai"])
            self.assertEqual(len(list(Path(t).glob("*.wav"))), 8)
            self.assertEqual(json.loads((Path(t) / "danh-sach.json").read_text(encoding="utf-8")), ds)
        self.assertEqual(len(doc), 6)
        self.assertTrue(sinh[0].startswith("anullsrc") and sinh[1].startswith("anoisesrc"))
        self.assertEqual(ds[2]["cau_mau"], "Ich möchte zwei Brötchen, bitte.")
        self.assertEqual(ds[6]["cau_mau"], "")
        self.assertTrue(all(c in doc[-1] for c in tao_wav_thu.CAU_DAI))


if __name__ == "__main__":
    unittest.main()
