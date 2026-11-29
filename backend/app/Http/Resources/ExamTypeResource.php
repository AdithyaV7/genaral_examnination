<?php

namespace App\Http\Resources;

use App\Models\ExamType;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ExamType */
class ExamTypeResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'name' => $this->name,
            'weight_percent' => $this->weight_percent,
            'requires_registration' => $this->requires_registration,
            'exams' => ExamResource::collection($this->whenLoaded('exams')),
        ];
    }
}
