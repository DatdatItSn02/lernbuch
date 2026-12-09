<?php

namespace App\Http\Controllers;

use App\Support\ThanhToan\CaiDatThanhToan;
use Illuminate\Support\Facades\App;
use Illuminate\View\View;

/** Điều khoản và Quyền riêng tư (G3 tuần 8): mỗi tiếng giao diện một bản; tiếng chưa có bản thì dùng tiếng Anh. */
class PhapLyController extends Controller
{
    public function dieuKhoan(): View
    {
        return $this->trang('dieu-khoan');
    }

    public function riengTu(): View
    {
        return $this->trang('quyen-rieng-tu');
    }

    private function trang(string $ten): View
    {
        $tieng = App::getLocale() === 'vi' ? 'vi' : 'en';

        return view('phap-ly.'.$tieng.'.'.$ten, [
            'phienBan' => (string) config('phap_ly.phien_ban'),
            'nhap' => (bool) config('phap_ly.nhap'),
            'lienHe' => (string) config('phap_ly.lien_he'),
            'choXoa' => (int) config('phap_ly.cho_xoa_ngay'),
            'nguoiBan' => CaiDatThanhToan::nguoiBan(),
            'hoanNgay' => (int) config('thanh-toan.hoan_ngay'),
        ]);
    }
}
