<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDeviceRequest;
use App\Http\Requests\UpdateDeviceRequest;
use App\Models\Device;
use App\Services\AuditTrailService;
use App\Services\NetworkPingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DeviceController extends Controller
{
    /**
     * Display a listing of network devices.
     */
    public function index(Request $request): Response
    {
        $query = Device::query()->with('latestLog');

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('ip_address', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%");
            });
        }

        if ($status = $request->input('status')) {
            if ($status !== 'all') {
                $query->where('status', $status);
            }
        }

        if ($type = $request->input('type')) {
            if ($type !== 'all') {
                $query->where('device_type', $type);
            }
        }

        $devices = $query->orderBy('name', 'asc')->paginate(12)->withQueryString();

        return Inertia::render('Devices/Index', [
            'devices' => $devices,
            'filters' => $request->only(['search', 'status', 'type']),
        ]);
    }

    /**
     * Show the form for creating a new device.
     */
    public function create(): Response
    {
        abort_if(! request()->user()->canManageDevices(), 403, 'Hanya Administrator yang berwenang mendaftarkan perangkat baru.');

        return Inertia::render('Devices/Create');
    }

    /**
     * Store a newly created device in storage.
     */
    public function store(StoreDeviceRequest $request, NetworkPingService $pingService): RedirectResponse
    {
        abort_if(! $request->user()->canManageDevices(), 403, 'Hanya Administrator yang berwenang mendaftarkan perangkat baru.');

        $device = Device::create($request->validated());

        // Otomatis daftarkan ke Inventaris BMN TIK
        DB::table('bmn_asset_records')->insert([
            'bmn_code' => '3.05.01.05.'.str_pad($device->id, 3, '0', STR_PAD_LEFT),
            'nup_number' => str_pad($device->id, 4, '0', STR_PAD_LEFT),
            'device_id' => $device->id,
            'procurement_year' => (int) date('Y'),
            'procurement_cost' => match ($device->device_type) {
                'router' => 28500000,
                'switch' => 18500000,
                'server' => 45000000,
                'firewall' => 35000000,
                'access_point' => 4500000,
                default => 12000000,
            },
            'source_budget' => 'APBN DIPA Itjen Kemendagri',
            'physical_condition' => 'baik',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Run an initial ping check immediately
        $pingService->checkDevice($device);

        AuditTrailService::log('create_device', 'devices', null, ['device_id' => $device->id, 'name' => $device->name, 'ip_address' => $device->ip_address]);

        return redirect()->route('devices.index')
            ->with('success', "Perangkat {$device->name} berhasil didaftarkan dan diverifikasi statusnya.");
    }

    /**
     * Display the specified device details with logs and alerts.
     */
    public function show(Device $device): Response
    {
        $device->load([
            'latestLog',
            'networkAlerts' => fn ($q) => $q->latest()->take(10),
            'monitoringLogs' => fn ($q) => $q->latest('recorded_at')->take(25),
        ]);

        return Inertia::render('Devices/Show', [
            'device' => $device,
        ]);
    }

    /**
     * Show the form for editing the specified device.
     */
    public function edit(Device $device): Response
    {
        abort_if(! request()->user()->canManageDevices(), 403, 'Hanya Administrator yang berwenang mengedit perangkat.');

        return Inertia::render('Devices/Edit', [
            'device' => $device,
        ]);
    }

    /**
     * Update the specified device in storage.
     */
    public function update(UpdateDeviceRequest $request, Device $device): RedirectResponse
    {
        abort_if(! $request->user()->canManageDevices(), 403, 'Hanya Administrator yang berwenang mengedit perangkat.');

        $old = $device->only(['name', 'ip_address', 'device_type', 'location', 'is_active']);
        $device->update($request->validated());

        AuditTrailService::log('update_device', 'devices', $old, $device->only(['name', 'ip_address', 'device_type', 'location', 'is_active']));

        return redirect()->route('devices.show', $device)
            ->with('success', "Konfigurasi perangkat {$device->name} berhasil diperbarui.");
    }

    /**
     * Remove the specified device from storage.
     */
    public function destroy(Device $device): RedirectResponse
    {
        abort_if(! request()->user()->canManageDevices(), 403, 'Hanya Administrator yang berwenang menghapus perangkat.');

        $name = $device->name;
        $snapshot = $device->only(['id', 'name', 'ip_address']);
        $device->delete();

        AuditTrailService::log('delete_device', 'devices', $snapshot, null);

        return redirect()->route('devices.index')
            ->with('success', "Perangkat {$name} berhasil dihapus dari sistem.");
    }

    /**
     * Trigger manual ping check for a single device.
     */
    public function ping(Device $device, NetworkPingService $pingService): RedirectResponse
    {
        $result = $pingService->checkDevice($device);

        $statusText = match ($result['ping_result']['status']) {
            'online' => "Online ({$result['ping_result']['latency']} ms)",
            'warning' => "Warning - Latensi Tinggi ({$result['ping_result']['latency']} ms)",
            default => 'Offline - Tidak Terjangkau',
        };

        return back()->with('success', "Hasil Ping {$device->name}: {$statusText}");
    }

    /**
     * Trigger ping check for all devices.
     */
    public function pingAll(NetworkPingService $pingService): RedirectResponse
    {
        $results = $pingService->checkAllDevices();

        return back()->with('success', "Berhasil melakukan uji diagnostik {$results->count()} host.");
    }
}
