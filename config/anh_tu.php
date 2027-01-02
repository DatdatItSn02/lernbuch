<?php

// Ảnh chụp thật cho thẻ từ (docs/ke-hoach-anh-tu-vung.md): ảnh Wikimedia CC0 / phạm vi công cộng, không hiện nguồn cho người học.
return [
    // Tổng dung lượng các file ảnh thẻ (MB): khoảng 60 KB một ảnh, nên chứa được chừng 8.000 ảnh; nâng từ 300 ngày 02/01/2027 khi thêm B1, B2
    'tran_mb' => 500,
    // Nghỉ giữa hai lần tải ảnh từ web (mili giây): Wikimedia chặn khi tải dồn
    'nghi_ms' => 400,
    // File tải về tối đa (KB), trước khi thu nhỏ
    'file_toi_da_kb' => 8192,
    // Mọi ảnh cắt về cùng một khung để màn học không nhảy (người dùng 21/12): ảnh thẻ 4:3, 640 x 480; ảnh nhỏ cho danh sách
    // vuông 96 x 96 (hiện 48px trên màn 2x). Cắt quanh điểm giữ (mặc định giữa ảnh). Không có GD thì giữ nguyên file cho cả hai.
    'rong' => 640,
    'cao' => 480,
    'vuong' => 96,
    // Chỉ nhận các giấy phép không buộc ghi tên (so đầu chuỗi, không phân biệt hoa thường)
    'giay_phep' => ['cc0', 'public domain', 'pd', 'pixabay content license'],
];
