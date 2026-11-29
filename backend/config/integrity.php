<?php

return [

    /*
    |--------------------------------------------------------------------------
    | HMAC signing key for row signatures
    |--------------------------------------------------------------------------
    |
    | Keep this outside the database. Prefer a KMS-backed secret in production.
    | Generate with: php -r "echo bin2hex(random_bytes(32));"
    |
    */

    'hmac_key' => env('INTEGRITY_HMAC_KEY', ''),

    /*
    |--------------------------------------------------------------------------
    | Scheduled audit-chain verification
    |--------------------------------------------------------------------------
    */

    'verify_schedule' => env('INTEGRITY_VERIFY_SCHEDULE', 'hourly'),

];
