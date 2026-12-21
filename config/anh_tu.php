<?php

// Ảnh chụp thật cho thẻ từ (docs/ke-hoach-anh-tu-vung.md): ảnh Wikimedia CC0 / phạm vi công cộng, không hiện nguồn cho người học.
return [
    // Tổng dung lượng các file ảnh thẻ (MB); máy chủ alwaysdata Free có 1 GB cho mọi thứ, ảnh mỗi ngày đã có trần 200 MB riêng
    'tran_mb' => 100,
    // File tải về tối đa (KB), trước khi thu nhỏ
    'file_toi_da_kb' => 8192,
    // Bề rộng lưu (px); có GD thì thu nhỏ về cỡ này, không có GD thì giữ nguyên file
    'rong' => 480,
    // Chỉ nhận các giấy phép không buộc ghi tên (so đầu chuỗi, không phân biệt hoa thường)
    'giay_phep' => ['cc0', 'public domain', 'pd'],
];
