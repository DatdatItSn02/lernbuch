<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Liên kết đăng nhập ngoài (social_accounts), G3 tuần 8 chỉ có Google.
 *
 * @property int $id
 * @property int $user_id
 * @property string $provider
 * @property string $provider_user_id
 * @property string|null $email
 */
class SocialAccount extends Model
{
    protected $dateFormat = 'U';

    protected $fillable = ['user_id', 'provider', 'provider_user_id', 'email'];
}
