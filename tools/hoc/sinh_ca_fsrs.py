"""Sinh tests/chung/fsrs.json: bảng ca thử chung của lịch ôn FSRS-6, Pest và Vitest cùng đọc (G3 tuần 4).

Đây là bản tham chiếu, độc lập với PHP và TypeScript. Công thức và 21 tham số mặc định chép từ py-fsrs
(https://open-spaced-repetition.github.io/py-fsrs/fsrs.html, đọc ngày 03/12/2026). Khác py-fsrs ở bốn chỗ, đều cố ý
(docs/viec-g3-tuan-4.md, mục 1.2): không có bước học phút, không xê dịch ngẫu nhiên, số ngày đã qua tính theo ngày lịch
của người học, S và D làm tròn 2 chữ số sau mỗi bước.

Chạy lại khi đổi luật:      python3 tools/hoc/sinh_ca_fsrs.py
Tính thử một lượt chấm:     python3 tools/hoc/sinh_ca_fsrs.py --thu <mức> <số lần quên> <S|-> <D|-> <số ngày đã qua> <chấm 0..3>
"""
import json
import math
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
     1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542]
S_MIN, S_MAX = 0.01, 9999.99
D_MIN, D_MAX = 1.0, 10.0
NGAY_TOI_DA = 365
HOC_LAI_GIAY = 600
NGAY_THEO_MUC = {1: 1, 2: 3, 3: 7, 4: 14, 5: 30}  # lịch 6 mức cũ: S của thẻ chuyển sang
QUEN_TOI_DA = 8  # chuyển từ mức: tính tối đa chừng này lần quên vào độ khó
DECAY = -W[20]
FACTOR = 0.9 ** (1 / DECAY) - 1
TEN_CHAM = ["Quên", "Khó", "Tốt", "Dễ"]

sat_nut = []  # giá trị sát điểm làm tròn .5: ba ngôn ngữ có thể lệch nhau ở chữ số cuối, không dùng làm ca thử


def tron(x: float) -> float:
    """Làm tròn 2 chữ số, .5 lên; cùng phép tính ở PHP (floor($x * 100 + 0.5) / 100) và TypeScript."""
    le = x * 100 + 0.5
    if abs(le - round(le)) < 1e-6:
        sat_nut.append(x)
    return math.floor(le) / 100


def kep_s(s: float) -> float:
    return min(S_MAX, max(S_MIN, tron(s)))


def kep_d(d: float) -> float:
    return min(D_MAX, max(D_MIN, tron(d)))


def s0(g: int) -> float:
    return kep_s(W[g - 1])


def d0_tho(g: int) -> float:
    return W[4] - math.exp(W[5] * (g - 1)) + 1


def d0(g: int) -> float:
    return kep_d(d0_tho(g))


def nho(t: int, s: float) -> float:
    """Xác suất còn nhớ sau t ngày; t = S thì đúng 0,9."""
    return (1 + FACTOR * t / s) ** DECAY


def d_sau(d: float, g: int) -> float:
    d2 = d + (10 - d) * (-W[6] * (g - 3)) / 9
    return kep_d(W[7] * d0_tho(4) + (1 - W[7]) * d2)


def s_trong_ngay(s: float, g: int) -> float:
    tang = math.exp(W[17] * (g - 3 + W[18])) * s ** -W[19]
    if g >= 2:
        tang = max(tang, 1.0)
    return kep_s(s * tang)


def s_nho(d: float, s: float, r: float, g: int) -> float:
    he_so = (W[15] if g == 2 else 1.0) * (W[16] if g == 4 else 1.0)
    return kep_s(s * (1 + math.exp(W[8]) * (11 - d) * s ** -W[9] * (math.exp((1 - r) * W[10]) - 1) * he_so))


def s_quen(d: float, s: float, r: float) -> float:
    dai = W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * math.exp((1 - r) * W[14])
    ngan = s / math.exp(W[17] * W[18])
    return kep_s(min(dai, ngan))


def khoang_ngay(s: float) -> int:
    """Giữ nhớ mong muốn cố định 0,9 nên khoảng ôn bằng đúng S, làm tròn, từ 1 tới NGAY_TOI_DA ngày."""
    return min(NGAY_TOI_DA, max(1, math.floor(s + 0.5)))


def muc(s: float) -> int:
    n = khoang_ngay(s)
    return 1 if n <= 1 else 2 if n < 7 else 3 if n < 14 else 4 if n < 30 else 5


def tu_muc(box: int, lapses: int) -> tuple[float, float]:
    """Thẻ đã học theo lịch 6 mức, chưa có S và D: S là khoảng ôn của mức, D là độ khó của thẻ chấm Tốt rồi quên `lapses` lần."""
    d = d0(3)
    for _ in range(min(lapses, QUEN_TOI_DA)):
        d = d_sau(d, 1)
    return float(NGAY_THEO_MUC[box]), d


def buoc(s: float | None, d: float | None, t: int, g: int) -> tuple[float, float]:
    """Một lượt chấm: S, D mới. s None là thẻ mới."""
    if s is None or d is None:
        return s0(g), d0(g)
    if t < 1:
        s2 = s_trong_ngay(s, g)
    elif g == 1:
        s2 = s_quen(d, s, nho(t, s))
    else:
        s2 = s_nho(d, s, nho(t, s), g)
    return s2, d_sau(d, g)


def dau_ngay(luc: int, mui_gio: str) -> int:
    d = datetime.fromtimestamp(luc, ZoneInfo(mui_gio))
    return int(d.replace(hour=0, minute=0, second=0).timestamp())


def ngay_da_qua(truoc: int | None, luc: int, mui_gio: str) -> int:
    if truoc is None:
        return 0
    return max(0, round((dau_ngay(luc, mui_gio) - dau_ngay(truoc, mui_gio)) / 86400))


def cham_the(tt: dict, cham: int, luc: int, mui_gio: str) -> dict:
    """tt: box, s, d, lapses, last (Unix hoặc None). Trả trạng thái mới và kết quả của lượt."""
    g = cham + 1
    s, d = tt["s"], tt["d"]
    if tt["box"] == 0:
        s = d = None
    elif s is None or d is None:
        s, d = tu_muc(tt["box"], tt["lapses"])
    t = ngay_da_qua(tt["last"], luc, mui_gio) if tt["box"] > 0 else 0
    s2, d2 = buoc(s, d, t, g)
    n = khoang_ngay(s2)
    quen = cham == 0 and tt["box"] >= 1
    han = luc + HOC_LAI_GIAY if cham == 0 else dau_ngay(dau_ngay(luc, mui_gio) + n * 86400 + 43200, mui_gio)
    return {"t": t, "muc": muc(s2), "so_ngay": None if cham == 0 else n, "han": han, "quen": quen, "s": s2, "d": d2}


def dp(luc: int, mui_gio: str) -> str:
    return datetime.fromtimestamp(luc, ZoneInfo(mui_gio)).strftime("%Y-%m-%dT%H:%M:%S")


def utc(luc: int) -> str:
    return datetime.fromtimestamp(luc, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def giay(dia_phuong: str, mui_gio: str) -> int:
    return int(datetime.fromisoformat(dia_phuong).replace(tzinfo=ZoneInfo(mui_gio)).timestamp())


def dong(ten: str, mui_gio: str, dau: dict, luot: list[tuple[str, int]]) -> dict:
    """Một dòng thời gian: chấm lần lượt. luot: (giờ địa phương, hoặc "+han" = 09:00 ngày đến hạn (sau Quên: đúng 10 phút sau), "+han+N" = trễ N ngày; cách chấm)."""
    tt = {"box": dau.get("box", 0), "s": dau.get("s"), "d": dau.get("d"), "lapses": dau.get("lapses", 0),
          "last": giay(dau["last"], mui_gio) if dau.get("last") else None}
    ra = {"ten": ten, "mui_gio": mui_gio,
          "dau": {"box": tt["box"], "s": tt["s"], "d": tt["d"], "lapses": tt["lapses"], "last": utc(tt["last"]) if tt["last"] else None},
          "luot": []}
    han = None
    for khi, cham in luot:
        if khi.startswith("+han"):
            tre = int(khi[5:]) if len(khi) > 4 else 0
            luc = dau_ngay(dau_ngay(han, mui_gio) + tre * 86400 + 43200, mui_gio) + 9 * 3600
            if han != dau_ngay(han, mui_gio) and tre == 0:
                luc = han  # vừa chấm Quên: ôn lại đúng lúc đến hạn (10 phút sau)
        else:
            luc = giay(khi, mui_gio)
        kq = cham_the(tt, cham, luc, mui_gio)
        ra["luot"].append({"luc": utc(luc), "luc_dia_phuong": dp(luc, mui_gio), "cham": cham, "t": kq["t"], "muc": kq["muc"],
                           "so_ngay": kq["so_ngay"], "han": dp(kq["han"], mui_gio), "quen": kq["quen"], "s": kq["s"], "d": kq["d"]})
        tt = {"box": kq["muc"], "s": kq["s"], "d": kq["d"], "lapses": tt["lapses"] + (1 if kq["quen"] else 0), "last": luc}
        han = kq["han"]
    return ra


def bang_buoc() -> list[list]:
    """Lưới [S, D, số ngày đã qua, chấm, S mới, D mới]: mọi nhánh công thức, không dính ngày giờ."""
    ra = []
    cac_s = [0.01, 0.21, 0.5, 1.0, 1.29, 2.31, 3.0, 7.0, 8.3, 14.0, 30.0, 111.3, 365.0, 2500.0, 9999.99]
    cac_d = [1.0, 2.12, 5.11, 6.41, 7.4, 10.0]
    cac_t = [0, 1, 2, 7, 30, 100, 400]
    k = 0
    for s in cac_s:
        for d in cac_d:
            for t in cac_t:
                for cham in range(4):
                    k += 1
                    if k % 9 != 0 and not (t in (0, 1) and s in (0.01, 9999.99)):  # lấy thưa, giữ đủ hai đầu
                        continue
                    truoc = len(sat_nut)
                    s2, d2 = buoc(s, d, t, cham + 1)
                    if len(sat_nut) > truoc:
                        del sat_nut[truoc:]
                        continue
                    ra.append([s, d, t, cham, s2, d2])
    return ra


def main() -> None:
    if len(sys.argv) > 1 and sys.argv[1] == "--thu":
        box, lapses, s, d, t, cham = sys.argv[2:8]
        tt = {"box": int(box), "s": None if s == "-" else float(s), "d": None if d == "-" else float(d), "lapses": int(lapses), "last": None}
        if tt["box"] > 0 and tt["s"] is None:
            tt["s"], tt["d"] = tu_muc(tt["box"], tt["lapses"])
        s2, d2 = buoc(tt["s"] if tt["box"] > 0 else None, tt["d"] if tt["box"] > 0 else None, int(t), int(cham) + 1)
        print(f"S {tt['s']} → {s2}, D {tt['d']} → {d2}, khoảng ôn {khoang_ngay(s2)} ngày, mức {muc(s2)}")
        return

    hcm, berlin, ny = "Asia/Ho_Chi_Minh", "Europe/Berlin", "America/New_York"
    tl = []
    for cham in range(4):
        tl.append(dong(f"thẻ mới, chấm {TEN_CHAM[cham]}", hcm, {}, [("2026-12-07T09:00:00", cham)]))
    tl += [
        dong("thẻ mới, Tốt đúng hạn 7 lần liền", hcm, {}, [("2026-12-07T09:00:00", 2)] + [("+han", 2)] * 6),
        dong("thẻ mới, Dễ đúng hạn tới khi chạm trần 365 ngày", hcm, {}, [("2026-12-07T09:00:00", 3)] + [("+han", 3)] * 4),
        dong("thẻ mới: Quên, 10 phút sau Tốt (cùng ngày), hôm sau Tốt, rồi Khó, Dễ đúng hạn", hcm, {},
             [("2026-12-07T09:00:00", 0), ("2026-12-07T09:10:00", 2), ("2026-12-08T08:00:00", 2), ("+han", 1), ("+han", 3)]),
        dong("cùng ngày chấm bốn lần: Tốt, Quên, Khó, Dễ", hcm, {},
             [("2026-12-07T08:00:00", 2), ("2026-12-07T10:00:00", 0), ("2026-12-07T10:10:00", 1), ("2026-12-07T20:00:00", 3)]),
        dong("Quên lúc 23:55, ôn lại 00:10 hôm sau (đã qua 1 ngày lịch)", berlin, {},
             [("2026-12-07T08:00:00", 2), ("2026-12-09T23:55:00", 0), ("2026-12-10T00:10:00", 2)]),
        dong("chấm buổi tối: hạn vẫn là đúng ngày chấm + số ngày (không còn luật quá trưa)", hcm, {},
             [("2026-12-07T21:30:00", 2), ("2026-12-09T23:59:59", 2)]),
        dong("trễ hạn 20 ngày rồi Tốt, trễ 60 ngày rồi Quên, rồi Tốt đúng hạn", hcm, {},
             [("2026-12-07T09:00:00", 2), ("+han", 2), ("+han+20", 2), ("+han+60", 0), ("+han", 2), ("+han", 2)]),
        dong("ôn sớm 1 ngày sau khi vừa lên khoảng dài", hcm, {},
             [("2026-12-07T09:00:00", 3), ("+han", 2), ("2027-01-02T09:00:00", 2)]),
    ]
    # Thẻ đã học theo 6 mức, chưa có S, D: 5 mức × 4 cách chấm, chấm đúng ngày đến hạn cũ
    for box in range(1, 6):
        for cham in range(4):
            last = (datetime(2026, 12, 7, 9) - timedelta(days=NGAY_THEO_MUC[box])).strftime("%Y-%m-%dT%H:%M:%S")
            tl.append(dong(f"chuyển từ mức {box}, chấm {TEN_CHAM[cham]} đúng hạn", hcm, {"box": box, "last": last},
                           [("2026-12-07T09:00:00", cham)]))
    tl += [
        dong("chuyển từ mức 3 đã quên 1 lần, Tốt rồi Tốt", hcm, {"box": 3, "lapses": 1, "last": "2026-11-30T09:00:00"},
             [("2026-12-07T09:00:00", 2), ("+han", 2)]),
        dong("chuyển từ mức 2 đã quên 3 lần, Khó", hcm, {"box": 2, "lapses": 3, "last": "2026-12-04T09:00:00"}, [("2026-12-07T09:00:00", 1)]),
        dong("chuyển từ mức 5 đã quên 12 lần (chỉ tính 8), Quên rồi Tốt cùng ngày", hcm, {"box": 5, "lapses": 12, "last": "2026-11-07T09:00:00"},
             [("2026-12-07T09:00:00", 0), ("2026-12-07T09:10:00", 2)]),
        dong("chuyển từ mức 4, ôn ngay trong ngày vừa học (0 ngày đã qua)", hcm, {"box": 4, "last": "2026-12-07T07:00:00"}, [("2026-12-07T09:00:00", 2)]),
        dong("thẻ đã có S, D: giữ nguyên, không chuyển lại từ mức", hcm, {"box": 2, "s": 4.56, "d": 6.78, "lapses": 2, "last": "2026-12-02T09:00:00"},
             [("2026-12-07T09:00:00", 2)]),
        dong("thẻ mức 1 không có giờ ôn cuối (dữ liệu thiếu): coi như 0 ngày đã qua", hcm, {"box": 1}, [("2026-12-07T09:00:00", 2)]),
    ]
    # Đổi giờ mùa hè (Berlin: 29/3/2026 và 25/10/2026; New York: 8/3 và 1/11)
    tl += [
        dong("Berlin, đêm trước khi sang giờ mùa hè", berlin, {"box": 2, "last": "2026-03-25T08:00:00"}, [("2026-03-28T23:30:00", 2)]),
        dong("Berlin, 01:30 ngày sang giờ mùa hè", berlin, {"box": 1, "last": "2026-03-28T08:00:00"}, [("2026-03-29T01:30:00", 1)]),
        dong("Berlin, khoảng ôn qua ngày về giờ mùa đông", berlin, {"box": 3, "last": "2026-10-11T10:00:00"}, [("2026-10-18T10:00:00", 2)]),
        dong("Berlin, ngày 25 giờ: sáng và tối cùng ngày là 0 ngày đã qua", berlin, {},
             [("2026-10-25T00:30:00", 2), ("2026-10-25T23:30:00", 2)]),
        dong("New York, qua ngày sang giờ mùa hè", ny, {"box": 1, "last": "2026-03-05T21:00:00"}, [("2026-03-06T21:00:00", 2), ("+han", 2)]),
        dong("New York, qua ngày về giờ mùa đông", ny, {"box": 1, "last": "2026-10-30T22:00:00"}, [("2026-10-31T22:00:00", 3)]),
    ]
    # Múi giờ: cùng hai lúc UTC (22:00 và 02:00 hôm sau), số ngày đã qua tuỳ ngày lịch ở từng nơi
    for mui_gio in [hcm, berlin, "America/Los_Angeles", "Pacific/Auckland"]:
        a = datetime(2026, 12, 6, 22, 0, tzinfo=timezone.utc).astimezone(ZoneInfo(mui_gio)).strftime("%Y-%m-%dT%H:%M:%S")
        b = datetime(2026, 12, 7, 2, 0, tzinfo=timezone.utc).astimezone(ZoneInfo(mui_gio)).strftime("%Y-%m-%dT%H:%M:%S")
        tl.append(dong(f"múi giờ: 22:00 và 02:00 UTC ở {mui_gio}", mui_gio, {}, [(a, 2), (b, 2)]))

    if sat_nut:
        raise SystemExit(f"Có {len(sat_nut)} giá trị sát điểm làm tròn trong dòng thời gian: đổi ca thử. {sat_nut[:5]}")

    buoc_ = bang_buoc()
    du_lieu = {
        "mo_ta": "Lịch ôn FSRS-6 của Lernbuch Online (G3 tuần 4). hang: hằng số phải khớp với mã. buoc: mỗi dòng [S, D, số ngày đã qua, "
        "chấm 0..3, S mới, D mới]. tu_muc: thẻ lịch 6 mức đổi sang S, D. dong: chấm lần lượt từ trạng thái dau; luc là giờ chấm (UTC), "
        "han là hạn ôn theo giờ địa phương, t là số ngày lịch đã qua. Sinh bằng tools/hoc/sinh_ca_fsrs.py, đừng sửa tay.",
        "hang": {"w": W, "s_min": S_MIN, "s_max": S_MAX, "d_min": D_MIN, "d_max": D_MAX, "ngay_toi_da": NGAY_TOI_DA, "hoc_lai_giay": HOC_LAI_GIAY,
                 "quen_toi_da": QUEN_TOI_DA},
        "dau": {"s0": [s0(g) for g in range(1, 5)], "d0": [d0(g) for g in range(1, 5)]},
        "nho": [[t, s, round(nho(t, s), 6)] for t, s in [(0, 1.0), (1, 1.0), (3, 3.0), (30, 30.0), (10, 2.31), (100, 30.0), (400, 9999.99), (5, 0.01)]],
        "muc": [[s, khoang_ngay(s), muc(s)] for s in [0.01, 0.49, 1.0, 1.49, 1.5, 2.31, 6.49, 6.5, 13.49, 13.5, 29.49, 29.5, 364.49, 364.5, 9999.99]],
        "tu_muc": [[box, lapses, *tu_muc(box, lapses)] for box in range(1, 6) for lapses in (0, 1, 2, 3, 8, 9, 40)],
        "buoc": buoc_,
        "dong": tl,
    }
    ra = Path(__file__).resolve().parents[2] / "tests" / "chung" / "fsrs.json"
    than = json.dumps(du_lieu, ensure_ascii=False, indent=2)
    # Các dòng số (buoc, nho, muc, tu_muc, w) viết trên một dòng cho gọn
    than = re.sub(r"\[\s+((?:-?[\d.]+|null)(?:,\s+(?:-?[\d.]+|null))*)\s+\]", lambda m: "[" + re.sub(r"\s+", " ", m.group(1)) + "]", than)
    ra.write_text(than + "\n", encoding="utf-8")
    print(f"{len(buoc_)} bước, {len(du_lieu['tu_muc'])} ca chuyển từ mức, {len(tl)} dòng thời gian ({sum(len(d['luot']) for d in tl)} lượt) → {ra}")


if __name__ == "__main__":
    main()
