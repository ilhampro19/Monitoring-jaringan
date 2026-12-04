<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Pimpinan / Irjen (Executive Level)
        User::updateOrCreate(
            ['email' => 'irjen@kemendagri.go.id'],
            [
                'name' => 'Irjen Kemendagri',
                'role' => 'leader',
                'jabatan' => 'Inspektur Jenderal Kemendagri',
                'unit_kerja' => 'Pimpinan Inspektorat Jenderal',
                'phone' => '0811-9876-5432',
                'password' => Hash::make('password'),
            ]
        );

        // 2. Admin NOC / Superadmin Sistem
        User::updateOrCreate(
            ['email' => 'admin@monitoring.local'],
            [
                'name' => 'Administrator NOC',
                'role' => 'admin',
                'jabatan' => 'Pranata Komputer Ahli Muda / Admin NOC',
                'unit_kerja' => 'Subbagian Data & TI Itjen',
                'phone' => '0812-3456-7890',
                'password' => Hash::make('password'),
            ]
        );

        // 3. Teknisi Jaringan / Engineer Lapangan
        User::updateOrCreate(
            ['email' => 'teknisi@monitoring.local'],
            [
                'name' => 'Teknisi Jaringan',
                'role' => 'technician',
                'jabatan' => 'Teknisi Infrastruktur Jaringan & Server',
                'unit_kerja' => 'Tim Pengelola Jaringan NOC',
                'phone' => '0813-2345-6789',
                'password' => Hash::make('password'),
            ]
        );

        // 4. Auditor / Inspektur Wilayah (Audit & Compliance)
        User::updateOrCreate(
            ['email' => 'auditor@kemendagri.go.id'],
            [
                'name' => 'Auditor Pengawas TIK',
                'role' => 'auditor',
                'jabatan' => 'Auditor Ahli Pertama / Pengawas BMN TIK',
                'unit_kerja' => 'Inspektorat Wilayah I Kemendagri',
                'phone' => '0815-6789-0123',
                'password' => Hash::make('password'),
            ]
        );

        // Seed default roles
        $roles = [
            ['name' => 'leader', 'display_name' => 'Pimpinan (Irjen)', 'description' => 'Monitoring KPI, SLA, dan laporan eksekutif'],
            ['name' => 'admin', 'display_name' => 'Administrator NOC', 'description' => 'Full control sistem, konfigurasi, dan manajemen user'],
            ['name' => 'technician', 'display_name' => 'Teknisi Jaringan', 'description' => 'Penanganan insiden, perbaikan perangkat, dan update tiket'],
            ['name' => 'auditor', 'display_name' => 'Auditor / Pengawas TIK', 'description' => 'Verifikasi kepatuhan SLA, audit BMN, dan audit trail log'],
        ];

        foreach ($roles as $r) {
            DB::table('roles')->updateOrInsert(['name' => $r['name']], $r);
        }

        // Seed initial departments
        $departments = [
            ['code' => 'IRJEN', 'name' => 'Inspektorat Jenderal', 'leader_name' => 'Inspektur Jenderal'],
            ['code' => 'IRWIL-1', 'name' => 'Inspektorat Wilayah I', 'leader_name' => 'Inspektur Wilayah I'],
            ['code' => 'IRWIL-2', 'name' => 'Inspektorat Wilayah II', 'leader_name' => 'Inspektur Wilayah II'],
            ['code' => 'IRWIL-3', 'name' => 'Inspektorat Wilayah III', 'leader_name' => 'Inspektur Wilayah III'],
            ['code' => 'IRWIL-4', 'name' => 'Inspektorat Wilayah IV', 'leader_name' => 'Inspektur Wilayah IV'],
            ['code' => 'IRWIL-KHS', 'name' => 'Inspektorat Khusus', 'leader_name' => 'Inspektur Khusus'],
            ['code' => 'BAG-TI', 'name' => 'Bagian Data, Informasi & TI', 'leader_name' => 'Kepala Bagian TI'],
        ];

        foreach ($departments as $d) {
            DB::table('departments')->updateOrInsert(['code' => $d['code']], $d);
        }

        // Seed initial ticket categories & priorities
        $categories = [
            ['name' => 'Konektivitas Jaringan Down', 'description' => 'Host fisik atau gateway tidak dapat dihubungi'],
            ['name' => 'Latensi Tinggi / Packet Loss', 'description' => 'Jaringan lambat dan latensi melebihi batas toleransi'],
            ['name' => 'Kerusakan Hardware BMN', 'description' => 'Kerusakan fisik port, adaptor power, atau modul SFP'],
            ['name' => 'Konfigurasi VLAN & Routing', 'description' => 'Penyesuaian konfigurasi routing atau segmentasi IP'],
        ];
        foreach ($categories as $cat) {
            DB::table('ticket_categories')->updateOrInsert(['name' => $cat['name']], $cat);
        }

        $priorities = [
            ['name' => 'P1 - Emergency', 'sla_hours_resolution' => 2, 'badge_color' => 'red'],
            ['name' => 'P2 - High', 'sla_hours_resolution' => 4, 'badge_color' => 'amber'],
            ['name' => 'P3 - Medium', 'sla_hours_resolution' => 8, 'badge_color' => 'blue'],
            ['name' => 'P4 - Low', 'sla_hours_resolution' => 24, 'badge_color' => 'gray'],
        ];
        foreach ($priorities as $p) {
            DB::table('ticket_priorities')->updateOrInsert(['name' => $p['name']], $p);
        }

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

        // SLA Targets dasar
        $slaTargets = [
            ['service_name' => 'Jaringan Inti Backbone Data Center', 'target_uptime_percent' => 99.8, 'max_mttr_minutes' => 30, 'description' => 'Core switch dan router gateway'],
            ['service_name' => 'Gateway Akses Internet Kemendagri', 'target_uptime_percent' => 99.5, 'max_mttr_minutes' => 60, 'description' => 'ISP Astinet Telkom'],
        ];

        foreach ($slaTargets as $sla) {
            DB::table('sla_targets')->updateOrInsert(['service_name' => $sla['service_name']], $sla);
        }

        // Default alert notification channels
        $channels = [
            ['channel_name' => 'Telegram Bot Siaga NOC Itjen', 'channel_type' => 'telegram', 'destination_target' => '@itjen_kemendagri_noc_bot', 'is_active' => true],
            ['channel_name' => 'WhatsApp Gateway Pusdatin', 'channel_type' => 'whatsapp', 'destination_target' => '+62811-9876-0001 (Group Siaga TIK)', 'is_active' => true],
            ['channel_name' => 'Email Kedinasan Pengawas Jaringan', 'channel_type' => 'email', 'destination_target' => 'noc-itjen@kemendagri.go.id', 'is_active' => true],
        ];
        foreach ($channels as $ch) {
            DB::table('alert_notification_channels')->updateOrInsert(['channel_name' => $ch['channel_name']], array_merge($ch, ['created_at' => now(), 'updated_at' => now()]));
        }

        $this->call([
            DeviceSeeder::class,
            MonitoringLogSeeder::class,
            NetworkAlertSeeder::class,
            BusinessFlowSampleSeeder::class,
            FullEnterpriseSeeder::class,
        ]);
    }
}
