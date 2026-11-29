<?php

namespace App\Http\Resources;

use App\Models\Component;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Component */
class ComponentResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'name' => $this->name,
            'type' => $this->type,
            'sort_order' => $this->sort_order,
            'marking_status' => $this->marking_status,
            'max_marks' => $this->when(
                $this->relationLoaded('questions'),
                fn () => $this->questions->sum(fn ($q) => (float) $q->max_marks)
            ),
            'questions' => QuestionResource::collection($this->whenLoaded('questions')),
            'markers' => MarkerAssignmentResource::collection($this->whenLoaded('markerAssignments')),
        ];
    }
}
