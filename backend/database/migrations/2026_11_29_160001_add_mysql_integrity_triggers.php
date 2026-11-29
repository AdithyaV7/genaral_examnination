<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        DB::unprepared('DROP TRIGGER IF EXISTS audit_logs_block_update');
        DB::unprepared('DROP TRIGGER IF EXISTS audit_logs_block_delete');
        DB::unprepared('DROP TRIGGER IF EXISTS mark_revisions_block_update');
        DB::unprepared('DROP TRIGGER IF EXISTS mark_revisions_block_delete');

        DB::unprepared(<<<'SQL'
            CREATE TRIGGER audit_logs_block_update
            BEFORE UPDATE ON audit_logs
            FOR EACH ROW
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs rows are immutable'
        SQL);

        DB::unprepared(<<<'SQL'
            CREATE TRIGGER audit_logs_block_delete
            BEFORE DELETE ON audit_logs
            FOR EACH ROW
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs rows are immutable'
        SQL);

        DB::unprepared(<<<'SQL'
            CREATE TRIGGER mark_revisions_block_update
            BEFORE UPDATE ON mark_revisions
            FOR EACH ROW
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'mark_revisions rows are immutable'
        SQL);

        DB::unprepared(<<<'SQL'
            CREATE TRIGGER mark_revisions_block_delete
            BEFORE DELETE ON mark_revisions
            FOR EACH ROW
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'mark_revisions rows are immutable'
        SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        DB::unprepared('DROP TRIGGER IF EXISTS audit_logs_block_update');
        DB::unprepared('DROP TRIGGER IF EXISTS audit_logs_block_delete');
        DB::unprepared('DROP TRIGGER IF EXISTS mark_revisions_block_update');
        DB::unprepared('DROP TRIGGER IF EXISTS mark_revisions_block_delete');
    }
};
