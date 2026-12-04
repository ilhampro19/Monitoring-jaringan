<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuditTrailService
{
    public static function log(
        string $action,
        string $module,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?int $userId = null,
        ?Request $request = null
    ): void {
        try {
            $req = $request ?? request();

            DB::table('system_audit_trails')->insert([
                'user_id' => $userId ?? auth()->id(),
                'action_performed' => $action,
                'module_affected' => $module,
                'ip_address' => $req?->ip() ?? '127.0.0.1',
                'user_agent' => substr((string) ($req?->userAgent() ?? 'CLI/System'), 0, 255),
                'old_values' => $oldValues ? json_encode($oldValues) : null,
                'new_values' => $newValues ? json_encode($newValues) : null,
                'created_at' => now(),
            ]);
        } catch (\Throwable) {
            // Jangan menggagalkan transaksi utama bila audit log gagal
        }
    }

    public static function logAlertHistory(int $alertId, string $action, ?string $details = null, ?int $userId = null): void
    {
        try {
            DB::table('alert_audit_histories')->insert([
                'alert_id' => $alertId,
                'user_id' => $userId ?? auth()->id(),
                'action' => $action,
                'details' => $details,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable) {
            // Abaikan bila tabel belum tersedia
        }
    }

    public static function logSecurityLogin(string $email, bool $isSuccessful, ?string $failureReason = null, ?Request $request = null): void
    {
        try {
            $req = $request ?? request();

            DB::table('security_login_events')->insert([
                'attempted_email' => $email,
                'ip_address' => $req?->ip() ?? '127.0.0.1',
                'is_successful' => $isSuccessful,
                'failure_reason' => $failureReason,
                'attempted_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable) {
            // Abaikan error non-kritis
        }
    }

    public static function openActivitySession(int $userId, ?Request $request = null): void
    {
        try {
            $req = $request ?? request();

            DB::table('user_activity_sessions')->insert([
                'user_id' => $userId,
                'ip_address' => $req?->ip() ?? '127.0.0.1',
                'user_agent' => substr((string) ($req?->userAgent() ?? 'Unknown'), 0, 255),
                'login_at' => now(),
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable) {
            // Abaikan error non-kritis
        }
    }

    public static function closeActivitySessions(int $userId): void
    {
        try {
            DB::table('user_activity_sessions')
                ->where('user_id', $userId)
                ->where('is_active', true)
                ->update([
                    'logout_at' => now(),
                    'is_active' => false,
                    'updated_at' => now(),
                ]);
        } catch (\Throwable) {
            // Abaikan error non-kritis
        }
    }
}
