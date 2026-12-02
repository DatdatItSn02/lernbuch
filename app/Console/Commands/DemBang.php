<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Đếm số dòng thật (COUNT(*)) của mọi bảng trong database đang nối, xếp theo tên. Dùng cho diễn tập (deploy/remote-dien-tap.sh):
 * đếm trước và sau migration, rồi so hai lần đếm. Chỉ đọc.
 */
class DemBang extends Command
{
    protected $signature = 'app:dem-bang
        {--json= : Ghi kết quả ra file JSON {bang: so}}
        {--so-voi= : File JSON của lần đếm trước: chỉ in bảng có số dòng đổi, bảng mới, bảng mất}';

    protected $description = 'Đếm số dòng của mọi bảng (chỉ đọc); so với một lần đếm trước';

    public function handle(): int
    {
        try {
            $dem = self::dem();
        } catch (Throwable) {
            $this->error('✘ Không đếm được bảng (không kết nối được database)');

            return self::FAILURE;
        }

        $json = trim((string) $this->option('json'));

        if ($json !== '' && file_put_contents($json, json_encode($dem, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)."\n") === false) {
            $this->error('✘ Không ghi được '.basename($json));

            return self::FAILURE;
        }

        $soVoi = trim((string) $this->option('so-voi'));

        if ($soVoi === '') {
            foreach ($dem as $bang => $so) {
                $this->line($bang.', '.$so);
            }

            $this->line(count($dem).' bảng, '.array_sum($dem).' dòng');

            return self::SUCCESS;
        }

        $truoc = is_file($soVoi) ? json_decode((string) file_get_contents($soVoi), true) : null;

        if (! is_array($truoc)) {
            $this->error('✘ Không đọc được lần đếm trước: '.basename($soVoi));

            return self::FAILURE;
        }

        $doi = self::soSanh(array_map('intval', $truoc), $dem);
        $this->line($doi === [] ? 'Không bảng nào đổi số dòng ('.count($dem).' bảng)' : 'Bảng đổi số dòng (trước → sau):');

        foreach ($doi as $bang => [$a, $b]) {
            $this->line(sprintf('  %s: %s → %s', $bang, $a ?? 'chưa có', $b ?? 'đã mất'));
        }

        return self::SUCCESS;
    }

    /** @return array<string, int> */
    public static function dem(): array
    {
        $bang = DB::table('information_schema.tables')->whereRaw('table_schema = database()')->where('table_type', 'BASE TABLE')
            ->selectRaw('table_name as ten')->pluck('ten')->map(fn ($t) => (string) $t)->sort()->values();
        $ra = [];

        foreach ($bang as $t) {
            $ra[$t] = DB::table($t)->count();
        }

        return $ra;
    }

    /**
     * @param  array<string, int>  $truoc
     * @param  array<string, int>  $sau
     * @return array<string, array{0: int|null, 1: int|null}>
     */
    public static function soSanh(array $truoc, array $sau): array
    {
        $ra = [];
        $tatCa = array_unique([...array_keys($truoc), ...array_keys($sau)]);
        sort($tatCa);

        foreach ($tatCa as $t) {
            $a = $truoc[$t] ?? null;
            $b = $sau[$t] ?? null;

            if ($a !== $b) {
                $ra[$t] = [$a, $b];
            }
        }

        return $ra;
    }
}
