<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUlid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property string $public_id
 * @property string $index_no
 * @property string $full_name
 * @property string|null $email
 * @property bool $is_active
 */
class Student extends Model
{
    use HasPublicUlid;

    protected $fillable = [
        'index_no',
        'full_name',
        'email',
        'national_id',
        'phone',
        'user_id',
        'is_active',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'national_id' => 'encrypted',
            'phone' => 'encrypted',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsToMany<Subject, $this>
     */
    public function subjects(): BelongsToMany
    {
        return $this->belongsToMany(Subject::class, 'subject_enrolments')->withTimestamps();
    }

    /**
     * @return HasMany<SubjectEnrolment, $this>
     */
    public function subjectEnrolments(): HasMany
    {
        return $this->hasMany(SubjectEnrolment::class);
    }

    /**
     * @return HasMany<ExamRegistration, $this>
     */
    public function examRegistrations(): HasMany
    {
        return $this->hasMany(ExamRegistration::class);
    }

    /**
     * @return HasMany<Mark, $this>
     */
    public function marks(): HasMany
    {
        return $this->hasMany(Mark::class);
    }
}
