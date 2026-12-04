<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;

class FullEnterpriseSeeder extends Seeder
{
    public function run(): void
    {
        $adminId = DB::table('users')->where('role', 'admin')->value('id') ?? 1;
        $techId = DB::table('users')->where('role', 'technician')->value('id') ?? $adminId;
        $leaderId = DB::table('users')->where('role', 'leader')->value('id') ?? $adminId;
        $auditorId = DB::table('users')->where('role', 'auditor')->value('id') ?? $adminId;

        // 1. Permissions, role_has_permissions, user_has_roles
        $permissions = [
            ['name' => 'dashboard.view', 'module' => 'dashboard', 'description' => 'Melihat dashboard monitoring'],
            ['name' => 'devices.manage', 'module' => 'devices', 'description' => 'Menambah, mengubah, menghapus perangkat'],
            ['name' => 'topology.manage', 'module' => 'topology', 'description' => 'Mengelola topologi fisik, rak, dan IPAM'],
            ['name' => 'telemetry.run', 'module' => 'telemetry', 'description' => 'Menjalankan cek DNS, SSL, port, dan traceroute'],
            ['name' => 'alerts.resolve', 'module' => 'alerts', 'description' => 'Acknowledge, eskalasi, dan menyelesaikan insiden'],
            ['name' => 'tickets.manage', 'module' => 'tickets', 'description' => 'Membuat dan menyelesaikan tiket gangguan'],
            ['name' => 'bmn.manage', 'module' => 'bmn', 'description' => 'Mengelola BMN, lisensi, suku cadang, dan maintenance'],
            ['name' => 'sla.audit', 'module' => 'sla', 'description' => 'Mengevaluasi SLA, KPI, dan audit trail'],
            ['name' => 'procurement.approve', 'module' => 'procurement', 'description' => 'Menyetujui usulan anggaran pengadaan'],
            ['name' => 'system.configure', 'module' => 'system', 'description' => 'Mengelola RBAC, kredensial, dan backup database'],
        ];
        foreach ($permissions as $p) {
            DB::table('permissions')->updateOrInsert(['name' => $p['name']], array_merge($p, ['created_at' => now(), 'updated_at' => now()]));
        }

        $roleIds = DB::table('roles')->pluck('id', 'name');
        $permIds = DB::table('permissions')->pluck('id', 'name');

        $roleMatrix = [
            'admin' => array_keys($permIds->toArray()),
            'technician' => ['dashboard.view', 'devices.manage', 'topology.manage', 'telemetry.run', 'alerts.resolve', 'tickets.manage', 'bmn.manage'],
            'auditor' => ['dashboard.view', 'sla.audit'],
            'leader' => ['dashboard.view', 'sla.audit', 'procurement.approve'],
        ];
        foreach ($roleMatrix as $roleName => $perms) {
            $rId = $roleIds[$roleName] ?? null;
            if (! $rId) {
                continue;
            }
            foreach ($perms as $pName) {
                $pId = $permIds[$pName] ?? null;
                if ($pId) {
                    DB::table('role_has_permissions')->updateOrInsert(['role_id' => $rId, 'permission_id' => $pId], []);
                }
            }
        }

        foreach (DB::table('users')->get() as $u) {
            if (isset($roleIds[$u->role])) {
                DB::table('user_has_roles')->updateOrInsert(['user_id' => $u->id, 'role_id' => $roleIds[$u->role]], []);
            }
        }

        // 2. Job positions, user_profiles, user_activity_sessions
        $positions = [
            ['code' => 'IRJEN', 'name' => 'Inspektur Jenderal', 'level' => 'executive'],
            ['code' => 'PRANKOM-MUDA', 'name' => 'Pranata Komputer Ahli Muda', 'level' => 'functional'],
            ['code' => 'TEKNISI-NOC', 'name' => 'Teknisi Infrastruktur Jaringan', 'level' => 'staff'],
            ['code' => 'AUDITOR-TIK', 'name' => 'Auditor Ahli Pertama TIK', 'level' => 'functional'],
        ];
        foreach ($positions as $pos) {
            DB::table('job_positions')->updateOrInsert(['code' => $pos['code']], array_merge($pos, ['created_at' => now(), 'updated_at' => now()]));
        }

        $deptTiId = DB::table('departments')->where('code', 'BAG-TI')->value('id');
        $deptIrjenId = DB::table('departments')->where('code', 'IRJEN')->value('id');
        $deptIrwil1Id = DB::table('departments')->where('code', 'IRWIL-1')->value('id');
        $posIds = DB::table('job_positions')->pluck('id', 'code');

        $profiles = [
            ['user_id' => $leaderId, 'nip' => '196805121993031001', 'pangkat_golongan' => 'Pembina Utama (IV/e)', 'department_id' => $deptIrjenId, 'position_id' => $posIds['IRJEN'] ?? null, 'office_phone' => '021-3450038'],
            ['user_id' => $adminId, 'nip' => '198704212011011004', 'pangkat_golongan' => 'Penata (III/c)', 'department_id' => $deptTiId, 'position_id' => $posIds['PRANKOM-MUDA'] ?? null, 'office_phone' => '021-3450039'],
            ['user_id' => $techId, 'nip' => '199308152019021002', 'pangkat_golongan' => 'Penata Muda Tk.I (III/b)', 'department_id' => $deptTiId, 'position_id' => $posIds['TEKNISI-NOC'] ?? null, 'office_phone' => '021-3450040'],
            ['user_id' => $auditorId, 'nip' => '199102102015032003', 'pangkat_golongan' => 'Penata Muda (III/a)', 'department_id' => $deptIrwil1Id, 'position_id' => $posIds['AUDITOR-TIK'] ?? null, 'office_phone' => '021-3450041'],
        ];
        foreach ($profiles as $pr) {
            DB::table('user_profiles')->updateOrInsert(['user_id' => $pr['user_id']], array_merge($pr, ['created_at' => now(), 'updated_at' => now()]));
        }

        if (DB::table('user_activity_sessions')->count() === 0) {
            DB::table('user_activity_sessions')->insert([
                'user_id' => $adminId,
                'ip_address' => '127.0.0.1',
                'user_agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ItjenMonitor',
                'login_at' => now()->subMinutes(15),
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 3. Topology: buildings, rooms, server_racks, rack_units, device_categories, device_models, interfaces, connections, credentials, ipam
        DB::table('buildings')->updateOrInsert(['code' => 'GD-ITJEN-A'], [
            'name' => 'Gedung Inspektorat Jenderal Kemendagri',
            'location_city' => 'Jakarta Pusat',
            'address' => 'Jl. Medan Merdeka Timur No. 8, Gambir, Jakarta Pusat',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $buildingId = DB::table('buildings')->where('code', 'GD-ITJEN-A')->value('id');

        if (DB::table('rooms')->count() === 0) {
            DB::table('rooms')->insert([
                ['building_id' => $buildingId, 'room_number' => 'DC-01', 'name' => 'Ruang Data Center & NOC Utama', 'floor' => 2, 'is_datacenter' => true, 'created_at' => now(), 'updated_at' => now()],
                ['building_id' => $buildingId, 'room_number' => 'NET-03', 'name' => 'Ruang Distribusi Jaringan Lt.3', 'floor' => 3, 'is_datacenter' => false, 'created_at' => now(), 'updated_at' => now()],
            ]);
        }
        $roomId = DB::table('rooms')->value('id');

        DB::table('server_racks')->updateOrInsert(['rack_number' => 'RACK-DC-A1'], [
            'room_id' => $roomId,
            'name' => 'Rak Core Network & Firewall Utama',
            'total_units' => 42,
            'power_source' => 'Dual Redundant UPS 10kVA',
            'created_at' => now(),
            'updated_at' => now(),
        ]);
        $rackId = DB::table('server_racks')->where('rack_number', 'RACK-DC-A1')->value('id');

        $devices = DB::table('devices')->orderBy('id')->get();
        $firstDevId = $devices->first()?->id;
        $secondDevId = $devices->skip(1)->first()?->id ?? $firstDevId;

        if ($firstDevId && DB::table('rack_units')->count() === 0) {
            DB::table('rack_units')->insert([
                ['server_rack_id' => $rackId, 'unit_position' => 40, 'device_id' => $firstDevId, 'notes' => 'Core Gateway Backbone', 'created_at' => now(), 'updated_at' => now()],
                ['server_rack_id' => $rackId, 'unit_position' => 38, 'device_id' => $secondDevId, 'notes' => 'Distribusi Switch Lantai 2', 'created_at' => now(), 'updated_at' => now()],
            ]);
        }

        $cats = [
            ['code' => 'CORE-RTR', 'name' => 'Core Router', 'description' => 'Router inti gateway ISP & backbone'],
            ['code' => 'DIST-SW', 'name' => 'Distribution Switch', 'description' => 'Switch distribusi antar lantai & VLAN'],
            ['code' => 'WEB-SRV', 'name' => 'Web Application Server', 'description' => 'Server portal resmi & aplikasi Itjen'],
        ];
        foreach ($cats as $c) {
            DB::table('device_categories')->updateOrInsert(['code' => $c['code']], array_merge($c, ['created_at' => now(), 'updated_at' => now()]));
        }

        $vendorId = DB::table('vendors')->value('id');
        if (! $vendorId) {
            $vendorId = DB::table('vendors')->insertGetId([
                'name' => 'PT. Mitra Solusi Infrastruktur Nusantara',
                'contact_person' => 'Budi Santoso',
                'phone' => '021-5299-1234',
                'email' => 'support@mitrasolusi.co.id',
                'address' => 'Jakarta Pusat',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $catId = DB::table('device_categories')->value('id');
        if (DB::table('device_models')->count() === 0) {
            DB::table('device_models')->insert([
                ['vendor_id' => $vendorId, 'category_id' => $catId, 'brand' => 'Cisco', 'model_name' => 'Catalyst 9300-48P', 'specifications' => '48x 1G PoE+, 4x 10G SFP+', 'created_at' => now(), 'updated_at' => now()],
                ['vendor_id' => $vendorId, 'category_id' => $catId, 'brand' => 'Juniper', 'model_name' => 'MX204 Universal Router', 'specifications' => '4x 100G QSFP28, 8x 10G SFP+', 'created_at' => now(), 'updated_at' => now()],
            ]);
        }

        if ($firstDevId && DB::table('device_interfaces')->count() === 0) {
            $if1 = DB::table('device_interfaces')->insertGetId([
                'device_id' => $firstDevId, 'name' => 'TenGigabitEthernet0/1', 'mac_address' => '00:1A:2B:3C:4D:01', 'ip_address' => '192.168.10.1', 'speed_mbps' => 10000, 'status' => 'up', 'created_at' => now(), 'updated_at' => now(),
            ]);
            $if2 = DB::table('device_interfaces')->insertGetId([
                'device_id' => $secondDevId, 'name' => 'TenGigabitEthernet0/2', 'mac_address' => '00:1A:2B:3C:4D:02', 'ip_address' => '192.168.10.2', 'speed_mbps' => 10000, 'status' => 'up', 'created_at' => now(), 'updated_at' => now(),
            ]);

            DB::table('device_connections')->insert([
                'source_interface_id' => $if1, 'target_interface_id' => $if2, 'cable_type' => 'Single-Mode Fiber Optic LC-LC', 'cable_label' => 'FO-DC-A1-01', 'length_meters' => 15, 'created_at' => now(), 'updated_at' => now(),
            ]);

            DB::table('interface_traffic_logs')->insert([
                'device_interface_id' => $if1, 'bytes_in' => 948200120, 'bytes_out' => 612450890, 'speed_in_mbps' => 245.6, 'speed_out_mbps' => 132.4, 'recorded_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        if ($firstDevId && DB::table('device_credentials')->count() === 0) {
            DB::table('device_credentials')->insert([
                'device_id' => $firstDevId,
                'protocol' => 'snmp_v2c',
                'port' => 161,
                'username' => 'itjen-noc-ro',
                'encrypted_secret' => Crypt::encryptString('ItjenKemendagriSNMP#2026'),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        if (DB::table('ip_subnets')->count() === 0) {
            $subId = DB::table('ip_subnets')->insertGetId([
                'network_address' => '192.168.10.0', 'subnet_mask' => '255.255.255.0', 'cidr' => 24, 'gateway' => '192.168.10.1', 'vlan_id' => 'VLAN-10-SERVER', 'description' => 'Segmen Server & Core Network Itjen Kemendagri', 'created_at' => now(), 'updated_at' => now(),
            ]);
            DB::table('ip_allocations')->insert([
                'subnet_id' => $subId, 'ip_address' => '192.168.10.1', 'device_id' => $firstDevId, 'allocation_type' => 'static', 'assigned_to' => 'Core Router Gateway Itjen', 'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        // 4. Telemetry tables
        if (DB::table('ping_targets')->count() === 0) {
            DB::table('ping_targets')->insert([
                ['device_id' => $firstDevId, 'target_name' => 'Portal Resmi Itjen Kemendagri', 'host_or_ip' => 'itjen.kemendagri.go.id', 'interval_seconds' => 60, 'timeout_ms' => 2000, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
                ['device_id' => $firstDevId, 'target_name' => 'DNS Publik Resolver', 'host_or_ip' => '8.8.8.8', 'interval_seconds' => 60, 'timeout_ms' => 2000, 'is_active' => true, 'created_at' => now(), 'updated_at' => now()],
            ]);
        }
        if ($firstDevId && DB::table('snmp_metrics')->count() === 0) {
            DB::table('snmp_metrics')->insert([
                'device_id' => $firstDevId, 'cpu_usage_percent' => 24.5, 'ram_usage_percent' => 48.2, 'temperature_celsius' => 38.5, 'uptime_seconds' => 2592000, 'polled_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if (DB::table('internet_speedtest_logs')->count() === 0) {
            DB::table('internet_speedtest_logs')->insert([
                'isp_name' => 'Astinet Telkom / Backbone Kemendagri', 'download_speed_mbps' => 492.4, 'upload_speed_mbps' => 478.1, 'ping_latency_ms' => 7.8, 'server_location' => 'Jakarta IX', 'tested_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if (DB::table('dns_monitoring_logs')->count() === 0) {
            DB::table('dns_monitoring_logs')->insert([
                'domain_name' => 'itjen.kemendagri.go.id', 'dns_server_ip' => '8.8.8.8', 'resolve_time_ms' => 11.4, 'is_resolved' => true, 'resolved_ip' => '103.122.65.10', 'checked_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if (DB::table('ssl_certificate_monitors')->count() === 0) {
            DB::table('ssl_certificate_monitors')->insert([
                'domain_url' => 'itjen.kemendagri.go.id', 'issuer' => 'DigiCert / BSrE Kemendagri', 'valid_from' => now()->subDays(60)->toDateString(), 'valid_until' => now()->addDays(305)->toDateString(), 'days_remaining' => 305, 'is_valid' => true, 'last_checked_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if ($firstDevId && DB::table('port_service_monitors')->count() === 0) {
            DB::table('port_service_monitors')->insert([
                ['device_id' => $firstDevId, 'service_name' => 'HTTPS', 'port_number' => 443, 'status' => 'open', 'response_time_ms' => 4.2, 'checked_at' => now(), 'created_at' => now(), 'updated_at' => now()],
                ['device_id' => $firstDevId, 'service_name' => 'SSH', 'port_number' => 22, 'status' => 'open', 'response_time_ms' => 2.1, 'checked_at' => now(), 'created_at' => now(), 'updated_at' => now()],
            ]);
        }
        if ($firstDevId && DB::table('daily_uptime_stats')->count() === 0) {
            DB::table('daily_uptime_stats')->insert([
                'device_id' => $firstDevId, 'stat_date' => now()->toDateString(), 'uptime_percentage' => 99.85, 'total_pings' => 1440, 'successful_pings' => 1438, 'failed_pings' => 2, 'avg_latency_ms' => 9.4, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if ($firstDevId && DB::table('network_outage_events')->count() === 0) {
            DB::table('network_outage_events')->insert([
                'device_id' => $firstDevId, 'down_started_at' => now()->subDays(2), 'down_recovered_at' => now()->subDays(2)->addMinutes(12), 'duration_minutes' => 12, 'outage_reason' => 'Flap link sementara pada uplink ISP cadangan', 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if (DB::table('diagnostic_traceroutes')->count() === 0) {
            DB::table('diagnostic_traceroutes')->insert([
                'device_id' => $firstDevId, 'destination_host' => 'itjen.kemendagri.go.id', 'total_hops' => 3, 'hops_data' => json_encode([['hop' => 1, 'host' => '192.168.10.1', 'rtt_ms' => 1.1], ['hop' => 2, 'host' => '10.62.0.1', 'rtt_ms' => 4.5], ['hop' => 3, 'host' => 'itjen.kemendagri.go.id', 'rtt_ms' => 9.2]]), 'executed_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        // 5. Alert rules, severities, categories, ack, silence, escalation, audit history
        $severities = [
            ['name' => 'critical', 'color_badge' => 'red', 'level_weight' => 3],
            ['name' => 'warning', 'color_badge' => 'amber', 'level_weight' => 2],
            ['name' => 'info', 'color_badge' => 'blue', 'level_weight' => 1],
        ];
        foreach ($severities as $s) {
            DB::table('alert_severities')->updateOrInsert(['name' => $s['name']], array_merge($s, ['created_at' => now(), 'updated_at' => now()]));
        }
        $alertCats = [
            ['name' => 'Host Down', 'description' => 'Perangkat tidak merespons ping ICMP'],
            ['name' => 'High Latency', 'description' => 'Latensi jaringan melebihi ambang batas toleransi'],
            ['name' => 'Packet Loss', 'description' => 'Persentase kehilangan paket tinggi'],
        ];
        foreach ($alertCats as $ac) {
            DB::table('alert_categories')->updateOrInsert(['name' => $ac['name']], array_merge($ac, ['created_at' => now(), 'updated_at' => now()]));
        }
        $sevWarnId = DB::table('alert_severities')->where('name', 'warning')->value('id');
        $catLatId = DB::table('alert_categories')->where('name', 'High Latency')->value('id');
        if (DB::table('alert_rules')->count() === 0) {
            DB::table('alert_rules')->insert([
                'rule_name' => 'Ambang Latensi Normal Backbone Itjen', 'category_id' => $catLatId, 'severity_id' => $sevWarnId, 'metric_target' => 'latency', 'comparison_operator' => '>', 'threshold_value' => 80.0, 'consecutive_occurrences' => 3, 'is_enabled' => true, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        $firstAlertId = DB::table('network_alerts')->value('id');
        if ($firstAlertId) {
            if (DB::table('alert_acknowledgements')->count() === 0) {
                DB::table('alert_acknowledgements')->insert([
                    'alert_id' => $firstAlertId, 'acknowledged_by' => $techId, 'acknowledgement_note' => 'Tim teknisi NOC sedang melakukan pengecekan fisik port switch.', 'acknowledged_at' => now()->subMinutes(20), 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            if (DB::table('alert_escalations')->count() === 0) {
                DB::table('alert_escalations')->insert([
                    'alert_id' => $firstAlertId, 'escalation_level' => 1, 'escalated_to_user_id' => $adminId, 'action_taken' => 'Koordinasi penggantian modul SFP cadangan', 'escalated_at' => now()->subMinutes(10), 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            if (DB::table('alert_audit_histories')->count() === 0) {
                DB::table('alert_audit_histories')->insert([
                    'alert_id' => $firstAlertId, 'user_id' => $techId, 'action' => 'Acknowledged', 'details' => 'Alert diterima dan sedang ditangani oleh teknisi.', 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }
        if (DB::table('alert_silences')->count() === 0) {
            DB::table('alert_silences')->insert([
                'device_id' => $firstDevId, 'created_by' => $adminId, 'reason' => 'Window Pemeliharaan Firmware Akhir Pekan', 'starts_at' => now()->addDays(2), 'ends_at' => now()->addDays(2)->addHours(2), 'is_active' => true, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        // 6. Ticket comments, attachments, work logs, feedbacks
        $firstTicketId = DB::table('tickets')->value('id');
        if ($firstTicketId) {
            if (DB::table('ticket_comments')->count() === 0) {
                DB::table('ticket_comments')->insert([
                    'ticket_id' => $firstTicketId, 'user_id' => $techId, 'comment' => 'Sudah dilakukan pemeriksaan kabel patch cord di rak A1, sedang monitoring kestabilan link.', 'is_internal_only' => true, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            if (DB::table('ticket_attachments')->count() === 0) {
                DB::table('ticket_attachments')->insert([
                    'ticket_id' => $firstTicketId, 'file_path' => 'ticket_attachments/sample_log_noc.txt', 'original_filename' => 'bukti_cek_rack_a1.txt', 'file_type' => 'text/plain', 'file_size_kb' => 12, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            if (DB::table('ticket_work_logs')->count() === 0) {
                DB::table('ticket_work_logs')->insert([
                    'ticket_id' => $firstTicketId, 'technician_user_id' => $techId, 'minutes_spent' => 25, 'work_summary' => 'Diagnostik port interface dan pengujian ping bertahap', 'logged_at' => now(), 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
            if (DB::table('ticket_feedbacks')->count() === 0) {
                DB::table('ticket_feedbacks')->insert([
                    'ticket_id' => $firstTicketId, 'reviewer_user_id' => $auditorId, 'rating_stars' => 5, 'feedback_notes' => 'Respon cepat sesuai target SLA Itjen Kemendagri.', 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }

        // 7. BMN warranties, licenses, spare parts, usages, maintenance schedules/checklists/results, device_backup_configs, procurement
        if ($firstDevId && DB::table('device_warranties')->count() === 0) {
            DB::table('device_warranties')->insert([
                'device_id' => $firstDevId, 'contract_number' => 'KONTRAK-ITJEN-BMN-2026-01', 'vendor_id' => $vendorId, 'start_date' => now()->subMonths(6)->toDateString(), 'end_date' => now()->addYears(2)->toDateString(), 'sla_response_time' => '4 Jam Onsite', 'is_active' => true, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if ($firstDevId && DB::table('procurement_recommendations')->count() === 0) {
            DB::table('procurement_recommendations')->insert([
                'device_id' => $firstDevId, 'proposed_fiscal_year' => (int) date('Y') + 1, 'justification_reason' => 'Peremajaan modul core router pendukung layanan portal resmi Itjen Kemendagri.', 'estimated_cost' => 45000000, 'priority' => 'high', 'submitted_by_user_id' => $adminId, 'status' => 'pending_review', 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if ($firstDevId && DB::table('device_licenses')->count() === 0) {
            DB::table('device_licenses')->insert([
                'device_id' => $firstDevId, 'license_name' => 'Enterprise Network Security & DNA Essentials', 'license_key' => 'ITJEN-KEMENDAGRI-2026-LIC', 'expires_at' => now()->addYear()->toDateString(), 'auto_renewal' => true, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if (DB::table('spare_part_inventory')->count() === 0) {
            $partId = DB::table('spare_part_inventory')->insertGetId([
                'part_code' => 'SP-SFP-10G-LR', 'part_name' => 'Transceiver SFP+ 10G Single-Mode LR', 'stock_quantity' => 12, 'min_stock_alert' => 4, 'unit' => 'pcs', 'created_at' => now(), 'updated_at' => now(),
            ]);
            DB::table('spare_part_usages')->insert([
                'spare_part_id' => $partId, 'ticket_id' => $firstTicketId, 'device_id' => $firstDevId, 'quantity_used' => 1, 'used_by_user_id' => $techId, 'purpose' => 'Penggantian modul SFP+ uplink core switch', 'used_at' => now()->subDays(1), 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if (DB::table('maintenance_schedules')->count() === 0) {
            $schedId = DB::table('maintenance_schedules')->insertGetId([
                'title' => 'Preventive Maintenance Bulanan Data Center Itjen', 'recurrence' => 'monthly', 'scheduled_date' => now()->addDays(5)->toDateString(), 'target_room_id' => $roomId, 'coordinator_user_id' => $adminId, 'status' => 'planned', 'created_at' => now(), 'updated_at' => now(),
            ]);
            $chkId = DB::table('maintenance_checklists')->insertGetId([
                'category' => 'Kelistrikan & Pendinginan', 'item_name' => 'Pemeriksaan Suhu Rack & Beban UPS Redundant', 'procedure_guide' => 'Pastikan suhu ruangan 18-22°C dan beban UPS < 70%.', 'created_at' => now(), 'updated_at' => now(),
            ]);
            DB::table('maintenance_task_results')->insert([
                'schedule_id' => $schedId, 'checklist_id' => $chkId, 'device_id' => $firstDevId, 'result' => 'pass', 'findings' => 'Suhu 20.4°C, beban UPS 42% stabil.', 'recommendations' => 'Pertahankan jadwal pengecekan rutin bulanan.', 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if ($firstDevId && DB::table('device_backup_configs')->count() === 0) {
            DB::table('device_backup_configs')->insert([
                'device_id' => $firstDevId, 'backup_filename' => 'CORE_ROUTER_ITJEN_initial.cfg', 'file_path' => 'device_configs/CORE_ROUTER_ITJEN_initial.cfg', 'firmware_version' => 'Junos 23.4R2', 'created_by' => $adminId, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }

        // 8. System audit trails, system_configurations, security_login_events, database_backup_records
        $configs = [
            ['config_key' => 'ping_warning_latency_ms', 'config_value' => '80', 'group_name' => 'monitoring', 'description' => 'Ambang batas latensi warning ping (milidetik)'],
            ['config_key' => 'instansi_nama', 'config_value' => 'Inspektorat Jenderal Kementerian Dalam Negeri RI', 'group_name' => 'general', 'description' => 'Nama resmi instansi pada header laporan'],
            ['config_key' => 'log_retention_days', 'config_value' => '90', 'group_name' => 'retention', 'description' => 'Masa simpan log monitoring harian (hari)'],
        ];
        foreach ($configs as $cfg) {
            DB::table('system_configurations')->updateOrInsert(['config_key' => $cfg['config_key']], array_merge($cfg, ['created_at' => now(), 'updated_at' => now()]));
        }
        if (DB::table('system_audit_trails')->count() === 0) {
            DB::table('system_audit_trails')->insert([
                'user_id' => $adminId, 'action_performed' => 'seed_initial_system', 'module_affected' => 'system', 'ip_address' => '127.0.0.1', 'user_agent' => 'Artisan CLI', 'new_values' => json_encode(['status' => 'initialized']), 'created_at' => now(),
            ]);
        }
        if (DB::table('security_login_events')->count() === 0) {
            DB::table('security_login_events')->insert([
                'attempted_email' => 'admin@monitoring.local', 'ip_address' => '127.0.0.1', 'is_successful' => true, 'attempted_at' => now(), 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
        if (DB::table('database_backup_records')->count() === 0) {
            DB::table('database_backup_records')->insert([
                'backup_filename' => 'initial_snapshot_monitoring_jaringan.json', 'storage_disk' => 'local', 'file_size_bytes' => 4096, 'status' => 'success', 'triggered_by_user_id' => $adminId, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }
}
