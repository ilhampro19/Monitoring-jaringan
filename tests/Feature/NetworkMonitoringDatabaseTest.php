<?php

namespace Tests\Feature;

use App\Models\Device;
use App\Models\MonitoringLog;
use App\Models\NetworkAlert;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NetworkMonitoringDatabaseTest extends TestCase
{
    use RefreshDatabase;

    public function test_can_create_device_using_factory(): void
    {
        $device = Device::factory()->online()->create([
            'name' => 'Core-Switch-Test',
            'ip_address' => '10.0.0.1',
        ]);

        $this->assertDatabaseHas('devices', [
            'id' => $device->id,
            'name' => 'Core-Switch-Test',
            'ip_address' => '10.0.0.1',
            'status' => 'online',
        ]);
        $this->assertTrue($device->is_active);
    }

    public function test_device_has_monitoring_logs_and_latest_log(): void
    {
        $device = Device::factory()->create();

        $olderLog = MonitoringLog::factory()->create([
            'device_id' => $device->id,
            'recorded_at' => now()->subMinutes(10),
            'latency' => 15.2,
        ]);

        $latestLog = MonitoringLog::factory()->create([
            'device_id' => $device->id,
            'recorded_at' => now(),
            'latency' => 22.4,
        ]);

        $this->assertCount(2, $device->monitoringLogs);
        $this->assertEquals($latestLog->id, $device->latestLog->id);
        $this->assertEquals($device->id, $latestLog->device->id);
    }

    public function test_device_has_network_alerts_and_can_be_resolved_by_user(): void
    {
        $user = User::factory()->create();
        $device = Device::factory()->create();

        $alert = NetworkAlert::factory()->create([
            'device_id' => $device->id,
            'status' => 'open',
        ]);

        $this->assertCount(1, $device->networkAlerts);
        $this->assertEquals('open', $alert->status);

        // Resolve alert
        $alert->update([
            'status' => 'resolved',
            'resolved_at' => now(),
            'resolved_by' => $user->id,
        ]);

        $this->assertEquals('resolved', $alert->fresh()->status);
        $this->assertEquals($user->id, $alert->fresh()->resolvedByUser->id);
    }

    public function test_device_and_alert_scopes(): void
    {
        Device::factory()->create(['status' => 'online', 'is_active' => true]);
        Device::factory()->create(['status' => 'offline', 'is_active' => true]);
        Device::factory()->create(['status' => 'warning', 'is_active' => false]);

        $this->assertCount(1, Device::online()->get());
        $this->assertCount(1, Device::offline()->get());
        $this->assertCount(2, Device::active()->get());

        $device = Device::factory()->create(['status' => 'warning', 'is_active' => true]);
        NetworkAlert::factory()->create(['device_id' => $device->id, 'status' => 'open']);
        NetworkAlert::factory()->resolved()->create(['device_id' => $device->id]);

        $this->assertCount(1, NetworkAlert::open()->get());
        $this->assertCount(1, NetworkAlert::resolved()->get());
    }
}
