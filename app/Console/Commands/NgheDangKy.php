<?php

namespace App\Console\Commands;

use App\Support\Nghe\BaiNghe;
use App\Support\NhapLernweb\NguonMacDinh;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use JsonException;
use stdClass;

/**
 * Ghi file âm thanh đã tạo cho bài nghe nhập từ khoá học (Đức–Anh đợt 7a, docs/viec-de-en-dot-7a.md mục 5): mốc từng câu,
 * đường dẫn, giọng, rồi xuất bản (trừ --ban-nhap, hay nguồn không cho xuất bản). Dòng sai thì bỏ, báo, và trả mã lỗi; dòng
 * đúng vẫn ghi. Chạy lại cùng manifest không đổi gì.
 */
class NgheDangKy extends Command
{
    protected $signature = 'app:nghe-dang-ky {manifest : Đường dẫn manifest.jsonl} {--ban-nhap : Ghi file nhưng giữ bài ở dạng nháp}';

    protected $description = 'Ghi file âm thanh của bài nghe nhập từ khoá học (manifest.jsonl) và xuất bản bài';

    public const MAU_DUONG = '#^lernweb/[A-Za-z0-9._-]+\.(mp3|m4a|ogg|wav)$#';

    public function handle(): int
    {
        $duong = (string) $this->argument('manifest');

        if (! is_file($duong) || ! is_readable($duong)) {
            $this->components->error("Không đọc được file {$duong}.");

            return self::FAILURE;
        }

        $loi = [];
        $ghi = $giu = $xuatBan = 0;
        $bay = time();

        foreach (file($duong, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [] as $so => $chu) {
            $x = self::kiem($chu);

            if (is_string($x)) {
                $loi[] = 'dòng '.($so + 1).': '.$x;

                continue;
            }

            [$bai, $moc] = $x;
            $quyen = (string) (DB::table('content_sources')->where('id', $bai->source_id)->value('commercial_use') ?? 'unknown');
            $len = ! $this->option('ban-nhap') && NguonMacDinh::duocXuatBan($quyen);

            if (! $len && ! $this->option('ban-nhap')) {
                $this->components->warn("{$bai->code}: nguồn có quyền dùng \"{$quyen}\", giữ nháp.");
            }
            $cu = DB::table('listening_segments')->where('clip_id', $bai->id)->get(['sort', 'start_ms', 'end_ms'])->keyBy('sort');
            $giongCu = $bai->kind === 'file' && $bai->audio_path === $x[2]['path'] && (int) $bai->audio_bytes === $x[2]['bytes'] && $bai->voice === $x[2]['voice'] && (int) $bai->timed === 1
                && collect($moc)->every(fn (array $m) => isset($cu[$m['sort']]) && (int) $cu[$m['sort']]->start_ms === $m['start_ms'] && (int) $cu[$m['sort']]->end_ms === $m['end_ms'])
                && (! $len || $bai->status === 'published');

            if ($giongCu) {
                $giu++;

                continue;
            }

            DB::transaction(function () use ($bai, $moc, $x, $len, $bay): void {
                foreach ($moc as $m) {
                    DB::table('listening_segments')->where('clip_id', $bai->id)->where('sort', $m['sort'])->update(['start_ms' => $m['start_ms'], 'end_ms' => $m['end_ms']]);
                }

                DB::table('listening_clips')->where('id', $bai->id)->update([
                    // Đức–Anh đợt 7b: có file thì bài giọng máy thành bài file
                    'kind' => 'file', 'audio_path' => $x[2]['path'], 'audio_bytes' => $x[2]['bytes'], 'voice' => $x[2]['voice'], 'timed' => 1, 'updated_at' => $bay,
                    ...($len ? ['status' => 'published', 'published_at' => $bai->published_at ?? $bay] : []),
                ]);
            });
            $ghi++;

            if ($len && $bai->status !== 'published') {
                $xuatBan++;
            }
        }

        $this->line(sprintf('Đã ghi %d bài nghe (%d vừa xuất bản), %d bài không đổi, bỏ %d dòng lỗi.', $ghi, $xuatBan, $giu, count($loi)));

        foreach (array_slice($loi, 0, 20) as $l) {
            $this->components->warn($l);
        }

        return $loi === [] ? self::SUCCESS : self::FAILURE;
    }

    /**
     * Một dòng manifest đã kiểm, hoặc chuỗi lý do sai.
     *
     * @return array{0: stdClass, 1: list<array{sort: int, start_ms: int, end_ms: int}>, 2: array{path: string, bytes: int, voice: string}}|string
     */
    private static function kiem(string $chu): array|string
    {
        try {
            $x = json_decode($chu, true, 6, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return 'không phải JSON';
        }

        if (! is_array($x) || ! is_string($x['code'] ?? null) || ! is_string($x['path'] ?? null) || ! is_array($x['segments'] ?? null)) {
            return 'thiếu code, path hoặc segments';
        }

        $bai = DB::table('listening_clips')->where('code', $x['code'])->whereNull('owner_user_id')->whereNull('deleted_at')->first();

        if ($bai === null) {
            return "không có bài nghe mã {$x['code']}";
        }

        if (preg_match(self::MAU_DUONG, $x['path']) !== 1) {
            return "{$x['code']}: đường dẫn file không hợp lệ";
        }

        $o = Storage::disk(BaiNghe::O);

        if (! $o->exists($x['path'])) {
            return "{$x['code']}: không thấy file {$x['path']}";
        }

        $byte = (int) $o->size($x['path']);

        if (! is_int($x['bytes'] ?? null) || $x['bytes'] !== $byte || $byte > BaiNghe::FILE_TOI_DA_KB * 1024) {
            return "{$x['code']}: kích thước file sai hoặc quá ".BaiNghe::FILE_TOI_DA_KB.' KB';
        }

        $giong = $x['voice'] ?? null;

        if (! is_string($giong) || $giong === '' || mb_strlen($giong) > 80) {
            return "{$x['code']}: thiếu giọng hoặc tên giọng dài quá";
        }

        $dai = $x['duration_ms'] ?? null;

        if (! is_int($dai) || $dai <= 0) {
            return "{$x['code']}: thiếu duration_ms";
        }

        $soCua = DB::table('listening_segments')->where('clip_id', $bai->id)->orderBy('sort')->pluck('sort')->map(fn ($s) => (int) $s)->all();
        $moc = [];
        $truoc = 0;

        foreach ($x['segments'] as $m) {
            if (! is_array($m) || ! is_int($m['sort'] ?? null) || ! is_int($m['start_ms'] ?? null) || ! is_int($m['end_ms'] ?? null)) {
                return "{$x['code']}: mốc phải là số nguyên";
            }

            if ($m['start_ms'] < $truoc || $m['start_ms'] >= $m['end_ms'] || $m['end_ms'] > $dai) {
                return "{$x['code']}: mốc câu {$m['sort']} sai (lùi, rỗng hoặc quá độ dài file)";
            }

            $truoc = $m['end_ms'];
            $moc[] = ['sort' => $m['sort'], 'start_ms' => $m['start_ms'], 'end_ms' => $m['end_ms']];
        }

        $soMoc = array_column($moc, 'sort');
        sort($soMoc);

        if ($soMoc !== $soCua) {
            return "{$x['code']}: số câu trong manifest khác số câu của bài";
        }

        return [$bai, $moc, ['path' => $x['path'], 'bytes' => $byte, 'voice' => $giong]];
    }
}
