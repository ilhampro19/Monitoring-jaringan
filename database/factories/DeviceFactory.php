<?php

namespace Database\Factories;

use App\Models\Device;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Device>
 */
class DeviceFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->randomElement(['Router-Core', 'Switch-Distribusi', 'AP-Lantai-1', 'Server-Main', 'Firewall-Edge', 'Switch-Access']).'-'.fake()->numberBetween(1, 99),
            'ip_address' => fake()->unique()->ipv4(),
            'mac_address' => fake()->macAddress(),
            'device_type' => fake()->randomElement(['router', 'switch', 'server', 'access_point', 'firewall']),
            'location' => fake()->randomElement(['Ruang Server Lt 1', 'Gedung A Lt 2', 'Data Center', 'Ruang IT', 'Gedung B Lt 3']),
            'status' => fake()->randomElement(['online', 'online', 'online', 'offline', 'warning']),
            'check_interval' => 60,
            'last_seen_at' => now(),
            'last_latency' => fake()->randomFloat(2, 2.0, 85.0),
            'description' => fake()->sentence(),
            'is_active' => true,
        ];
    }

    /**
     * Indicate that the device is online.
     */
    public function online(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'online',
            'last_seen_at' => now(),
            'last_latency' => fake()->randomFloat(2, 1.5, 30.0),
        ]);
    }

    /**
     * Indicate that the device is offline.
     */
    public function offline(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'offline',
            'last_latency' => null,
        ]);
    }
}
