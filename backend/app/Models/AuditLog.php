<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use RuntimeException;

/**
 * @property int $id
 * @property string $action
 * @property string|null $auditable_type
 * @property string|null $auditable_id
 * @property int|null $user_id
 * @property array<string, mixed>|null $payload
 * @property string $previous_hash
 * @property string $hash
 * @property Carbon $created_at
 */
class AuditLog extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'action',
        'auditable_type',
        'auditable_id',
        'user_id',
        'payload',
        'previous_hash',
        'hash',
        'ip_address',
        'user_agent',
        'created_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'created_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::updating(function (): never {
            throw new RuntimeException('Audit logs are immutable and cannot be updated.');
        });

        static::deleting(function (): never {
            throw new RuntimeException('Audit logs are immutable and cannot be deleted.');
        });
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
