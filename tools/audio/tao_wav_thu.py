"""Tạo 8 file WAV 16 kHz một kênh 16 bit và danh-sach.json cho lệnh app:phat-am-thu (workflow phat-am-thu).

Cần piper-tts và ffmpeg. Chạy: python3 tools/audio/tao_wav_thu.py --model /tmp/model/de_DE-thorsten-medium.onnx --ra /tmp/phat-am-vao
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Callable

sys.path.insert(0, str(Path(__file__).resolve().parent))

CAU_DUNG = "Ich möchte zwei Brötchen, bitte."
CAU_DAI = [
    CAU_DUNG,
    "Am Wochenende fahren wir mit der Straßenbahn in die Stadt.",
    "Meine Schwester arbeitet seit drei Jahren in einem kleinen Krankenhaus.",
    "Könnten Sie mir bitte sagen, wo der nächste Bahnhof ist?",
]

# id, chữ đọc (None: tạo bằng ffmpeg), nguồn ffmpeg, câu mẫu gửi kèm, mong đợi
MAU = [
    ("dung-cau", CAU_DUNG, None, CAU_DUNG, "điểm cao, không từ nào sai"),
    ("dung-tu", "das Brötchen", None, "das Brötchen", "điểm cao"),
    ("sai-tu", "Ich möchte drei Brötchen, bitte.", None, CAU_DUNG, "từ zwei bị đánh dấu đọc sai"),
    ("bo-tu", "Ich möchte Brötchen.", None, CAU_DUNG, "từ zwei và bitte bị đánh dấu bỏ sót"),
    ("im-lang", None, "anullsrc=r=16000:cl=mono", "Guten Morgen.", "NoMatch hoặc InitialSilenceTimeout"),
    ("on", None, "anoisesrc=r=16000:a=0.3:c=white", "Guten Morgen.", "không nhận ra chữ, hoặc điểm rất thấp"),
    ("khong-mau", CAU_DAI[1], None, "", "chấm được khi không có câu mẫu"),
    ("dai", " ".join(CAU_DAI), None, " ".join(CAU_DAI), "câu dài 20 đến 25 giây vẫn chấm được"),
]


def ve_16k(wav: bytes, dich: Path) -> None:
    """WAV bất kỳ → WAV PCM 16 kHz một kênh 16 bit."""
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "wav", "-i", "pipe:0",
                    "-ac", "1", "-ar", "16000", "-sample_fmt", "s16", str(dich)], input=wav, check=True)


def tu_nguon(nguon: str, dich: Path, giay: int = 3) -> None:
    subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "lavfi", "-i", nguon, "-t", str(giay),
                    "-ac", "1", "-ar", "16000", "-sample_fmt", "s16", str(dich)], check=True)


def tao(ra: Path, doc: Callable[[str], bytes], luu: Callable[[bytes, Path], None] = ve_16k,
        sinh: Callable[[str, Path], None] = tu_nguon) -> list[dict]:
    """Ghi 8 file và danh-sach.json vào ra; doc(chữ) trả WAV bytes. doc, luu, sinh thay được trong test."""
    ra.mkdir(parents=True, exist_ok=True)
    ds = []
    for id_, chu, nguon, cau_mau, mong_doi in MAU:
        dich = ra / f"{id_}.wav"
        if chu is None:
            sinh(str(nguon), dich)
        else:
            luu(doc(chu), dich)
        ds.append({"id": id_, "file": dich.name, "cau_mau": cau_mau, "mong_doi": mong_doi})
    (ra / "danh-sach.json").write_text(json.dumps(ds, ensure_ascii=False, indent=2), encoding="utf-8")
    return ds


def bo_doc(model: Path) -> Callable[[str], bytes]:
    from tao_audio import bo_doc_piper, wav_tu_am
    doc = bo_doc_piper(model)
    return lambda chu: wav_tu_am(doc(chu))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--model", type=Path, required=True)
    p.add_argument("--ra", type=Path, required=True)
    a = p.parse_args()
    for d in tao(a.ra, bo_doc(a.model)):
        print("·", d["id"], d["file"])
