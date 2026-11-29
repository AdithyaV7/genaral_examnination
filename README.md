# Exam System

API-first examination management with Laravel + React PWA. Hierarchy: **Term → Subject → Exam Type → Exam → Component → Question**, with per-question marking and maker-checker moderation.

## Stack

| Layer | Choice |
|-------|--------|
| API | Laravel 13 (PHP 8.3), Sanctum, Fortify 2FA, Spatie Permission |
| Web | React 19 + TypeScript + Vite PWA + Tailwind |
| DB | MySQL 8 (XAMPP locally) |
| Integrity | Hash-chained audit log, mark revisions, HMAC row signatures, MySQL immutability triggers |

## Quick start (XAMPP)

1. Start **Apache** and **MySQL** in XAMPP.
2. Databases `exam_system` and `exam_system_test` should already exist (created during setup).

```bash
# Backend
cd backend
cp .env.example .env   # if needed
php artisan key:generate
# set INTEGRITY_HMAC_KEY if empty
php artisan migrate:fresh --seed
php artisan serve

# Frontend
cd frontend
npm install
npm run dev
```

Vite proxies `/api` and `/sanctum` to `http://localhost:8000`.

### Demo accounts (password for all: `ChangeMeNow!123`)

| Email | Roles |
|-------|--------|
| `admin@exam.local` | admin |
| `officer@exam.local` | exam_officer |
| `marker@exam.local` | examiner |
| `moderator@exam.local` | moderator |

Demo data includes Semester 1 2026 → CS101 → Mid (subject enrolment) and Final (registration), with MCQ + Essay components.

## Domain rules

- **Candidates:** if exam type `requires_registration` = true → use exam registrations; otherwise use subject enrolments.
- **Initiate** freezes components/questions; needs candidates + questions.
- **Markers** assigned per component (optional student subset).
- **Marking** is per question; score cannot exceed max marks.
- **Moderation** uses maker-checker (cannot approve own marks); approve locks + signs rows.

## Useful commands

```bash
php artisan integrity:verify-audit-chain
php artisan test
vendor/bin/phpstan analyse
```
