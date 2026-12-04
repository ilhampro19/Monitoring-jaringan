<?php

namespace Database\Seeders;

use App\Models\Device;
use App\Models\MonitoringLog;
use App\Models\NetworkAlert;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class DeviceSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $devices = [
            [
                'name' => 'Router-Core-CCR2004',
                'ip_address' => '192.168.1.1',
                'mac_address' => '48:8F:5A:11:22:33',
                'device_type' => 'router',
                'location' => 'Data Center - Rack A1',
                'status' => 'online',
                'check_interval' => 30,
                'last_seen_at' => now(),
                'last_latency' => 1.8,
                'description' => 'Router Gateway Utama Mikrotik CCR2004',
                'is_active' => true,
            ],
            [
                'name' => 'Switch-Distribusi-Cisco-L3',
                'ip_address' => '192.168.1.2',
                'mac_address' => '00:1A:2B:3C:4D:5E',
                'device_type' => 'switch',
                'location' => 'Data Center - Rack A2',
                'status' => 'online',
                'check_interval' => 60,
                'last_seen_at' => now(),
                'last_latency' => 2.4,
                'description' => 'Switch Distribusi Cisco Catalyst 3850',
                'is_active' => true,
            ],
            [
                'name' => 'Firewall-FortiGate-60F',
                'ip_address' => '192.168.1.254',
                'mac_address' => '70:4C:A5:67:89:AB',
                'device_type' => 'firewall',
                'location' => 'Data Center - Rack A1',
                'status' => 'online',
                'check_interval' => 30,
                'last_seen_at' => now(),
                'last_latency' => 2.1,
                'description' => 'Security Gateway FortiGate 60F',
                'is_active' => true,
            ],
            [
                'name' => 'Server-Web-Production',
                'ip_address' => '192.168.10.15',
                'mac_address' => 'B8:27:EB:12:34:56',
                'device_type' => 'server',
                'location' => 'Server Room - Rack B1',
                'status' => 'online',
                'check_interval' => 60,
                'last_seen_at' => now(),
                'last_latency' => 4.5,
                'description' => 'Ubuntu Server Nginx App Production',
                'is_active' => true,
            ],
            [
                'name' => 'Switch-Access-Lt2',
                'ip_address' => '192.168.2.10',
                'mac_address' => '24:A4:3C:77:88:99',
                'device_type' => 'switch',
                'location' => 'Gedung Rektorat Lt 2',
                'status' => 'warning',
                'check_interval' => 60,
                'last_seen_at' => now()->subMinutes(2),
                'last_latency' => 78.5,
                'description' => 'Switch Access Unifi 48 Port Lantai 2',
                'is_active' => true,
            ],
            [
                'name' => 'AP-Outdoor-Parkiran',
                'ip_address' => '192.168.20.5',
                'mac_address' => 'E0:63:DA:AA:BB:CC',
                'device_type' => 'access_point',
                'location' => 'Area Parkir Timur',
                'status' => 'offline',
                'check_interval' => 60,
                'last_seen_at' => now()->subHours(1),
                'last_latency' => null,
                'description' => 'Access Point Unifi U6 Mesh Outdoor',
                'is_active' => true,
            ],
        ];

        foreach ($devices as $data) {
            $device = Device::create($data);

            // Generate time-series ping monitoring logs (last 12 hours)
            $now = Carbon::now();
            for ($i = 12; $i >= 0; $i--) {
                $time = $now->copy()->subHours($i);
                $isDown = ($device->status === 'offline' && $i <= 1);
                $isHighLatency = ($device->status === 'warning' && $i <= 3);

                MonitoringLog::create([
                    'device_id' => $device->id,
                    'status' => $isDown ? 'offline' : 'online',
                    'latency' => $isDown ? null : ($isHighLatency ? rand(70, 110) : rand(2, 25)),
                    'packet_loss' => $isDown ? 100 : ($isHighLatency ? rand(10, 30) : 0),
                    'error_message' => $isDown ? 'Request timed out' : null,
                    'recorded_at' => $time,
                ]);
            }

            // Create initial alert if status warning or offline
            if ($device->status === 'offline') {
                NetworkAlert::create([
                    'device_id' => $device->id,
                    'title' => 'Device Down: '.$device->name,
                    'severity' => 'critical',
                    'status' => 'open',
                    'message' => 'Perangkat '.$device->name.' ('.$device->ip_address.') tidak merespons ping sejak 1 jam yang lalu.',
                ]);
            } elseif ($device->status === 'warning') {
                NetworkAlert::create([
                    'device_id' => $device->id,
                    'title' => 'Tingginya Latensi: '.$device->name,
                    'severity' => 'warning',
                    'status' => 'open',
                    'message' => 'Rata-rata latensi perangkat '.$device->name.' melebihi batas toleransi (> 70ms).',
                ]);
            }
        }
    }
}
