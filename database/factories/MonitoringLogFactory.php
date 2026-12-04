<?php

namespace Database\Factories;

use App\Models\Device;
use App\Models\MonitoringLog;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MonitoringLog>
 */
class MonitoringLogFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $status = fake()->randomElement(['online', 'online', 'online', 'offline', 'timeout']);

        return [
            'device_id' => Device::factory(),
            'status' => $status,
            'latency' => $status === 'online' ? fake()->randomFloat(2, 2.0, 60.0) : null,
            'packet_loss' => $status === 'online' ? 0 : 100,
            'error_message' => $status === 'online' ? null : 'Destination Host Unreachable',
            'recorded_at' => fake()->dateTimeBetween('-1 day', 'now'),
        ];
    }
}
