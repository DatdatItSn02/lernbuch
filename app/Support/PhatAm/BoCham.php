<?php

namespace App\Support\PhatAm;

/** Bộ chấm phát âm: nhận file WAV (16 kHz, một kênh) và câu mẫu tiếng Đức, trả kết quả. Không ném lỗi: lỗi nằm trong KetQuaCham. */
interface BoCham
{
    public function cham(string $wav, string $cauMau): KetQuaCham;

    /** Nhận chữ từ ghi âm, không chấm phát âm (G5 tuần 7: bài nói). Không ném lỗi: lỗi nằm trong KetQuaNhanChu. */
    public function nhanChu(string $wav): KetQuaNhanChu;
}
