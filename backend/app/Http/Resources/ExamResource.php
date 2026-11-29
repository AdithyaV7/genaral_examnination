<?php

namespace App\Http\Resources;

use App\Models\Exam;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Exam */
class ExamResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'title' => $this->title,
            'held_on' => $this->held_on?->toDateString(),
            'status' => $this->status,
            'initiated_at' => $this->initiated_at?->toIso8601String(),
            'published_at' => $this->published_at?->toIso8601String(),
            'exam_type' => new ExamTypeResource($this->whenLoaded('examType')),
            'subject_id' => $this->when(
                $this->relationLoaded('examType') && $this->examType?->relationLoaded('subject'),
                fn () => $this->examType->subject->public_id
            ),
            'components' => ComponentResource::collection($this->whenLoaded('components')),
            'candidates_count' => $this->when(
                $this->resource->offsetExists('candidates_count'),
                fn () => $this->resource->getAttribute('candidates_count')
            ),
        ];
    }
}
