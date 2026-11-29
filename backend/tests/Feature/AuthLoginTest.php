<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthLoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_login_via_api(): void
    {
        $this->seed(RolePermissionSeeder::class);

        $user = User::factory()->create([
            'email' => 'officer@exam.local',
            'password' => Hash::make('SecurePass!123'),
            'is_active' => true,
        ]);
        $user->assignRole('exam_officer');

        $response = $this
            ->withHeader('Origin', 'http://localhost:5173')
            ->withHeader('Referer', 'http://localhost:5173/')
            ->postJson('/api/v1/auth/login', [
                'email' => 'officer@exam.local',
                'password' => 'SecurePass!123',
            ]);

        $response->assertOk()
            ->assertJsonPath('user.email', 'officer@exam.local')
            ->assertJsonPath('user.id', $user->ulid)
            ->assertJsonPath('user.roles.0', 'exam_officer')
            ->assertJsonFragment(['exams.view']);

        $this->assertNotEmpty($response->json('user.permissions'));
        $this->assertAuthenticated();
    }

    public function test_health_endpoint_is_public(): void
    {
        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertJsonPath('status', 'ok');
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
    }
}
