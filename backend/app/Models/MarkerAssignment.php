<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUlid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

/**
 * @property string $public_id
 * @property int $component_id
 * @property int $user_id
 */
class MarkerAssignment extends Model
{
    use HasPublicUlid;

    protected $fillable = [
        'component_id',
        'user_id',
        'assigned_by',
    ];

    /**
     * When empty, the marker covers all candidates for the component.
     *
     * @return BelongsToMany<Student, $this>
     */
    public function students(): BelongsToMany
    {
        return $this->belongsToMany(Student::class, 'marker_assignment_students');
    }

    public function coversAllStudents(): bool
    {
        return ! $this->students()->exists();
    }

    public function coversStudent(int $studentId): bool
    {
        if ($this->coversAllStudents()) {
            return true;
        }

        return $this->students()->where('students.id', $studentId)->exists();
    }

    /**
     * @return BelongsTo<Component, $this>
     */
    public function component(): BelongsTo
    {
        return $this->belongsTo(Component::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assignedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }
}
