<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * Bài nghe nhập từ khoá học còn thiếu file âm thanh (Đức–Anh đợt 7a, docs/viec-de-en-dot-7a.md mục 5): mỗi bài một dòng JSON
 * {code, level, segments: [{sort, speaker, text}]} ra stdout để bên tạo âm thanh đọc; số liệu ra stderr.
 */
class NgheCanTao extends Command
{
    protected $signature = 'app:nghe-can-tao {--tat-ca : Cả bài đã có file} {--gioi-han=0 : Chỉ lấy chừng này bài (0 là tất cả)}';

    protected $description = 'In bài nghe nhập từ khoá học chưa có âm thanh (JSON mỗi dòng) để tạo file';

    public function handle(): int
    {
        $gioiHan = max(0, (int) $this->option('gioi-han'));
        $q = DB::table('listening_clips')->whereNull('owner_user_id')->whereNotNull('code')->whereNull('deleted_at')->where('segment_count', '>', 0)
            ->orderBy('sort')->orderBy('id');

        if (! $this->option('tat-ca')) {
            $q->whereNull('audio_path');
        }

        $tong = 0;
        $cau = 0;

        foreach ($q->get(['id', 'code', 'level'])->chunk(100) as $lo) {
            $theoBai = DB::table('listening_segments')->whereIn('clip_id', $lo->pluck('id')->all())->orderBy('sort')
                ->get(['clip_id', 'sort', 'speaker', 'text'])->groupBy('clip_id');

            foreach ($lo as $b) {
                if ($gioiHan > 0 && $tong >= $gioiHan) {
                    break 2;
                }

                $ds = ($theoBai[$b->id] ?? collect())->map(fn ($c) => ['sort' => (int) $c->sort, 'speaker' => $c->speaker, 'text' => (string) $c->text])->values()->all();
                $this->output->writeln(json_encode(['code' => (string) $b->code, 'level' => $b->level !== null ? (int) $b->level : null, 'segments' => $ds],
                    JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), OutputInterface::OUTPUT_RAW);
                $tong++;
                $cau += count($ds);
            }
        }

        fwrite(STDERR, sprintf("%d bài nghe, %d câu cần tạo âm thanh.\n", $tong, $cau));

        return self::SUCCESS;
    }
}
