<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\Integrity\AuditChain;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request, AuditChain $audit): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        /** @var User|null $user */
        $user = User::query()->where('email', $credentials['email'])->first();

        if ($user?->isAccountLocked()) {
            throw ValidationException::withMessages([
                'email' => ['Account temporarily locked due to failed login attempts. Try again later.'],
            ]);
        }

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            $user?->recordFailedLogin();

            $audit->append(
                action: 'auth.login_failed',
                auditableType: $user ? User::class : null,
                auditableId: $user?->ulid,
                payload: ['email' => $credentials['email']],
            );

            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (! $user->is_active) {
            throw ValidationException::withMessages([
                'email' => ['This account has been deactivated.'],
            ]);
        }

        $user->clearFailedLogins();

        Auth::login($user, $request->boolean('remember'));

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $audit->append(
            action: 'auth.login',
            auditableType: User::class,
            auditableId: $user->ulid,
            payload: [],
            userId: $user->id,
        );

        $user->load(['roles.permissions', 'permissions']);

        return response()->json([
            'user' => new UserResource($user),
            'two_factor' => $user->hasEnabledTwoFactorAuthentication(),
            'two_factor_required' => $user->requiresTwoFactor() && ! $user->hasEnabledTwoFactorAuthentication(),
        ]);
    }

    public function logout(Request $request, AuditChain $audit): JsonResponse
    {
        /** @var User|null $user */
        $user = $request->user();

        if ($user) {
            $audit->append(
                action: 'auth.logout',
                auditableType: User::class,
                auditableId: $user->ulid,
                payload: [],
                userId: $user->id,
            );
        }

        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['message' => 'Logged out.']);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user()->load(['roles.permissions', 'permissions']));
    }

    /**
     * Issue a Sanctum personal access token for mobile / non-cookie clients.
     */
    public function token(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['required', 'string', 'max:120'],
        ]);

        /** @var User|null $user */
        $user = User::query()->where('email', $credentials['email'])->first();

        if ($user?->isAccountLocked() || ! $user || ! Hash::check($credentials['password'], $user->password) || ! $user->is_active) {
            if ($user && Hash::check($credentials['password'] ?? '', $user->password) === false) {
                $user->recordFailedLogin();
            }

            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        $user->clearFailedLogins();

        $token = $user->createToken(
            $credentials['device_name'],
            ['*'],
            now()->addDays(7),
        );

        $user->load(['roles.permissions', 'permissions']);

        return response()->json([
            'token' => $token->plainTextToken,
            'expires_at' => $token->accessToken->expires_at,
            'user' => new UserResource($user),
        ]);
    }
}
