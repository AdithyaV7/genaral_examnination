<?php

namespace Database\Seeders;

use App\Models\Component;
use App\Models\Exam;
use App\Models\ExamType;
use App\Models\Question;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Term;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $officer = User::query()->firstOrCreate(
            ['email' => 'officer@exam.local'],
            [
                'name' => 'Exam Officer',
                'password' => Hash::make('ChangeMeNow!123'),
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );
        $officer->syncRoles(['exam_officer']);

        $marker = User::query()->firstOrCreate(
            ['email' => 'marker@exam.local'],
            [
                'name' => 'Lead Marker',
                'password' => Hash::make('ChangeMeNow!123'),
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );
        $marker->syncRoles(['examiner']);

        $moderator = User::query()->firstOrCreate(
            ['email' => 'moderator@exam.local'],
            [
                'name' => 'Moderator',
                'password' => Hash::make('ChangeMeNow!123'),
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );
        $moderator->syncRoles(['moderator']);

        $term = Term::query()->firstOrCreate(
            ['code' => '2026-S1'],
            [
                'name' => 'Semester 1 2026',
                'starts_on' => '2026-01-01',
                'ends_on' => '2026-06-30',
                'status' => 'active',
            ],
        );

        $subject = Subject::query()->firstOrCreate(
            ['term_id' => $term->id, 'code' => 'CS101'],
            [
                'name' => 'Introduction to Computing',
                'description' => 'Core first-year computing subject',
            ],
        );

        $students = collect([
            ['index_no' => 'S001', 'full_name' => 'Amina Perera', 'email' => 'amina@student.local'],
            ['index_no' => 'S002', 'full_name' => 'Bimal Fernando', 'email' => 'bimal@student.local'],
            ['index_no' => 'S003', 'full_name' => 'Chamari Silva', 'email' => 'chamari@student.local'],
        ])->map(fn (array $data) => Student::query()->firstOrCreate(
            ['index_no' => $data['index_no']],
            $data + ['is_active' => true],
        ));

        $subject->students()->syncWithoutDetaching($students->pluck('id'));

        $finalType = ExamType::query()->firstOrCreate(
            ['subject_id' => $subject->id, 'name' => 'Final'],
            ['weight_percent' => 60, 'requires_registration' => true],
        );

        $midType = ExamType::query()->firstOrCreate(
            ['subject_id' => $subject->id, 'name' => 'Mid'],
            ['weight_percent' => 40, 'requires_registration' => false],
        );

        $midExam = Exam::query()->firstOrCreate(
            ['exam_type_id' => $midType->id, 'title' => 'CS101 Mid Semester 2026'],
            ['held_on' => '2026-03-15', 'status' => 'draft'],
        );

        $mcq = Component::query()->firstOrCreate(
            ['exam_id' => $midExam->id, 'name' => 'MCQ Paper'],
            ['type' => 'mcq', 'sort_order' => 1],
        );

        $essay = Component::query()->firstOrCreate(
            ['exam_id' => $midExam->id, 'name' => 'Essay Paper'],
            ['type' => 'essay', 'sort_order' => 2],
        );

        for ($i = 1; $i <= 10; $i++) {
            Question::query()->firstOrCreate(
                ['component_id' => $mcq->id, 'number' => $i],
                ['max_marks' => 2, 'label' => "MCQ {$i}"],
            );
        }

        for ($i = 1; $i <= 4; $i++) {
            Question::query()->firstOrCreate(
                ['component_id' => $essay->id, 'number' => $i],
                ['max_marks' => 10, 'label' => "Essay {$i}"],
            );
        }

        $finalExam = Exam::query()->firstOrCreate(
            ['exam_type_id' => $finalType->id, 'title' => 'CS101 Final 2026'],
            ['held_on' => '2026-06-20', 'status' => 'draft'],
        );

        $finalExam->registeredStudents()->syncWithoutDetaching($students->take(2)->pluck('id'));
    }
}
