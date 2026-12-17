<?php

use App\Http\Controllers\CongKhaiController;
use App\Support\NgonNgu;
use Illuminate\Support\Facades\Route;

// Trang công khai cho tìm kiếm (G5 tuần 2). Nhóm middleware "cong-khai" (bootstrap/app.php): không phiên, không cookie,
// không CSRF; có giới hạn theo IP, Cache-Control và ETag. Công tắc tắt thì mọi trang 404, trừ robots.txt và bảng giá.

Route::get('robots.txt', [CongKhaiController::class, 'robots'])->name('robots');
Route::get('sitemap.xml', [CongKhaiController::class, 'sitemap'])->name('sitemap');
Route::get('sitemap-trang.xml', [CongKhaiController::class, 'sitemapTrang'])->name('sitemap.trang');
Route::get('sitemap-wort-{tieng}-{so}.xml', [CongKhaiController::class, 'sitemapTu'])
    ->whereIn('tieng', NgonNgu::giaoDien())->where('so', '[1-9][0-9]{0,3}')->name('sitemap.tu');

Route::get('{tieng}/wort/{khoa}', [CongKhaiController::class, 'tu'])
    ->whereIn('tieng', NgonNgu::giaoDien())->where('khoa', '[1-9][0-9]{0,17}(-[a-z0-9-]{1,80})?')->name('cong-khai.tu');
Route::get('{tieng}/grammatik', [CongKhaiController::class, 'mucLuc'])->whereIn('tieng', NgonNgu::giaoDien())->name('cong-khai.muc-luc');
Route::get('{tieng}/grammatik/{slug}', [CongKhaiController::class, 'bai'])
    ->whereIn('tieng', NgonNgu::giaoDien())->where('slug', '[A-Za-z0-9-]{1,160}')->name('cong-khai.bai');
Route::get('{tieng}/preise', [CongKhaiController::class, 'gia'])->whereIn('tieng', NgonNgu::giaoDien())->name('cong-khai.gia');
// Đức–Anh đợt 1: ghi nguồn và giấy phép (Wiktionary CC BY-SA 4.0…); luôn 200 như bảng giá
Route::get('{tieng}/quellen', [CongKhaiController::class, 'nguon'])->whereIn('tieng', NgonNgu::giaoDien())->name('cong-khai.nguon');
