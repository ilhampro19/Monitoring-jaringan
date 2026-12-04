<?php

namespace App\Http\Controllers;

use App\Models\Device;
use App\Models\MonitoringLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MonitoringLogController extends Controller
{
    /**
     * Display a listing of monitoring logs with filters.
     */
    public function index(Request $request): Response
    {
        $query = MonitoringLog::with('device');

        if ($deviceId = $request->input('device_id')) {
            if ($deviceId !== 'all') {
                $query->where('device_id', $deviceId);
            }
        }

        if ($status = $request->input('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        $logs = $query->latest('recorded_at')
            ->paginate(20)
            ->withQueryString();

        $devices = Device::select('id', 'name', 'ip_address')->orderBy('name')->get();

        return Inertia::render('Logs/Index', [
            'logs' => $logs,
            'devices' => $devices,
            'filters' => $request->only(['device_id', 'status']),
        ]);
    }
}
