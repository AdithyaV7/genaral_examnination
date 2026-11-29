<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUlid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property string $public_id
 * @property int $exam_id
 * @property string $name
 * @property string $type
 * @property string $marking_status
 */
class Component extends Model
{
    use HasPublicUlid;

    public const MARKING_PENDING = 'pending';

    public const MARKING_IN_PROGRESS = 'in_progress';

    public const MARKING_SUBMITTED = 'submitted';

    public const MARKING_APPROVED = 'approved';

    public const MARKING_RETURNED = 'returned';

    protected $fillable = [
        'exam_id',
        'name',
        'type',
        'sort_order',
        'marking_status',
    ];

    public function maxMarks(): float
    {
        return (float) $this->questions()->sum('max_marks');
    }

    /**
     * @return BelongsTo<Exam, $this>
     */
    public function exam(): BelongsTo
    {
        return $this->belongsTo(Exam::class);
    }

    /**
     * @return HasMany<Question, $this>
     */
    public function questions(): HasMany
    {
        return $this->hasMany(Question::class)->orderBy('number');
    }

    /**
     * @return HasMany<MarkerAssignment, $this>
     */
    public function markerAssignments(): HasMany
    {
        return $this->hasMany(MarkerAssignment::class);
    }
}
