<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Replaced by academic hierarchy + marks tables.
 * Kept as a no-op so existing migrate history does not break mid-flight installs.
 */
return new class extends Migration
{
    public function up(): void
    {
        // Intentionally empty — see 2026_11_29_160000_* migrations.
    }

    public function down(): void
    {
        //
    }
};
