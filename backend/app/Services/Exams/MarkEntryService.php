<?php

namespace App\Services\Exams;

use App\Models\Component;
use App\Models\Exam;
use App\Models\Mark;
use App\Models\MarkerAssignment;
use App\Models\Question;
use App\Models\Student;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MarkEntryService
{
    /**
     * @param  array<int, array{question_id: string, student_id: string, score: float|int|string|null}>  $rows
     * @return list<Mark>
     */
    public function saveBulk(Component $component, User $actor, array $rows, string $reason = 'Mark entry'): array
    {
        $component->load(['exam', 'questions', 'markerAssignments.students']);

        if ($component->exam->status !== Exam::STATUS_MARKING
            && $component->marking_status !== Component::MARKING_RETURNED) {
            throw ValidationException::withMessages(['status' => 'Marking is not open for this component.']);
        }

        $assignment = $component->markerAssignments->firstWhere('user_id', $actor->id);
        if (! $assignment instanceof MarkerAssignment && ! $actor->can('marks.moderate')) {
            throw ValidationException::withMessages(['marker' => 'You are not assigned to this component.']);
        }

        $questions = $component->questions->keyBy('public_id');
        $saved = [];

        return DB::transaction(function () use ($rows, $questions, $assignment, $actor, $reason, &$saved) {
            foreach ($rows as $row) {
                /** @var Question|null $question */
                $question = $questions->get($row['question_id']);
                if (! $question) {
                    throw ValidationException::withMessages(['question_id' => 'Invalid question for this component.']);
                }

                $student = Student::query()->where('public_id', $row['student_id'])->first();
                if (! $student) {
                    throw ValidationException::withMessages(['student_id' => 'Unknown student.']);
                }

                if ($assignment instanceof MarkerAssignment && ! $assignment->coversStudent($student->id)) {
                    throw ValidationException::withMessages([
                        'student_id' => "Student {$student->index_no} is outside your assignment scope.",
                    ]);
                }

                $score = $row['score'];
                if ($score !== null && (float) $score > (float) $question->max_marks) {
                    throw ValidationException::withMessages([
                        'score' => "Score exceeds max marks ({$question->max_marks}) for Q{$question->number}.",
                    ]);
                }

                if ($score !== null && (float) $score < 0) {
                    throw ValidationException::withMessages(['score' => 'Score cannot be negative.']);
                }

                $mark = Mark::query()->firstOrNew([
                    'question_id' => $question->id,
                    'student_id' => $student->id,
                ]);

                if ($mark->exists && $mark->isLocked()) {
                    throw ValidationException::withMessages(['mark' => 'Locked marks cannot be changed.']);
                }

                if ($mark->exists) {
                    $mark->revise([
                        'score' => $score,
                        'entered_by' => $actor->id,
                        'status' => Mark::STATUS_DRAFT,
                    ], $reason);
                } else {
                    $mark->fill([
                        'score' => $score,
                        'entered_by' => $actor->id,
                        'status' => Mark::STATUS_DRAFT,
                    ])->save();

                    $mark->revise([
                        'score' => $score,
                        'entered_by' => $actor->id,
                        'status' => Mark::STATUS_DRAFT,
                    ], $reason);
                }

                $saved[] = $mark->fresh(['question', 'student']);
            }

            return $saved;
        });
    }
}
