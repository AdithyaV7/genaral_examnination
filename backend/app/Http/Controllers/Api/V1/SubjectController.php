<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\StudentResource;
use App\Http\Resources\SubjectResource;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Term;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class SubjectController extends Controller
{
    public function index(Request $request, Term $term): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('subjects.manage') || $request->user()->can('exams.view'), 403);

        return SubjectResource::collection(
            $term->subjects()->withCount('students')->with('examTypes')->get()
        );
    }

    public function store(Request $request, Term $term): SubjectResource
    {
        abort_unless($request->user()->can('subjects.manage'), 403);

        $data = $request->validate([
            'code' => ['required', 'string', 'max:40'],
            'name' => ['required', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
        ]);

        $subject = $term->subjects()->create($data);

        return new SubjectResource($subject->load('term'));
    }

    public function show(Request $request, Subject $subject): SubjectResource
    {
        abort_unless($request->user()->can('subjects.manage') || $request->user()->can('exams.view'), 403);

        $subject->load(['term', 'examTypes.exams', 'students']);

        return new SubjectResource($subject->loadCount('students'));
    }

    public function update(Request $request, Subject $subject): SubjectResource
    {
        abort_unless($request->user()->can('subjects.manage'), 403);

        $data = $request->validate([
            'code' => ['sometimes', 'string', 'max:40'],
            'name' => ['sometimes', 'string', 'max:160'],
            'description' => ['nullable', 'string'],
        ]);

        $subject->update($data);

        return new SubjectResource($subject);
    }

    public function destroy(Request $request, Subject $subject): Response
    {
        abort_unless($request->user()->can('subjects.manage'), 403);
        $subject->delete();

        return response()->noContent();
    }

    public function enrolments(Request $request, Subject $subject): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('enrolments.manage') || $request->user()->can('students.view'), 403);

        return StudentResource::collection($subject->students()->orderBy('index_no')->get());
    }

    public function enrol(Request $request, Subject $subject): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('enrolments.manage'), 403);

        $data = $request->validate([
            'student_ids' => ['required', 'array', 'min:1'],
            'student_ids.*' => ['required', 'string'],
        ]);

        $ids = Student::query()->whereIn('public_id', $data['student_ids'])->pluck('id');
        $subject->students()->syncWithoutDetaching($ids);

        return StudentResource::collection($subject->students()->orderBy('index_no')->get());
    }

    public function unenrol(Request $request, Subject $subject, Student $student): Response
    {
        abort_unless($request->user()->can('enrolments.manage'), 403);
        $subject->students()->detach($student->id);

        return response()->noContent();
    }
}
