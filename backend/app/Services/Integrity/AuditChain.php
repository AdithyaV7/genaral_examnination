<?php

namespace App\Services\Integrity;

use App\Models\AuditLog;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class AuditChain
{
    /**
     * @param  array<string, mixed>  $payload
     */
    public function append(
        string $action,
        ?string $auditableType = null,
        ?string $auditableId = null,
        array $payload = [],
        ?int $userId = null,
    ): AuditLog {
        return DB::transaction(function () use ($action, $auditableType, $auditableId, $payload, $userId) {
            $previous = AuditLog::query()
                ->lockForUpdate()
                ->latest('id')
                ->first();

            $previousHash = $previous instanceof AuditLog ? $previous->hash : str_repeat('0', 64);
            $createdAt = now();

            $body = [
                'action' => $action,
                'auditable_type' => $auditableType,
                'auditable_id' => $auditableId,
                'user_id' => $userId,
                'payload' => $payload,
                'previous_hash' => $previousHash,
                'created_at' => $createdAt->toIso8601String(),
            ];

            $hash = hash('sha256', json_encode($body, JSON_THROW_ON_ERROR));

            $request = request();

            return AuditLog::query()->create([
                'action' => $action,
                'auditable_type' => $auditableType,
                'auditable_id' => $auditableId,
                'user_id' => $userId,
                'payload' => $payload,
                'previous_hash' => $previousHash,
                'hash' => $hash,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'created_at' => $createdAt,
            ]);
        });
    }

    /**
     * @return array{valid: bool, checked: int, broken_at_id: int|null}
     */
    public function verify(): array
    {
        $previousHash = str_repeat('0', 64);
        $checked = 0;

        foreach (AuditLog::query()->orderBy('id')->cursor() as $entry) {
            $body = [
                'action' => $entry->action,
                'auditable_type' => $entry->auditable_type,
                'auditable_id' => $entry->auditable_id,
                'user_id' => $entry->user_id,
                'payload' => $entry->payload,
                'previous_hash' => $entry->previous_hash,
                'created_at' => $entry->created_at->toIso8601String(),
            ];

            $expected = hash('sha256', json_encode($body, JSON_THROW_ON_ERROR));

            if ($entry->previous_hash !== $previousHash || ! hash_equals($expected, $entry->hash)) {
                return [
                    'valid' => false,
                    'checked' => $checked,
                    'broken_at_id' => $entry->id,
                ];
            }

            $previousHash = $entry->hash;
            $checked++;
        }

        return [
            'valid' => true,
            'checked' => $checked,
            'broken_at_id' => null,
        ];
    }

    public function assertIntact(): void
    {
        $result = $this->verify();

        if (! $result['valid']) {
            throw new RuntimeException(
                "Audit chain broken at id {$result['broken_at_id']} after {$result['checked']} entries."
            );
        }
    }
}
