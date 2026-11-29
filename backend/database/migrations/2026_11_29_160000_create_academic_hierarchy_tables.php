<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('terms', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->string('name');
            $table->string('code')->unique();
            $table->date('starts_on')->nullable();
            $table->date('ends_on')->nullable();
            $table->string('status', 20)->default('draft'); // draft|active|closed
            $table->timestamps();
        });

        Schema::create('subjects', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->foreignId('term_id')->constrained()->cascadeOnDelete();
            $table->string('code');
            $table->string('name');
            $table->text('description')->nullable();
            $table->timestamps();

            $table->unique(['term_id', 'code']);
        });

        Schema::create('students', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->string('index_no')->unique();
            $table->string('full_name');
            $table->string('email')->nullable();
            $table->text('national_id')->nullable(); // encrypted
            $table->text('phone')->nullable(); // encrypted
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('subject_enrolments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('subject_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['subject_id', 'student_id']);
        });

        Schema::create('exam_types', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->foreignId('subject_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->decimal('weight_percent', 5, 2)->default(0);
            $table->boolean('requires_registration')->default(false);
            $table->timestamps();

            $table->unique(['subject_id', 'name']);
        });

        Schema::create('exams', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->foreignId('exam_type_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->date('held_on')->nullable();
            $table->string('status', 20)->default('draft');
            // draft|initiated|marking|moderation|approved|published
            $table->foreignId('initiated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('initiated_at')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();
        });

        Schema::create('exam_registrations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['exam_id', 'student_id']);
        });

        Schema::create('components', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->foreignId('exam_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('type', 30)->default('other'); // mcq|essay|structured|practical|other
            $table->unsignedInteger('sort_order')->default(0);
            $table->string('marking_status', 20)->default('pending');
            // pending|in_progress|submitted|approved|returned
            $table->timestamps();
        });

        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->foreignId('component_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('number');
            $table->decimal('max_marks', 8, 2);
            $table->string('label')->nullable();
            $table->timestamps();

            $table->unique(['component_id', 'number']);
        });

        Schema::create('marker_assignments', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->foreignId('component_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['component_id', 'user_id']);
        });

        Schema::create('marker_assignment_students', function (Blueprint $table) {
            $table->id();
            $table->foreignId('marker_assignment_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();

            $table->unique(['marker_assignment_id', 'student_id'], 'marker_assign_student_unique');
        });

        Schema::create('marks', function (Blueprint $table) {
            $table->id();
            $table->ulid('public_id')->unique();
            $table->foreignId('question_id')->constrained()->cascadeOnDelete();
            $table->foreignId('student_id')->constrained()->cascadeOnDelete();
            $table->decimal('score', 8, 2)->nullable();
            $table->foreignId('entered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('status', 20)->default('draft'); // draft|submitted|approved
            $table->timestamp('locked_at')->nullable();
            $table->foreignId('locked_by')->nullable()->constrained('users')->nullOnDelete();
            $table->char('row_signature', 64)->nullable();
            $table->timestamps();

            $table->unique(['question_id', 'student_id']);
            $table->index('status');
        });

        Schema::create('mark_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('mark_id')->constrained('marks')->cascadeOnDelete();
            $table->json('snapshot');
            $table->string('reason');
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('ip_address', 45)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index('mark_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mark_revisions');
        Schema::dropIfExists('marks');
        Schema::dropIfExists('marker_assignment_students');
        Schema::dropIfExists('marker_assignments');
        Schema::dropIfExists('questions');
        Schema::dropIfExists('components');
        Schema::dropIfExists('exam_registrations');
        Schema::dropIfExists('exams');
        Schema::dropIfExists('exam_types');
        Schema::dropIfExists('subject_enrolments');
        Schema::dropIfExists('students');
        Schema::dropIfExists('subjects');
        Schema::dropIfExists('terms');
    }
};
