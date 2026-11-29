<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUlid;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $public_id
 * @property int $exam_type_id
 * @property string $title
 * @property string $status
 * @property Carbon|null $held_on
 * @property Carbon|null $initiated_at
 * @property Carbon|null $published_at
 * @property int|null $candidates_count
 */
class Exam extends Model
{
    use HasPublicUlid;

    public const STATUS_DRAFT = 'draft';

    public const STATUS_INITIATED = 'initiated';

    public const STATUS_MARKING = 'marking';

    public const STATUS_MODERATION = 'moderation';

    public const STATUS_APPROVED = 'approved';

    public const STATUS_PUBLISHED = 'published';

    protected $fillable = [
        'exam_type_id',
        'title',
        'held_on',
        'status',
        'initiated_by',
        'initiated_at',
        'published_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'held_on' => 'date',
            'initiated_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    public function isStructureFrozen(): bool
    {
        return $this->status !== self::STATUS_DRAFT;
    }

    /**
     * Candidate students for this exam.
     *
     * @return Builder<Student>
     */
    public function candidates(): Builder
    {
        $this->loadMissing('examType');

        if ($this->examType->requires_registration) {
            return Student::query()->whereHas(
                'examRegistrations',
                fn (Builder $q) => $q->where('exam_id', $this->id)
            );
        }

        return Student::query()->whereHas(
            'subjectEnrolments',
            fn (Builder $q) => $q->where('subject_id', $this->examType->subject_id)
        );
    }

    /**
     * @return BelongsTo<ExamType, $this>
     */
    public function examType(): BelongsTo
    {
        return $this->belongsTo(ExamType::class);
    }

    /**
     * @return HasMany<Component, $this>
     */
    public function components(): HasMany
    {
        return $this->hasMany(Component::class)->orderBy('sort_order');
    }

    /**
     * @return BelongsToMany<Student, $this>
     */
    public function registeredStudents(): BelongsToMany
    {
        return $this->belongsToMany(Student::class, 'exam_registrations')->withTimestamps();
    }

    /**
     * @return HasMany<ExamRegistration, $this>
     */
    public function registrations(): HasMany
    {
        return $this->hasMany(ExamRegistration::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function initiatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'initiated_by');
    }
}
