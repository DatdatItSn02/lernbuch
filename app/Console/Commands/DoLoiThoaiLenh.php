<?php

namespace App\Console\Commands;

use App\Support\Ai\BoNoi\ChonBoNoi;
use App\Support\Ai\TuChoiAi;
use App\Support\Nghe\DoLoiThoai;
use App\Support\Nghe\LoiThoai;
use App\Support\Nghe\PhuDe\TaiPhuDe;
use Illuminate\Console\Command;
use Illuminate\Support\Sleep;

/**
 * Đo Gemini chép lời thoại video YouTube (docs/viec-g5-le-0.md mục 1.8). Không có --chay thì chỉ liệt kê bài sẽ đo, không gọi AI.
 * Có --chay: mỗi video một lượt gọi (tính vào hạn mức ngày và 8 giờ video mỗi ngày của bậc miễn phí). Chỉ in số, không in
 * chữ nào của lời thoại (kết quả ghi vào repo công khai). Mã thoát: 0 mọi video đạt (hoặc chỉ liệt kê), 1 có video không đạt,
 * 2 sai tham số hay thiếu khoá.
 */
class DoLoiThoaiLenh extends Command
{
    protected $signature = 'app:do-loi-thoai
        {--chay : gọi AI và đo (không có thì chỉ liệt kê)}
        {--bai=* : mã bài YouTube của thư viện}
        {--video=* : mã video YouTube để đo không đối chiếu (tối đa 5)}
        {--fps= : số khung hình mỗi giây, 0,1 đến 5}
        {--den-giay= : chỉ đọc video tới giây này, 10 đến 3600}
        {--model= : model, mặc định theo Cài đặt AI (loại transcribe)}
        {--toi-da=5 : số bài tối đa}
        {--nghi=5 : số giây nghỉ giữa hai video}';

    protected $description = 'Đo Gemini chép lời thoại video YouTube (chỉ liệt kê nếu không có --chay)';

    public function handle(): int
    {
        /** @var list<string> $video */
        $video = array_values(array_filter((array) $this->option('video'), fn ($v) => is_string($v) && $v !== ''));
        $bai = array_values(array_map('intval', array_filter((array) $this->option('bai'), fn ($v) => is_string($v) && ctype_digit($v))));
        $fpsChu = $this->option('fps');
        $model = $this->option('model');
        $toiDa = (int) $this->option('toi-da');

        if (count($video) > 5 || array_filter($video, fn (string $v) => preg_match('/^[A-Za-z0-9_-]{11}$/', $v) !== 1) !== []) {
            return $this->sai('--video: tối đa 5 mã, mỗi mã đúng 11 ký tự chữ, số, - hoặc _');
        }

        if (count($bai) !== count((array) $this->option('bai'))) {
            return $this->sai('--bai: chỉ nhận số');
        }

        $fps = null;

        if (is_string($fpsChu) && $fpsChu !== '') {
            if (! is_numeric($fpsChu) || (float) $fpsChu < 0.1 || (float) $fpsChu > 5) {
                return $this->sai('--fps phải từ 0,1 đến 5');
            }

            $fps = (float) $fpsChu;
        }

        $denChu = $this->option('den-giay');
        $denGiay = null;

        if (is_string($denChu) && $denChu !== '') {
            if (! ctype_digit($denChu) || (int) $denChu < 10 || (int) $denChu > 3600) {
                return $this->sai('--den-giay phải là số giây từ 10 đến 3600');
            }

            $denGiay = (int) $denChu;
        }

        if ($model !== null && preg_match('/^[A-Za-z0-9._-]{1,60}$/', $model) !== 1) {
            return $this->sai('--model sai dạng');
        }

        if ($toiDa < 1 || $toiDa > 20) {
            return $this->sai('--toi-da phải từ 1 đến 20');
        }

        $viec = [];

        foreach (DoLoiThoai::cacBai($bai, $toiDa) as $b) {
            $viec[] = ['video' => (string) $b->video_id, 'bai' => (int) $b->id, 'so_cau' => (int) $b->segment_count];
        }

        foreach ($video as $v) {
            $viec[] = ['video' => $v, 'bai' => null, 'so_cau' => null];
        }

        if ($viec === []) {
            $this->line('Chưa có bài YouTube nào của thư viện có lời thoại kèm mốc.');

            return self::SUCCESS;
        }

        $coPhuDe = TaiPhuDe::bat();

        if (! $this->option('chay')) {
            $this->line('Nguồn phụ đề: '.($coPhuDe ? 'có' : 'không'));

            foreach ($viec as $v) {
                $this->line($v['bai'] !== null ? "bài {$v['bai']} · video {$v['video']} · {$v['so_cau']} câu" : "video {$v['video']} (không đối chiếu)");
            }

            $this->info('Chỉ liệt kê: chưa gọi AI. Thêm --chay để đo.');

            return self::SUCCESS;
        }

        $ten = ChonBoNoi::ten();

        if ($ten !== 'fake' && ChonBoNoi::khoa($ten) === '') {
            return $this->sai('Chưa có khoá AI');
        }

        $kq = [];

        foreach ($viec as $i => $v) {
            if ($i > 0) {
                Sleep::for(max(0.0, (float) $this->option('nghi')))->seconds();
            }

            $thamChieu = $v['bai'] === null && $coPhuDe ? $this->phuDe($v['video']) : null;
            $r = DoLoiThoai::do($v['video'], $v['bai'], $fps, $model, $denGiay, $thamChieu);
            $kq[] = $r;
            $this->inMot($r);

            if ($r['trang_thai'] === 'tran') {
                $this->line('Dừng: đang chạm trần AI của hệ thống.');

                break;
            }
        }

        $this->inTong($kq, count($viec));

        return count(array_filter($kq, fn ($r) => $r['trang_thai'] === 'ok')) === count($viec) ? self::SUCCESS : self::FAILURE;
    }

    /**
     * G5 tuần 4: phụ đề có sẵn của video làm câu đối chiếu; in một dòng số (không in chữ). Không lấy được thì in mã, trả null.
     *
     * @return list<array{start_ms: int, end_ms: int|null, text: string}>|null
     */
    private function phuDe(string $video): ?array
    {
        $so = fn (int|float $n) => number_format((float) $n, 0, ',', '.');

        try {
            $pd = TaiPhuDe::cau(null, $video, false);
        } catch (TuChoiAi $e) {
            $this->line("video {$video} · phụ đề: {$e->ma} (đo không đối chiếu)");

            return null;
        }

        $cau = $pd['cau'];
        $coDau = count(array_filter($cau, fn (array $c) => preg_match('/[.!?…]["\'“”’»«)\]]*$/u', $c['text']) === 1));
        $this->line("video {$video} · phụ đề {$pd['lang']} ({$pd['source']}): {$so($pd['manh'])} mảnh → {$so(count($cau))} câu · "
            ."{$so($coDau)} câu kết bằng dấu câu · câu dài nhất ".$so(max(array_map(fn (array $c) => mb_strlen($c['text']), $cau))).' ký tự');

        return $cau;
    }

    private function sai(string $chu): int
    {
        $this->error('✘ '.$chu);

        return 2;
    }

    /** @param array<string, mixed> $r */
    private function inMot(array $r): void
    {
        $so = fn (int|float $n, int $le = 0) => number_format((float) $n, $le, ',', '.');
        $fps = ($r['fps'] !== null ? 'fps '.$so((float) $r['fps'], 1) : 'fps mặc định').($r['den_giay'] !== null ? ' · tới giây '.$so((int) $r['den_giay']) : '');
        $this->line("video {$r['video']}".($r['bai'] !== null ? " (bài {$r['bai']})" : '')." · model {$r['model']} · {$fps}");
        $dong = '  trạng thái: '.$r['trang_thai'];

        if (isset($r['loai_loi'])) {
            $dong .= ' ('.$r['loai_loi'].')';
        }

        if (! empty($r['co_the_bi_cat'])) {
            $dong .= ' · có thể bị cắt';
        }

        if (isset($r['so_cau_tho'])) {
            $dong .= ' · '.$so((int) $r['so_cau_tho']).' câu thô';
        }

        if (isset($r['cho_ms'])) {
            $dong .= ' · chờ '.$so($r['cho_ms'] / 1000, 1).' giây';
        }

        $this->line($dong);

        if (isset($r['token_vao'])) {
            $this->line('  token vào '.$so((int) $r['token_vao']).' (âm thanh '.$so((int) $r['token_am_thanh']).') · token ra '.$so((int) $r['token_ra'])
                .' · chi phí quy đổi '.$so($r['chi_phi_micro'] / 1_000_000, 4).' USD');
        }

        if ($r['trang_thai'] === 'ok') {
            $this->line('  câu '.$so((int) $r['so_cau']).' · mốc cuối '.LoiThoai::moc((int) $r['moc_cuoi_ms']).' · mốc lùi '.$so((int) $r['moc_lui'])
                .' · câu dài nhất '.$so((int) $r['cau_dai_nhat']).' ký tự');
        }

        if (isset($r['doi_chieu'])) {
            $d = $r['doi_chieu'];
            $this->line('  đối chiếu với '.$so($d['cau_bai']).' câu '.($r['bai'] !== null ? 'của bài' : 'của phụ đề').' (mốc cuối '.LoiThoai::moc($d['moc_cuoi_bai_ms']).'): từ sai '.$so($d['tu_sai'] * 100, 1)
                .'% · lệch mốc trung vị '.$so($d['lech_trung_vi_ms'] / 1000, 1).' giây, 90% dưới '.$so($d['lech_90_ms'] / 1000, 1).' giây');
        }
    }

    /** @param list<array<string, mixed>> $kq */
    private function inTong(array $kq, int $tong): void
    {
        $so = fn (int|float $n, int $le = 0) => number_format((float) $n, $le, ',', '.');
        $ok = array_values(array_filter($kq, fn ($r) => $r['trang_thai'] === 'ok'));
        $cho = array_map(fn ($r) => (int) $r['cho_ms'], $ok);
        sort($cho);
        $chiPhi = array_sum(array_map(fn ($r) => (int) ($r['chi_phi_micro'] ?? 0), $kq));
        $dong = 'tổng: '.count($ok).'/'.$tong.' đạt · chi phí '.$so($chiPhi / 1_000_000, 4).' USD';

        if ($cho !== []) {
            $dong .= ' · chờ trung vị '.$so($cho[intdiv(count($cho) - 1, 2)] / 1000, 1).' giây, lâu nhất '.$so(end($cho) / 1000, 1).' giây';
            $giay = array_sum(array_map(fn ($r) => (int) $r['moc_cuoi_ms'], $ok)) / 1000;

            if ($giay > 0) {
                $dong .= ' · token vào mỗi giây video '.$so(array_sum(array_map(fn ($r) => (int) $r['token_vao'], $ok)) / $giay);
            }
        }

        $doiChieu = array_values(array_filter(array_map(fn ($r) => $r['doi_chieu']['tu_sai'] ?? null, $ok), fn ($v) => $v !== null));

        if ($doiChieu !== []) {
            $dong .= ' · từ sai trung bình '.$so(array_sum($doiChieu) / count($doiChieu) * 100, 1).'%';
        }

        $this->line($dong);
    }
}
