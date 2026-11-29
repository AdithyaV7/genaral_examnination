<?php

namespace Tests\Feature;

use App\Services\Integrity\AuditChain;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuditChainTest extends TestCase
{
    use RefreshDatabase;

    public function test_audit_chain_appends_and_verifies(): void
    {
        /** @var AuditChain $chain */
        $chain = app(AuditChain::class);

        $chain->append('test.created', payload: ['a' => 1]);
        $chain->append('test.updated', payload: ['a' => 2]);

        $result = $chain->verify();

        $this->assertTrue($result['valid']);
        $this->assertSame(2, $result['checked']);
    }
}
