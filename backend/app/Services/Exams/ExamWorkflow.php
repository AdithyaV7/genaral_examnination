<?php

namespace App\Services\Exams;

use App\Models\Component;
use App\Models\Exam;
use App\Models\Mark;
use App\Models\MarkerAssignment;
use App\Models\User;
use App\Services\Integrity\AuditChain;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ExamWorkflow
{
    public function __construct(
        private readonly AuditChain $audit,
    ) {}

    public function initiate(Exam $exam, User $actor): Exam
    {
        $exam->load(['components.questions', 'examType']);

        if ($exam->status !== Exam::STATUS_DRAFT) {
            throw ValidationException::withMessages(['status' => 'Only draft exams can be initiated.']);
        }

        if ($exam->components->isEmpty()) {
            throw ValidationException::withMessages(['components' => 'Add at least one component before initiating.']);
        }

        foreach ($exam->components as $component) {
            if ($component->questions->isEmpty()) {
                throw ValidationException::withMessages([
                    'questions' => "Component \"{$component->name}\" needs at least one question.",
                ]);
            }
        }

        if ($exam->candidates()->count() === 0) {
            throw ValidationException::withMessages([
                'candidates' => $exam->examType->requires_registration
                    ? 'Register at least one student for this exam.'
                    : 'Enrol at least one student in the subject.',
            ]);
        }

        return DB::transaction(function () use ($exam, $actor) {
            $exam->forceFill([
                'status' => Exam::STATUS_INITIATED,
                'initiated_by' => $actor->id,
                'initiated_at' => now(),
            ])->save();

            $this->audit->append(
                action: 'exam.initiated',
                auditableType: Exam::class,
                auditableId: $exam->public_id,
                payload: ['title' => $exam->title],
                userId: $actor->id,
            );

            return $exam->fresh();
        });
    }

    public function openMarking(Exam $exam, User $actor): Exam
    {
        if (! in_array($exam->status, [Exam::STATUS_INITIATED, Exam::STATUS_MODERATION], true)) {
            throw ValidationException::withMessages(['status' => 'Exam must be initiated before opening marking.']);
        }

        $exam->load('components.markerAssignments');

        foreach ($exam->components as $component) {
            if ($component->markerAssignments->isEmpty()) {
                throw ValidationException::withMessages([
                    'markers' => "Assign at least one marker to \"{$component->name}\" before opening marking.",
                ]);
            }
        }

        return DB::transaction(function () use ($exam, $actor) {
            $exam->forceFill(['status' => Exam::STATUS_MARKING])->save();

            foreach ($exam->components as $component) {
                if ($component->marking_status === Component::MARKING_PENDING) {
                    $component->forceFill(['marking_status' => Component::MARKING_IN_PROGRESS])->save();
                }
            }

            $this->audit->append(
                action: 'exam.marking_opened',
                auditableType: Exam::class,
                auditableId: $exam->public_id,
                payload: [],
                userId: $actor->id,
            );

            return $exam->fresh(['components']);
        });
    }

    public function assignMarker(
        Component $component,
        User $marker,
        User $actor,
        array $studentIds = [],
    ): MarkerAssignment {
        $exam = $component->exam()->firstOrFail();

        if (! in_array($exam->status, [Exam::STATUS_INITIATED, Exam::STATUS_MARKING], true)) {
            throw ValidationException::withMessages(['status' => 'Markers can only be assigned after initiation.']);
        }

        return DB::transaction(function () use ($component, $marker, $actor, $studentIds) {
            $assignment = MarkerAssignment::query()->updateOrCreate(
                [
                    'component_id' => $component->id,
                    'user_id' => $marker->id,
                ],
                ['assigned_by' => $actor->id],
            );

            if ($studentIds !== []) {
                $assignment->students()->sync($studentIds);
            } else {
                $assignment->students()->detach();
            }

            if (! $marker->hasRole('examiner')) {
                $marker->assignRole('examiner');
            }

            $this->audit->append(
                action: 'marker.assigned',
                auditableType: Component::class,
                auditableId: $component->public_id,
                payload: [
                    'marker_ulid' => $marker->ulid,
                    'student_ids' => $studentIds,
                ],
                userId: $actor->id,
            );

            return $assignment->load(['user', 'students']);
        });
    }

    public function submitComponent(Component $component, User $actor): Component
    {
        $exam = $component->exam()->firstOrFail();

        if ($exam->status !== Exam::STATUS_MARKING) {
            throw ValidationException::withMessages(['status' => 'Exam is not in marking.']);
        }

        $assignment = $component->markerAssignments()->where('user_id', $actor->id)->first();
        if (! $assignment && ! $actor->can('marks.moderate')) {
            throw ValidationException::withMessages(['marker' => 'You are not assigned to this component.']);
        }

        return DB::transaction(function () use ($component, $actor) {
            Mark::query()
                ->whereIn('question_id', $component->questions()->pluck('id'))
                ->where('entered_by', $actor->id)
                ->where('status', Mark::STATUS_DRAFT)
                ->update(['status' => Mark::STATUS_SUBMITTED]);

            $component->forceFill(['marking_status' => Component::MARKING_SUBMITTED])->save();

            $exam = $component->exam;
            if ($exam->components()->where('marking_status', '!=', Component::MARKING_SUBMITTED)->doesntExist()) {
                $exam->forceFill(['status' => Exam::STATUS_MODERATION])->save();
            }

            $this->audit->append(
                action: 'component.submitted',
                auditableType: Component::class,
                auditableId: $component->public_id,
                payload: [],
                userId: $actor->id,
            );

            return $component->fresh();
        });
    }

    public function approveComponent(Component $component, User $actor): Component
    {
        if (! $actor->can('marks.moderate')) {
            throw ValidationException::withMessages(['permission' => 'Not allowed to moderate.']);
        }

        return DB::transaction(function () use ($component, $actor) {
            $marks = Mark::query()
                ->whereIn('question_id', $component->questions()->pluck('id'))
                ->get();

            foreach ($marks as $mark) {
                if ((int) $mark->entered_by === (int) $actor->id) {
                    throw ValidationException::withMessages([
                        'maker_checker' => 'You cannot approve marks you entered.',
                    ]);
                }

                if ($mark->status !== Mark::STATUS_APPROVED) {
                    $mark->forceFill(['status' => Mark::STATUS_APPROVED])->save();
                    $mark->lock($actor->id);
                }
            }

            $component->forceFill(['marking_status' => Component::MARKING_APPROVED])->save();

            $exam = $component->exam()->firstOrFail();
            if ($exam->components()->where('marking_status', '!=', Component::MARKING_APPROVED)->doesntExist()) {
                $exam->forceFill(['status' => Exam::STATUS_APPROVED])->save();
            }

            $this->audit->append(
                action: 'component.approved',
                auditableType: Component::class,
                auditableId: $component->public_id,
                payload: [],
                userId: $actor->id,
            );

            return $component->fresh();
        });
    }

    public function returnComponent(Component $component, User $actor, string $reason): Component
    {
        if (! $actor->can('marks.moderate')) {
            throw ValidationException::withMessages(['permission' => 'Not allowed to moderate.']);
        }

        return DB::transaction(function () use ($component, $actor, $reason) {
            Mark::query()
                ->whereIn('question_id', $component->questions()->pluck('id'))
                ->whereNull('locked_at')
                ->update(['status' => Mark::STATUS_DRAFT]);

            $component->forceFill(['marking_status' => Component::MARKING_RETURNED])->save();
            $component->exam()->update(['status' => Exam::STATUS_MARKING]);

            $this->audit->append(
                action: 'component.returned',
                auditableType: Component::class,
                auditableId: $component->public_id,
                payload: ['reason' => $reason],
                userId: $actor->id,
            );

            return $component->fresh();
        });
    }

    public function publish(Exam $exam, User $actor): Exam
    {
        if ($exam->status !== Exam::STATUS_APPROVED) {
            throw ValidationException::withMessages(['status' => 'All components must be approved before publishing.']);
        }

        return DB::transaction(function () use ($exam, $actor) {
            $exam->forceFill([
                'status' => Exam::STATUS_PUBLISHED,
                'published_at' => now(),
            ])->save();

            $this->audit->append(
                action: 'exam.published',
                auditableType: Exam::class,
                auditableId: $exam->public_id,
                payload: [],
                userId: $actor->id,
            );

            return $exam->fresh();
        });
    }
}
