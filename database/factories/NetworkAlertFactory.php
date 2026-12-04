<?php

namespace Database\Factories;

use App\Models\Device;
use App\Models\NetworkAlert;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<NetworkAlert>
 */
class NetworkAlertFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'device_id' => Device::factory(),
            'title' => fake()->randomElement([
                'Device Unreachable',
                'High Latency Alert (> 100ms)',
                'Packet Loss Exceeded Threshold',
                'Frequent Status Flapping',
            ]),
            'severity' => fake()->randomElement(['info', 'warning', 'critical']),
            'status' => 'open',
            'message' => fake()->sentence(),
            'resolved_at' => null,
            'resolved_by' => null,
        ];
    }

    /**
     * Indicate that the alert is resolved.
     */
    public function resolved(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'resolved',
            'resolved_at' => now(),
        ]);
    }
}
