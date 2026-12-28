<?php

namespace App\Support\NhapLernweb;

use App\Support\NoiDung;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use stdClass;

/**
 * Gói tu-vi (docs/viec-hoan-thien-a1-a2.md chặng 3, docs/viec-moi-tieng.md bước 2, 3 và 7b): nghĩa tiếng Việt, câu ví dụ có bản dịch và mẹo
 * giống từ cho thẻ mà gói tu-vung, tu-chu-de, cum-tu đã nhập. Đọc file trong mã nguồn (config lernweb.vi), không đọc thư mục
 * dữ liệu gốc.
 * - Nghĩa: card_translations tiếng vi. Câu ví dụ (vd): thêm một dòng card_examples với bản dịch Anh, Việt; câu đã có sẵn ở thẻ thì chỉ
 *   thêm bản dịch còn thiếu vào câu đó (bản tiếng Anh đang có giữ nguyên). cau: chỉ gắn bản tiếng Việt vào câu đang có.
 *   Mẹo: cards.extra.gender_tip (MeoGiong).
 * - Người quản trị đã sửa hay duyệt thì giữ nguyên, chỉ đếm (nguoi_sua_…). Chạy lại không nhân đôi.
 * - Chạy thử cũng so với database và báo sẽ tạo, sẽ sửa bao nhiêu.
 *
 * @phpstan-import-type DongTuVi from DocTuVi
 * @phpstan-import-type CauTuVi from DocTuVi
 */
final class GoiTuVi
{
    public const NGUON = 'lernbuch-tu-vi';

    private const LO = 500;

    private BaoCao $bc;

    private int $bay;

    /** Null khi chạy thử mà nguồn chưa có trong database. */
    private ?int $nguonId = null;

    /** @param  array{ghi: bool, ban_nhap: bool, nguon_ma: string|null}  $tuyChon */
    public function __construct(private readonly string $thuMuc, private readonly array $tuyChon) {}

    public function chay(): BaoCao
    {
        if (! in_array($this->tuyChon['nguon_ma'], [null, self::NGUON], true)) {
            throw new RuntimeException('Gói tu-vi chỉ dùng nguồn '.self::NGUON.'.');
        }

        $noi = (string) config('lernweb.vi');
        $this->bc = new BaoCao('tu-vi', "{$noi} (trong mã nguồn; không đọc {$this->thuMuc})");
        $this->bay = time();
        [$dong, $loi] = DocTuVi::doc($noi);
        $this->bc->loi = $loi;
        $this->bc->dem('dong', count($dong));
        $this->bc->dem('cau', count(array_filter($dong, fn (array $d) => $d['vd'] !== null)));
        $this->bc->dem('cau_co_san', array_sum(array_map(fn (array $d) => count($d['cau']), $dong)));
        $this->bc->dem('meo', count(array_filter($dong, fn (array $d) => $d['meo'] !== null)));

        if ($this->bc->coLoi()) {
            return $this->bc;
        }

        $the = $this->the(array_keys($dong));

        if ($the === []) {
            throw new RuntimeException('Chưa có thẻ từ nào của file trong database: chạy gói tu-vung trước.');
        }

        $khop = $this->khop($dong, $the);
        $this->bc->dem('the_khop', count($khop));

        $nguon = NguonMacDinh::bao(self::NGUON, false) ?? throw new RuntimeException('Không có nguồn '.self::NGUON.'.');
        $duoc = NguonMacDinh::duocXuatBan($nguon['commercial_use']);
        $ghi = $this->tuyChon['ghi'] && ! $this->tuyChon['ban_nhap'] && $duoc;
        $this->bc->nguon[] = "{$nguon['code']} (".($nguon['tao_moi'] ? ($ghi ? 'vừa tạo' : 'sẽ tạo') : 'đã có').", quyền dùng {$nguon['commercial_use']})";

        if (! $duoc) {
            $this->bc->canhBao[] = "Nguồn {$nguon['code']} có quyền dùng \"{$nguon['commercial_use']}\": không ghi.";
        } elseif ($this->tuyChon['ban_nhap']) {
            $this->bc->canhBao[] = 'Gói tu-vi ghi thẳng vào thẻ đang có, không có trạng thái chờ duyệt: --ban-nhap thì không ghi.';
        }

        if ($ghi) {
            $nguon = NguonMacDinh::bao(self::NGUON, true) ?? $nguon;
        }

        $this->nguonId = $nguon['id'];

        foreach (array_chunk($khop, self::LO, true) as $lo) {
            if ($ghi) {
                DB::transaction(fn () => $this->lam($lo, $the, true));
            } else {
                $this->lam($lo, $the, false);
            }
        }

        if (! $ghi) {
            // Chạy thử: báo cáo số sẽ ghi, không để lẫn với số đã ghi
            foreach ($this->bc->ghi as $muc => $g) {
                $this->bc->dem("{$muc} sẽ tạo", $g['tao']);
                $this->bc->dem("{$muc} sẽ sửa", $g['sua']);
            }

            $this->bc->ghi = [];

            return $this->bc;
        }

        DB::table('audit_logs')->insert([
            'actor_id' => null, 'action' => 'noi_dung.nhap_lernweb',
            'changes' => json_encode(['after' => ['goi' => 'tu-vi', 'ghi' => $this->bc->ghi]], JSON_UNESCAPED_UNICODE),
            'created_at' => $this->bay,
        ]);
        $this->bc->daGhiVao = true;

        return $this->bc;
    }

    /**
     * Thẻ từ hệ thống theo mã.
     *
     * @param  list<string>  $khoa
     * @return array<string, stdClass>
     */
    private function the(array $khoa): array
    {
        $ra = [];

        foreach (array_chunk($khoa, self::LO) as $lo) {
            foreach (DB::table('cards')->where('lang', NoiDung::LANG)->whereNull('owner_user_id')->whereIn('collection', ['vocab', 'comm'])->whereNull('deleted_at')
                ->whereIn('card_key', $lo)->get(['id', 'card_key', 'front', 'forms', 'extra', 'version']) as $t) {
                $ra[(string) $t->card_key] = $t;
            }
        }

        return $ra;
    }

    /**
     * Các dòng gắn được vào thẻ; dòng không có thẻ, hay thẻ có mặt trước khác file, thì bỏ qua và cảnh báo một câu cho mỗi loại.
     *
     * @param  array<string, DongTuVi>  $dong
     * @param  array<string, stdClass>  $the
     * @return array<string, DongTuVi>
     */
    private function khop(array $dong, array $the): array
    {
        $khop = $thieu = $lech = [];

        foreach ($dong as $k => $d) {
            if (! isset($the[$k])) {
                $thieu[] = $k;
            } elseif (trim((string) $the[$k]->front) !== $d['de']) {
                $lech[] = "{$k} ({$the[$k]->front} / {$d['de']})";
            } else {
                $khop[$k] = $d;
            }
        }

        $vd = fn (array $ds) => implode(', ', array_slice($ds, 0, 5)).(count($ds) > 5 ? '…' : '');

        if ($thieu !== []) {
            $this->bc->canhBao[] = count($thieu).' thẻ trong file chưa có trong database, bỏ qua: '.$vd($thieu);
        }

        if ($lech !== []) {
            $this->bc->canhBao[] = count($lech).' thẻ có mặt trước khác file (thẻ / file), bỏ qua: '.$vd($lech);
        }

        return $khop;
    }

    /**
     * So một lô với database, đếm, và ghi khi $ghi.
     *
     * @param  array<string, DongTuVi>  $lo
     * @param  array<string, stdClass>  $the
     */
    private function lam(array $lo, array $the, bool $ghi): void
    {
        $ids = array_map(fn (string $k) => (int) $the[$k]->id, array_keys($lo));
        $nghiaCu = $cauCu = [];

        foreach (DB::table('card_translations')->whereIn('card_id', $ids)->get(['card_id', 'lang', 'meaning', 'is_verified', 'source_id', 'updated_by']) as $n) {
            $nghiaCu[(int) $n->card_id][(string) $n->lang] = $n;
        }

        foreach (DB::table('card_examples')->whereIn('card_id', $ids)->orderBy('sort')->get(['id', 'card_id', 'sort', 'sentence', 'translations', 'source_id', 'updated_by']) as $c) {
            $cauCu[(int) $c->card_id][] = $c;
        }

        $nghiaGhi = [];
        $cauThem = [];

        foreach ($lo as $k => $d) {
            $t = $the[$k];
            $id = (int) $t->id;
            $kqNghia = $this->xemNghia($d['vi'], $nghiaCu[$id]['vi'] ?? null);
            $this->dem('nghia_vi', $kqNghia);
            $kqCau = 'giu';

            if ($d['vd'] !== null) {
                $kqCau = $this->cau($id, $d['vd'], $cauCu[$id] ?? [], $ghi, $cauThem);
                $this->dem('vi_du_vi', $kqCau);
            }

            foreach ($d['cau'] as $c) {
                $kq = $this->cauCoSan("{$k} ({$d['de']})", $c, $cauCu[$id] ?? [], $ghi);

                if ($kq !== null) {
                    $this->dem('vi_du_co_san', $kq);
                    $kqCau = $kq === 'sua' ? 'sua' : $kqCau;
                }
            }

            [$kqMeo, $extra] = self::meo($d['meo'], $t->extra);

            if ($kqMeo !== null) {
                $this->dem('meo_giong', $kqMeo);
            }

            $doiNghia = in_array($kqNghia, ['tao', 'sua'], true);

            if (! $ghi || (! $doiNghia && ! in_array($kqCau, ['tao', 'sua'], true) && ! in_array($kqMeo, ['tao', 'sua'], true))) {
                continue;
            }

            $cot = ['version' => (int) $t->version + 1, 'updated_at' => $this->bay];

            if ($doiNghia) {
                $nghiaGhi[] = ['card_id' => $id, 'lang' => 'vi', 'meaning' => $d['vi'], 'is_verified' => 0, 'source_id' => $this->nguonId, 'updated_at' => $this->bay];
                $moi = [...array_map(fn (stdClass $n) => (string) $n->meaning, $nghiaCu[$id] ?? []), 'vi' => $d['vi']];
                ksort($moi);
                $cot['search_text'] = NoiDung::chuTim((string) $t->front, $t->forms !== null ? (string) $t->forms : null, $moi);
            }

            if (in_array($kqMeo, ['tao', 'sua'], true)) {
                $cot['extra'] = $extra !== [] ? json_encode($extra, JSON_UNESCAPED_UNICODE) : null;
            }

            DB::table('cards')->where('id', $id)->update($cot);
        }

        if ($nghiaGhi !== []) {
            // note (lời giải thích) của dòng đang có giữ nguyên
            DB::table('card_translations')->upsert($nghiaGhi, ['card_id', 'lang'], ['meaning', 'is_verified', 'source_id', 'updated_at']);
        }

        if ($cauThem !== []) {
            DB::table('card_examples')->insert($cauThem);
        }
    }

    /** @return 'tao'|'sua'|'giu'|'nguoi_sua' */
    private function xemNghia(string $vi, ?stdClass $cu): string
    {
        if ($cu === null) {
            return 'tao';
        }

        if ((string) $cu->meaning === $vi) {
            return 'giu';
        }

        return (int) $cu->is_verified === 1 || $cu->updated_by !== null || ! $this->cuaGoi($cu) ? 'nguoi_sua' : 'sua';
    }

    /**
     * Câu đang có ở thẻ, chỉ gắn bản tiếng Việt. Null: thẻ không có câu này (cảnh báo).
     *
     * @param  CauTuVi  $c
     * @param  list<stdClass>  $cu
     * @return 'sua'|'giu'|'nguoi_sua'|null
     */
    private function cauCoSan(string $the, array $c, array $cu, bool $ghi): ?string
    {
        $dong = array_values(array_filter($cu, fn (stdClass $x) => self::gon((string) $x->sentence) === self::gon($c['de'])))[0] ?? null;

        if ($dong === null) {
            // Người quản trị đã sửa danh sách câu của thẻ thì câu có thể đã bỏ
            if (array_filter($cu, fn (stdClass $x) => $x->updated_by !== null) !== []) {
                return 'nguoi_sua';
            }

            $this->bc->canhBao[] = "{$the}: thẻ không có câu \"{$c['de']}\", bỏ qua bản dịch.";

            return null;
        }

        $dich = self::dich($dong);

        if (($dich['vi'] ?? '') === $c['vi']) {
            return 'giu';
        }

        if ($dong->updated_by !== null && ($dich['vi'] ?? '') !== '') {
            return 'nguoi_sua';
        }

        if ($ghi) {
            DB::table('card_examples')->where('id', $dong->id)
                ->update(['translations' => json_encode([...$dich, 'vi' => $c['vi']], JSON_UNESCAPED_UNICODE), 'updated_at' => $this->bay]);
        }

        return 'sua';
    }

    /**
     * Câu ví dụ của một thẻ: câu đã có ở thẻ (nguồn khác) thì thêm bản dịch vào câu đó; không thì một dòng riêng của gói.
     *
     * @param  CauTuVi  $vd
     * @param  list<stdClass>  $cu  câu đang có, theo sort
     * @param  list<array<string, mixed>>  $them  dòng cần thêm (gom để ghi một lần); chạy thử thì để trống
     * @return 'tao'|'sua'|'giu'|'nguoi_sua'
     */
    private function cau(int $id, array $vd, array $cu, bool $ghi, array &$them): string
    {
        $cuaGoi = array_values(array_filter($cu, fn (stdClass $c) => $this->cuaGoi($c)));
        $trung = array_values(array_filter($cu, fn (stdClass $c) => ! $this->cuaGoi($c) && self::gon((string) $c->sentence) === self::gon($vd['de'])))[0] ?? null;

        if ($trung !== null) {
            $dich = self::dich($trung);
            $moi = [...(isset($vd['en']) ? ['en' => $vd['en']] : []), ...array_filter($dich, fn (string $c) => $c !== ''), 'vi' => $vd['vi']];

            if ($moi == $dich && $cuaGoi === []) {
                return 'giu';
            }

            if ($trung->updated_by !== null && ! in_array($dich['vi'] ?? '', ['', $vd['vi']], true)) {
                return 'nguoi_sua';
            }

            if ($ghi) {
                DB::table('card_examples')->whereIn('id', array_map(fn (stdClass $c) => (int) $c->id, $cuaGoi))->delete();
                DB::table('card_examples')->where('id', $trung->id)
                    ->update(['translations' => json_encode($moi, JSON_UNESCAPED_UNICODE), 'updated_at' => $this->bay]);
            }

            return 'sua';
        }

        $dichGoi = array_diff_key($vd, ['de' => 0]);
        ksort($dichGoi);

        if ($cuaGoi !== []) {
            $c = $cuaGoi[0];

            // So không kể thứ tự khoá: MySQL xếp lại khoá của cột JSON
            if ((string) $c->sentence === $vd['de'] && self::dich($c) == $dichGoi) {
                return 'giu';
            }

            if ($c->updated_by !== null) {
                return 'nguoi_sua';
            }

            if ($ghi) {
                DB::table('card_examples')->where('id', $c->id)->update([
                    'sentence' => $vd['de'], 'translations' => json_encode($dichGoi, JSON_UNESCAPED_UNICODE), 'updated_at' => $this->bay,
                ]);
            }

            return 'sua';
        }

        // Người quản trị đã sửa danh sách câu của thẻ: có thể đã bỏ câu này, không thêm lại
        if (array_filter($cu, fn (stdClass $c) => $c->updated_by !== null) !== []) {
            return 'nguoi_sua';
        }

        $daDung = array_flip(array_map(fn (stdClass $c) => (int) $c->sort, $cu));
        $sort = 0;

        while (isset($daDung[$sort])) {
            $sort++;
        }

        if ($ghi) {
            $them[] = ['card_id' => $id, 'sort' => $sort, 'sentence' => $vd['de'], 'translations' => json_encode($dichGoi, JSON_UNESCAPED_UNICODE),
                'is_manual' => 0, 'source_id' => $this->nguonId, 'created_at' => $this->bay, 'updated_at' => $this->bay];
        }

        return 'tao';
    }

    /**
     * @param  array<string, string|bool>|null  $meo
     * @return array{0: 'tao'|'sua'|'giu'|null, 1: array<string, mixed>} kết quả (null: thẻ và file đều không có mẹo), extra mới xếp theo khoá
     */
    private static function meo(?array $meo, mixed $extra): array
    {
        $du = is_string($extra) ? json_decode($extra, true) : null;
        $du = is_array($du) ? $du : [];
        $cu = $du['gender_tip'] ?? null;

        if ($meo === null && $cu === null) {
            return [null, $du];
        }

        // So không kể thứ tự khoá: MySQL xếp lại khoá của cột JSON
        if ($cu == $meo) {
            return ['giu', $du];
        }

        unset($du['gender_tip']);

        if ($meo !== null) {
            $du['gender_tip'] = $meo;
        }

        ksort($du);

        return [$cu === null ? 'tao' : 'sua', $du];
    }

    /** @param  'tao'|'sua'|'giu'|'nguoi_sua'  $kq */
    private function dem(string $muc, string $kq): void
    {
        $this->bc->ghiNhan($muc, $kq === 'tao' ? 1 : 0, $kq === 'sua' ? 1 : 0, in_array($kq, ['giu', 'nguoi_sua'], true) ? 1 : 0);

        if ($kq === 'nguoi_sua') {
            $this->bc->dem("nguoi_sua_{$muc}");
        }
    }

    private function cuaGoi(stdClass $dong): bool
    {
        return $this->nguonId !== null && $dong->source_id !== null && (int) $dong->source_id === $this->nguonId;
    }

    /** @return array<string, string> tiếng → bản dịch của một câu ví dụ */
    private static function dich(stdClass $cau): array
    {
        $d = is_string($cau->translations) ? json_decode($cau->translations, true) : null;

        return is_array($d) ? array_filter($d, 'is_string') : [];
    }

    private static function gon(string $chu): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', $chu));
    }
}
