<?php

namespace Tests\Unit;

use App\Services\Integrity\HmacSigner;
use PHPUnit\Framework\TestCase;

class HmacSignerTest extends TestCase
{
    public function test_signs_and_verifies_payload(): void
    {
        $signer = new HmacSigner('test-key-not-for-production');

        $payload = ['score' => '75.50', 'status' => 'approved'];
        $signature = $signer->sign($payload);

        $this->assertTrue($signer->verify($payload, $signature));
        $this->assertFalse($signer->verify(['score' => '99.00', 'status' => 'approved'], $signature));
    }
}
