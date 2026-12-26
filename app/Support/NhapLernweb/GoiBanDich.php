<?php

namespace App\Support\NhapLernweb;

use App\Support\BanDichAnh;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Gói ban-dich (docs/viec-moi-tieng.md bước 5): bản dịch của nội dung soạn bằng tiếng Anh vào content_translations, cho mọi tiếng có thư mục
 * trong database/data/ban-dich. Đọc file trong mã nguồn (config lernweb.ban_dich), không đọc thư mục dữ liệu gốc; chạy lúc nào cũng được
 * (bảng khoá theo chữ gốc, không theo id). Bản dịch người quản trị đã sửa hay duyệt thì giữ. Chạy lại không nhân đôi.
 */
final class GoiBanDich
{
    /** content_translations.kind của các dòng do gói ghi. */
    public const LOAI = 'lernweb';

    private const LO = 500;

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    public function chay(): BaoCao
    {
        $noi = (string) config('lernweb.ban_dich');
        $bc = new BaoCao('ban-dich', "{$noi} (trong mã nguồn; không đọc {$this->thuMuc})");
        $doc = [];

        foreach (BanDichAnh::TIENG as $tieng) {
            [$doc[$tieng], $loi] = DocBanDich::doc($noi, $tieng);
            array_push($bc->loi, ...array_map(fn (string $l) => "{$tieng}/{$l}", $loi));
            $bc->dem("manh_{$tieng}", count($doc[$tieng]));
        }

        if ($bc->coLoi()) {
            return $bc;
        }

        if ($this->tuyChon['nguon_ma'] !== null) {
            throw new RuntimeException('Gói ban-dich không gắn nguồn: bỏ --nguon-ma.');
        }

        $ghi = $this->tuyChon['ghi'] && ! $this->tuyChon['ban_nhap'];

        if ($this->tuyChon['ban_nhap']) {
            $bc->canhBao[] = 'Gói ban-dich không có trạng thái nháp: --ban-nhap thì không ghi.';
        }

        foreach ($doc as $tieng => $ds) {
            foreach (array_chunk($ds, self::LO, true) as $lo) {
                $ghi ? DB::transaction(fn () => $this->lam($bc, $tieng, $lo, true)) : $this->lam($bc, $tieng, $lo, false);
            }
        }

        if (! $ghi) {
            // Chạy thử: số sẽ ghi, không để lẫn với số đã ghi
            foreach ($bc->ghi as $muc => $g) {
                $bc->dem("{$muc} sẽ tạo", $g['tao']);
                $bc->dem("{$muc} sẽ sửa", $g['sua']);
            }

            $bc->ghi = [];

            return $bc;
        }

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'ban-dich', 'ghi' => $bc->ghi]], JSON_UNESCAPED_UNICODE), 'created_at' => time(),
        ]);
        $bc->daGhiVao = true;

        return $bc;
    }

    /** @param  array<string, array{goc: string, dich: string, tep: string}>  $lo  mã băm → dòng */
    private function lam(BaoCao $bc, string $tieng, array $lo, bool $ghi): void
    {
        $cu = DB::table('content_translations')->where('lang', $tieng)->whereIn('src_hash', array_keys($lo))
            ->get(['src_hash', 'text', 'reviewed_at', 'updated_by'])->keyBy('src_hash');
        $bay = time();
        $hang = [];
        $tao = $sua = $giu = 0;

        foreach ($lo as $khoa => $d) {
            $c = $cu[$khoa] ?? null;

            if ($c !== null && (string) $c->text === $d['dich']) {
                $giu++;

                continue;
            }

            if ($c !== null && ($c->reviewed_at !== null || $c->updated_by !== null)) {
                $giu++;
                $bc->dem("nguoi_sua_{$tieng}");

                continue;
            }

            $c === null ? $tao++ : $sua++;
            $hang[] = ['lang' => $tieng, 'src_hash' => $khoa, 'src_text' => $d['goc'], 'text' => $d['dich'], 'kind' => self::LOAI, 'ref' => $d['tep'],
                'origin' => 'machine', 'model' => 'claude-opus-5-6', 'created_at' => $bay, 'updated_at' => $bay];
        }

        if ($ghi && $hang !== []) {
            DB::table('content_translations')->upsert($hang, ['lang', 'src_hash'], ['src_text', 'text', 'kind', 'ref', 'origin', 'model', 'updated_at']);
        }

        $bc->ghiNhan("ban_dich_{$tieng}", $tao, $sua, $giu);
    }
}
