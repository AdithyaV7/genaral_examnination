<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ExamResource;
use App\Http\Resources\StudentResource;
use App\Models\Exam;
use App\Models\ExamType;
use App\Models\Student;
use App\Services\Exams\ExamWorkflow;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class ExamController extends Controller
{
    public function index(Request $request, ExamType $examType): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('exams.view') || $request->user()->can('exams.manage'), 403);

        return ExamResource::collection(
            $examType->exams()->with('components.questions')->latest('id')->get()
        );
    }

    public function store(Request $request, ExamType $examType): ExamResource
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'held_on' => ['nullable', 'date'],
        ]);

        $exam = $examType->exams()->create($data + ['status' => Exam::STATUS_DRAFT]);

        return new ExamResource($exam->load('examType'));
    }

    public function show(Request $request, Exam $exam): ExamResource
    {
        abort_unless($request->user()->can('exams.view') || $request->user()->can('exams.manage'), 403);

        $exam->load([
            'examType.subject.term',
            'components.questions',
            'components.markerAssignments.user',
            'components.markerAssignments.students',
        ]);
        $exam->setAttribute('candidates_count', $exam->candidates()->count());

        return new ExamResource($exam);
    }

    public function update(Request $request, Exam $exam): ExamResource
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:200'],
            'held_on' => ['nullable', 'date'],
        ]);

        $exam->update($data);

        return new ExamResource($exam);
    }

    public function destroy(Request $request, Exam $exam): Response
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        if ($exam->isStructureFrozen()) {
            abort(422, 'Cannot delete an initiated exam.');
        }

        $exam->delete();

        return response()->noContent();
    }

    public function candidates(Request $request, Exam $exam): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('exams.view'), 403);

        return StudentResource::collection($exam->candidates()->orderBy('index_no')->get());
    }

    public function registerStudents(Request $request, Exam $exam): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('enrolments.manage'), 403);

        if (! $exam->examType->requires_registration) {
            abort(422, 'This exam type uses subject enrolments, not per-exam registration.');
        }

        $data = $request->validate([
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['required', 'string'],
        ]);

        $ids = Student::query()->whereIn('public_id', $data['student_ids'])->pluck('id');
        $exam->registeredStudents()->syncWithoutDetaching($ids);

        return StudentResource::collection($exam->candidates()->orderBy('index_no')->get());
    }

    public function initiate(Request $request, Exam $exam, ExamWorkflow $workflow): ExamResource
    {
        abort_unless($request->user()->can('exams.initiate'), 403);

        return new ExamResource(
            $workflow->initiate($exam, $request->user())->load(['components.questions', 'examType'])
        );
    }

    public function openMarking(Request $request, Exam $exam, ExamWorkflow $workflow): ExamResource
    {
        abort_unless($request->user()->can('exams.manage') || $request->user()->can('markers.assign'), 403);

        return new ExamResource(
            $workflow->openMarking($exam, $request->user())->load(['components.markerAssignments'])
        );
    }

    public function publish(Request $request, Exam $exam, ExamWorkflow $workflow): ExamResource
    {
        abort_unless($request->user()->can('exams.publish'), 403);

        return new ExamResource($workflow->publish($exam, $request->user()));
    }
}
