<?php

namespace App\Http\Controllers;

use App\Support\CongKhai\CongKhai;
use App\Support\CongKhai\MucLucNguPhap;
use App\Support\Goi\Goi;
use App\Support\NgonNgu;
use App\Support\ThanhToan\CaiDatThanhToan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Trang công khai cho tìm kiếm (G5 tuần 2): trang từ, mục lục và trang bài ngữ pháp, sitemap, robots.txt;
 * bảng giá (cổng mở bán).
 * Không phiên (nhóm middleware cong-khai); HTML không có nonce, CSRF hay giờ hiện tại để ETag ổn định.
 */
class CongKhaiController extends Controller
{
    public function robots(): Response
    {
        $dong = ['User-agent: *', 'Disallow: /admin', 'Disallow: /api', 'Disallow: /app'];

        if (CongKhai::bat()) {
            $dong[] = '';
            $dong[] = 'Sitemap: '.url('/sitemap.xml');
        }

        return response(implode("\n", $dong)."\n", 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }

    public function tu(string $tieng, string $khoa): Response|RedirectResponse
    {
        abort_unless(CongKhai::bat(), 404);
        App::setLocale($tieng);
        $id = (int) Str::before($khoa, '-');
        $the = CongKhai::the($id, $tieng);
        abort_if($the === null, 404);

        $dung = CongKhai::khoaThe($id, $the['front']);

        if ($khoa !== $dung) {
            return redirect()->to(CongKhai::duongThe($tieng, $id, $the['front']), 301);
        }

        return response()->view('cong-khai.tu', ['the' => $the, 'tieng' => $tieng]);
    }

    /** Mục lục ngữ pháp; ?thema=<chủ đề> hay ?q=<chữ> thì chỉ hiện bài khớp (trang kết quả không cho máy tìm kiếm ghi). */
    public function mucLuc(Request $request, string $tieng): Response
    {
        abort_unless(CongKhai::bat(), 404);
        App::setLocale($tieng);
        $thema = $request->query('thema');
        $thema = is_string($thema) && isset(MucLucNguPhap::CHU_DE[$thema]) ? $thema : null;
        $q = $thema === null ? MucLucNguPhap::donChuTim($request->query('q')) : '';

        return response()->view('cong-khai.ngu-phap', [
            'tieng' => $tieng,
            'thema' => $thema,
            'q' => $q,
            'nhom' => $thema === null && $q === '' ? MucLucNguPhap::theoChang($tieng) : [],
            'ketQua' => $thema !== null ? MucLucNguPhap::chuDe($tieng, $thema) : ($q !== '' ? MucLucNguPhap::tim($tieng, $q) : []),
        ]);
    }

    public function bai(string $tieng, string $slug): Response
    {
        abort_unless(CongKhai::bat(), 404);
        App::setLocale($tieng);
        $bai = CongKhai::bai($slug, $tieng);
        abort_if($bai === null, 404);

        return response()->view('cong-khai.bai', ['bai' => $bai, 'tieng' => $tieng]);
    }

    /** Bảng giá (cổng mở bán 1.3): luôn 200, không theo công tắc trang công khai; chưa mở bán thì không có giá. */
    public function gia(string $tieng): Response
    {
        App::setLocale($tieng);

        return response()->view('cong-khai.gia', [
            'tieng' => $tieng,
            'bang' => Goi::bangCongKhai(),
            'hoanNgay' => (int) config('thanh-toan.hoan_ngay'),
            // Người bán không ghi ở đây nữa (người dùng 27/12/2026), chỉ còn link thông báo của Bộ Công Thương khi đã điền
            'boCongThuong' => CaiDatThanhToan::tatCa()['bct_url'],
        ]);
    }

    /**
     * Ghi nguồn (Đức–Anh đợt 1): mọi nguồn nội dung chưa xoá có lời ghi công; luôn 200, không theo công tắc trang công khai.
     */
    public function nguon(string $tieng): Response
    {
        App::setLocale($tieng);
        $ds = DB::table('content_sources')->whereNull('deleted_at')->whereNotNull('attribution')->where('attribution', '!=', '')
            ->orderBy('name')->get(['name', 'license', 'attribution', 'url']);

        return response()->view('cong-khai.nguon', ['tieng' => $tieng, 'ds' => $ds]);
    }

    public function sitemap(): Response
    {
        abort_unless(CongKhai::bat(), 404);
        $file = [url('/sitemap-trang.xml')];

        foreach (NgonNgu::giaoDien() as $l) {
            $so = (int) ceil(CongKhai::cacTheCoNghia($l)->count() / CongKhai::SITEMAP_MOI_FILE);

            for ($i = 1; $i <= $so; $i++) {
                $file[] = url("/sitemap-wort-{$l}-{$i}.xml");
            }
        }

        $xml = '';

        foreach ($file as $f) {
            $xml .= '<sitemap><loc>'.self::xml($f).'</loc></sitemap>';
        }

        return self::traXml('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'.$xml.'</sitemapindex>');
    }

    public function sitemapTrang(): Response
    {
        abort_unless(CongKhai::bat(), 404);
        $url = [];

        foreach (NgonNgu::giaoDien() as $l) {
            App::setLocale($l);
            $url[] = CongKhai::duongChu($l);
            $url[] = CongKhai::duongMucLuc($l);
            $url[] = route('cong-khai.gia', ['tieng' => $l]);

            foreach (CongKhai::mucLuc($l) as $nhom) {
                foreach ($nhom['bai'] as $b) {
                    $url[] = $b['url'];
                }
            }
        }

        return self::traXml(self::urlset(array_map(fn (string $u) => [$u, null], $url)));
    }

    public function sitemapTu(string $tieng, string $so): Response
    {
        abort_unless(CongKhai::bat(), 404);
        $trang = (int) $so;
        $the = CongKhai::cacTheCoNghia($tieng)->orderBy('cards.id')
            ->offset(($trang - 1) * CongKhai::SITEMAP_MOI_FILE)->limit(CongKhai::SITEMAP_MOI_FILE)
            ->get(['cards.id', 'cards.front', 'cards.updated_at']);
        abort_if($the->isEmpty(), 404);

        return self::traXml(self::urlset($the->map(fn ($t) => [
            CongKhai::duongThe($tieng, (int) $t->id, (string) $t->front),
            $t->updated_at !== null ? gmdate('Y-m-d', (int) $t->updated_at) : null,
        ])->all()));
    }

    /** @param  list<array{0: string, 1: string|null}>  $ds */
    private static function urlset(array $ds): string
    {
        $xml = '';

        foreach ($ds as [$loc, $ngay]) {
            $xml .= '<url><loc>'.self::xml($loc).'</loc>'.($ngay !== null ? '<lastmod>'.$ngay.'</lastmod>' : '').'</url>';
        }

        return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'.$xml.'</urlset>';
    }

    private static function xml(string $chu): string
    {
        return htmlspecialchars($chu, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }

    private static function traXml(string $than): Response
    {
        return response('<?xml version="1.0" encoding="UTF-8"?>'."\n".$than."\n", 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }
}
