<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ComponentController;
use App\Http\Controllers\Api\V1\ExamController;
use App\Http\Controllers\Api\V1\ExamTypeController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\MarkController;
use App\Http\Controllers\Api\V1\MarkerController;
use App\Http\Controllers\Api\V1\QuestionController;
use App\Http\Controllers\Api\V1\StudentController;
use App\Http\Controllers\Api\V1\SubjectController;
use App\Http\Controllers\Api\V1\TermController;
use App\Http\Controllers\Api\V1\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', HealthController::class);

    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('/auth/token', [AuthController::class, 'token'])->middleware('throttle:login');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);

        Route::apiResource('terms', TermController::class);
        Route::get('terms/{term}/subjects', [SubjectController::class, 'index']);
        Route::post('terms/{term}/subjects', [SubjectController::class, 'store']);

        Route::get('subjects/{subject}', [SubjectController::class, 'show']);
        Route::put('subjects/{subject}', [SubjectController::class, 'update']);
        Route::delete('subjects/{subject}', [SubjectController::class, 'destroy']);
        Route::get('subjects/{subject}/enrolments', [SubjectController::class, 'enrolments']);
        Route::post('subjects/{subject}/enrolments', [SubjectController::class, 'enrol']);
        Route::delete('subjects/{subject}/enrolments/{student}', [SubjectController::class, 'unenrol']);

        Route::get('subjects/{subject}/exam-types', [ExamTypeController::class, 'index']);
        Route::post('subjects/{subject}/exam-types', [ExamTypeController::class, 'store']);
        Route::put('exam-types/{examType}', [ExamTypeController::class, 'update']);
        Route::delete('exam-types/{examType}', [ExamTypeController::class, 'destroy']);

        Route::get('exam-types/{examType}/exams', [ExamController::class, 'index']);
        Route::post('exam-types/{examType}/exams', [ExamController::class, 'store']);
        Route::get('exams/{exam}', [ExamController::class, 'show']);
        Route::put('exams/{exam}', [ExamController::class, 'update']);
        Route::delete('exams/{exam}', [ExamController::class, 'destroy']);
        Route::get('exams/{exam}/candidates', [ExamController::class, 'candidates']);
        Route::post('exams/{exam}/registrations', [ExamController::class, 'registerStudents']);
        Route::post('exams/{exam}/initiate', [ExamController::class, 'initiate']);
        Route::post('exams/{exam}/open-marking', [ExamController::class, 'openMarking']);
        Route::post('exams/{exam}/publish', [ExamController::class, 'publish']);

        Route::get('exams/{exam}/components', [ComponentController::class, 'index']);
        Route::post('exams/{exam}/components', [ComponentController::class, 'store']);
        Route::put('components/{component}', [ComponentController::class, 'update']);
        Route::delete('components/{component}', [ComponentController::class, 'destroy']);
        Route::post('components/{component}/submit', [ComponentController::class, 'submit']);
        Route::post('components/{component}/approve', [ComponentController::class, 'approve']);
        Route::post('components/{component}/return', [ComponentController::class, 'returnForCorrection']);

        Route::get('components/{component}/questions', [QuestionController::class, 'index']);
        Route::post('components/{component}/questions', [QuestionController::class, 'store']);
        Route::post('components/{component}/questions/bulk', [QuestionController::class, 'storeMany']);
        Route::put('questions/{question}', [QuestionController::class, 'update']);
        Route::delete('questions/{question}', [QuestionController::class, 'destroy']);

        Route::get('components/{component}/markers', [MarkerController::class, 'index']);
        Route::post('components/{component}/markers', [MarkerController::class, 'store']);
        Route::delete('marker-assignments/{markerAssignment}', [MarkerController::class, 'destroy']);
        Route::get('me/marking-tasks', [MarkerController::class, 'myTasks']);

        Route::get('components/{component}/marks', [MarkController::class, 'grid']);
        Route::put('components/{component}/marks', [MarkController::class, 'save']);

        Route::apiResource('students', StudentController::class);

        Route::get('users', [UserController::class, 'index']);
        Route::post('users', [UserController::class, 'store']);
        Route::put('users/{user}/roles', [UserController::class, 'updateRoles']);
        Route::get('roles', [UserController::class, 'roles']);
    });
});
