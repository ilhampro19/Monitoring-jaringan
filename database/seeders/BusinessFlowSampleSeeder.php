<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class BusinessFlowSampleSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Ticket Categories
        $categories = [
            ['name' => 'Konektivitas Jaringan Down', 'description' => 'Host fisik atau gateway tidak dapat dihubungi'],
            ['name' => 'Latensi Tinggi / Packet Loss', 'description' => 'Jaringan lambat dan latensi melebihi batas toleransi'],
            ['name' => 'Kerusakan Hardware BMN', 'description' => 'Kerusakan fisik port, adaptor power, atau modul SFP'],
            ['name' => 'Konfigurasi VLAN & Routing', 'description' => 'Penyesuaian konfigurasi routing atau segmentasi IP'],
        ];
        foreach ($categories as $cat) {
            DB::table('ticket_categories')->updateOrInsert(['name' => $cat['name']], $cat);
        }

        // 2. Ticket Priorities
        $priorities = [
            ['name' => 'P1 - Emergency', 'sla_hours_resolution' => 2, 'badge_color' => 'red'],
            ['name' => 'P2 - High', 'sla_hours_resolution' => 4, 'badge_color' => 'amber'],
            ['name' => 'P3 - Medium', 'sla_hours_resolution' => 8, 'badge_color' => 'blue'],
            ['name' => 'P4 - Low', 'sla_hours_resolution' => 24, 'badge_color' => 'gray'],
        ];
        foreach ($priorities as $p) {
            DB::table('ticket_priorities')->updateOrInsert(['name' => $p['name']], $p);
        }

        // 3. Ticket Statuses
        $statuses = [
            ['name' => 'Open', 'is_closed_state' => false],
            ['name' => 'In Progress', 'is_closed_state' => false],
            ['name' => 'Pending Vendor', 'is_closed_state' => false],
            ['name' => 'Resolved', 'is_closed_state' => true],
            ['name' => 'Closed', 'is_closed_state' => true],
        ];
        foreach ($statuses as $s) {
            DB::table('ticket_statuses')->updateOrInsert(['name' => $s['name']], $s);
        }

        // 4. Sample Tickets
        $adminId = DB::table('users')->where('email', 'admin@monitoring.local')->value('id') ?? 1;
        $technicianId = DB::table('users')->where('email', 'teknisi@monitoring.local')->value('id') ?? 2;
        $auditorId = DB::table('users')->where('email', 'auditor@kemendagri.go.id')->value('id') ?? 5;
        $leaderId = DB::table('users')->where('email', 'irjen@kemendagri.go.id')->value('id') ?? 4;

        $device = DB::table('devices')->first();
        $deviceId = $device ? $device->id : null;

        $p1Id = DB::table('ticket_priorities')->where('name', 'P1 - Emergency')->value('id') ?? 1;
        $p2Id = DB::table('ticket_priorities')->where('name', 'P2 - High')->value('id') ?? 2;
        $cat1Id = DB::table('ticket_categories')->first()->id ?? 1;
        $openStatusId = DB::table('ticket_statuses')->where('name', 'Open')->value('id') ?? 1;
        $resolvedStatusId = DB::table('ticket_statuses')->where('name', 'Resolved')->value('id') ?? 4;

        if (DB::table('tickets')->count() === 0) {
            $t1Id = DB::table('tickets')->insertGetId([
                'ticket_number' => 'TKT-202610-0001',
                'title' => 'Insiden Down: Server Web Production Tidak Merespons Ping',
                'description' => 'Host 192.168.10.15 terdeteksi offline dari engine monitoring. Perlu investigasi fisik dan power source.',
                'device_id' => $deviceId,
                'category_id' => $cat1Id,
                'priority_id' => $p1Id,
                'status_id' => $openStatusId,
                'created_by' => $adminId,
                'created_at' => now()->subHours(3),
                'updated_at' => now()->subHours(3),
            ]);

            DB::table('ticket_assignments')->insert([
                'ticket_id' => $t1Id,
                'technician_user_id' => $technicianId,
                'assigned_by_user_id' => $adminId,
                'assignment_instructions' => 'Mohon cek status kabel UTP dan port switch rack B1 segera.',
                'assigned_at' => now()->subHours(2),
                'created_at' => now()->subHours(2),
                'updated_at' => now()->subHours(2),
            ]);

            $t2Id = DB::table('tickets')->insertGetId([
                'ticket_number' => 'TKT-202610-0002',
                'title' => 'Perbaikan Latensi Tinggi pada Switch Distribusi Lt 2',
                'description' => 'Terjadi lonjakan latensi hingga 140ms karena broadcast storm pada VLAN Pegawai.',
                'device_id' => $deviceId,
                'category_id' => $cat1Id,
                'priority_id' => $p2Id,
                'status_id' => $resolvedStatusId,
                'created_by' => $adminId,
                'resolved_at' => now()->subHours(1),
                'created_at' => now()->subDays(1),
                'updated_at' => now()->subHours(1),
            ]);

            DB::table('ticket_solutions')->insert([
                'ticket_id' => $t2Id,
                'root_cause' => 'Looping fisik kabel patch cord pada access point ruang rapat',
                'action_taken' => 'Mencabut kabel looping dan mengaktifkan spanning-tree bpduguard pada port switch',
                'preventive_recommendation' => 'Edukasi staf agar tidak memindahkan kabel jaringan sembarangan',
                'resolved_by_user_id' => $technicianId,
                'created_at' => now()->subHours(1),
                'updated_at' => now()->subHours(1),
            ]);
        }

        // 5. Sample Vendors & BMN Records
        $vendorId = DB::table('vendors')->insertGetId([
            'name' => 'PT. Cisco Systems Indonesia / Mitra Solusi',
            'contact_person' => 'Budi Santoso',
            'phone' => '021-5299-1234',
            'email' => 'support@mitrasolusi.co.id',
            'address' => 'Jl. Jenderal Sudirman Kav. 52, Jakarta',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        if ($deviceId && DB::table('bmn_asset_records')->count() === 0) {
            DB::table('bmn_asset_records')->insert([
                [
                    'bmn_code' => '3.05.02.01.001',
                    'nup_number' => '000001',
                    'device_id' => $deviceId,
                    'procurement_year' => 2024,
                    'procurement_cost' => 145000000.00,
                    'source_budget' => 'DIPA APBN Itjen Kemendagri TA 2024',
                    'physical_condition' => 'baik',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'bmn_code' => '3.05.02.01.002',
                    'nup_number' => '000002',
                    'device_id' => null,
                    'procurement_year' => 2023,
                    'procurement_cost' => 88500000.00,
                    'source_budget' => 'DIPA APBN Itjen Kemendagri TA 2023',
                    'physical_condition' => 'rusak_ringan',
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ]);

            DB::table('device_warranties')->insert([
                'device_id' => $deviceId,
                'contract_number' => 'KTR/TI/ITJEN/2024/012',
                'vendor_id' => $vendorId,
                'start_date' => '2024-01-01',
                'end_date' => '2027-12-31',
                'sla_response_time' => '4 Jam Onsite 24x7',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 6. Sample SLA Targets & Evaluations
        if (DB::table('sla_targets')->count() === 0) {
            $sla1 = DB::table('sla_targets')->insertGetId([
                'service_name' => 'Jaringan Inti Backbone Data Center',
                'target_uptime_percent' => 99.8,
                'max_mttr_minutes' => 30,
                'description' => 'Ketersediaan konektivitas router core dan switch distribusi utama',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $sla2 = DB::table('sla_targets')->insertGetId([
                'service_name' => 'Gateway Akses Internet Kemendagri',
                'target_uptime_percent' => 99.5,
                'max_mttr_minutes' => 60,
                'description' => 'Konektivitas ISP Astinet Telkom ke seluruh ruang kerja Itjen',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('monthly_sla_evaluations')->insert([
                [
                    'sla_target_id' => $sla1,
                    'year' => (int) date('Y'),
                    'month' => (int) date('n'),
                    'achieved_uptime_percent' => 99.85,
                    'total_downtime_minutes' => 45,
                    'is_compliant' => true,
                    'audit_notes' => 'Kepatuhan terpenuhi sesuai standar kepatuhan TIK Itjen.',
                    'audited_by_user_id' => $auditorId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
                [
                    'sla_target_id' => $sla2,
                    'year' => (int) date('Y'),
                    'month' => (int) date('n'),
                    'achieved_uptime_percent' => 99.60,
                    'total_downtime_minutes' => 80,
                    'is_compliant' => true,
                    'audit_notes' => 'Downtime terjadi saat maintenance terjadwal malam hari.',
                    'audited_by_user_id' => $auditorId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            ]);

            // Sample Executive Report
            DB::table('executive_reports')->insert([
                'report_title' => 'Laporan Kinerja Jaringan & Pemenuhan SLA Triwulan III',
                'report_type' => 'monthly_performance',
                'period_start' => '2026-07-01',
                'period_end' => '2026-09-30',
                'prepared_by_user_id' => $adminId,
                'approved_by_user_id' => $leaderId,
                'approval_status' => 'approved',
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // Sample KPI
            $kpiId = DB::table('kpi_indicators')->insertGetId([
                'kpi_code' => 'KPI-NOC-01',
                'name' => 'Tingkat Ketersediaan Jaringan (Uptime SLA)',
                'measurement_unit' => '%',
                'target_value' => 99.5,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('kpi_assessments')->insert([
                'kpi_indicator_id' => $kpiId,
                'year' => (int) date('Y'),
                'month' => (int) date('n'),
                'actual_score' => 99.8,
                'justification' => 'Performa infrastruktur jaringan stabil dan penanganan tiket cepat.',
                'evaluated_by_user_id' => $leaderId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
}
