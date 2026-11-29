<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MarkResource;
use App\Http\Resources\StudentResource;
use App\Models\Component;
use App\Models\Mark;
use App\Services\Exams\MarkEntryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MarkController extends Controller
{
    public function grid(Request $request, Component $component): JsonResponse
    {
        abort_unless(
            $request->user()->can('marks.view') || $request->user()->can('marks.enter'),
            403
        );

        $component->load(['questions', 'exam.examType', 'markerAssignments']);
        $candidates = $component->exam->candidates()->orderBy('index_no')->get();

        $assignment = $component->markerAssignments
            ->firstWhere('user_id', $request->user()->id);

        if ($assignment && ! $request->user()->can('marks.moderate') && ! $request->user()->can('exams.manage')) {
            $assignment->load('students');
            if (! $assignment->coversAllStudents()) {
                $allowed = $assignment->students->pluck('id');
                $candidates = $candidates->whereIn('id', $allowed)->values();
            }
        }

        $marks = Mark::query()
            ->whereIn('question_id', $component->questions->pluck('id'))
            ->whereIn('student_id', $candidates->pluck('id'))
            ->with(['question', 'student'])
            ->get();

        return response()->json([
            'component' => [
                'id' => $component->public_id,
                'name' => $component->name,
                'marking_status' => $component->marking_status,
                'exam_status' => $component->exam->status,
            ],
            'questions' => $component->questions->map(fn ($q) => [
                'id' => $q->public_id,
                'number' => $q->number,
                'max_marks' => $q->max_marks,
                'label' => $q->label,
            ]),
            'students' => StudentResource::collection($candidates),
            'marks' => MarkResource::collection($marks),
        ]);
    }

    public function save(Request $request, Component $component, MarkEntryService $service): JsonResponse
    {
        abort_unless($request->user()->can('marks.enter'), 403);

        $data = $request->validate([
            'marks' => ['required', 'array', 'min:1'],
            'marks.*.question_id' => ['required', 'string'],
            'marks.*.student_id' => ['required', 'string'],
            'marks.*.score' => ['nullable', 'numeric'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $saved = $service->saveBulk(
            $component,
            $request->user(),
            $data['marks'],
            $data['reason'] ?? 'Mark entry',
        );

        return response()->json([
            'marks' => MarkResource::collection(collect($saved)),
        ]);
    }
}
