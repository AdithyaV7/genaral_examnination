<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ExamTypeResource;
use App\Models\ExamType;
use App\Models\Subject;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class ExamTypeController extends Controller
{
    public function index(Request $request, Subject $subject): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('exam_types.manage') || $request->user()->can('exams.view'), 403);

        return ExamTypeResource::collection(
            $subject->examTypes()->with('exams')->get()
        );
    }

    public function store(Request $request, Subject $subject): ExamTypeResource
    {
        abort_unless($request->user()->can('exam_types.manage'), 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:80'],
            'weight_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'requires_registration' => ['sometimes', 'boolean'],
        ]);

        $type = $subject->examTypes()->create($data);

        return new ExamTypeResource($type);
    }

    public function update(Request $request, ExamType $examType): ExamTypeResource
    {
        abort_unless($request->user()->can('exam_types.manage'), 403);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:80'],
            'weight_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'requires_registration' => ['sometimes', 'boolean'],
        ]);

        $examType->update($data);

        return new ExamTypeResource($examType);
    }

    public function destroy(Request $request, ExamType $examType): Response
    {
        abort_unless($request->user()->can('exam_types.manage'), 403);
        $examType->delete();

        return response()->noContent();
    }
}
