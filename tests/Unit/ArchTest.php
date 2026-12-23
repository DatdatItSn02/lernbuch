<?php

arch('không để lại hàm gỡ lỗi')
    ->expect(['dd', 'dump', 'ray', 'var_dump', 'print_r'])
    ->not->toBeUsed();

arch('model nằm trong App\Models hoặc module')
    ->expect('App\Models')
    ->toExtend('Illuminate\Database\Eloquent\Model');

// Lý do của ngoại lệ PKSA-fzw3-cjhk-3239 ở composer.json (config.audit.ignore): lỗ hổng chỉ nằm ở phần đọc file bảng tính của
// openspout. Test này hỏng nghĩa là app bắt đầu đọc file người khác gửi lên: gỡ ngoại lệ hoặc nâng openspout trước.
arch('app không đọc file ODS, XLSX bằng openspout')
    ->expect('App')
    ->not->toUse(['OpenSpout\Reader', 'Filament\Actions\ImportAction']);
