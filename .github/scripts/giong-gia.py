#!/usr/bin/env python3
"""Hai lượt tạo giọng giả cho workflow may-ao-thu: lượt 1 có hai chữ, lượt 2 tạo lại một chữ (file dài hơn) và thêm một chữ.

  python3 .github/scripts/giong-gia.py <thư mục>
Ghi <thư mục>/tar/<lượt>/giong-1/giong-1.tar và <thư mục>/so/<lượt>/manifest-1/manifest-1.jsonl như artifact của workflow giong-doc, rồi in ra
đường dẫn của một file có thật và một file không có.
"""
import io
import json
import sys
import tarfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "tools" / "audio"))
from giong import duong_dan, hash_audio  # noqa: E402

GIONG = "st3-f4"
ra = Path(sys.argv[1])
for luot, chu in (("1", {"das Brötchen": 800, "zählen": 700}), ("2", {"zählen": 900, "Guten Tag! „Wie geht’s?“": 1000})):
    tar_, so = ra / "tar" / luot / "giong-1", ra / "so" / luot / "manifest-1"
    tar_.mkdir(parents=True), so.mkdir(parents=True)
    dong = []
    with tarfile.open(tar_ / "giong-1.tar", "w") as t:
        for c, byte in chu.items():
            ma = hash_audio(GIONG, c)
            # Vài khung MPEG rỗng: đủ để Apache trả như file mp3
            noi_dung = (b"\xff\xfb\x90\x64" + bytes(413)) * 3
            noi_dung = noi_dung[:byte]
            i = tarfile.TarInfo(duong_dan(GIONG, ma))
            i.size, i.mode = len(noi_dung), 0o644
            t.addfile(i, io.BytesIO(noi_dung))
            dong.append({"hash": ma, "path": duong_dan(GIONG, ma), "text": c, "voice": GIONG, "speed": "normal", "bytes": len(noi_dung), "duration_ms": 900, "lech": 0.0, "lan": 1})
    (so / "manifest-1.jsonl").write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in dong), encoding="utf-8")
print(duong_dan(GIONG, hash_audio(GIONG, "das Brötchen")), duong_dan(GIONG, hash_audio(GIONG, "không có file")))
