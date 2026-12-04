<?php

namespace App\Services;

use App\Models\Device;
use App\Models\MonitoringLog;
use App\Models\NetworkAlert;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Process;

class NetworkPingService
{
    public function __construct(
        protected ?NotificationDispatcherService $dispatcher = null
    ) {
        $this->dispatcher = $dispatcher ?? new NotificationDispatcherService;
    }

    /**
     * Validate host or IP address strictly to prevent command injection.
     */
    public function isValidHost(string $host): bool
    {
        $trimmed = trim($host);
        if ($trimmed === '' || strlen($trimmed) > 253) {
            return false;
        }

        if (filter_var($trimmed, FILTER_VALIDATE_IP) !== false) {
            return true;
        }

        return (bool) preg_match('/^(?!-)[A-Za-z0-9-]{1,63}(?<!-)(\.(?!-)[A-Za-z0-9-]{1,63}(?<!-))*$/', $trimmed);
    }

    /**
     * Get latency warning threshold from system_configurations or active alert_rules.
     */
    public function getLatencyWarningThreshold(): float
    {
        try {
            $ruleVal = DB::table('alert_rules')
                ->where('metric_target', 'latency')
                ->where('is_enabled', true)
                ->value('threshold_value');
            if ($ruleVal !== null) {
                return (float) $ruleVal;
            }

            $cfgVal = DB::table('system_configurations')
                ->where('config_key', 'ping_warning_latency_ms')
                ->value('config_value');
            if ($cfgVal !== null) {
                return (float) $cfgVal;
            }
        } catch (\Throwable) {
            // Fallback ke nilai default
        }

        return 80.0;
    }

    /**
     * Ping an IP address or hostname safely using array arguments (no shell injection).
     *
     * @return array{status: string, latency: ?float, packet_loss: float, error_message: ?string}
     */
    public function pingHost(string $ip): array
    {
        if (! $this->isValidHost($ip)) {
            return [
                'status' => 'offline',
                'latency' => null,
                'packet_loss' => 100.0,
                'error_message' => 'Format alamat IP atau hostname tidak valid.',
            ];
        }

        $isWindows = strtoupper(substr(PHP_OS, 0, 3)) === 'WIN';
        $command = $isWindows
            ? ['ping', '-n', '1', '-w', '1500', $ip]
            : ['ping', '-c', '1', '-W', '2', $ip];

        $warningThreshold = $this->getLatencyWarningThreshold();

        $startTime = microtime(true);
        $result = Process::timeout(5)->run($command);
        $executionDuration = round((microtime(true) - $startTime) * 1000, 2);

        $output = $result->output();

        // Check for Windows ping response
        if ($isWindows) {
            if (preg_match('/time[=<]([0-9]+)ms/i', $output, $matches)) {
                $latency = (float) max(1.0, (float) $matches[1]);
                $status = $latency > $warningThreshold ? 'warning' : 'online';

                return [
                    'status' => $status,
                    'latency' => $latency,
                    'packet_loss' => 0.0,
                    'error_message' => null,
                ];
            }

            if (str_contains($output, 'TTL=') || str_contains($output, 'Reply from')) {
                return [
                    'status' => 'online',
                    'latency' => min(5.0, $executionDuration),
                    'packet_loss' => 0.0,
                    'error_message' => null,
                ];
            }
        } else {
            // Linux/macOS ping
            if (preg_match('/time=([0-9.]+)\s*ms/i', $output, $matches)) {
                $latency = (float) $matches[1];
                $status = $latency > $warningThreshold ? 'warning' : 'online';

                return [
                    'status' => $status,
                    'latency' => $latency,
                    'packet_loss' => 0.0,
                    'error_message' => null,
                ];
            }
        }

        // Host unreachable or timed out
        $errorMessage = 'Request timed out / Destination host unreachable';
        if (str_contains($output, 'Destination host unreachable')) {
            $errorMessage = 'Destination host unreachable';
        }

        return [
            'status' => 'offline',
            'latency' => null,
            'packet_loss' => 100.0,
            'error_message' => $errorMessage,
        ];
    }

    /**
     * Check a specific device, save log, update daily uptime & outage events, and manage alerts.
     *
     * @return array{device: Device, log: MonitoringLog, ping_result: array<string, mixed>}
     */
    public function checkDevice(Device $device): array
    {
        $pingResult = $this->pingHost($device->ip_address);

        // Record monitoring log
        $log = MonitoringLog::create([
            'device_id' => $device->id,
            'status' => $pingResult['status'],
            'latency' => $pingResult['latency'],
            'packet_loss' => $pingResult['packet_loss'],
            'error_message' => $pingResult['error_message'],
            'recorded_at' => now(),
        ]);

        // Update device state
        $device->update([
            'status' => $pingResult['status'],
            'last_latency' => $pingResult['latency'],
            'last_seen_at' => $pingResult['status'] !== 'offline' ? now() : $device->last_seen_at,
        ]);

        // Update daily_uptime_stats automatically
        $this->updateDailyUptimeStat($device->id, $pingResult);

        // Track network_outage_events automatically
        $this->trackOutageEvent($device, $pingResult);

        // Handle alerts (respecting alert_silences & recording audit history + dispatch logs)
        $this->handleAlerts($device, $pingResult);

        return [
            'device' => $device->fresh(),
            'log' => $log,
            'ping_result' => $pingResult,
        ];
    }

    /**
     * Check all active devices.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function checkAllDevices(): Collection
    {
        $devices = Device::active()->get();

        return $devices->map(fn (Device $device) => $this->checkDevice($device));
    }

    /**
     * Update daily_uptime_stats table for today.
     *
     * @param  array{status: string, latency: ?float, packet_loss: float, error_message: ?string}  $pingResult
     */
    protected function updateDailyUptimeStat(int $deviceId, array $pingResult): void
    {
        try {
            $today = now()->toDateString();
            $existing = DB::table('daily_uptime_stats')
                ->where('device_id', $deviceId)
                ->where('stat_date', $today)
                ->first();

            $isSuccess = $pingResult['status'] !== 'offline';
            $latency = (float) ($pingResult['latency'] ?? 0);

            if (! $existing) {
                DB::table('daily_uptime_stats')->insert([
                    'device_id' => $deviceId,
                    'stat_date' => $today,
                    'uptime_percentage' => $isSuccess ? 100.0 : 0.0,
                    'total_pings' => 1,
                    'successful_pings' => $isSuccess ? 1 : 0,
                    'failed_pings' => $isSuccess ? 0 : 1,
                    'avg_latency_ms' => $latency,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                return;
            }

            $total = $existing->total_pings + 1;
            $success = $existing->successful_pings + ($isSuccess ? 1 : 0);
            $failed = $existing->failed_pings + ($isSuccess ? 0 : 1);
            $uptime = round(($success / $total) * 100, 2);
            $avgLatency = $isSuccess
                ? round((($existing->avg_latency_ms * max(1, $existing->successful_pings)) + $latency) / max(1, $success), 2)
                : $existing->avg_latency_ms;

            DB::table('daily_uptime_stats')
                ->where('id', $existing->id)
                ->update([
                    'uptime_percentage' => $uptime,
                    'total_pings' => $total,
                    'successful_pings' => $success,
                    'failed_pings' => $failed,
                    'avg_latency_ms' => $avgLatency,
                    'updated_at' => now(),
                ]);
        } catch (\Throwable) {
            // Non-blocking
        }
    }

    /**
     * Track device offline/recovery in network_outage_events.
     *
     * @param  array{status: string, latency: ?float, packet_loss: float, error_message: ?string}  $pingResult
     */
    protected function trackOutageEvent(Device $device, array $pingResult): void
    {
        try {
            $openOutage = DB::table('network_outage_events')
                ->where('device_id', $device->id)
                ->whereNull('down_recovered_at')
                ->latest('down_started_at')
                ->first();

            if ($pingResult['status'] === 'offline') {
                if (! $openOutage) {
                    DB::table('network_outage_events')->insert([
                        'device_id' => $device->id,
                        'down_started_at' => now(),
                        'outage_reason' => $pingResult['error_message'] ?? 'Host offline / tidak merespons ping',
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            } elseif ($openOutage) {
                $startedAt = Carbon::parse($openOutage->down_started_at);
                $duration = max(1, (int) $startedAt->diffInMinutes(now()));

                DB::table('network_outage_events')
                    ->where('id', $openOutage->id)
                    ->update([
                        'down_recovered_at' => now(),
                        'duration_minutes' => $duration,
                        'updated_at' => now(),
                    ]);
            }
        } catch (\Throwable) {
            // Non-blocking
        }
    }

    /**
     * Check if a device currently has an active alert silence window.
     */
    protected function isDeviceSilenced(int $deviceId): bool
    {
        try {
            $now = now();

            return DB::table('alert_silences')
                ->where('is_active', true)
                ->where(function ($q) use ($deviceId) {
                    $q->where('device_id', $deviceId)->orWhereNull('device_id');
                })
                ->where(function ($q) use ($now) {
                    $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now);
                })
                ->where(function ($q) use ($now) {
                    $q->whereNull('ends_at')->orWhere('ends_at', '>=', $now);
                })
                ->exists();
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * Create or resolve network alerts based on ping result.
     *
     * @param  array{status: string, latency: ?float, packet_loss: float, error_message: ?string}  $pingResult
     */
    protected function handleAlerts(Device $device, array $pingResult): void
    {
        $openAlert = NetworkAlert::where('device_id', $device->id)
            ->where('status', 'open')
            ->first();

        if ($pingResult['status'] === 'offline') {
            if (! $openAlert && ! $this->isDeviceSilenced($device->id)) {
                $alert = NetworkAlert::create([
                    'device_id' => $device->id,
                    'title' => "Perangkat Tidak Terhubung: {$device->name}",
                    'severity' => 'critical',
                    'status' => 'open',
                    'message' => "Host {$device->ip_address} ({$device->name}) tidak merespons ping. Error: {$pingResult['error_message']}",
                ]);

                AuditTrailService::logAlertHistory($alert->id, 'Opened', $alert->message);
                $this->dispatcher->broadcastAlert($alert->id, $alert->title, $alert->message);
            }
        } elseif ($pingResult['status'] === 'warning') {
            if (! $openAlert && ! $this->isDeviceSilenced($device->id)) {
                $threshold = $this->getLatencyWarningThreshold();
                $alert = NetworkAlert::create([
                    'device_id' => $device->id,
                    'title' => "Latensi Tinggi: {$device->name}",
                    'severity' => 'warning',
                    'status' => 'open',
                    'message' => "Latensi pada perangkat {$device->name} ({$device->ip_address}) mencapai {$pingResult['latency']}ms, melampaui batas normal ({$threshold}ms).",
                ]);

                AuditTrailService::logAlertHistory($alert->id, 'Opened', $alert->message);
                $this->dispatcher->broadcastAlert($alert->id, $alert->title, $alert->message);
            }
        } else {
            // If device recovered and there was an open alert, auto-resolve it
            if ($openAlert) {
                $openAlert->update([
                    'status' => 'resolved',
                    'resolved_at' => now(),
                    'message' => $openAlert->message."\n[Sistem]: Perangkat telah kembali pulih dan online pada ".now()->toDateTimeString().'.',
                ]);

                AuditTrailService::logAlertHistory($openAlert->id, 'Auto-Resolved', 'Perangkat kembali online setelah pengecekan ping.');
            }
        }
    }
}
