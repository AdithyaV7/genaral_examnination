<?php

namespace App\Models\Concerns;

use App\Services\Integrity\AuditChain;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Append-only revision pattern for sensitive records (marks, attendance).
 *
 * Models using this trait must define:
 * - revisionModel(): class-string of the revision Eloquent model
 * - revisionForeignKey(): string foreign key on the revision table
 * - revisionSnapshot(): array of fields to store in each revision
 */
trait HasRevisions
{
    abstract protected function revisionModel(): string;

    abstract protected function revisionForeignKey(): string;

    /**
     * @return array<string, mixed>
     */
    abstract protected function revisionSnapshot(): array;

    public function isLocked(): bool
    {
        return $this->locked_at !== null;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    public function revise(array $attributes, string $reason): Model
    {
        if ($this->isLocked()) {
            throw new RuntimeException('Locked records cannot be revised until unlocked by a moderator.');
        }

        return DB::transaction(function () use ($attributes, $reason) {
            $this->fill($attributes);
            $this->save();

            $revisionClass = $this->revisionModel();
            $revision = $revisionClass::query()->create([
                $this->revisionForeignKey() => $this->getKey(),
                'snapshot' => $this->revisionSnapshot(),
                'reason' => $reason,
                'user_id' => Auth::id(),
                'ip_address' => request()->ip(),
                'created_at' => now(),
            ]);

            app(AuditChain::class)->append(
                action: class_basename($this).'.revised',
                auditableType: $this->getMorphClass(),
                auditableId: (string) $this->getKey(),
                payload: [
                    'reason' => $reason,
                    'snapshot' => $this->revisionSnapshot(),
                ],
                userId: Auth::id(),
            );

            return $revision;
        });
    }

    public function lock(?int $byUserId = null): void
    {
        if ($this->isLocked()) {
            return;
        }

        $this->forceFill([
            'locked_at' => now(),
            'locked_by' => $byUserId ?? Auth::id(),
        ])->save();

        app(AuditChain::class)->append(
            action: class_basename($this).'.locked',
            auditableType: $this->getMorphClass(),
            auditableId: (string) $this->getKey(),
            payload: ['locked_by' => $byUserId ?? Auth::id()],
            userId: $byUserId ?? Auth::id(),
        );
    }

    /**
     * @return HasMany<Model, $this>
     */
    public function revisions(): HasMany
    {
        return $this->hasMany($this->revisionModel(), $this->revisionForeignKey());
    }
}
