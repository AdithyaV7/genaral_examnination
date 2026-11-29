<?php

namespace App\Http\Resources;

use App\Models\Student;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Student */
class StudentResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->public_id,
            'index_no' => $this->index_no,
            'full_name' => $this->full_name,
            'email' => $this->email,
            'is_active' => $this->is_active,
        ];
    }
}
