#!/usr/bin/env python3
"""Tạo file đọc tiếng Đức bằng giọng Lernbuch (Supertonic 3 qua sherpa-onnx), soát từng file bằng máy nghe (docs/viec-giong-lernbuch.md).

  python3 tools/giong/tao.py --vao can.jsonl --ra ra --mo-hinh ~/mo-hinh [--phan 3/20] [--tien-trinh 4] [--gioi-han 100]

Vào: danh sách của gom.mjs, mỗi dòng {"giong", "chu", "ma"}. Mỗi chữ: đổi thành chữ để đọc (doc_chu.py); chữ dài chia khúc theo câu (đọc cả
đoạn một lần thì giọng máy hay lặp từ, chèn từ); đọc từng khúc, cho máy nghe chép lại rồi so (kiem.py). Khúc ngắn thì nghe kèm một câu nền
tiếng Đức, vì từ đứng lẻ hay bị máy nghe đoán thành tiếng Anh. Lệch, hay có từ nghe thành từ khác, thì hỏi máy nghe thứ hai; vẫn vậy thì
đọc lại (mỗi lần đọc một khác; từ ghép bị ngắt sai chỗ thì viết có gạch nối, tu_ghep.py), tối đa --lan lần, giữ lần tốt nhất.
Ra: <ra>/<giọng>/<2 ký tự>/<mã>.mp3 (24 kHz, một kênh, 48 kbps) và <ra>/manifest-<phần>.jsonl để máy chủ ghi vào media_assets, mỗi dòng có thêm
"lech" (của khúc lệch nhất, 0 là nghe đúng), "chep" (lời máy nghe chép được), "sai" (từ vẫn nghe thành từ khác), "viet" (cách viết đã dùng nếu có
thêm gạch nối) để soát lại.
Cần: sherpa-onnx, numpy, scipy, ffmpeg; mô hình tải bằng tai_mo_hinh.py.
"""
from __future__ import annotations

import argparse
import gzip
import json
import re
import subprocess
import sys
import time
from collections import Counter
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

GOC = Path(__file__).resolve().parent
sys.path[:0] = [str(GOC), str(GOC.parent / "audio")]
from doc_chu import cach_doc, doc_chu  # noqa: E402
from giong import duong_dan, hash_audio  # noqa: E402
from kiem import DAT, cac_tu, cho_khac, lech, muc_dat  # noqa: E402
from tu_ghep import KhoTu  # noqa: E402

TAN_SO = 24000
KBPS = 48
DO_TO = -19.0  # LUFS đo trên phần có tiếng
DINH = 0.89  # -1 dBFS
KHUC = 90  # số ký tự nhiều nhất của một khúc gồm nhiều câu; một câu dài hơn thì vẫn là một khúc
NGHI = 0.34  # giây lặng thêm giữa hai khúc; cộng phần chừa ở hai đầu khúc thành khoảng nửa giây
LANG_LA = 0.9  # trong một khúc mà lặng quá chừng này giây là lạ
NEN = "Das deutsche Wort heißt:"  # câu nền cho khúc ngắn
NGAN = 40  # khúc từ chừng này ký tự trở xuống thì nghe kèm câu nền
CHU_THICH = "KI-Stimme (Supertonic 3), lernbuch"

_may: dict = {}


# ---------------------------------------------------------------- âm thanh

def cat_lang(x, sr: int):
    """Bỏ khoảng lặng hai đầu: chừa 40 ms trước, 120 ms sau, vào ra êm."""
    import numpy as np

    n = sr // 100
    k = len(x) // n
    if k < 3:
        return x
    muc = np.sqrt((x[: k * n].reshape(k, n) ** 2).mean(axis=1) + 1e-12)
    nguong = max(muc.max() * 10 ** (-40 / 20), 10 ** (-56 / 20))
    co = np.flatnonzero(muc > nguong)
    if len(co) == 0:
        return x
    dau, cuoi = max(0, co[0] * n - sr * 4 // 100), min(len(x), (co[-1] + 1) * n + sr * 12 // 100)
    y = x[dau:cuoi].copy()
    a, b = min(len(y), sr // 125), min(len(y), sr // 25)
    y[:a] *= np.linspace(0, 1, a, dtype=y.dtype)
    y[-b:] *= np.linspace(1, 0, b, dtype=y.dtype)
    return y


def do_to(x, sr: int) -> float:
    """Độ to kiểu LUFS (lọc K của BS.1770) trên các khúc 100 ms có tiếng; từ ngắn cũng đo được."""
    import numpy as np
    from scipy.signal import bilinear, lfilter

    # Hai tầng lọc K, tính lại cho tần số lấy mẫu này từ mạch tương tự
    def cao(f0=1681.974450955533, g=3.999843853973347, q=0.7071752369554196):
        k = np.tan(np.pi * f0 / sr)
        vh, vb = 10 ** (g / 20), (10 ** (g / 20)) ** 0.4996667741545416
        a0 = 1 + k / q + k * k
        return np.array([vh + vb * k / q + k * k, 2 * (k * k - vh), vh - vb * k / q + k * k]) / a0, np.array([1, 2 * (k * k - 1) / a0, (1 - k / q + k * k) / a0])

    def thap(f0=38.13547087602444, q=0.5003270373238773):
        w = 2 * sr * np.tan(np.pi * f0 / sr)
        return bilinear([1, 0, 0], [1, w / q, w * w], sr)

    y = lfilter(*thap(), lfilter(*cao(), x.astype(np.float64)))
    n = sr // 10
    k = max(1, len(y) // n)
    nl = (y[: k * n].reshape(k, -1) ** 2).mean(axis=1) if len(y) >= n else np.array([(y**2).mean()])
    lufs = -0.691 + 10 * np.log10(nl + 1e-12)
    co = lufs > -70
    if not co.any():
        return -70.0
    tb = -0.691 + 10 * np.log10(nl[co].mean() + 1e-12)
    co &= lufs > tb - 10
    return float(-0.691 + 10 * np.log10(nl[co].mean() + 1e-12))


def xu_ly(x, sr: int):
    """Cắt lặng, về 24 kHz, đưa về cùng độ to."""
    import numpy as np
    from math import gcd
    from scipy.signal import resample_poly

    y = cat_lang(np.asarray(x, dtype=np.float32), sr)
    g = gcd(TAN_SO, sr)
    y = resample_poly(y, TAN_SO // g, sr // g).astype(np.float32)
    he = 10 ** ((DO_TO - do_to(y, TAN_SO)) / 20)
    dinh = float(np.abs(y).max()) or 1.0
    return y * min(he, DINH / dinh)


def ghi_mp3(y, duong: Path) -> int:
    duong.parent.mkdir(parents=True, exist_ok=True)
    tam = duong.with_suffix(".tam.mp3")
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "f32le", "-ar", str(TAN_SO), "-ac", "1", "-i", "pipe:0",
                    "-c:a", "libmp3lame", "-b:a", f"{KBPS}k", "-metadata", f"comment={CHU_THICH}", "-id3v2_version", "3", str(tam)], input=y.tobytes(), check=True)
    tam.replace(duong)
    return duong.stat().st_size


# ---------------------------------------------------------------- máy đọc, máy nghe

def nap(mo_hinh: str, luong: int, tu_vung: str = "") -> None:
    """Mỗi tiến trình một bộ máy."""
    import sherpa_onnx as so

    _may["kho_tu"] = KhoTu(Path(tu_vung).read_text(encoding="utf-8").split() if tu_vung else [])

    cd = json.loads((GOC / "mo-hinh.json").read_text(encoding="utf-8"))
    goc = Path(mo_hinh)
    s, n1, n2 = (str(goc / cd[k]["thu_muc"]) + "/" for k in ("giong", "nghe_1", "nghe_2"))
    cau_hinh = so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(
        supertonic=so.OfflineTtsSupertonicModelConfig(
            duration_predictor=s + "duration_predictor.int8.onnx", text_encoder=s + "text_encoder.int8.onnx", vector_estimator=s + "vector_estimator.int8.onnx",
            vocoder=s + "vocoder.int8.onnx", tts_json=s + "tts.json", unicode_indexer=s + "unicode_indexer.bin", voice_style=s + "voice.bin"),
        num_threads=luong, provider="cpu"))
    if not cau_hinh.validate():
        raise SystemExit(f"Mô hình giọng ở {s} không dùng được")
    _may.update(
        so=so, cd=cd, doc=so.OfflineTts(cau_hinh), tay=cach_doc(),
        nghe=[so.OfflineRecognizer.from_transducer(encoder=n1 + "encoder.int8.onnx", decoder=n1 + "decoder.int8.onnx", joiner=n1 + "joiner.int8.onnx",
                                                   tokens=n1 + "tokens.txt", num_threads=luong, model_type="nemo_transducer"),
              so.OfflineRecognizer.from_nemo_canary(encoder=n2 + "encoder.int8.onnx", decoder=n2 + "decoder.int8.onnx", tokens=n2 + "tokens.txt",
                                                    src_lang="de", tgt_lang="de", num_threads=luong)],
    )


def doc(chu: str, giong: str):
    import numpy as np

    c = _may["so"].GenerationConfig()
    c.sid, c.num_steps, c.speed, c.extra = _may["cd"]["so_giong"][giong], _may["cd"]["so_buoc"], _may["cd"]["toc_do"], {"lang": "de"}
    a = _may["doc"].generate(chu, c)
    return np.asarray(a.samples, dtype=np.float32), a.sample_rate


def chep(may: int, y) -> str:
    """Lời máy nghe chép được. Máy nghe chạy ở 16 kHz; đệm chút lặng vì từ quá ngắn hay bị bỏ qua."""
    import numpy as np
    from scipy.signal import resample_poly

    z = np.concatenate([np.zeros(4800, np.float32), resample_poly(y, 2, 3).astype(np.float32), np.zeros(6400, np.float32)])
    s = _may["nghe"][may].create_stream()
    s.accept_waveform(16000, z)
    _may["nghe"][may].decode_stream(s)
    return s.result.text.strip()


def bo_nen(s: str) -> str:
    """Bỏ câu nền khỏi lời chép; máy nghe chép câu nền không ra thì giữ nguyên (khi đó coi như lệch)."""
    return re.sub(r"^\W*(?:das |the )?\s*deutsche[ns]? wort hei(?:ß|ss)t\W*", "", s, flags=re.IGNORECASE)


def lang_dai_nhat(y) -> float:
    """Khoảng lặng dài nhất giữa khúc, tính bằng giây."""
    import numpy as np

    y = np.asarray(y, dtype=np.float32)
    n = TAN_SO // 100
    k = len(y) // n
    if k < 3:
        return 0.0
    muc = np.sqrt((y[: k * n].reshape(k, n) ** 2).mean(axis=1) + 1e-12)
    co = np.flatnonzero(muc > muc.max() * 10 ** (-40 / 20))
    return float(np.diff(co).max() - 1) / 100 if len(co) > 1 else 0.0


def nhip_la(y, chu: str) -> bool:
    """Dài ngắn bất thường so với số chữ cái, hay lặng lâu giữa chừng: giọng máy kéo dài, nuốt chữ, ngừng lạ."""
    n = sum(c.isalpha() for c in chu)
    giay = len(y) / TAN_SO
    return giay > 1.6 + n / 7 or giay < 0.12 + n / 30 or lang_dai_nhat(y) > LANG_LA


def tach_khuc(chu: str) -> list[str]:
    """Chia chữ để đọc thành các khúc: mỗi khúc một hay vài câu liền nhau, không quá KHUC ký tự (câu dài hơn thì đứng một mình)."""
    khuc: list[str] = []
    for cau in re.split(r"(?<=[.!?])\s+", chu.strip()):
        if khuc and len(khuc[-1]) + 1 + len(cau) <= KHUC:
            khuc[-1] += " " + cau
        else:
            khuc.append(cau)
    return khuc


def nghe_lai(y, chu: str, giong: str) -> tuple[float, str, set[int]]:
    """
    Cho máy nghe chép lại một khúc: (lệch, lời chép của lần nghe gần đúng nhất, vị trí các từ mà mọi lần nghe đều ra từ khác). Dừng ngay khi đã
    nghe đúng cả khúc và từng từ.
    """
    import numpy as np

    cach = [(may, y) for may in (0, 1)]
    if len(chu) <= NGAN:
        nen = _may.setdefault("nen", {})
        if giong not in nen:
            nen[giong] = np.concatenate([xu_ly(*doc(NEN, giong)), np.zeros(int(TAN_SO * 0.22), np.float32)])
        co_nen = np.concatenate([nen[giong], y])
        cach = [(0, co_nen), (1, co_nen), *cach]
    d, tot, sai = 9.0, "", None
    for may, z in cach:
        loi = chep(may, z)
        loi = bo_nen(loi) if z is not y else loi
        moi, khac = lech(chu, loi), set(cho_khac(chu, loi))
        sai = khac if sai is None else sai & khac
        if moi < d:
            d, tot = moi, loi
        if d <= muc_dat(chu) and not sai:
            break
    return d, tot, sai or set()


def gach_noi(chu: str, sai: set[int]) -> list[str]:
    """Các cách viết của khúc, trong đó từ ghép nghe thành từ khác có thêm gạch nối."""
    kho, tu = _may["kho_tu"], cac_tu(chu)
    cach = {tu[i]: kho.gach_noi(tu[i]) for i in sai}
    ra = []
    for k in range(max(map(len, cach.values()), default=0)):
        thay = {t: c[min(k, len(c) - 1)] for t, c in cach.items() if c}
        ra.append(re.sub(r"[^\W\d_]+(?:[-'][^\W\d_]+)*", lambda m: thay.get(m[0], m[0]), chu))
    return ra


def doc_khuc(chu: str, giong: str, so_lan: int):
    """
    Đọc một khúc tới khi máy nghe chép đúng, tối đa so_lan lần: (lệch, sóng âm, lời chép được, số lần đọc, các từ còn nghe thành từ khác, cách viết
    đã dùng). Từ nghe thành từ khác mà không còn cách viết nào để thử thì đọc hai lần là thôi: phần lớn là tên riêng máy nghe không quen.
    """
    tot, da_thu, cho = None, [chu], [chu]
    for lan in range(1, so_lan + 1):
        viet = cho.pop(0) if cho else tot[6]
        y = xu_ly(*doc(viet, giong))
        d, loi, sai = nghe_lai(y, chu, giong)
        if nhip_la(y, chu):
            d += 0.5
        con_lech = d > muc_dat(chu)
        hang = (con_lech, len(sai), d)
        if tot is None or hang < tot[0]:
            tot = (hang, d, y, loi, lan, sai, viet)
        if not con_lech and not sai:
            break
        moi = [c for c in gach_noi(chu, sai) if c not in da_thu]
        da_thu += moi
        cho += moi
        if lan >= 2 and not cho and not tot[0][0]:
            break
    _, d, y, loi, _, sai, viet = tot
    tu = cac_tu(chu)
    return d, y, loi, lan, [tu[i] for i in sorted(sai)], viet


def mot(muc: dict, ra: str, so_lan: int) -> dict:
    """Tạo một file. Trả dòng manifest; lỗi thì có khoá "loi"."""
    chu, giong, ma = muc["chu"], muc["giong"], muc["ma"]
    if ma != hash_audio(giong, chu):
        return {**muc, "loi": "mã không khớp với giọng và chữ"}
    dinh_doc = doc_chu(chu, _may["tay"])
    if dinh_doc == "":
        return {**muc, "loi": "không có gì để đọc"}
    import numpy as np

    khuc = [(k, *doc_khuc(k, giong, so_lan)) for k in tach_khuc(dinh_doc)]
    nghi = np.zeros(int(TAN_SO * NGHI), np.float32)
    song = [x for k in khuc for x in (nghi, k[2])][1:]
    y = np.concatenate(song)
    # Khúc nào lệch quá mức của khúc đó thì cả file là còn lệch
    con_lech = [k[1] for k in khuc if k[1] > muc_dat(k[0])]
    sai, viet = [t for k in khuc for t in k[5]], " ".join(k[6] for k in khuc)
    dd = duong_dan(giong, ma)
    byte = ghi_mp3(y, Path(ra) / dd)
    return {"hash": ma, "path": dd, "text": chu, "voice": giong, "speed": "normal", "bytes": byte, "duration_ms": round(len(y) / TAN_SO * 1000),
            "lech": round(max(max(con_lech), DAT * 1.01) if con_lech else 0.0, 4), "lan": max(k[4] for k in khuc),
            **({"doc": dinh_doc} if dinh_doc.rstrip(".") != chu.rstrip(".") else {}), "chep": " ".join(k[3] for k in khuc),
            **({"sai": sai} if sai else {}), **({"viet": viet} if viet != " ".join(k[0] for k in khuc) else {})}


# ---------------------------------------------------------------- chạy

def doc_danh_sach(duong: Path) -> list[dict]:
    mo = gzip.open if duong.suffix == ".gz" else open
    with mo(duong, "rt", encoding="utf-8") as f:
        return [json.loads(d) for d in f if d.strip()]


def chia_phan(ds: list[dict], phan: str) -> list[dict]:
    """Phần i/n: dài ngắn chia đều cho các phần, chạy lại vẫn ra đúng phần đó."""
    i, n = (int(x) for x in phan.split("/"))
    if not 1 <= i <= n:
        raise SystemExit(f"Phần {phan} không đúng")
    return sorted(ds, key=lambda x: (-len(x["chu"]), x["ma"]))[i - 1 :: n]


def main() -> int:
    p = argparse.ArgumentParser(description="Tạo file giọng Lernbuch")
    p.add_argument("--vao", required=True, type=Path)
    p.add_argument("--ra", required=True, type=Path)
    p.add_argument("--mo-hinh", required=True)
    p.add_argument("--tu-vung", default="", help="kho từ (tu_ghep.py) để thêm gạch nối cho từ ghép đọc sai; không có thì chỉ đọc lại")
    p.add_argument("--phan", default="1/1")
    p.add_argument("--tien-trinh", type=int, default=4)
    p.add_argument("--luong", type=int, default=1)
    p.add_argument("--lan", type=int, default=5, help="số lần đọc tối đa cho một chữ")
    p.add_argument("--gioi-han", type=int, default=0)
    p.add_argument("--het-phut", type=float, default=0, help="hết chừng này phút thì dừng, chữ còn lại để lần sau")
    p.add_argument("--lam-lai", action="store_true", help="tạo lại cả file đã có")
    a = p.parse_args()

    ds = chia_phan(doc_danh_sach(a.vao), a.phan)
    a.ra.mkdir(parents=True, exist_ok=True)
    ten = a.phan.split("/")[0]
    f_manifest = a.ra / f"manifest-{ten}.jsonl"
    if not a.lam_lai:
        ds = [x for x in ds if not (a.ra / duong_dan(x["giong"], x["ma"])).is_file()]
    if a.gioi_han:
        ds = ds[: a.gioi_han]
    print(f"Phần {a.phan}: {len(ds)} chữ, {a.tien_trinh} tiến trình", flush=True)
    bat = time.time()
    dem, loi, giay, byte = Counter(), [], 0.0, 0
    # Chữ dài trước cho đều tay; mỗi lúc chỉ đưa vào một đoạn để dừng được khi hết giờ
    with ProcessPoolExecutor(a.tien_trinh, initializer=nap, initargs=(a.mo_hinh, a.luong, a.tu_vung)) as pool, f_manifest.open("a", encoding="utf-8") as mf:
        cho = iter(ds)
        dang = {pool.submit(mot, x, str(a.ra), a.lan): x for _, x in zip(range(a.tien_trinh * 4), cho)}
        while dang:
            for xong in as_completed(list(dang)):
                x = dang.pop(xong)
                try:
                    r = xong.result()
                except Exception as e:  # noqa: BLE001 - một chữ hỏng không làm hỏng cả phần
                    r = {**x, "loi": f"{type(e).__name__}: {e}"[:300]}
                if "loi" in r:
                    dem["loi"] += 1
                    loi.append(r)
                else:
                    mf.write(json.dumps(r, ensure_ascii=False) + "\n")
                    mf.flush()
                    dem["xong"] += 1
                    dem["lech"] += r["lech"] > DAT
                    dem["doc_lai"] += r["lan"] > 1
                    giay += r["duration_ms"] / 1000
                    byte += r["bytes"]
                    if dem["xong"] % 200 == 0:
                        tg = time.time() - bat
                        print(f"  {dem['xong']}/{len(ds)} · {giay / 60:.0f} phút tiếng · {tg / 60:.1f} phút chạy · đọc lại {dem['doc_lai']} · còn lệch {dem['lech']}", flush=True)
                het = a.het_phut and time.time() - bat > a.het_phut * 60
                if not het and (moi := next(cho, None)) is not None:
                    dang[pool.submit(mot, moi, str(a.ra), a.lan)] = moi
                break
    con = sum(1 for _ in cho)
    tg = time.time() - bat
    if loi:
        (a.ra / f"loi-{ten}.jsonl").write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in loi), encoding="utf-8")
    print(f"{'✘' if dem['loi'] else '✔'} Phần {a.phan}: {dem['xong']} file, {giay / 3600:.2f} giờ tiếng, {byte / 1e6:.1f} MB, chạy {tg / 60:.1f} phút"
          f" (đọc lại {dem['doc_lai']}, còn lệch {dem['lech']}, lỗi {dem['loi']}, chưa kịp {con})")
    for x in loi[:10]:
        print("   lỗi:", x["giong"], x["chu"][:80], "|", x["loi"])
    return 1 if dem["loi"] else 0


if __name__ == "__main__":
    sys.exit(main())
