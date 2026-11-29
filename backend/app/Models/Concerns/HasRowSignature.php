<?php

namespace App\Models\Concerns;

use App\Services\Integrity\HmacSigner;

/**
 * HMAC row signatures for detecting out-of-band database tampering.
 *
 * Models must implement signaturePayload(): array of fields included in the HMAC.
 */
trait HasRowSignature
{
    abstract protected function signaturePayload(): array;

    public function refreshSignature(): void
    {
        $this->forceFill([
            'row_signature' => app(HmacSigner::class)->sign($this->signaturePayload()),
        ])->saveQuietly();
    }

    public function signatureIsValid(): bool
    {
        if (empty($this->row_signature)) {
            return false;
        }

        return app(HmacSigner::class)->verify(
            $this->signaturePayload(),
            $this->row_signature,
        );
    }

    protected static function bootHasRowSignature(): void
    {
        static::saved(function ($model): void {
            if ($model->wasChanged(array_keys($model->signaturePayload())) || empty($model->row_signature)) {
                $model->refreshSignature();
            }
        });
    }
}
