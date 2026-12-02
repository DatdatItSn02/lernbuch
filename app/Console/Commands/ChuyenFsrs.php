<?php

namespace App\Console\Commands;

use App\Support\Hoc\Fsrs;
use App\Support\Hoc\LapLich;
use App\Support\Hoc\LichOn;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Đổi lịch ôn sang FSRS-6 (G3 tuần 4, docs/viec-g3-tuan-4.md mục 1.8). Không cờ: chạy thử, chỉ đếm. --ghi: trong một
 * transaction, đổi S, D của mọi thẻ đã học còn NULL theo mức và số lần quên (Fsrs::tuMuc), bật công tắc, rồi kiểm: mức, hạn
 * ôn, số lượt, nhật ký ôn không đổi; sai một điều thì lùi hết. --tat: về 6 mức (giữ S, D đã có). Chạy lại thì không đổi gì.
 */
class ChuyenFsrs extends Command
{
    protected $signature = 'app:chuyen-fsrs {--ghi : Chuyển và bật FSRS} {--tat : Về lịch 6 mức}';

    protected $description = 'Đổi lịch ôn sang FSRS-6 (chạy thử, ghi, hoặc tắt)';

    public function handle(): int
    {
        if ($this->option('ghi') && $this->option('tat')) {
            $this->error('✘ Chọn một trong --ghi và --tat');

            return self::FAILURE;
        }

        if ($this->option('tat')) {
            LichOn::tat(null);
            self::nhatKy('hoc.tat_fsrs', ['lich' => '6muc']);
            $this->line('Lịch ôn: 6 mức.');

            return self::SUCCESS;
        }

        $tu = LichOn::fsrsTu();
        $this->line('Lịch đang dùng: '.($tu === null ? '6 mức' : 'FSRS-6 từ '.self::gio($tu)));
        $this->line(sprintf('Tiến độ: %d dòng, %d thẻ đã học', DB::table('card_progress')->count(), DB::table('card_progress')->where('box', '>=', 1)->count()));
        $can = DB::table('card_progress')->where('box', '>=', 1)->whereNull('stability')
            ->selectRaw('box, COUNT(*) AS n')->groupBy('box')->orderBy('box')->pluck('n', 'box');
        $nguoi = DB::table('card_progress')->where('box', '>=', 1)->whereNull('stability')->distinct()->count('user_id');

        foreach (range(1, LapLich::MUC_TOI_DA) as $m) {
            $this->line(sprintf('  mức %d: %d thẻ cần chuyển', $m, (int) ($can[$m] ?? 0)));
        }

        $this->line(sprintf('Cần chuyển: %d thẻ của %d người', (int) $can->sum(), $nguoi));

        if (! $this->option('ghi')) {
            $this->line('Chạy thử: không ghi gì.');

            return self::SUCCESS;
        }

        $bat = now()->getTimestamp();

        try {
            [$truoc, $sau, $doi, $moc] = DB::transaction(function () use ($bat): array {
                $truoc = self::dem($bat);
                $doi = 0;

                foreach (range(1, LapLich::MUC_TOI_DA) as $box) {
                    foreach (range(0, Fsrs::QUEN_TOI_DA) as $quen) {
                        [$s, $d] = Fsrs::tuMuc($box, $quen);
                        $q = DB::table('card_progress')->where('box', $box)->whereNull('stability');
                        $q = $quen < Fsrs::QUEN_TOI_DA ? $q->where('lapses', $quen) : $q->where('lapses', '>=', $quen);
                        $doi += $q->update(['stability' => $s, 'difficulty' => $d]);
                    }
                }

                $moc = LichOn::bat($bat, null);
                $sau = self::dem($bat);

                foreach ($truoc as $ten => $so) {
                    if ($sau[$ten] !== $so) {
                        throw new RuntimeException("{$ten} đổi từ {$so} thành {$sau[$ten]}");
                    }
                }

                if (DB::table('card_progress')->where('box', '>=', 1)->whereNull('stability')->exists()) {
                    throw new RuntimeException('còn thẻ đã học chưa có S, D');
                }

                $lech = DB::table('card_progress')->where('box', '>=', 1)->whereNotNull('stability')
                    ->whereRaw('box <> (CASE WHEN stability < 1.5 THEN 1 WHEN stability < 6.5 THEN 2 WHEN stability < 13.5 THEN 3 WHEN stability < 29.5 THEN 4 ELSE 5 END)')
                    ->count();

                if ($lech > 0) {
                    throw new RuntimeException("{$lech} thẻ có mức khác mức suy từ S");
                }

                return [$truoc, $sau, $doi, $moc];
            });
        } catch (RuntimeException $e) {
            $this->error('✘ '.$e->getMessage().'; đã lùi lại, không đổi gì');

            return self::FAILURE;
        }

        $soNguoi = $nguoi;
        self::nhatKy('hoc.chuyen_fsrs', ['tu' => $moc, 'the' => $doi, 'nguoi' => $soNguoi]);
        $this->table(['Số', 'Trước', 'Sau'], array_map(fn (string $ten) => [$ten, $truoc[$ten], $sau[$ten]], array_keys($truoc)));
        $this->line(sprintf('Đã chuyển %d thẻ của %d người. Lịch ôn: FSRS-6 từ %s.', $doi, $soNguoi, self::gio($moc)));

        return self::SUCCESS;
    }

    /** @return array<string, int> */
    private static function dem(int $luc): array
    {
        $p = DB::table('card_progress')
            ->selectRaw('COUNT(*) AS dong, COALESCE(SUM(box), 0) AS tong_muc, COALESCE(SUM(due_at), 0) AS tong_han, COALESCE(SUM(reps), 0) AS tong_luot, COALESCE(SUM(lapses), 0) AS tong_quen')
            ->first();
        $r = DB::table('review_logs')->selectRaw('COUNT(*) AS so, COALESCE(MAX(id), 0) AS cuoi')->first();

        return [
            'card_progress: số dòng' => (int) $p->dong,
            'card_progress: tổng mức' => (int) $p->tong_muc,
            'card_progress: tổng hạn ôn' => (int) $p->tong_han,
            'card_progress: tổng lượt' => (int) $p->tong_luot,
            'card_progress: tổng lần quên' => (int) $p->tong_quen,
            'thẻ đến hạn' => DB::table('card_progress')->where('box', '>', 0)->where('due_at', '<=', $luc)->count(),
            'review_logs: số dòng' => (int) $r->so,
            'review_logs: mã cuối' => (int) $r->cuoi,
        ];
    }

    /** @param  array<string, mixed>  $sau */
    private static function nhatKy(string $viec, array $sau): void
    {
        DB::table('audit_logs')->insert([
            'actor_id' => null,
            'action' => $viec,
            'changes' => json_encode(['after' => $sau], JSON_UNESCAPED_UNICODE),
            'created_at' => now()->getTimestamp(),
        ]);
    }

    private static function gio(int $luc): string
    {
        return CarbonImmutable::createFromTimestamp($luc, 'Asia/Ho_Chi_Minh')->format('d/m/Y H:i').' (giờ Việt Nam)';
    }
}
