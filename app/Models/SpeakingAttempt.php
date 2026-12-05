<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Một lượt nói theo đề (G5 tuần 7) và kết quả chấm; không giữ file ghi âm. */
class SpeakingAttempt extends Model
{
    protected $table = 'speaking_attempts';

    protected $dateFormat = 'U';

    public $timestamps = false;

    protected $guarded = ['id'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['result' => 'array'];
    }
}
