<?php

namespace App\Http\Resources;

use App\Models\Mark;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Mark */
class MarkResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'question_id' => $this->whenLoaded('question', fn () => $this->question->public_id),
            'student_id' => $this->whenLoaded('student', fn () => $this->student->public_id),
            'score' => $this->score,
            'status' => $this->status,
            'locked' => $this->locked_at !== null,
        ];
    }
}
