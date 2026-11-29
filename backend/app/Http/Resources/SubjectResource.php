<?php

namespace App\Http\Resources;

use App\Models\Subject;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Subject */
class SubjectResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'code' => $this->code,
            'name' => $this->name,
            'description' => $this->description,
            'term_id' => $this->whenLoaded('term', fn () => $this->term->public_id),
            'exam_types' => ExamTypeResource::collection($this->whenLoaded('examTypes')),
            'students_count' => $this->whenCounted('students'),
        ];
    }
}
