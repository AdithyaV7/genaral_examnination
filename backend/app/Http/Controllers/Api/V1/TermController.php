<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\TermResource;
use App\Models\Term;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class TermController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('terms.manage') || $request->user()->can('exams.view'), 403);

        return TermResource::collection(
            Term::query()->withCount('subjects')->latest('id')->paginate(50)
        );
    }

    public function store(Request $request): TermResource
    {
        abort_unless($request->user()->can('terms.manage'), 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'code' => ['required', 'string', 'max:40', 'unique:terms,code'],
            'starts_on' => ['nullable', 'date'],
            'ends_on' => ['nullable', 'date', 'after_or_equal:starts_on'],
            'status' => ['nullable', 'in:draft,active,closed'],
        ]);

        $term = Term::query()->create($data);

        return new TermResource($term);
    }

    public function show(Request $request, Term $term): TermResource
    {
        abort_unless($request->user()->can('terms.manage') || $request->user()->can('exams.view'), 403);

        $term->load(['subjects.examTypes']);

        return new TermResource($term);
    }

    public function update(Request $request, Term $term): TermResource
    {
        abort_unless($request->user()->can('terms.manage'), 403);

        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'code' => ['sometimes', 'string', 'max:40', 'unique:terms,code,'.$term->id],
            'starts_on' => ['nullable', 'date'],
            'ends_on' => ['nullable', 'date'],
            'status' => ['sometimes', 'in:draft,active,closed'],
        ]);

        $term->update($data);

        return new TermResource($term);
    }

    public function destroy(Request $request, Term $term): Response
    {
        abort_unless($request->user()->can('terms.manage'), 403);
        $term->delete();

        return response()->noContent();
    }
}
