"""Test bai_nghe_im_lang.py (Đức–Anh đợt 7a): file đúng độ dài, mốc, manifest; mã bài xấu; stdin rỗng.

Chạy: python3 -m unittest tools/audio/test_bai_nghe.py
"""
import io
import json
import sys
import tempfile
import unittest
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import bai_nghe_im_lang as b  # noqa: E402


def dong(ma, n):
    return json.dumps({"code": ma, "level": 1, "segments": [{"sort": i + 1, "speaker": "Ana", "text": "Hallo."} for i in range(n)]})


class TestBaiNghe(unittest.TestCase):
    def setUp(self):
        self.tam = tempfile.TemporaryDirectory()
        self.o = Path(self.tam.name) / "nghe"
        self.m = Path(self.tam.name) / "manifest.jsonl"

    def tearDown(self):
        self.tam.cleanup()

    def test_hai_bai(self):
        n = b.chay(io.StringIO(dong("K01.S01.B02", 3) + "\n\n" + dong("K01.S05.B02", 1) + "\n"), self.o, self.m)
        self.assertEqual(n, 2)
        ra = [json.loads(x) for x in self.m.read_text(encoding="utf-8").splitlines()]
        a = ra[0]
        self.assertEqual(a["path"], "lernweb/K01.S01.B02.wav")
        self.assertEqual(a["duration_ms"], 3 * 1000 + 2 * 600)
        self.assertEqual(a["voice"], "im-lang")
        self.assertEqual([(m["sort"], m["start_ms"], m["end_ms"]) for m in a["segments"]], [(1, 0, 1000), (2, 1600, 2600), (3, 3200, 4200)])
        tep = self.o / a["path"]
        self.assertEqual(a["bytes"], tep.stat().st_size)
        with wave.open(str(tep)) as w:
            self.assertEqual((w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()), (1, 1, 8000, 8000 * 4200 // 1000))
        self.assertEqual(ra[1]["duration_ms"], 1000)

    def test_ma_xau_khong_ghi_ra_ngoai(self):
        for ma in ("../x", "a/b", "", None, ".."):
            with self.subTest(ma=ma), self.assertRaises(b.LoiDuLieu):
                b.chay(io.StringIO(json.dumps({"code": ma, "segments": [{"sort": 1}]})), self.o, self.m)
        self.assertFalse((Path(self.tam.name) / "x.wav").exists())

    def test_loi_khac(self):
        with self.assertRaises(b.LoiDuLieu):
            b.chay(io.StringIO("{hỏng"), self.o, self.m)
        with self.assertRaises(b.LoiDuLieu):
            b.chay(io.StringIO(json.dumps({"code": "K01", "segments": []})), self.o, self.m)

    def test_stdin_rong(self):
        self.assertEqual(b.chay(io.StringIO(""), self.o, self.m), 0)
        self.assertEqual(self.m.read_text(encoding="utf-8"), "")
        self.assertEqual(b.main(["x"]), 2)


if __name__ == "__main__":
    unittest.main()
