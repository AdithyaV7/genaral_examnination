<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MarkerAssignmentResource;
use App\Models\Component;
use App\Models\MarkerAssignment;
use App\Models\Student;
use App\Models\User;
use App\Services\Exams\ExamWorkflow;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class MarkerController extends Controller
{
    public function index(Request $request, Component $component): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('markers.assign') || $request->user()->can('exams.view'), 403);

        return MarkerAssignmentResource::collection(
            $component->markerAssignments()->with(['user', 'students'])->get()
        );
    }

    public function store(Request $request, Component $component, ExamWorkflow $workflow): MarkerAssignmentResource
    {
        abort_unless($request->user()->can('markers.assign'), 403);

        $data = $request->validate([
            'user_id' => ['required', 'string'],
            'student_ids' => ['nullable', 'array'],
            'student_ids.*' => ['string'],
        ]);

        $marker = User::query()->where('ulid', $data['user_id'])->firstOrFail();
        $studentIds = [];

        if (! empty($data['student_ids'])) {
            $studentIds = Student::query()->whereIn('public_id', $data['student_ids'])->pluck('id')->all();
        }

        $assignment = $workflow->assignMarker($component, $marker, $request->user(), $studentIds);

        return new MarkerAssignmentResource($assignment);
    }

    public function destroy(Request $request, MarkerAssignment $markerAssignment): Response
    {
        abort_unless($request->user()->can('markers.assign'), 403);
        $markerAssignment->students()->detach();
        $markerAssignment->delete();

        return response()->noContent();
    }

    public function myTasks(Request $request): JsonResponse
    {
        abort_unless($request->user()->can('marks.enter'), 403);

        $components = Component::query()
            ->whereHas('markerAssignments', fn ($q) => $q->where('user_id', $request->user()->id))
            ->with([
                'exam.examType.subject.term',
                'questions',
                'markerAssignments' => fn ($q) => $q->where('user_id', $request->user()->id),
            ])
            ->get();

        return response()->json([
            'data' => $components->map(fn (Component $component) => [
                'id' => $component->public_id,
                'name' => $component->name,
                'type' => $component->type,
                'marking_status' => $component->marking_status,
                'exam' => [
                    'id' => $component->exam->public_id,
                    'title' => $component->exam->title,
                    'status' => $component->exam->status,
                    'subject' => $component->exam->examType->subject->name,
                    'term' => $component->exam->examType->subject->term->name,
                ],
                'questions_count' => $component->questions->count(),
                'max_marks' => $component->questions->sum(fn ($q) => (float) $q->max_marks),
            ]),
        ]);
    }
}
