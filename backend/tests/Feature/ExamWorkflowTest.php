<?php

namespace Tests\Feature;

use App\Models\Component;
use App\Models\Exam;
use App\Models\ExamType;
use App\Models\Question;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Term;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ExamWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $officer;

    private User $marker;

    private User $moderator;

    private Exam $exam;

    private Component $component;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(RolePermissionSeeder::class);

        $this->officer = User::factory()->create([
            'email' => 'officer@test.local',
            'password' => Hash::make('password'),
        ]);
        $this->officer->assignRole('exam_officer');

        $this->marker = User::factory()->create([
            'email' => 'marker@test.local',
            'password' => Hash::make('password'),
        ]);
        $this->marker->assignRole('examiner');

        $this->moderator = User::factory()->create([
            'email' => 'mod@test.local',
            'password' => Hash::make('password'),
        ]);
        $this->moderator->assignRole('moderator');

        $term = Term::query()->create([
            'name' => 'Test Term',
            'code' => 'T1',
            'status' => 'active',
        ]);

        $subject = Subject::query()->create([
            'term_id' => $term->id,
            'code' => 'SUB1',
            'name' => 'Subject One',
        ]);

        $student = Student::query()->create([
            'index_no' => 'X001',
            'full_name' => 'Test Student',
            'is_active' => true,
        ]);
        $subject->students()->attach($student->id);

        $type = ExamType::query()->create([
            'subject_id' => $subject->id,
            'name' => 'Mid',
            'weight_percent' => 40,
            'requires_registration' => false,
        ]);

        $this->exam = Exam::query()->create([
            'exam_type_id' => $type->id,
            'title' => 'Mid Exam',
            'status' => Exam::STATUS_DRAFT,
        ]);

        $this->component = Component::query()->create([
            'exam_id' => $this->exam->id,
            'name' => 'MCQ',
            'type' => 'mcq',
            'sort_order' => 1,
        ]);

        Question::query()->create([
            'component_id' => $this->component->id,
            'number' => 1,
            'max_marks' => 5,
            'label' => 'Q1',
        ]);
    }

    public function test_initiate_requires_candidates_and_questions(): void
    {
        $emptyExam = Exam::query()->create([
            'exam_type_id' => $this->exam->exam_type_id,
            'title' => 'Empty',
            'status' => Exam::STATUS_DRAFT,
        ]);

        $this->actingAs($this->officer)
            ->postJson("/api/v1/exams/{$emptyExam->public_id}/initiate")
            ->assertStatus(422);
    }

    public function test_full_initiate_assign_and_open_marking(): void
    {
        $this->actingAs($this->officer)
            ->postJson("/api/v1/exams/{$this->exam->public_id}/initiate")
            ->assertOk()
            ->assertJsonPath('data.status', Exam::STATUS_INITIATED);

        $this->actingAs($this->officer)
            ->postJson("/api/v1/components/{$this->component->public_id}/markers", [
                'user_id' => $this->marker->ulid,
            ])
            ->assertSuccessful();

        $this->actingAs($this->officer)
            ->postJson("/api/v1/exams/{$this->exam->public_id}/open-marking")
            ->assertOk()
            ->assertJsonPath('data.status', Exam::STATUS_MARKING);
    }

    public function test_candidates_use_subject_enrolment_when_registration_not_required(): void
    {
        $this->actingAs($this->officer)
            ->getJson("/api/v1/exams/{$this->exam->public_id}/candidates")
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_marker_cannot_exceed_max_marks(): void
    {
        $this->actingAs($this->officer)->postJson("/api/v1/exams/{$this->exam->public_id}/initiate");
        $this->actingAs($this->officer)->postJson("/api/v1/components/{$this->component->public_id}/markers", [
            'user_id' => $this->marker->ulid,
        ]);
        $this->actingAs($this->officer)->postJson("/api/v1/exams/{$this->exam->public_id}/open-marking");

        $question = $this->component->questions()->first();
        $student = Student::query()->first();

        $this->actingAs($this->marker)
            ->putJson("/api/v1/components/{$this->component->public_id}/marks", [
                'marks' => [[
                    'question_id' => $question->public_id,
                    'student_id' => $student->public_id,
                    'score' => 99,
                ]],
            ])
            ->assertStatus(422);
    }
}
