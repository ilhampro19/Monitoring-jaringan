<?php

namespace App\Http\Controllers;

use App\Services\AuditTrailService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class SystemGovernanceController extends Controller
{
    /**
     * Halaman Tata Kelola Sistem: RBAC (roles/permissions), Unit Kerja, Jabatan, Profil Pegawai, & Konfigurasi Global.
     */
    public function index(Request $request): Response
    {
        abort_if(! $request->user()->canAudit(), 403, 'Akses terbatas untuk Administrator, Auditor, atau Pimpinan.');

        $users = DB::table('users')
            ->leftJoin('user_profiles', 'users.id', '=', 'user_profiles.user_id')
            ->leftJoin('departments', 'user_profiles.department_id', '=', 'departments.id')
            ->leftJoin('job_positions', 'user_profiles.position_id', '=', 'job_positions.id')
            ->select([
                'users.id',
                'users.name',
                'users.email',
                'users.role',
                'users.jabatan',
                'users.unit_kerja',
                'users.phone',
                'user_profiles.nip',
                'user_profiles.pangkat_golongan',
                'user_profiles.department_id',
                'user_profiles.position_id',
                'user_profiles.office_phone',
                'departments.name as department_name',
                'job_positions.name as position_name',
            ])
            ->orderBy('users.id')
            ->get();

        $roles = DB::table('roles')->orderBy('id')->get();
        $permissions = DB::table('permissions')->orderBy('module')->orderBy('name')->get();
        $rolePermissions = DB::table('role_has_permissions')->get();
        $userRoles = DB::table('user_has_roles')->get();
        $departments = DB::table('departments')->orderBy('code')->get();
        $jobPositions = DB::table('job_positions')->orderBy('code')->get();
        $configurations = DB::table('system_configurations')->orderBy('group_name')->orderBy('config_key')->get();

        return Inertia::render('Governance/Index', [
            'users' => $users,
            'roles' => $roles,
            'permissions' => $permissions,
            'rolePermissions' => $rolePermissions,
            'userRoles' => $userRoles,
            'departments' => $departments,
            'jobPositions' => $jobPositions,
            'configurations' => $configurations,
        ]);
    }

    /**
     * Update role & profil kedinasan user (sync users, user_has_roles, user_profiles).
     */
    public function updateUserProfile(Request $request, int $userId): RedirectResponse
    {
        abort_if(! $request->user()->canManageSystem(), 403, 'Hanya Administrator NOC yang berwenang mengubah role & profil pegawai.');

        $validated = $request->validate([
            'role' => 'required|in:leader,admin,technician,auditor',
            'nip' => 'nullable|string|max:30',
            'pangkat_golongan' => 'nullable|string|max:50',
            'department_id' => 'nullable|exists:departments,id',
            'position_id' => 'nullable|exists:job_positions,id',
            'office_phone' => 'nullable|string|max:25',
            'bio' => 'nullable|string|max:500',
        ]);

        $targetUser = DB::table('users')->where('id', $userId)->first();
        abort_if(! $targetUser, 404);

        DB::table('users')->where('id', $userId)->update([
            'role' => $validated['role'],
            'updated_at' => now(),
        ]);

        // Sync user_has_roles
        $roleId = DB::table('roles')->where('name', $validated['role'])->value('id');
        if ($roleId) {
            DB::table('user_has_roles')->where('user_id', $userId)->delete();
            DB::table('user_has_roles')->insert([
                'user_id' => $userId,
                'role_id' => $roleId,
            ]);
        }

        // Sync user_profiles
        DB::table('user_profiles')->updateOrInsert(
            ['user_id' => $userId],
            [
                'nip' => $validated['nip'] ?: null,
                'pangkat_golongan' => $validated['pangkat_golongan'] ?: null,
                'department_id' => $validated['department_id'] ?: null,
                'position_id' => $validated['position_id'] ?: null,
                'office_phone' => $validated['office_phone'] ?: null,
                'bio' => $validated['bio'] ?: null,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        AuditTrailService::log(
            'update_user_role_profile',
            'rbac',
            ['role' => $targetUser->role],
            ['user_id' => $userId, 'role' => $validated['role'], 'nip' => $validated['nip'] ?? null]
        );

        return back()->with('success', "Role dan profil pegawai {$targetUser->name} berhasil diperbarui.");
    }

    /**
     * Toggle hak akses permission pada role (role_has_permissions).
     */
    public function toggleRolePermission(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageSystem(), 403, 'Hanya Administrator NOC yang dapat mengubah matriks hak akses.');

        $validated = $request->validate([
            'role_id' => 'required|exists:roles,id',
            'permission_id' => 'required|exists:permissions,id',
        ]);

        $exists = DB::table('role_has_permissions')
            ->where('role_id', $validated['role_id'])
            ->where('permission_id', $validated['permission_id'])
            ->exists();

        if ($exists) {
            DB::table('role_has_permissions')
                ->where('role_id', $validated['role_id'])
                ->where('permission_id', $validated['permission_id'])
                ->delete();
            $action = 'revoke_permission';
        } else {
            DB::table('role_has_permissions')->insert([
                'role_id' => $validated['role_id'],
                'permission_id' => $validated['permission_id'],
            ]);
            $action = 'grant_permission';
        }

        AuditTrailService::log($action, 'rbac', null, $validated);

        return back()->with('success', 'Matriks hak akses role berhasil diperbarui.');
    }

    /**
     * Tambah unit kerja / departemen baru (departments).
     */
    public function storeDepartment(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageSystem(), 403, 'Hanya Administrator NOC yang dapat menambah unit kerja.');

        $validated = $request->validate([
            'code' => 'required|string|max:30|unique:departments,code',
            'name' => 'required|string|max:150',
            'leader_name' => 'nullable|string|max:150',
            'contact_email' => 'nullable|email|max:150',
        ]);

        DB::table('departments')->insert(array_merge($validated, [
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('create_department', 'organization', null, $validated);

        return back()->with('success', "Unit kerja {$validated['name']} berhasil ditambahkan.");
    }

    /**
     * Tambah jabatan kedinasan (job_positions).
     */
    public function storeJobPosition(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageSystem(), 403, 'Hanya Administrator NOC yang dapat menambah jabatan.');

        $validated = $request->validate([
            'code' => 'required|string|max:30|unique:job_positions,code',
            'name' => 'required|string|max:150',
            'level' => 'required|string|max:50',
        ]);

        DB::table('job_positions')->insert(array_merge($validated, [
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('create_job_position', 'organization', null, $validated);

        return back()->with('success', "Jabatan {$validated['name']} berhasil ditambahkan.");
    }

    /**
     * Simpan atau perbarui konfigurasi global aplikasi (system_configurations).
     */
    public function saveConfiguration(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageSystem(), 403, 'Hanya Administrator NOC yang dapat mengubah konfigurasi sistem.');

        $validated = $request->validate([
            'config_key' => 'required|string|max:100',
            'config_value' => 'required|string|max:1000',
            'group_name' => 'nullable|string|max:50',
            'description' => 'nullable|string|max:255',
        ]);

        $old = DB::table('system_configurations')->where('config_key', $validated['config_key'])->first();

        DB::table('system_configurations')->updateOrInsert(
            ['config_key' => $validated['config_key']],
            [
                'config_value' => $validated['config_value'],
                'group_name' => $validated['group_name'] ?? ($old->group_name ?? 'general'),
                'description' => $validated['description'] ?? ($old->description ?? null),
                'updated_at' => now(),
                'created_at' => $old->created_at ?? now(),
            ]
        );

        AuditTrailService::log(
            'save_system_configuration',
            'system_config',
            $old ? ['config_key' => $old->config_key, 'config_value' => $old->config_value] : null,
            $validated
        );

        return back()->with('success', "Konfigurasi '{$validated['config_key']}' berhasil disimpan.");
    }

    /**
     * Halaman Audit Keamanan, Sesi Pengguna, & Pencadangan Database.
     */
    public function auditSecurity(Request $request): Response
    {
        abort_if(! $request->user()->canAudit(), 403, 'Halaman Audit & Keamanan hanya untuk Admin, Auditor, atau Pimpinan.');

        $auditTrails = DB::table('system_audit_trails')
            ->leftJoin('users', 'system_audit_trails.user_id', '=', 'users.id')
            ->select(['system_audit_trails.*', 'users.name as user_name', 'users.role as user_role'])
            ->orderByDesc('system_audit_trails.id')
            ->limit(50)
            ->get();

        $loginEvents = DB::table('security_login_events')
            ->orderByDesc('id')
            ->limit(50)
            ->get();

        $activitySessions = DB::table('user_activity_sessions')
            ->leftJoin('users', 'user_activity_sessions.user_id', '=', 'users.id')
            ->select(['user_activity_sessions.*', 'users.name as user_name', 'users.email as user_email', 'users.role as user_role'])
            ->orderByDesc('user_activity_sessions.id')
            ->limit(40)
            ->get();

        $backups = DB::table('database_backup_records')
            ->leftJoin('users', 'database_backup_records.triggered_by_user_id', '=', 'users.id')
            ->select(['database_backup_records.*', 'users.name as triggered_by_name'])
            ->orderByDesc('database_backup_records.id')
            ->limit(25)
            ->get();

        return Inertia::render('Audit/Index', [
            'auditTrails' => $auditTrails,
            'loginEvents' => $loginEvents,
            'activitySessions' => $activitySessions,
            'backups' => $backups,
            'stats' => [
                'total_audits' => DB::table('system_audit_trails')->count(),
                'failed_logins' => DB::table('security_login_events')->where('is_successful', false)->count(),
                'active_sessions' => DB::table('user_activity_sessions')->where('is_active', true)->count(),
                'total_backups' => DB::table('database_backup_records')->where('status', 'success')->count(),
            ],
        ]);
    }

    /**
     * Jalankan pencadangan snapshot basis data (database_backup_records).
     */
    public function triggerDatabaseBackup(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageSystem(), 403, 'Hanya Administrator NOC yang dapat memicu pencadangan basis data.');

        $filename = 'backup_monitoring_jaringan_'.now()->format('Ymd_His').'.json';
        $relativePath = 'backups/'.$filename;

        try {
            $snapshot = [
                'generated_at' => now()->toISOString(),
                'triggered_by' => $request->user()->email,
                'connection' => config('database.default'),
                'counts' => [
                    'users' => DB::table('users')->count(),
                    'devices' => DB::table('devices')->count(),
                    'monitoring_logs' => DB::table('monitoring_logs')->count(),
                    'network_alerts' => DB::table('network_alerts')->count(),
                    'tickets' => DB::table('tickets')->count(),
                    'bmn_asset_records' => DB::table('bmn_asset_records')->count(),
                    'sla_targets' => DB::table('sla_targets')->count(),
                ],
                'devices' => DB::table('devices')->get(),
                'system_configurations' => DB::table('system_configurations')->get(),
            ];

            $encoded = json_encode($snapshot, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
            Storage::disk('local')->put($relativePath, $encoded ?: '{}');
            $bytes = strlen($encoded ?: '{}');

            DB::table('database_backup_records')->insert([
                'backup_filename' => $filename,
                'storage_disk' => 'local',
                'file_size_bytes' => $bytes,
                'status' => 'success',
                'triggered_by_user_id' => $request->user()->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            AuditTrailService::log('database_backup', 'backup', null, ['filename' => $filename, 'bytes' => $bytes]);

            return back()->with('success', "Backup basis data '{$filename}' berhasil dibuat (".number_format($bytes / 1024, 2).' KB).');
        } catch (\Throwable $e) {
            DB::table('database_backup_records')->insert([
                'backup_filename' => $filename,
                'storage_disk' => 'local',
                'file_size_bytes' => 0,
                'status' => 'failed',
                'triggered_by_user_id' => $request->user()->id,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            return back()->with('error', 'Backup basis data gagal: '.$e->getMessage());
        }
    }
}
