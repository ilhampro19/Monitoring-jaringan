<?php

namespace App\Http\Controllers;

use App\Models\Device;
use App\Models\MonitoringLog;
use App\Models\NetworkAlert;
use Carbon\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    /**
     * Display the network monitoring dashboard overview.
     */
    public function index(): Response
    {
        $totalDevices = Device::count();
        $onlineDevices = Device::online()->count();
        $offlineDevices = Device::offline()->count();
        $warningDevices = Device::where('status', 'warning')->count();

        $openAlertsCount = NetworkAlert::open()->count();
        $criticalAlertsCount = NetworkAlert::open()->where('severity', 'critical')->count();

        // Calculate average latency for active online devices
        $averageLatency = round((float) Device::whereNotNull('last_latency')
            ->where('status', '!=', 'offline')
            ->avg('last_latency'), 1);

        // Recent devices with latest log
        $devices = Device::with('latestLog')
            ->orderBy('status', 'desc')
            ->orderBy('name', 'asc')
            ->get();

        // Active unresolved alerts
        $recentAlerts = NetworkAlert::with('device')
            ->open()
            ->latest()
            ->take(5)
            ->get();

        // Latency history for the last 12 hours (database-agnostic)
        $latencyTrend = MonitoringLog::whereNotNull('latency')
            ->where('recorded_at', '>=', Carbon::now()->subHours(12))
            ->orderBy('recorded_at', 'asc')
            ->get()
            ->groupBy(fn (MonitoringLog $log) => Carbon::parse($log->recorded_at)->format('H:00'))
            ->map(fn ($group, $timeSlot) => [
                'time_slot' => $timeSlot,
                'avg_latency' => round($group->avg('latency'), 1),
            ])
            ->values();

        return Inertia::render('Dashboard', [
            'stats' => [
                'total_devices' => $totalDevices,
                'online_devices' => $onlineDevices,
                'offline_devices' => $offlineDevices,
                'warning_devices' => $warningDevices,
                'open_alerts' => $openAlertsCount,
                'critical_alerts' => $criticalAlertsCount,
                'avg_latency' => $averageLatency,
            ],
            'devices' => $devices,
            'recentAlerts' => $recentAlerts,
            'latencyTrend' => $latencyTrend,
        ]);
    }
}
