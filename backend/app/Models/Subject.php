<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUlid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property string $public_id
 * @property int $term_id
 * @property string $code
 * @property string $name
 */
class Subject extends Model
{
    use HasPublicUlid;

    protected $fillable = [
        'term_id',
        'code',
        'name',
        'description',
    ];

    /**
     * @return BelongsTo<Term, $this>
     */
    public function term(): BelongsTo
    {
        return $this->belongsTo(Term::class);
    }

    /**
     * @return HasMany<ExamType, $this>
     */
    public function examTypes(): HasMany
    {
        return $this->hasMany(ExamType::class);
    }

    /**
     * @return BelongsToMany<Student, $this>
     */
    public function students(): BelongsToMany
    {
        return $this->belongsToMany(Student::class, 'subject_enrolments')->withTimestamps();
    }

    /**
     * @return HasMany<SubjectEnrolment, $this>
     */
    public function enrolments(): HasMany
    {
        return $this->hasMany(SubjectEnrolment::class);
    }
}
