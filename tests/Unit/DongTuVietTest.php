<?php

use App\Support\NhapLernweb\DocDongTuVi;

// Bản tiếng Việt của động từ (docs/viec-moi-tieng.md, bước 6)

function tepDongTuViet(string ...$dong): string
{
    $d = sys_get_temp_dir().'/dtv-'.uniqid();
    mkdir($d);
    file_put_contents("{$d}/dong-tu.jsonl", implode("\n", $dong)."\n");

    return $d;
}

it('file thật: đủ 935 động từ, mỗi động từ có nghĩa và bản dịch của câu ví dụ khác câu tiếng Đức', function () {
    $ds = DocDongTuVi::doc(__DIR__.'/../../database/data/lernweb-vi');

    expect($ds)->toHaveCount(935)->toHaveKey('V-0001')->toHaveKey('V-0935')
        ->and(array_filter($ds, fn (array $d) => $d['vd']['vi'] === $d['vd']['de'] || $d['vi'] === $d['de']))->toBe([])
        ->and($ds['V-0149'])->toMatchArray(['de' => 'lesen', 'vi' => 'đọc']);
});

it('không đặt đường dẫn thì rỗng; thiếu file thì dừng', function () {
    expect(DocDongTuVi::doc(null))->toBe([])->and(DocDongTuVi::doc(''))->toBe([])
        ->and(fn () => DocDongTuVi::doc('/khong/co'))->toThrow(RuntimeException::class, 'dong-tu.jsonl');
});

it('dòng hỏng thì dừng, báo số dòng', function (string $dong, string $loi) {
    $tot = '{"k":"V-0001","de":"lesen","vi":"đọc","vd":{"de":"Ich lese.","vi":"Tôi đọc."}}';

    expect(fn () => DocDongTuVi::doc(tepDongTuViet($tot, $dong)))->toThrow(RuntimeException::class, "dòng 2: {$loi}");
})->with([
    'không phải JSON' => ['{hỏng', 'không đọc được JSON'],
    'mã trùng' => ['{"k":"V-0001","de":"lesen","vi":"đọc","vd":{"de":"a","vi":"b"}}', 'mã trùng'],
    'mã sai dạng' => ['{"k":"lw-v-1","de":"lesen","vi":"đọc","vd":{"de":"a","vi":"b"}}', 'k không phải mã động từ'],
    'thiếu nghĩa' => ['{"k":"V-0002","de":"lesen","vi":"","vd":{"de":"a","vi":"b"}}', 'thiếu de hay vi'],
    'câu thiếu bản dịch' => ['{"k":"V-0002","de":"lesen","vi":"đọc","vd":{"de":"a"}}', 'vd phải có de và vi'],
    'trường lạ' => ['{"k":"V-0002","de":"lesen","vi":"đọc","vd":{"de":"a","vi":"b"},"x":1}', 'chỉ nhận'],
]);
