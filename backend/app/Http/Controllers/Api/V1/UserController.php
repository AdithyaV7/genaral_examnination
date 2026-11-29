<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        abort_unless($request->user()->can('users.view') || $request->user()->can('users.manage'), 403);

        return UserResource::collection(
            User::query()->with('roles')->orderBy('name')->paginate(50)
        );
    }

    public function store(Request $request): UserResource
    {
        abort_unless($request->user()->can('users.manage'), 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:160', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'roles' => ['nullable', 'array'],
            'roles.*' => ['string', Rule::exists('roles', 'name')],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $user = User::query()->create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'is_active' => $data['is_active'] ?? true,
            'email_verified_at' => now(),
        ]);

        if (! empty($data['roles'])) {
            $user->syncRoles($data['roles']);
        }

        return new UserResource($user->load('roles', 'permissions'));
    }

    public function updateRoles(Request $request, User $user): UserResource
    {
        abort_unless($request->user()->can('roles.manage'), 403);

        $data = $request->validate([
            'roles' => ['required', 'array'],
            'roles.*' => ['string', Rule::exists('roles', 'name')],
        ]);

        $user->syncRoles($data['roles']);

        return new UserResource($user->load('roles', 'permissions'));
    }

    public function roles(Request $request): Response|AnonymousResourceCollection|JsonResponse
    {
        abort_unless($request->user()->can('roles.manage') || $request->user()->can('users.manage'), 403);

        return response()->json([
            'data' => Role::query()->orderBy('name')->pluck('name'),
        ]);
    }
}
