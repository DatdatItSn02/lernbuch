<?php

use App\Support\Nghe\YouTube;

// G5 tuần 3, mục tự kiểm 2: mã video từ link YouTube; link khác đều null.

it('mười dạng link đúng ra đúng mã', function (string $url) {
    expect(YouTube::ma($url))->toBe('dQw4w9WgXcQ');
})->with([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com/watch?v=dQw4w9WgXcQ&t=10s',
    'http://m.youtube.com/watch?feature=x&v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=abc',
    'https://www.youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    'https://www.youtube.com/live/dQw4w9WgXcQ?feature=share',
    'https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=x',
    '  HTTPS://WWW.YOUTUBE.COM/watch?v=dQw4w9WgXcQ  ',
]);

it('link trang khác, javascript:, mã 10 hay 12 ký tự, tên miền giả, chuỗi rỗng đều null', function (string $url) {
    expect(YouTube::ma($url))->toBeNull();
})->with([
    'https://vimeo.com/123456789',
    'javascript:alert(1)',
    'https://www.youtube.com/watch?v=dQw4w9WgXc',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQQ',
    'https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ',
    'https://evil.test/?u=https://youtu.be/dQw4w9WgXcQ',
    '',
    'www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/channel/dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v[]=dQw4w9WgXcQ',
]);
