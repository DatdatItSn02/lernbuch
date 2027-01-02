<?php

// Nhập dữ liệu Lernweb Đức–Anh một lần đủ các gói (docs/viec-de-en-dot-9.md): app:nhap-lernweb-tat-ca.
// goc: thư mục gốc trên máy chủ (mặc định ~/lernbuch/shared/lernweb). mong_doi: số đọc được trên dữ liệu thật của người dùng
// (đếm 16 đến 18/12, file việc đợt 1 đến 8 và 7a); khoá trong mỗi gói là tên mục của báo cáo, "tong:<tiền tố>" là tổng mọi mục
// bắt đầu bằng tiền tố đó (so đúng từng ký tự, kể cả dấu cách).
return [
    'goc' => env('LERNWEB_GOC'),

    // Sửa nội dung khoá học đã duyệt (docs/viec-hoan-thien-a1-a2.md chặng 2), đè lên dữ liệu gốc lúc nhập gói khoa-hoc
    'sua' => dirname(__DIR__).'/database/data/lernweb-sua.json',

    // Lời giải thích của câu bài tập khoá học (tiếng Anh, hiện sau khi trả lời); bản tiếng Việt ở ban-dich/vi/giai-thich.jsonl
    'giai_thich' => dirname(__DIR__).'/database/data/lernweb-giai-thich.json',

    // Sửa nghĩa tiếng Anh, ghi chú, câu ví dụ của thẻ từ và thẻ mẫu giới từ (docs/viec-moi-tieng.md), đè lên dữ liệu gốc lúc nhập gói tu-vung, cum-tu
    'sua_tu' => dirname(__DIR__).'/database/data/lernweb-tu-sua.json',

    // Nghĩa tiếng Việt, câu ví dụ, mẹo giống từ của thẻ từ khoá học (cùng file việc, chặng 3): thư mục các file tu-*.jsonl của gói tu-vi
    'vi' => dirname(__DIR__).'/database/data/lernweb-vi',

    // Bản dịch của nội dung soạn bằng tiếng Anh (docs/viec-moi-tieng.md bước 4 và 5): thư mục có một thư mục con cho mỗi tiếng (vi). Gói ban-dich
    // ghi vào database; tên chủ đề, chương, bài ngữ pháp bằng tiếng Việt lấy từ đây lúc nhập
    'ban_dich' => dirname(__DIR__).'/database/data/ban-dich',

    // Nội dung ngắn soạn thêm (docs/viec-giai-thich.md đợt 3): bài mở đầu, bài đọc nhanh, hội thoại đời thường, gói bo-sung
    'bo_sung' => dirname(__DIR__).'/database/data/lernweb-bo-sung.json',
    // Từ khó được tô trong bài đọc (docs/viec-tu-kho-bai-doc.md); thư mục nguồn có tu-kho.json cạnh lesen.json thì dùng file đó
    'tu_kho' => dirname(__DIR__).'/database/data/tu-kho-bai-doc.json',

    // Lộ trình học đợt 3: phần trăm câu đúng (lần trả lời gần nhất của từng câu) để bài tự kiểm cuối chương đạt
    'diem_dat' => 70,

    // Lộ trình học đợt 4: bài kiểm tra xếp trình độ, số câu mỗi cấp và phần trăm đúng để coi là vững
    'xep_trinh_do' => ['cau' => 8, 'dat' => 75],

    'mong_doi' => [
        // sua_tu: số thẻ được sửa theo database/data/lernweb-tu-sua.json (docs/viec-moi-tieng.md)
        'tu-vung' => ['doc' => 8495, 'sua_tu' => 77],
        // Đức–Anh đợt 10 (docs/viec-de-en-dot-10.md mục 6): nghĩa reference của Wortschatz V6
        'tu-chu-de' => ['doc' => 6509, 'bo_trung' => 21, 'chu_de_nho' => 195, 'sua_tu' => 1],
        // Đức–Anh đợt 11 (docs/viec-de-en-dot-11.md mục 6)
        'cum-tu' => ['cau' => 856, 'chu_de_cau' => 41, 'dong_tu' => 935, 'dong_tu_vi' => 935, 'dong_tu_vi_du_vi' => 935, 'dong_tu_noi_the' => 613, 'mau' => 225, 'the_nhan_mau' => 121, 'mau_khong_noi_the' => 109, 'sua_tu' => 3],
        // Hoàn thiện A1, A2 chặng 3
        'tu-vi' => ['dong' => 16064, 'cau' => 2347, 'cau_co_san' => 16163, 'meo' => 733, 'the_khop' => 16064],
        'khoa-hoc' => [
            'chuong' => 72, 'phan' => 577, 'bai_ngu_phap' => 216, 'bo' => 720, 'bo_co_ngu_canh' => 152, 'bo_co_loi_thoai' => 72,
            'cau_tu_cham' => 2200, 'tong:cau ' => 13474,
            // Hoàn thiện A1, A2 chặng 2
            'sua_cau' => 149, 'sua_bo_bai' => 18, 'sua_doan' => 39, 'cau_an' => 5,
            // Lời giải thích sau khi trả lời (docs/viec-giai-thich.md)
            'giai_thich' => 415,
        ],
        // tu_kho: chỗ được tô trong bài, tu_kho_them: mục bảng từ viết thêm (docs/viec-tu-kho-bai-doc.md)
        'doc' => ['bai' => 100, 'muc_tu' => 4924, 'tu_kho' => 2439, 'tu_kho_them' => 195, 'muc_tu_co_dinh_nghia' => 591, 'tong:cau ' => 2454],
        'viet' => [
            'bang_tieu_chi' => 16, 'de' => 97, 'bo_dich' => 60, 'cau_dich' => 3000, 'de_luyen' => 90, 'phan_de_luyen' => 195,
        ],
        'noi' => [
            'cau' => 7000, 'nhom_cau' => 60, 'bang_tieu_chi' => 6, 'bang_thi_noi' => 6, 'dong_diem_thi_noi' => 50, 'de_dai' => 150,
            'bo_de' => 60, 'phan' => 150, 'bo_de_co_bang' => 60,
        ],
        'nghe' => [
            'bai_nghe' => 288, 'luot_loi' => 3317, 'luot_tach' => 12, 'cau_nghe' => 3329, 'nguoi_noi' => 161, 'bo_noi_bai_nghe' => 72,
            'khoi_noi_bai_nghe' => 288,
        ],
        'bo-sung' => ['cau_bat_dau' => 20, 'bai_doc' => 13, 'bai_nghe' => 17, 'cau_nghe' => 68, 'tu_kho' => 42],
        // docs/viec-moi-tieng.md bước 4, 5: số mảnh có bản dịch
        'ban-dich' => ['manh_vi' => 35129],
    ],
];
