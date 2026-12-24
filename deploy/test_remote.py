"""Test remote-deploy.sh, remote-rollback.sh và remote-dien-tap.sh trên thư mục tạm, với lệnh `php` giả (không cần máy chủ thật).

Chạy: python3 -m unittest deploy/test_remote.py
"""

import hashlib
import os
import subprocess
import tarfile
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent

PHP_GIA = """#!/usr/bin/env bash
# php giả: ghi lại lệnh, cho migrate hỏng khi có biến MIGRATE_HONG, seed hỏng khi có SEED_HONG,
# sao lưu hỏng khi có SAO_LUU_HONG, không đo được database khi có DUNG_LUONG_HONG
echo "$*" >> "$HOME/php.log"
case "$*" in
  *"app:sao-luu"*) [ -n "${SAO_LUU_HONG:-}" ] && { echo "✘ Máy chủ không có mariadb-dump hay mysqldump"; exit 1; } ;;
  *"migrate"*) [ -n "${MIGRATE_HONG:-}" ] && { echo "migrate hỏng"; exit 1; } ;;
  *"db:seed"*) [ -n "${SEED_HONG:-}" ] && { echo "seed hỏng"; exit 1; } ;;
  *"app:dung-luong"*) [ -n "${DUNG_LUONG_HONG:-}" ] && { echo "Database: không đo được"; exit 1; }
                      echo "Database: 1.0M (3 bảng)" ;;
esac
exit 0
"""


class RemoteScriptsTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.home = Path(self.tmp.name)
        self.app = self.home / "lernbuch"
        (self.app / "releases").mkdir(parents=True)
        (self.app / "incoming").mkdir()
        bin_dir = self.home / "bin"
        bin_dir.mkdir()
        php = bin_dir / "php"
        php.write_text(PHP_GIA)
        php.chmod(0o755)
        self.env = {**os.environ, "HOME": str(self.home), "PATH": f"{bin_dir}:{os.environ['PATH']}"}

    def tearDown(self):
        self.tmp.cleanup()

    def ban(self, name, tot=False):
        d = self.app / "releases" / name
        d.mkdir()
        if tot:
            (d / ".da-kiem").touch()
        return d

    def dat_current(self, name):
        cur = self.app / "current"
        if cur.is_symlink():
            cur.unlink()
        cur.symlink_to(self.app / "releases" / name)

    def current(self):
        return Path(os.readlink(self.app / "current")).name

    def du_cham(self, giay):
        """du giả ngủ $giay giây rồi mới in (như máy chủ chậm)."""
        du = self.home / "bin" / "du"
        du.write_text(f"#!/usr/bin/env bash\nsleep {giay}\necho \"1.0M\t$2\"\n")
        du.chmod(0o755)

    def chay(self, script, *args, **extra):
        return subprocess.run(["bash", str(HERE / script), *args], env={**self.env, **extra},
                              capture_output=True, text=True)

    def goi_ban(self, name):
        src = self.home / "src"
        src.mkdir(exist_ok=True)
        (src / "artisan").write_text("")
        with tarfile.open(self.app / "incoming" / f"{name}.tgz", "w:gz") as t:
            t.add(src / "artisan", arcname="./artisan")
        (self.app / "incoming" / f"{name}.env").write_text("APP_KEY=base64:abc\nAPP_ENV=production\n")

    # --- quay lại ---

    def test_quay_lai_uu_tien_ban_da_qua_kiem(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        self.ban("20260102000000-bbbbbbb")  # bản hỏng /up, chưa qua kiểm
        self.ban("20260103000000-ccccccc")
        self.dat_current("20260103000000-ccccccc")
        r = self.chay("remote-rollback.sh")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(self.current(), "20260101000000-aaaaaaa")

    def test_quay_lai_chua_co_ban_qua_kiem_thi_lay_ban_ngay_truoc(self):
        self.ban("20260101000000-aaaaaaa")
        self.ban("20260102000000-bbbbbbb")
        self.ban("20260103000000-ccccccc")
        self.dat_current("20260103000000-ccccccc")
        r = self.chay("remote-rollback.sh")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(self.current(), "20260102000000-bbbbbbb")

    def test_quay_lai_khong_chon_ban_moi_hon_ban_dang_chay(self):
        self.ban("20260101000000-aaaaaaa")
        self.ban("20260102000000-bbbbbbb")
        self.ban("20260103000000-ccccccc", tot=True)
        self.dat_current("20260102000000-bbbbbbb")
        r = self.chay("remote-rollback.sh")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(self.current(), "20260101000000-aaaaaaa")

    def test_quay_lai_loi_khi_khong_co_ban_truoc(self):
        self.ban("20260101000000-aaaaaaa")
        self.dat_current("20260101000000-aaaaaaa")
        r = self.chay("remote-rollback.sh")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("Không có bản trước", r.stdout)
        self.assertEqual(self.current(), "20260101000000-aaaaaaa")

    # --- deploy ---

    def test_deploy_thanh_cong_doi_current_va_giu_ban_tot(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        for n in ("20260102000000-bbbbbbb", "20260103000000-ccccccc"):
            self.ban(n)
        self.dat_current("20260103000000-ccccccc")
        name = "20260104000000-ddddddd"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(self.current(), name)
        # Audio dùng chung cho mọi bản: public/audio của bản mới trỏ vào shared/audio
        self.assertTrue((self.app / "shared" / "audio").is_dir())
        self.assertEqual(Path(os.readlink(self.app / "releases" / name / "public" / "audio")), self.app / "shared" / "audio")
        # Ảnh mỗi ngày cũng dùng chung: public/anh-ngay trỏ vào shared/anh-ngay
        self.assertTrue((self.app / "shared" / "anh-ngay").is_dir())
        self.assertEqual(Path(os.readlink(self.app / "releases" / name / "public" / "anh-ngay")), self.app / "shared" / "anh-ngay")
        # Ảnh thẻ từ cũng dùng chung: public/anh-tu trỏ vào shared/anh-tu
        self.assertTrue((self.app / "shared" / "anh-tu").is_dir())
        self.assertEqual(Path(os.readlink(self.app / "releases" / name / "public" / "anh-tu")), self.app / "shared" / "anh-tu")
        con = sorted(p.name for p in (self.app / "releases").iterdir())
        # 2 bản mới nhất (ccccccc vừa chạy trước, bản mới) + bản tốt gần nhất (aaaaaaa); bbbbbbb bị xoá
        self.assertEqual(con, ["20260101000000-aaaaaaa", "20260103000000-ccccccc", name])
        # Dung lượng: thư mục app, cả thư mục nhà, database (đúng dạng tools/tu-kiem đọc)
        self.assertRegex(r.stdout, r"(?m)^Thư mục app: \S+$")
        self.assertRegex(r.stdout, r"(?m)^Cả thư mục nhà: \S+$")
        self.assertIn("Database: 1.0M (3 bảng)", r.stdout)
        self.assertLess(r.stdout.index("Database:"), r.stdout.index(f"Xong: {name}"))
        # Dữ liệu khởi tạo nạp ngay sau migration, trước khi đổi current
        lenh = (self.home / "php.log").read_text().splitlines()
        self.assertIn("artisan db:seed --force -n", lenh)
        self.assertEqual(lenh.index("artisan db:seed --force -n"), lenh.index("artisan migrate --force -n") + 1)
        # Sao lưu (khi có migration mới) đứng ngay trước migrate, mang tên bản
        sao_luu = f"artisan app:sao-luu --neu-co-migration --ten={name} -n"
        self.assertEqual(lenh.index(sao_luu) + 1, lenh.index("artisan migrate --force -n"))

    def test_deploy_may_chu_moi_sinh_app_key_thi_go_ma_hai_buoc_cu_lan_sau_thi_khong(self):
        # Máy chủ mới (chưa có shared/.env): sinh APP_KEY rồi gọi app:don-ma-hoa-cu sau seed, trước khi nhớ cấu hình
        name = "20260104000000-ddddddd"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        lenh = (self.home / "php.log").read_text().splitlines()
        self.assertIn("artisan key:generate --force -n", lenh)
        self.assertLess(lenh.index("artisan key:generate --force -n"), lenh.index("artisan migrate --force -n"))
        self.assertEqual(lenh.index("artisan app:don-ma-hoa-cu -n"), lenh.index("artisan db:seed --force -n") + 1)
        self.assertLess(lenh.index("artisan app:don-ma-hoa-cu -n"), lenh.index("artisan optimize -n"))
        self.assertIn("== APP_KEY mới", r.stdout)
        # Lần deploy sau: máy đã có APP_KEY, không sinh lại và không gỡ gì
        (self.home / "php.log").unlink()
        name2 = "20260105000000-eeeeeee"
        self.goi_ban(name2)
        r = self.chay("remote-deploy.sh", name2)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        lenh = (self.home / "php.log").read_text().splitlines()
        self.assertNotIn("artisan key:generate --force -n", lenh)
        self.assertNotIn("artisan app:don-ma-hoa-cu -n", lenh)
        self.assertNotIn("== APP_KEY mới", r.stdout)

    def test_deploy_khong_do_duoc_database_van_xong(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        self.dat_current("20260101000000-aaaaaaa")
        name = "20260102000000-bbbbbbb"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name, DUNG_LUONG_HONG="1")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("Database: không đo được", r.stdout)
        self.assertIn(f"Xong: {name}", r.stdout)
        self.assertEqual(self.current(), name)

    def test_deploy_xoa_ban_cu_khi_ban_tot_nam_trong_2_ban_moi(self):
        for n in ("20260101000000-aaaaaaa", "20260102000000-bbbbbbb"):
            self.ban(n)
        self.ban("20260103000000-ccccccc", tot=True)
        self.dat_current("20260103000000-ccccccc")
        name = "20260104000000-ddddddd"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        con = sorted(p.name for p in (self.app / "releases").iterdir())
        self.assertEqual(con, ["20260103000000-ccccccc", name])

    def test_deploy_migration_hong_giu_ban_dang_chay_va_xoa_ban_do_dang(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        self.dat_current("20260101000000-aaaaaaa")
        name = "20260102000000-bbbbbbb"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name, MIGRATE_HONG="1")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("giữ nguyên bản đang chạy: 20260101000000-aaaaaaa", r.stdout)
        self.assertEqual(self.current(), "20260101000000-aaaaaaa")
        self.assertFalse((self.app / "releases" / name).exists())

    def test_deploy_sao_luu_hong_thi_khong_migrate_giu_ban_dang_chay(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        self.dat_current("20260101000000-aaaaaaa")
        name = "20260102000000-bbbbbbb"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name, SAO_LUU_HONG="1")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("Máy chủ không có mariadb-dump hay mysqldump", r.stdout)
        self.assertIn("giữ nguyên bản đang chạy: 20260101000000-aaaaaaa", r.stdout)
        self.assertEqual(self.current(), "20260101000000-aaaaaaa")
        self.assertFalse((self.app / "releases" / name).exists())
        self.assertNotIn("artisan migrate --force -n", (self.home / "php.log").read_text().splitlines())

    def test_deploy_seed_hong_giu_ban_dang_chay(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        self.dat_current("20260101000000-aaaaaaa")
        name = "20260102000000-bbbbbbb"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name, SEED_HONG="1")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("seed hỏng", r.stdout)
        self.assertEqual(self.current(), "20260101000000-aaaaaaa")
        self.assertFalse((self.app / "releases" / name).exists())

    def test_deploy_xoa_ban_do_moi_hon_ban_dang_chay(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        self.ban("20260102000000-bbbbbbb")            # cũ hơn bản đang chạy, chưa qua kiểm: giữ
        self.ban("20260103000000-ccccccc", tot=True)  # đang chạy
        self.ban("20260104000000-ddddddd")            # dở: deploy bị ngắt
        self.ban("20260105000000-eeeeeee", tot=True)  # mới hơn nhưng đã qua kiểm: giữ
        self.dat_current("20260103000000-ccccccc")
        name = "20260106000000-fffffff"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("Xoá bản dở: 20260104000000-ddddddd", r.stdout)
        self.assertEqual(r.stdout.count("Xoá bản dở:"), 1)
        self.assertLess(r.stdout.index("Xoá bản dở:"), r.stdout.index("== Giải nén"))
        con = sorted(p.name for p in (self.app / "releases").iterdir())
        self.assertNotIn("20260104000000-ddddddd", con)
        for giu in ("20260103000000-ccccccc", "20260105000000-eeeeeee", name):
            self.assertIn(giu, con)

    def test_deploy_giu_ban_vua_chay_truoc_du_khong_nam_trong_2_ban_moi_nhat(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        self.ban("20260102000000-bbbbbbb", tot=True)  # đang chạy
        self.ban("20260103000000-ccccccc", tot=True)  # mới hơn, đã qua kiểm (vd bản bị quay lại)
        self.dat_current("20260102000000-bbbbbbb")
        name = "20260104000000-ddddddd"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        con = sorted(p.name for p in (self.app / "releases").iterdir())
        self.assertEqual(con, ["20260102000000-bbbbbbb", "20260103000000-ccccccc", name])

    def test_deploy_chua_co_current_thi_khong_xoa_gi(self):
        self.ban("20260101000000-aaaaaaa")
        name = "20260102000000-bbbbbbb"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertNotIn("Xoá bản dở", r.stdout)
        self.assertTrue((self.app / "releases" / "20260101000000-aaaaaaa").is_dir())
        self.assertEqual(self.current(), name)

    def test_deploy_du_qua_cham_van_xong_khong_in_so(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        self.dat_current("20260101000000-aaaaaaa")
        self.du_cham(5)
        name = "20260102000000-bbbbbbb"
        self.goi_ban(name)
        r = self.chay("remote-deploy.sh", name, DU_TOI_DA="1")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("Chưa đo được dung lượng (quá 1 giây)", r.stdout)
        self.assertNotRegex(r.stdout, r"(?m)^(Thư mục app|Cả thư mục nhà):")
        self.assertIn(f"Xong: {name}", r.stdout)
        self.assertEqual(self.current(), name)

    def test_deploy_thieu_goi_thi_dung(self):
        self.ban("20260101000000-aaaaaaa", tot=True)
        self.dat_current("20260101000000-aaaaaaa")
        r = self.chay("remote-deploy.sh", "20260102000000-khongco")
        self.assertNotEqual(r.returncode, 0)
        self.assertEqual(self.current(), "20260101000000-aaaaaaa")
        self.assertFalse((self.app / "releases" / "20260102000000-khongco").exists())


PHP_DIEN_TAP = """#!/usr/bin/env bash
# php giả cho diễn tập: ghi "thư mục|lệnh"; DB_APP_GIA là database bản thử tự báo; *_HONG làm bước đó hỏng
echo "$(basename "$PWD")|$*" >> "$HOME/php.log"
case "$*" in
  -r*) echo "${DB_APP_GIA-lernbuch_staging}" ;;
  *"app:sao-luu"*) [ -n "${SAO_LUU_HONG:-}" ] && exit 1
                   a="$*"; f="${a##*--ra=}"; f="${f%% *}"; echo gz > "$f" ;;
  *"app:nap-sao-luu"*) [ -n "${NAP_HONG:-}" ] && { echo "✘ Nạp hỏng"; exit 1; } ;;
  *"migrate --force"*) [ -n "${MIGRATE_HONG:-}" ] && { echo "migrate hỏng"; exit 1; } ;;
  *"app:lenh-hong"*) exit 1 ;;
  *"app:thu-trang"*) [ -n "${TRANG_HONG:-}" ] && { echo "✘ /: 500"; exit 1; }; echo "✔ /up: 200 (5 ms)" ;;
  *"app:dem-bang"*) echo "Không bảng nào đổi số dòng" ;;
  *"app:dung-luong"*) echo "Database: 9.0M (94 bảng)" ;;
esac
exit 0
"""


class DienTapTest(unittest.TestCase):
    NAME = "20261203000000-abc1234-thu"

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.home = Path(self.tmp.name)
        self.app = self.home / "lernbuch"
        self.inc = self.app / "incoming"
        for d in ("releases/20261201000000-aaaaaaa", "shared/storage/logs", "shared/audio", "incoming"):
            (self.app / d).mkdir(parents=True)
        (self.app / "releases/20261201000000-aaaaaaa/artisan").write_text("")
        (self.app / "current").symlink_to(self.app / "releases/20261201000000-aaaaaaa")
        (self.app / "shared/.env").write_text("APP_KEY=base64:KHOA/that+1=\nDB_DATABASE=lernbuch_app\nDB_PASSWORD=bimat\n")
        (self.app / "shared/audio/a.mp3").write_text("am thanh")
        bin_dir = self.home / "bin"
        bin_dir.mkdir()
        php = bin_dir / "php"
        php.write_text(PHP_DIEN_TAP)
        php.chmod(0o755)
        self.env = {**os.environ, "HOME": str(self.home), "PATH": f"{bin_dir}:{os.environ['PATH']}"}
        self.goi_ban()

    def tearDown(self):
        self.tmp.cleanup()

    def goi_ban(self, db="lernbuch_staging"):
        src = self.home / "src"
        (src / "bootstrap/cache").mkdir(parents=True, exist_ok=True)
        (src / "artisan").write_text("")
        (src / "bootstrap/cache/config.php").write_text("<?php return ['nho' => 'cau hinh cu'];")
        with tarfile.open(self.inc / f"{self.NAME}.tgz", "w:gz") as t:
            t.add(src, arcname=".")
        (self.inc / f"{self.NAME}.dien-tap.env").write_text(f"APP_KEY=\nAPP_ENV=staging\nDB_DATABASE='{db}'\n")

    def chay(self, *lenh, **extra):
        return subprocess.run(["bash", str(HERE / "remote-dien-tap.sh"), self.NAME, *lenh], env={**self.env, **extra},
                              capture_output=True, text=True)

    def log(self):
        f = self.home / "php.log"
        return f.read_text().splitlines() if f.exists() else []

    def dau_van(self):
        """Băm mọi file và liên kết dưới current, shared, releases: phải giữ nguyên từng byte."""
        h = hashlib.sha256()
        for goc in ("current", "shared", "releases"):
            for p in sorted((self.app / goc).rglob("*")) + [self.app / goc]:
                h.update(str(p.relative_to(self.app)).encode())
                if p.is_symlink():
                    h.update(os.readlink(p).encode())
                elif p.is_file():
                    h.update(p.read_bytes())
        return h.hexdigest()

    def da_don(self):
        self.assertFalse((self.home / "lernbuch-thu/ban").exists())
        self.assertFalse((self.home / "lernbuch-thu/goc.sql.gz").exists())
        self.assertEqual(list(self.inc.iterdir()), [])

    def test_dat_chay_du_buoc_dung_thu_tu_web_that_khong_doi_va_don_sach(self):
        truoc = self.dau_van()
        r = self.chay("app:chuyen-fsrs --ghi", "app:chuyen-fsrs --ghi")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        lenh = [d.split("|", 1)[1] for d in self.log()]
        thu_tu = ["app:sao-luu", "db:wipe", "app:nap-sao-luu", "app:dem-bang --json", "migrate --force",
                  "app:chuyen-fsrs --ghi", "app:chuyen-fsrs --ghi", "app:dem-bang --json", "app:thu-trang", "app:dung-luong"]
        vi_tri, i = [], 0
        for l in lenh:
            if i < len(thu_tu) and thu_tu[i] in l:
                vi_tri.append(l)
                i += 1
        self.assertEqual(i, len(thu_tu), "\n".join(lenh))
        # Sao lưu chạy bằng artisan của bản đang chạy, mọi lệnh ghi chạy trong bản thử
        sao_luu = next(d for d in self.log() if "app:sao-luu" in d)
        self.assertIn(str(self.app / "current/artisan"), sao_luu)
        self.assertIn("--ra=" + str(self.home / "lernbuch-thu/goc.sql.gz"), sao_luu)
        for d in self.log():
            if any(k in d for k in ("db:wipe", "nap-sao-luu", "migrate --force", "chuyen-fsrs")):
                self.assertTrue(d.startswith("ban|"), d)
        self.assertIn("✔ Bản thử nối lernbuch_staging", r.stdout)
        self.assertIn("✔ Migration xong", r.stdout)
        self.assertIn("✔ app:chuyen-fsrs --ghi", r.stdout)
        self.assertIn("Database: 9.0M (94 bảng)", r.stdout)
        self.assertIn(f"✔ Diễn tập đạt: {self.NAME}", r.stdout)
        self.assertNotIn("KHOA/that", r.stdout + r.stderr)
        self.assertNotIn("bimat", r.stdout + r.stderr)
        self.assertEqual(self.dau_van(), truoc)
        self.da_don()

    def test_chot_sai_ten_database_trong_env_thi_dung_truoc_khi_xoa(self):
        (self.inc / f"{self.NAME}.dien-tap.env").write_text("DB_DATABASE=lernbuch_app\n")
        truoc = self.dau_van()
        r = self.chay()
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("Chốt sai", r.stdout)
        self.assertFalse(any("db:wipe" in d or "app:sao-luu" in d for d in self.log()), self.log())
        self.assertEqual(self.dau_van(), truoc)
        self.da_don()

    def test_chot_sai_khi_app_bao_database_khac_thi_dung(self):
        r = self.chay(DB_APP_GIA="lernbuch_app")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("Chốt sai", r.stdout)
        self.assertFalse(any("db:wipe" in d for d in self.log()))

    def test_web_that_cung_dung_lernbuch_staging_thi_dung(self):
        (self.app / "shared/.env").write_text("APP_KEY=base64:x\nDB_DATABASE=lernbuch_staging\n")
        r = self.chay()
        self.assertNotEqual(r.returncode, 0)
        self.assertFalse(any("db:wipe" in d for d in self.log()))

    def test_lenh_khong_khop_mau_bi_tu_choi_truoc_khi_lam_gi(self):
        for xau in ("migrate:fresh --force", "app:x; rm -rf ~", "app:x --a=$(id)", "app:x  --a", "app:X"):
            r = self.chay("app:dem-bang", xau)
            self.assertNotEqual(r.returncode, 0, xau)
            self.assertIn("Lệnh không được nhận", r.stdout)
            self.assertEqual(self.log(), [], xau)
            self.goi_ban()

    def test_bo_cau_hinh_nho_san_va_chep_app_key_tu_web_that(self):
        # Nạp hỏng để dừng giữa chừng, rồi xem bản thử trước khi bị xoá: dùng lệnh php giả chụp lại .env
        (self.home / "bin/php").write_text(PHP_DIEN_TAP.replace('-r*) echo', '-r*) cp .env "$HOME/env-thu"; ls bootstrap/cache > "$HOME/cache-thu"; echo'))
        r = self.chay(NAP_HONG="1")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("APP_KEY=base64:KHOA/that+1=", (self.home / "env-thu").read_text())
        self.assertNotIn("config.php", (self.home / "cache-thu").read_text())
        self.da_don()

    def test_loi_giua_chung_van_xoa_ban_thu(self):
        for hong in ("SAO_LUU_HONG", "NAP_HONG"):
            r = self.chay(**{hong: "1"})
            self.assertNotEqual(r.returncode, 0, hong)
            self.assertFalse(any("migrate --force" in d for d in self.log()), hong)
            self.da_don()
            self.goi_ban()
            (self.home / "php.log").unlink()

    def test_migration_hong_thi_ma_khac_0_bo_lenh_nhung_van_dem_va_don(self):
        r = self.chay("app:chuyen-fsrs --ghi", MIGRATE_HONG="1")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("✘ Migration hỏng", r.stdout)
        self.assertFalse(any("chuyen-fsrs" in d for d in self.log()))
        self.assertTrue(any("app:dem-bang --json" in d and "--so-voi" in d for d in self.log()))
        self.assertIn("✘ Diễn tập không đạt", r.stdout)
        self.da_don()

    def test_lenh_hong_thi_bo_lenh_sau_va_ma_khac_0(self):
        r = self.chay("app:lenh-hong", "app:chuyen-fsrs --ghi")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("✘ app:lenh-hong hỏng", r.stdout)
        self.assertFalse(any("chuyen-fsrs" in d for d in self.log()))

    def test_trang_tra_500_thi_ma_khac_0(self):
        r = self.chay(TRANG_HONG="1")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("✘ Diễn tập không đạt", r.stdout)
        self.da_don()

    def test_ten_ban_xau_va_thieu_file(self):
        r = subprocess.run(["bash", str(HERE / "remote-dien-tap.sh"), "../../x"], env=self.env, capture_output=True, text=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("Tên bản không hợp lệ", r.stdout)
        (self.inc / f"{self.NAME}.tgz").unlink()
        r = self.chay()
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("Thiếu", r.stdout)
        self.assertEqual(self.log(), [])


if __name__ == "__main__":
    unittest.main()
