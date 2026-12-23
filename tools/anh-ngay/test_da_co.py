"""Test cho da_co.py: python3 -m unittest tools/anh-ngay/test_da_co.py"""

import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location('da_co', Path(__file__).with_name('da_co.py'))
da_co = importlib.util.module_from_spec(spec)
spec.loader.exec_module(da_co)

ANH = [
    {'code': 'quay-banh-mi', 'words': [{'front': 'das Brot', 'main': True}, {'front': 'der Korb'}]},
    {'code': 'ban-an-sang', 'words': [{'front': 'die Tasse', 'main': True}]},
    {'code': 'khong-co-tu', 'words': []},
]
PROMPT = 'Đầu file\n\n```text\nNội dung prompt\nĐÃ CÓ TRONG HỆ THỐNG (ghi chú)\ndòng cũ 1\ndòng cũ 2\n```\n\n## Nạp\n```\nkhung khác\n```\n'


class DaCoTest(unittest.TestCase):
    def setUp(self) -> None:
        self.thu_muc = tempfile.TemporaryDirectory()
        goc = Path(self.thu_muc.name)
        self.du_lieu, self.prompt = goc / 'anh.json', goc / 'prompt.md'
        self.du_lieu.write_text(json.dumps(ANH, ensure_ascii=False), encoding='utf-8')
        self.prompt.write_text(PROMPT, encoding='utf-8')

    def tearDown(self) -> None:
        self.thu_muc.cleanup()

    def test_thay_dung_doan_giua_dong_moc_va_dong_dong_khung(self) -> None:
        self.assertEqual(da_co.cap_nhat(self.du_lieu, self.prompt), (3, 2))
        ra = self.prompt.read_text(encoding='utf-8')
        self.assertNotIn('dòng cũ', ra)
        self.assertIn('Mã ảnh (3):\nban-an-sang, khong-co-tu, quay-banh-mi\nTừ chính (2):\ndas Brot, die Tasse\n```\n\n## Nạp', ra)
        # Phần ngoài đoạn đó giữ nguyên, kể cả khung khác ở dưới
        self.assertTrue(ra.startswith('Đầu file\n\n```text\nNội dung prompt\nĐÃ CÓ TRONG HỆ THỐNG (ghi chú)\n'))
        self.assertTrue(ra.endswith('## Nạp\n```\nkhung khác\n```\n'))

    def test_chay_lai_khong_doi_gi(self) -> None:
        da_co.cap_nhat(self.du_lieu, self.prompt)
        lan_1 = self.prompt.read_text(encoding='utf-8')
        da_co.cap_nhat(self.du_lieu, self.prompt)
        self.assertEqual(self.prompt.read_text(encoding='utf-8'), lan_1)

    def test_tu_khong_phai_tu_chinh_khong_vao_danh_sach(self) -> None:
        da_co.cap_nhat(self.du_lieu, self.prompt)
        self.assertNotIn('der Korb', self.prompt.read_text(encoding='utf-8'))

    def test_thieu_dong_moc_thi_bao_loi_va_khong_ghi(self) -> None:
        self.prompt.write_text('Không có mốc\n```\n', encoding='utf-8')
        with self.assertRaises(LookupError):
            da_co.cap_nhat(self.du_lieu, self.prompt)
        self.assertEqual(self.prompt.read_text(encoding='utf-8'), 'Không có mốc\n```\n')

    def test_thieu_dong_dong_khung_thi_bao_loi(self) -> None:
        self.prompt.write_text('ĐÃ CÓ TRONG HỆ THỐNG\ndòng cũ\n', encoding='utf-8')
        with self.assertRaises(LookupError):
            da_co.cap_nhat(self.du_lieu, self.prompt)


if __name__ == '__main__':
    unittest.main()
