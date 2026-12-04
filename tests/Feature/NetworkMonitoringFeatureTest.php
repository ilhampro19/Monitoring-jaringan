<?php

namespace Tests\Feature;

use App\Models\Device;
use App\Models\MonitoringLog;
use App\Models\NetworkAlert;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NetworkMonitoringFeatureTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->admin()->create();
    }

    public function test_unauthenticated_user_cannot_access_dashboard(): void
    {
        $response = $this->get('/dashboard');
        $response->assertRedirect('/login');
    }

    public function test_authenticated_user_can_access_dashboard(): void
    {
        Device::factory()->count(3)->create();

        $response = $this->actingAs($this->user)->get('/dashboard');

        $response->assertOk();
    }

    public function test_can_view_devices_list(): void
    {
        Device::factory()->create(['name' => 'Switch-Alpha', 'ip_address' => '10.0.0.10']);
        Device::factory()->create(['name' => 'Router-Beta', 'ip_address' => '10.0.0.20']);

        $response = $this->actingAs($this->user)->get('/devices?search=Alpha');

        $response->assertOk();
    }

    public function test_admin_can_create_new_device(): void
    {
        $payload = [
            'name' => 'Core-Router-Main',
            'ip_address' => '172.16.0.1',
            'mac_address' => '00:11:22:33:44:55',
            'device_type' => 'router',
            'location' => 'Server Room A',
            'check_interval' => 30,
            'description' => 'Main gateway router',
            'is_active' => true,
        ];

        $response = $this->actingAs($this->user)->post('/devices', $payload);

        $response->assertRedirect('/devices');
        $this->assertDatabaseHas('devices', [
            'name' => 'Core-Router-Main',
            'ip_address' => '172.16.0.1',
        ]);
    }

    public function test_viewer_cannot_create_device(): void
    {
        $viewer = User::factory()->viewer()->create();

        $payload = [
            'name' => 'Unauthorized-Device',
            'ip_address' => '172.16.0.99',
            'device_type' => 'router',
            'check_interval' => 30,
        ];

        $response = $this->actingAs($viewer)->post('/devices', $payload);
        $response->assertForbidden();
    }

    public function test_can_view_device_details(): void
    {
        $device = Device::factory()->create();
        MonitoringLog::factory()->count(5)->create(['device_id' => $device->id]);
        NetworkAlert::factory()->count(2)->create(['device_id' => $device->id]);

        $response = $this->actingAs($this->user)->get("/devices/{$device->id}");

        $response->assertOk();
    }

    public function test_admin_can_update_device(): void
    {
        $device = Device::factory()->create(['name' => 'Old Name']);

        $response = $this->actingAs($this->user)->patch("/devices/{$device->id}", [
            'name' => 'Updated Name',
            'ip_address' => $device->ip_address,
            'device_type' => 'switch',
            'check_interval' => 60,
            'is_active' => true,
        ]);

        $response->assertRedirect("/devices/{$device->id}");
        $this->assertEquals('Updated Name', $device->fresh()->name);
    }

    public function test_admin_can_delete_device(): void
    {
        $device = Device::factory()->create();

        $response = $this->actingAs($this->user)->delete("/devices/{$device->id}");

        $response->assertRedirect('/devices');
        $this->assertDatabaseMissing('devices', ['id' => $device->id]);
    }

    public function test_can_ping_device(): void
    {
        $device = Device::factory()->create(['ip_address' => '127.0.0.1']);

        $response = $this->actingAs($this->user)->post("/devices/{$device->id}/ping");

        $response->assertRedirect();
        $this->assertDatabaseHas('monitoring_logs', [
            'device_id' => $device->id,
        ]);
    }

    public function test_can_ping_all_devices(): void
    {
        Device::factory()->create(['ip_address' => '127.0.0.1']);
        Device::factory()->create(['ip_address' => '127.0.0.2']);

        $response = $this->actingAs($this->user)->post('/devices/ping-all');

        $response->assertRedirect();
    }

    public function test_can_view_logs(): void
    {
        $device = Device::factory()->create();
        MonitoringLog::factory()->count(3)->create(['device_id' => $device->id]);

        $response = $this->actingAs($this->user)->get('/logs');

        $response->assertOk();
    }

    public function test_can_view_and_resolve_alert(): void
    {
        $technician = User::factory()->technician()->create();
        $device = Device::factory()->create();
        $alert = NetworkAlert::factory()->create([
            'device_id' => $device->id,
            'status' => 'open',
        ]);

        $response = $this->actingAs($technician)->get('/alerts');
        $response->assertOk();

        $resolveResponse = $this->actingAs($technician)->patch("/alerts/{$alert->id}/resolve");
        $resolveResponse->assertRedirect();

        $this->assertEquals('resolved', $alert->fresh()->status);
        $this->assertEquals($technician->id, $alert->fresh()->resolved_by);
    }

    public function test_viewer_cannot_resolve_alert(): void
    {
        $viewer = User::factory()->viewer()->create();
        $device = Device::factory()->create();
        $alert = NetworkAlert::factory()->create([
            'device_id' => $device->id,
            'status' => 'open',
        ]);

        $response = $this->actingAs($viewer)->patch("/alerts/{$alert->id}/resolve");
        $response->assertForbidden();
    }
}
