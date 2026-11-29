<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\StudentResource;
use App\Models\Student;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class StudentController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('students.view') || $request->user()->can('students.manage'), 403);

        $query = Student::query()->orderBy('index_no');

        if ($search = $request->string('q')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('index_no', 'like', "%{$search}%")
                    ->orWhere('full_name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        return StudentResource::collection($query->paginate(50));
    }

    public function store(Request $request): StudentResource
    {
        abort_unless($request->user()->can('students.manage'), 403);

        $data = $request->validate([
            'index_no' => ['required', 'string', 'max:40', 'unique:students,index_no'],
            'full_name' => ['required', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:160'],
            'national_id' => ['nullable', 'string', 'max:80'],
            'phone' => ['nullable', 'string', 'max:40'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        return new StudentResource(Student::query()->create($data));
    }

    public function show(Request $request, Student $student): StudentResource
    {
        abort_unless($request->user()->can('students.view') || $request->user()->can('students.manage'), 403);

        return new StudentResource($student);
    }

    public function update(Request $request, Student $student): StudentResource
    {
        abort_unless($request->user()->can('students.manage'), 403);

        $data = $request->validate([
            'index_no' => ['sometimes', 'string', 'max:40', 'unique:students,index_no,'.$student->id],
            'full_name' => ['sometimes', 'string', 'max:160'],
            'email' => ['nullable', 'email', 'max:160'],
            'national_id' => ['nullable', 'string', 'max:80'],
            'phone' => ['nullable', 'string', 'max:40'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $student->update($data);

        return new StudentResource($student);
    }

    public function destroy(Request $request, Student $student): Response
    {
        abort_unless($request->user()->can('students.manage'), 403);
        $student->delete();

        return response()->noContent();
    }
}
