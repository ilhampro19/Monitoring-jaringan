<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;

#[Fillable(['name', 'email', 'password', 'role', 'phone', 'jabatan', 'unit_kerja', 'avatar'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    /**
     * Check if the user is a Pimpinan / Executive.
     */
    public function isLeader(): bool
    {
        return $this->role === 'leader';
    }

    /**
     * Check if the user is an admin.
     */
    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    /**
     * Check if the user is a technician.
     */
    public function isTechnician(): bool
    {
        return $this->role === 'technician';
    }

    /**
     * Check if the user is an auditor.
     */
    public function isAuditor(): bool
    {
        return $this->role === 'auditor';
    }

    /**
     * Check if the user has permission to add/edit/delete devices.
     */
    public function canManageDevices(): bool
    {
        return in_array($this->role, ['admin', 'technician'], true);
    }

    /**
     * Check if the user has permission to resolve network alerts.
     */
    public function canResolveAlerts(): bool
    {
        return in_array($this->role, ['admin', 'technician'], true);
    }

    /**
     * Check if the user has permission to manage operational modules (tickets, topology, telemetry, BMN, notifications).
     */
    public function canManageOperations(): bool
    {
        return in_array($this->role, ['admin', 'technician'], true);
    }

    /**
     * Check if the user can manage RBAC, configurations, and backups.
     */
    public function canManageSystem(): bool
    {
        return $this->role === 'admin';
    }

    /**
     * Check if the user can review/verify SLA, audit trails, and ticket feedback.
     */
    public function canAudit(): bool
    {
        return in_array($this->role, ['admin', 'auditor', 'leader'], true);
    }

    /**
     * Check dynamic permission from role_has_permissions / user_has_roles tables.
     */
    public function hasPermission(string $permissionName): bool
    {
        if ($this->isAdmin()) {
            return true;
        }

        try {
            return DB::table('permissions')
                ->join('role_has_permissions', 'permissions.id', '=', 'role_has_permissions.permission_id')
                ->join('roles', 'roles.id', '=', 'role_has_permissions.role_id')
                ->leftJoin('user_has_roles', 'roles.id', '=', 'user_has_roles.role_id')
                ->where('permissions.name', $permissionName)
                ->where(function ($q) {
                    $q->where('user_has_roles.user_id', $this->id)
                        ->orWhere('roles.name', $this->role);
                })
                ->exists();
        } catch (\Throwable) {
            return false;
        }
    }
}
