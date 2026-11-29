<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            'terms.manage',
            'subjects.manage',
            'exam_types.manage',
            'exams.manage',
            'exams.initiate',
            'exams.publish',
            'markers.assign',
            'marks.enter',
            'marks.moderate',
            'students.manage',
            'enrolments.manage',
            'users.manage',
            'roles.manage',
            'audit.view',
            'users.view',
            'students.view',
            'exams.view',
            'marks.view',
            'attendance.view',
            'attendance.record',
            'attendance.approve',
        ];

        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission);
        }

        $roles = [
            'admin' => $permissions,
            'exam_officer' => [
                'terms.manage',
                'subjects.manage',
                'exam_types.manage',
                'exams.manage',
                'exams.initiate',
                'exams.publish',
                'markers.assign',
                'students.manage',
                'students.view',
                'enrolments.manage',
                'exams.view',
                'marks.view',
                'audit.view',
                'users.view',
            ],
            'examiner' => [
                'exams.view',
                'marks.view',
                'marks.enter',
                'students.view',
            ],
            'moderator' => [
                'exams.view',
                'marks.view',
                'marks.moderate',
                'students.view',
                'audit.view',
            ],
            'invigilator' => [
                'exams.view',
                'students.view',
                'attendance.view',
                'attendance.record',
            ],
            'student' => [
                'exams.view',
                'marks.view',
            ],
        ];

        foreach ($roles as $role => $rolePermissions) {
            $model = Role::findOrCreate($role);
            $model->syncPermissions($rolePermissions);
        }
    }
}
