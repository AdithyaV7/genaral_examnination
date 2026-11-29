<?php

namespace App\Console\Commands;

use App\Services\Integrity\AuditChain;
use Illuminate\Console\Command;

class VerifyAuditChainCommand extends Command
{
    protected $signature = 'integrity:verify-audit-chain';

    protected $description = 'Verify the hash-chained audit log has not been tampered with';

    public function handle(AuditChain $chain): int
    {
        $result = $chain->verify();

        if ($result['valid']) {
            $this->info("Audit chain intact ({$result['checked']} entries).");

            return self::SUCCESS;
        }

        $this->error(
            "Audit chain BROKEN at id {$result['broken_at_id']} after {$result['checked']} valid entries."
        );

        return self::FAILURE;
    }
}
