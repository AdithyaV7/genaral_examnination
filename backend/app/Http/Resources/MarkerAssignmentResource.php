<?php

namespace App\Http\Resources;

use App\Models\MarkerAssignment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin MarkerAssignment */
class MarkerAssignmentResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'user' => new UserResource($this->whenLoaded('user')),
            'covers_all_students' => $this->when(
                $this->relationLoaded('students'),
                fn () => $this->students->isEmpty()
            ),
            'students' => StudentResource::collection($this->whenLoaded('students')),
        ];
    }
}
