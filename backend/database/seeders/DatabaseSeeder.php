<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
        ]);

        $admin = User::query()->firstOrCreate(
            ['email' => 'admin@exam.local'],
            [
                'name' => 'System Admin',
                'password' => Hash::make('ChangeMeNow!123'),
                'is_active' => true,
                'email_verified_at' => now(),
            ],
        );

        $admin->assignRole('admin');

        $this->call([
            DemoDataSeeder::class,
        ]);
    }
}
