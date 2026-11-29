<?php

namespace App\Services\Integrity;

use InvalidArgumentException;

class HmacSigner
{
    public function __construct(
        private readonly ?string $key = null,
    ) {}

    /**
     * @param  array<string, mixed>  $payload
     */
    public function sign(array $payload): string
    {
        ksort($payload);

        return hash_hmac(
            'sha256',
            json_encode($payload, JSON_THROW_ON_ERROR),
            $this->signingKey(),
        );
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    public function verify(array $payload, string $signature): bool
    {
        return hash_equals($this->sign($payload), $signature);
    }

    private function signingKey(): string
    {
        $key = $this->key ?? (string) config('integrity.hmac_key');

        if ($key === '') {
            throw new InvalidArgumentException(
                'INTEGRITY_HMAC_KEY is not configured. Set it in your environment.'
            );
        }

        return $key;
    }
}
