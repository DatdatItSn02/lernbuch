"""Tách từ ghép tiếng Đức để viết có gạch nối khi giọng máy ngắt sai chỗ (docs/viec-giong-lernbuch.md mục 5).

"Abfalleimer" giọng máy đọc nghe ra "Apfelleimer", viết "Abfall-Eimer" thì đọc đúng. Chỗ tách lấy từ kho từ của chính nội dung (tu_vung): mọi từ
có trong các chữ cần đọc, danh từ là từ viết hoa đứng giữa câu.

  python3 tools/giong/tu_ghep.py het.jsonl > tu-vung.txt      kho từ của danh sách gom.mjs (--het), mỗi dòng một từ
"""
from __future__ import annotations

import json
import re
import sys
from collections.abc import Iterable
from functools import lru_cache

# Chữ nối giữa hai phần của từ ghép: Geburt-s-urkunde, Damen-wäsche
NOI = ("", "s", "es", "n", "en", "er", "e", "ens")
# Thân từ đứng trước mà trong kho từ có đuôi: Schul(e), Fahr(en), Kühl(en)
DUOI = ("", "e", "en", "n")
KHONG = set("der die das den dem des ein eine einen einem einer und oder ist sind war hat wir ihr sie ich mir dir mich dich uns euch man was wer wen wie als nur sich nicht kein".split())


class KhoTu:
    def __init__(self, tu: Iterable[str]):
        self.danh_tu, self.tu = set(), set()
        for t in tu:
            if len(t) >= 3 and t.lower() not in KHONG:
                self.tu.add(t.lower())
                if t[0].isupper():
                    self.danh_tu.add(t.lower())

    def _truoc(self, x: str) -> bool:
        """x đứng làm phần trước được: có trong kho, kể cả khi thêm chữ nối hay bớt đuôi."""
        return any(x.endswith(n) and len(x) - len(n) >= 3 and x[: len(x) - len(n)] in self.tu for n in NOI) or any(x + d in self.tu for d in DUOI)

    @lru_cache(maxsize=None)  # noqa: B019 - một kho từ sống suốt lượt chạy
    def _chia(self, x: str, hoa: bool, sau: int) -> tuple[tuple[str, ...], ...]:
        """Các cách chia x thành nhiều nhất sau + 1 phần, phần cuối là một từ có trong kho (danh từ nếu cả từ là danh từ)."""
        ra = []
        for i in range(3, len(x) - 2):
            truoc, cuoi = x[:i], x[i:]
            if cuoi not in (self.danh_tu if hoa else self.tu):
                continue
            if self._truoc(truoc):
                ra.append((truoc, cuoi))
            elif sau > 1:
                ra += [(*c, cuoi) for c in self._chia_truoc(truoc, sau - 1)]
        return tuple(ra)

    def _chia_truoc(self, x: str, sau: int) -> list[tuple[str, ...]]:
        """Chia phần trước của từ ghép: "eisschnell" → eis, schnell."""
        ra = []
        for i in range(3, len(x) - 2):
            if self._truoc(x[:i]) and self._truoc(x[i:]):
                ra.append((x[:i], x[i:]))
            elif sau > 1 and self._truoc(x[i:]):
                ra += [(*c, x[i:]) for c in self._chia_truoc(x[:i], sau - 1)]
        return ra

    def gach_noi(self, tu: str, nhieu_nhat: int = 2) -> list[str]:
        """Các cách viết có gạch nối của một từ ghép, cách đáng tin nhất trước: ít phần nhất, rồi phần ngắn nhất dài nhất."""
        if not re.fullmatch(r"[^\W\d_]{6,}", tu):
            return []
        hoa = tu[0].isupper()
        cach = sorted(set(self._chia(tu.lower(), hoa, 2)), key=lambda c: (len(c), -min(map(len, c)), c))
        ra = []
        for c in cach[:nhieu_nhat]:
            vi_tri, phan = 0, []
            for x in c:
                phan.append(tu[vi_tri : vi_tri + len(x)])
                vi_tri += len(x)
            ra.append("-".join([phan[0], *((p[0].upper() + p[1:]) if hoa else p for p in phan[1:])]))
        return ra


def kho_tu(cac_chu: Iterable[str]) -> list[str]:
    """Kho từ của một loạt chữ: mỗi từ một dòng, viết hoa là danh từ (viết hoa ở chỗ không phải đầu câu)."""
    ra: dict[str, bool] = {}
    for chu in cac_chu:
        for m in re.finditer(r"[^\W\d_]{3,}", chu):
            x = m[0]
            truoc = chu[: m.start()].rstrip(' „"(')
            danh_tu = x[0].isupper() and x[1:].islower() and bool(truoc) and truoc[-1] not in ".!?:–—·…"
            ra[x.lower()] = ra.get(x.lower(), False) or danh_tu
    return sorted(x.capitalize() if d else x for x, d in ra.items())


if __name__ == "__main__":
    print("\n".join(kho_tu(json.loads(d)["chu"] for f in sys.argv[1:] for d in open(f, encoding="utf-8") if d.strip())))
