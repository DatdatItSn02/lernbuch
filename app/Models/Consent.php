<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Bằng chứng đồng ý (consents): mỗi lần đồng ý hay rút là một dòng mới, không sửa dòng cũ.
 *
 * @property int $id
 * @property int $user_id
 * @property string $kind
 * @property string $document_version
 * @property bool $granted
 */
class Consent extends Model
{
    public const UPDATED_AT = null;

    protected $dateFormat = 'U';

    protected $fillable = ['user_id', 'kind', 'document_version', 'granted', 'source', 'ip'];

    protected function casts(): array
    {
        return ['granted' => 'boolean'];
    }
}
