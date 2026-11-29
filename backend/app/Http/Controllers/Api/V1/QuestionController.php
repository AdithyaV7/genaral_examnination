<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\QuestionResource;
use App\Models\Component;
use App\Models\Question;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class QuestionController extends Controller
{
    public function index(Request $request, Component $component): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('exams.view'), 403);

        return QuestionResource::collection($component->questions);
    }

    public function store(Request $request, Component $component): QuestionResource
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        if ($component->exam->isStructureFrozen()) {
            abort(422, 'Exam structure is frozen after initiation.');
        }

        $data = $request->validate([
            'number' => ['required', 'integer', 'min:1'],
            'max_marks' => ['required', 'numeric', 'min:0.01'],
            'label' => ['nullable', 'string', 'max:120'],
        ]);

        $question = $component->questions()->create($data);

        return new QuestionResource($question);
    }

    public function storeMany(Request $request, Component $component): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        if ($component->exam->isStructureFrozen()) {
            abort(422, 'Exam structure is frozen after initiation.');
        }

        $data = $request->validate([
            'count' => ['required', 'integer', 'min:1', 'max:100'],
            'max_marks' => ['required', 'numeric', 'min:0.01'],
            'start_number' => ['nullable', 'integer', 'min:1'],
            'label_prefix' => ['nullable', 'string', 'max:40'],
        ]);

        $start = $data['start_number'] ?? (($component->questions()->max('number') ?? 0) + 1);
        $prefix = $data['label_prefix'] ?? 'Q';
        $created = [];

        for ($i = 0; $i < $data['count']; $i++) {
            $number = $start + $i;
            $created[] = $component->questions()->create([
                'number' => $number,
                'max_marks' => $data['max_marks'],
                'label' => $prefix.' '.$number,
            ]);
        }

        return QuestionResource::collection(collect($created));
    }

    public function update(Request $request, Question $question): QuestionResource
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        if ($question->component->exam->isStructureFrozen()) {
            abort(422, 'Exam structure is frozen after initiation.');
        }

        $data = $request->validate([
            'number' => ['sometimes', 'integer', 'min:1'],
            'max_marks' => ['sometimes', 'numeric', 'min:0.01'],
            'label' => ['nullable', 'string', 'max:120'],
        ]);

        $question->update($data);

        return new QuestionResource($question);
    }

    public function destroy(Request $request, Question $question): Response
    {
        abort_unless($request->user()->can('exams.manage'), 403);

        if ($question->component->exam->isStructureFrozen()) {
            abort(422, 'Exam structure is frozen after initiation.');
        }

        $question->delete();

        return response()->noContent();
    }
}
