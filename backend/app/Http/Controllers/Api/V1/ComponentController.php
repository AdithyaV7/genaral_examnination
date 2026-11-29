<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\ComponentResource;
use App\Models\Component;
use App\Models\Exam;
use App\Services\Exams\ExamWorkflow;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class ComponentController extends Controller
{
    public function index(Request $request, Exam $exam): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('exams.view'), 403);

        return ComponentResource::collection(
            $exam->components()->with(['questions', 'markerAssignments.user'])->get()
        );
    }

    public function store(Request $request, Exam $exam): ComponentResource
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        if ($exam->isStructureFrozen()) {
            abort(422, 'Exam structure is frozen after initiation.');
        }

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'type' => ['required', 'in:mcq,essay,structured,practical,other'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $component = $exam->components()->create($data);

        return new ComponentResource($component);
    }

    public function update(Request $request, Component $component): ComponentResource
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        if ($component->exam->isStructureFrozen()) {
            abort(422, 'Exam structure is frozen after initiation.');
        }

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'type' => ['sometimes', 'in:mcq,essay,structured,practical,other'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ]);

        $component->update($data);

        return new ComponentResource($component);
    }

    public function destroy(Request $request, Component $component): Response
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        if ($component->exam->isStructureFrozen()) {
            abort(422, 'Exam structure is frozen after initiation.');
        }

        $component->delete();

        return response()->noContent();
    }

    public function submit(Request $request, Component $component, ExamWorkflow $workflow): ComponentResource
    {
        abort_unless($request->user()->can('marks.enter'), 403);

        return new ComponentResource($workflow->submitComponent($component, $request->user()));
    }

    public function approve(Request $request, Component $component, ExamWorkflow $workflow): ComponentResource
    {
        abort_unless($request->user()->can('marks.moderate'), 403);

        return new ComponentResource(
            $workflow->approveComponent($component, $request->user())->load('questions')
        );
    }

    public function returnForCorrection(Request $request, Component $component, ExamWorkflow $workflow): ComponentResource
    {
        abort_unless($request->user()->can('marks.moderate'), 403);

        $data = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        return new ComponentResource(
            $workflow->returnComponent($component, $request->user(), $data['reason'])
        );
    }
}
