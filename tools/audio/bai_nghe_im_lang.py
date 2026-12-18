"""Bản tham chiếu của hợp đồng âm thanh bài nghe (Đức–Anh đợt 7a, docs/viec-de-en-dot-7a.md mục 5): tạo file WAV im lặng.

Đọc các dòng của `php artisan app:nghe-can-tao` từ stdin, mỗi bài ghi <thư mục>/lernweb/<code>.wav (8 kHz, 8 bit, một kênh),
mỗi câu 1,0 giây, nghỉ 0,6 giây giữa hai câu, và in một dòng manifest cho `app:nghe-dang-ky`. Dùng ở CI; đợt 7b thay phần im
lặng bằng giọng đã chọn, giữ nguyên hợp đồng.

Chạy: php artisan app:nghe-can-tao | python3 tools/audio/bai_nghe_im_lang.py public/audio/nghe /tmp/nghe-manifest.jsonl
"""
import json
import re
import sys
import wave
from pathlib import Path

TAN_SO = 8000
CAU_MS = 1000
NGHI_MS = 600
MA_HOP_LE = re.compile(r"^[A-Za-z0-9._-]+$")


class LoiDuLieu(ValueError):
    pass


def tao_bai(o: Path, bai: dict) -> dict:
    """Ghi file của một bài, trả dòng manifest."""
    ma = bai.get("code")
    if not isinstance(ma, str) or not MA_HOP_LE.match(ma) or ma in (".", ".."):
        raise LoiDuLieu(f"mã bài không hợp lệ: {ma!r}")
    cau = bai.get("segments")
    if not isinstance(cau, list) or not cau:
        raise LoiDuLieu(f"{ma}: không có câu")

    moc, t = [], 0
    for i, c in enumerate(cau):
        if i > 0:
            t += NGHI_MS
        moc.append({"sort": int(c["sort"]), "start_ms": t, "end_ms": t + CAU_MS})
        t += CAU_MS

    tuong_doi = f"lernweb/{ma}.wav"
    tep = o / tuong_doi
    tep.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(tep), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(1)
        w.setframerate(TAN_SO)
        w.writeframes(b"\x80" * (TAN_SO * t // 1000))
    return {"code": ma, "path": tuong_doi, "bytes": tep.stat().st_size, "duration_ms": t, "voice": "im-lang", "segments": moc}


def chay(dong_vao, o: Path, manifest: Path) -> int:
    ra = []
    for so, dong in enumerate(dong_vao, 1):
        dong = dong.strip()
        if not dong:
            continue
        try:
            bai = json.loads(dong)
        except json.JSONDecodeError as e:
            raise LoiDuLieu(f"dòng {so}: không phải JSON") from e
        ra.append(tao_bai(o, bai))
    manifest.write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in ra), encoding="utf-8")
    return len(ra)


def main(argv: list[str]) -> int:
    if len(argv) != 3:
        print(__doc__, file=sys.stderr)
        return 2
    try:
        n = chay(sys.stdin, Path(argv[1]), Path(argv[2]))
    except LoiDuLieu as e:
        print(f"Lỗi: {e}", file=sys.stderr)
        return 1
    print(f"Đã tạo {n} file im lặng.", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
