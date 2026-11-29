<?php

namespace App\Models;

use App\Models\Concerns\HasPublicUlid;
use App\Models\Concerns\HasRevisions;
use App\Models\Concerns\HasRowSignature;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $public_id
 * @property int $question_id
 * @property int $student_id
 * @property string|null $score
 * @property string $status
 * @property Carbon|null $locked_at
 * @property string|null $row_signature
 */
class Mark extends Model
{
    use HasPublicUlid;
    use HasRevisions;
    use HasRowSignature;

    public const STATUS_DRAFT = 'draft';

    public const STATUS_SUBMITTED = 'submitted';

    public const STATUS_APPROVED = 'approved';

    protected $fillable = [
        'question_id',
        'student_id',
        'score',
        'entered_by',
        'status',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'score' => 'decimal:2',
            'locked_at' => 'datetime',
        ];
    }

    protected function revisionModel(): string
    {
        return MarkRevision::class;
    }

    protected function revisionForeignKey(): string
    {
        return 'mark_id';
    }

    /**
     * @return array<string, mixed>
     */
    protected function revisionSnapshot(): array
    {
        return [
            'score' => $this->score,
            'status' => $this->status,
            'entered_by' => $this->entered_by,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    protected function signaturePayload(): array
    {
        return [
            'id' => $this->id,
            'question_id' => $this->question_id,
            'student_id' => $this->student_id,
            'score' => (string) $this->score,
            'status' => $this->status,
        ];
    }

    /**
     * @return BelongsTo<Question, $this>
     */
    public function question(): BelongsTo
    {
        return $this->belongsTo(Question::class);
    }

    /**
     * @return BelongsTo<Student, $this>
     */
    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function enteredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'entered_by');
    }
}
