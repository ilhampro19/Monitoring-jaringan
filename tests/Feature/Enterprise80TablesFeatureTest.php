<?php

namespace Tests\Feature;

use App\Models\Device;
use App\Models\NetworkAlert;
use App\Models\User;
use App\Services\NetworkPingService;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class Enterprise80TablesFeatureTest extends TestCase
{
    use RefreshDatabase;

    public function test_ping_service_rejects_command_injection_payloads(): void
    {
        $service = new NetworkPingService();

        $this->assertTrue($service->isValidHost('127.0.0.1'));
        $this->assertTrue($service->isValidHost('itjen.kemendagri.go.id'));
        $this->assertFalse($service->isValidHost('127.0.0.1 && calc.exe'));
        $this->assertFalse($service->isValidHost('8.8.8.8; whoami'));
        $this->assertFalse($service->isValidHost('$(id)'));

        $result = $service->pingHost('127.0.0.1 && whoami');
        $this->assertEquals('offline', $result['status']);
        $this->assertEquals(100.0, $result['packet_loss']);
    }

    public function test_rbac_blocks_auditor_from_mutating_operational_and_system_endpoints(): void
    {
        $this->seed(DatabaseSeeder::class);
        $auditor = User::where('role', 'auditor')->firstOrFail();
        $device = Device::firstOrFail();

        $this->actingAs($auditor)->post('/tickets', [
            'title' => 'Unauthorized Ticket',
            'description' => 'Should fail',
        ])->assertForbidden();

        $this->actingAs($auditor)->post('/procurement', [
            'device_id' => $device->id,
            'proposed_fiscal_year' => 2027,
            'justification_reason' => 'Test',
            'estimated_cost' => 1000000,
            'priority' => 'medium',
        ])->assertForbidden();

        $this->actingAs($auditor)->post('/notifications', [
            'channel_name' => 'Test',
            'channel_type' => 'telegram',
            'destination_target' => '@test',
        ])->assertForbidden();

        $this->actingAs($auditor)->post('/audit-security/backup')->assertForbidden();
        $this->actingAs($auditor)->post('/topology/credentials', [
            'device_id' => $device->id,
            'protocol' => 'ssh',
            'port' => 22,
            'secret' => 'secret',
        ])->assertForbidden();

        // Auditor CAN view audit, governance, topology, telemetry, and sla pages
        $this->actingAs($auditor)->get('/governance')->assertOk();
        $this->actingAs($auditor)->get('/audit-security')->assertOk();
        $this->actingAs($auditor)->get('/topology')->assertOk();
        $this->actingAs($auditor)->get('/telemetry')->assertOk();
        $this->actingAs($auditor)->get('/sla-reports')->assertOk();
    }

    public function test_full_enterprise_seeder_populates_all_business_tables(): void
    {
        $this->seed(DatabaseSeeder::class);

        // Trigger SLA page once so monthly_sla_evaluations, kpi_indicators, kpi_assessments, executive_reports are initialized
        $admin = User::where('role', 'admin')->firstOrFail();
        $this->actingAs($admin)->get('/sla-reports')->assertOk();
        $this->actingAs($admin)->get('/bmn-assets')->assertOk();

        // Trigger notification test so alert_dispatch_logs has a row
        $channelId = DB::table('alert_notification_channels')->value('id');
        $this->actingAs($admin)->post("/notifications/{$channelId}/test")->assertRedirect();

        $businessTables = [
            'users', 'devices', 'monitoring_logs', 'network_alerts',
            'roles', 'permissions', 'role_has_permissions', 'user_has_roles',
            'departments', 'job_positions', 'user_profiles', 'user_activity_sessions',
            'vendors', 'buildings', 'rooms', 'server_racks', 'rack_units',
            'device_categories', 'device_models', 'device_interfaces', 'device_connections',
            'device_credentials', 'ip_subnets', 'ip_allocations',
            'ping_targets', 'snmp_metrics', 'interface_traffic_logs', 'internet_speedtest_logs',
            'dns_monitoring_logs', 'ssl_certificate_monitors', 'port_service_monitors',
            'daily_uptime_stats', 'network_outage_events', 'diagnostic_traceroutes',
            'alert_severities', 'alert_categories', 'alert_rules', 'alert_acknowledgements',
            'alert_notification_channels', 'alert_dispatch_logs', 'alert_silences',
            'alert_escalations', 'alert_audit_histories',
            'ticket_categories', 'ticket_priorities', 'ticket_statuses', 'tickets',
            'ticket_assignments', 'ticket_comments', 'ticket_attachments', 'ticket_solutions',
            'ticket_work_logs', 'ticket_feedbacks',
            'bmn_asset_records', 'device_warranties', 'device_licenses',
            'spare_part_inventory', 'spare_part_usages', 'maintenance_schedules',
            'maintenance_checklists', 'maintenance_task_results', 'device_backup_configs',
            'sla_targets', 'monthly_sla_evaluations', 'kpi_indicators', 'kpi_assessments',
            'executive_reports', 'procurement_recommendations',
            'system_audit_trails', 'system_configurations', 'security_login_events',
            'database_backup_records',
        ];

        $this->assertCount(72, $businessTables);

        foreach ($businessTables as $table) {
            $count = DB::table($table)->count();
            $this->assertGreaterThan(0, $count, "Tabel '{$table}' harus memiliki minimal 1 data aktif.");
        }
    }

    public function test_end_to_end_new_modules_crud_and_diagnostics(): void
    {
        Storage::fake('local');
        Storage::fake('public');

        $this->seed(DatabaseSeeder::class);
        $admin = User::where('role', 'admin')->firstOrFail();
        $leader = User::where('role', 'leader')->firstOrFail();
        $device = Device::firstOrFail();
        $alert = NetworkAlert::firstOrFail();
        $ticketId = DB::table('tickets')->value('id');

        // 1. Governance & Audit backup
        $this->actingAs($admin)->post('/governance/configurations', [
            'config_key' => 'ping_warning_latency_ms',
            'config_value' => '75',
            'group_name' => 'monitoring',
        ])->assertRedirect();
        $this->assertDatabaseHas('system_configurations', ['config_key' => 'ping_warning_latency_ms', 'config_value' => '75']);

        $this->actingAs($admin)->post('/audit-security/backup')->assertRedirect();
        $this->assertGreaterThanOrEqual(2, DB::table('database_backup_records')->count());

        // 2. Topology encrypted credential
        $this->actingAs($admin)->post('/topology/credentials', [
            'device_id' => $device->id,
            'protocol' => 'ssh',
            'port' => 22,
            'username' => 'noc-admin',
            'secret' => 'SuperSecretKey123!',
        ])->assertRedirect();
        $savedSecret = DB::table('device_credentials')->where('protocol', 'ssh')->value('encrypted_secret');
        $this->assertNotEquals('SuperSecretKey123!', $savedSecret);

        // 3. Telemetry diagnostics (DNS, SSL, Port, Traceroute)
        $this->actingAs($admin)->post('/telemetry/dns-check', [
            'domain_name' => 'itjen.kemendagri.go.id',
            'dns_server_ip' => '8.8.8.8',
        ])->assertRedirect();
        $this->actingAs($admin)->post('/telemetry/ssl-check', [
            'domain_url' => 'itjen.kemendagri.go.id',
        ])->assertRedirect();
        $this->actingAs($admin)->post('/telemetry/port-check', [
            'device_id' => $device->id,
            'service_name' => 'HTTPS',
            'port_number' => 443,
        ])->assertRedirect();
        $this->actingAs($admin)->post('/telemetry/traceroute', [
            'device_id' => $device->id,
            'destination_host' => 'itjen.kemendagri.go.id',
        ])->assertRedirect();

        // 4. Alerts acknowledge, escalate, silence
        $this->actingAs($admin)->post("/alerts/{$alert->id}/acknowledge", [
            'acknowledgement_note' => 'Sedang dicek',
        ])->assertRedirect();
        $this->actingAs($admin)->post("/alerts/{$alert->id}/escalate", [
            'escalation_level' => 2,
            'escalated_to_user_id' => $leader->id,
            'action_taken' => 'Eskalasi pimpinan',
        ])->assertRedirect();

        // 5. Ticket comment, attachment, work log, feedback
        $this->actingAs($admin)->post("/tickets/{$ticketId}/comments", ['comment' => 'Progress update'])->assertRedirect();
        $this->actingAs($admin)->post("/tickets/{$ticketId}/work-logs", ['minutes_spent' => 20, 'work_summary' => 'Ganti kabel'])->assertRedirect();
        $this->actingAs($admin)->post("/tickets/{$ticketId}/attachments", [
            'attachment' => UploadedFile::fake()->create('bukti.pdf', 50, 'application/pdf'),
        ])->assertRedirect();
        $this->actingAs($leader)->post("/tickets/{$ticketId}/feedback", ['rating_stars' => 5, 'feedback_notes' => 'Bagus'])->assertRedirect();

        // 6. Dynamic SLA recalculation & Leader approval on Executive Report
        $this->actingAs($admin)->post('/sla-reports/recalculate', ['year' => date('Y'), 'month' => date('n')])->assertRedirect();
        $this->actingAs($admin)->post('/sla-reports/executive-reports', [
            'report_title' => 'Laporan Bulanan Baru',
            'report_type' => 'monthly_performance',
            'period_start' => '2026-10-01',
            'period_end' => '2026-10-31',
        ])->assertRedirect();

        $reportId = DB::table('executive_reports')->where('report_title', 'Laporan Bulanan Baru')->value('id');
        $this->actingAs($leader)->patch("/sla-reports/executive-reports/{$reportId}/review", [
            'approval_status' => 'approved',
        ])->assertRedirect();
        $this->assertDatabaseHas('executive_reports', ['id' => $reportId, 'approval_status' => 'approved']);
    }
}
