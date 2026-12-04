<?php

namespace App\Http\Controllers;

use App\Services\AuditTrailService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class BmnAssetController extends Controller
{
    public function index(Request $request): Response
    {
        $condition = $request->query('condition', 'all');

        // Pastikan seluruh perangkat yang terdaftar di sistem memiliki rekaman BMN
        $devices = DB::table('devices')->orderBy('name')->get();
        $registeredBmnDeviceIds = DB::table('bmn_asset_records')->pluck('device_id')->toArray();

        foreach ($devices as $dev) {
            if (! in_array($dev->id, $registeredBmnDeviceIds)) {
                DB::table('bmn_asset_records')->insert([
                    'bmn_code' => '3.05.01.05.'.str_pad((string) $dev->id, 3, '0', STR_PAD_LEFT),
                    'nup_number' => str_pad((string) $dev->id, 4, '0', STR_PAD_LEFT),
                    'device_id' => $dev->id,
                    'procurement_year' => (int) date('Y') - 1,
                    'procurement_cost' => match ($dev->device_type) {
                        'router' => 28500000,
                        'switch' => 18500000,
                        'server' => 45000000,
                        'firewall' => 35000000,
                        'access_point' => 4500000,
                        default => 12000000,
                    },
                    'source_budget' => 'APBN DIPA Itjen Kemendagri',
                    'physical_condition' => $dev->status === 'offline' ? 'rusak_ringan' : 'baik',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        $query = DB::table('bmn_asset_records')
            ->leftJoin('devices', 'bmn_asset_records.device_id', '=', 'devices.id')
            ->leftJoin('device_warranties', 'devices.id', '=', 'device_warranties.device_id')
            ->leftJoin('vendors', 'device_warranties.vendor_id', '=', 'vendors.id')
            ->select([
                'bmn_asset_records.*',
                'devices.name as device_name',
                'devices.ip_address as device_ip',
                'devices.device_type',
                'devices.location',
                'vendors.name as vendor_name',
                'device_warranties.end_date as warranty_end_date',
            ]);

        if ($condition !== 'all') {
            $query->where('bmn_asset_records.physical_condition', $condition);
        }

        $assets = $query->orderBy('bmn_asset_records.bmn_code')->paginate(10)->withQueryString();

        $totalValuation = DB::table('bmn_asset_records')->sum('procurement_cost');
        $goodConditionCount = DB::table('bmn_asset_records')->where('physical_condition', 'baik')->count();
        $damagedCount = DB::table('bmn_asset_records')->where('physical_condition', '!=', 'baik')->count();

        $warranties = DB::table('device_warranties')
            ->join('devices', 'device_warranties.device_id', '=', 'devices.id')
            ->leftJoin('vendors', 'device_warranties.vendor_id', '=', 'vendors.id')
            ->select(['device_warranties.*', 'devices.name as device_name', 'vendors.name as vendor_name'])
            ->orderBy('device_warranties.end_date')
            ->get();

        $licenses = DB::table('device_licenses')
            ->join('devices', 'device_licenses.device_id', '=', 'devices.id')
            ->select(['device_licenses.*', 'devices.name as device_name'])
            ->orderBy('device_licenses.expires_at')
            ->get();

        $spareParts = DB::table('spare_part_inventory')->orderBy('part_code')->get();
        $sparePartUsages = DB::table('spare_part_usages')
            ->join('spare_part_inventory', 'spare_part_usages.spare_part_id', '=', 'spare_part_inventory.id')
            ->leftJoin('devices', 'spare_part_usages.device_id', '=', 'devices.id')
            ->leftJoin('tickets', 'spare_part_usages.ticket_id', '=', 'tickets.id')
            ->join('users', 'spare_part_usages.used_by_user_id', '=', 'users.id')
            ->select([
                'spare_part_usages.*',
                'spare_part_inventory.part_code',
                'spare_part_inventory.part_name',
                'spare_part_inventory.unit',
                'devices.name as device_name',
                'tickets.ticket_number',
                'users.name as used_by_name',
            ])
            ->orderByDesc('spare_part_usages.id')
            ->limit(25)
            ->get();

        $maintenanceSchedules = DB::table('maintenance_schedules')
            ->leftJoin('rooms', 'maintenance_schedules.target_room_id', '=', 'rooms.id')
            ->join('users', 'maintenance_schedules.coordinator_user_id', '=', 'users.id')
            ->select([
                'maintenance_schedules.*',
                'rooms.name as room_name',
                'users.name as coordinator_name',
            ])
            ->orderByDesc('maintenance_schedules.scheduled_date')
            ->get();

        $maintenanceChecklists = DB::table('maintenance_checklists')->orderBy('category')->get();
        $maintenanceResults = DB::table('maintenance_task_results')
            ->join('maintenance_schedules', 'maintenance_task_results.schedule_id', '=', 'maintenance_schedules.id')
            ->join('maintenance_checklists', 'maintenance_task_results.checklist_id', '=', 'maintenance_checklists.id')
            ->leftJoin('devices', 'maintenance_task_results.device_id', '=', 'devices.id')
            ->select([
                'maintenance_task_results.*',
                'maintenance_schedules.title as schedule_title',
                'maintenance_checklists.item_name as checklist_item',
                'devices.name as device_name',
            ])
            ->orderByDesc('maintenance_task_results.id')
            ->limit(30)
            ->get();

        $backupConfigs = DB::table('device_backup_configs')
            ->join('devices', 'device_backup_configs.device_id', '=', 'devices.id')
            ->join('users', 'device_backup_configs.created_by', '=', 'users.id')
            ->select([
                'device_backup_configs.*',
                'devices.name as device_name',
                'devices.ip_address as device_ip',
                'users.name as creator_name',
            ])
            ->orderByDesc('device_backup_configs.id')
            ->limit(25)
            ->get();

        $vendors = DB::table('vendors')->select('id', 'name')->orderBy('name')->get();
        $rooms = DB::table('rooms')->select('id', 'name', 'room_number')->orderBy('name')->get();
        $tickets = DB::table('tickets')->select('id', 'ticket_number', 'title')->orderByDesc('id')->limit(30)->get();

        return Inertia::render('BmnAssets/Index', [
            'assets' => $assets,
            'filters' => [
                'condition' => $condition,
            ],
            'stats' => [
                'total_valuation' => $totalValuation,
                'good_count' => $goodConditionCount,
                'damaged_count' => $damagedCount,
                'total_count' => $assets->total(),
            ],
            'warranties' => $warranties,
            'licenses' => $licenses,
            'spareParts' => $spareParts,
            'sparePartUsages' => $sparePartUsages,
            'maintenanceSchedules' => $maintenanceSchedules,
            'maintenanceChecklists' => $maintenanceChecklists,
            'maintenanceResults' => $maintenanceResults,
            'backupConfigs' => $backupConfigs,
            'devices' => $devices,
            'vendors' => $vendors,
            'rooms' => $rooms,
            'tickets' => $tickets,
        ]);
    }

    public function storeWarranty(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_id' => 'required|exists:devices,id',
            'contract_number' => 'required|string|max:120',
            'vendor_id' => 'nullable|exists:vendors,id',
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
            'sla_response_time' => 'required|string|max:100',
        ]);

        DB::table('device_warranties')->insert(array_merge($validated, [
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('create_device_warranty', 'bmn', null, $validated);

        return back()->with('success', "Garansi kontrak '{$validated['contract_number']}' berhasil disimpan.");
    }

    public function storeLicense(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_id' => 'required|exists:devices,id',
            'license_name' => 'required|string|max:150',
            'license_key' => 'nullable|string|max:150',
            'expires_at' => 'nullable|date',
            'auto_renewal' => 'boolean',
        ]);

        DB::table('device_licenses')->insert(array_merge($validated, [
            'auto_renewal' => (bool) ($validated['auto_renewal'] ?? false),
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('create_device_license', 'bmn', null, ['device_id' => $validated['device_id'], 'license_name' => $validated['license_name']]);

        return back()->with('success', "Lisensi '{$validated['license_name']}' berhasil didaftarkan.");
    }

    public function storeSparePart(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'part_code' => 'required|string|max:50|unique:spare_part_inventory,part_code',
            'part_name' => 'required|string|max:150',
            'stock_quantity' => 'required|integer|min:0',
            'min_stock_alert' => 'required|integer|min:0',
            'unit' => 'required|string|max:30',
        ]);

        DB::table('spare_part_inventory')->insert(array_merge($validated, [
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('create_spare_part', 'bmn', null, $validated);

        return back()->with('success', "Suku cadang '{$validated['part_name']}' berhasil ditambahkan ke gudang.");
    }

    public function storeSparePartUsage(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'spare_part_id' => 'required|exists:spare_part_inventory,id',
            'ticket_id' => 'nullable|exists:tickets,id',
            'device_id' => 'nullable|exists:devices,id',
            'quantity_used' => 'required|integer|min:1',
            'purpose' => 'required|string|max:500',
        ]);

        $part = DB::table('spare_part_inventory')->where('id', $validated['spare_part_id'])->first();
        abort_if(! $part, 404);

        if ($part->stock_quantity < $validated['quantity_used']) {
            return back()->with('error', "Stok {$part->part_name} tidak mencukupi (tersisa {$part->stock_quantity} {$part->unit}).");
        }

        DB::table('spare_part_usages')->insert(array_merge($validated, [
            'used_by_user_id' => $request->user()->id,
            'used_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        DB::table('spare_part_inventory')
            ->where('id', $part->id)
            ->decrement('stock_quantity', (int) $validated['quantity_used']);

        AuditTrailService::log('use_spare_part', 'bmn', null, $validated);

        return back()->with('success', "Pemakaian {$validated['quantity_used']} {$part->unit} {$part->part_name} berhasil dicatat dan stok diperbarui.");
    }

    public function storeMaintenanceSchedule(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'title' => 'required|string|max:200',
            'recurrence' => 'required|in:monthly,quarterly,biannual,annual',
            'scheduled_date' => 'required|date',
            'target_room_id' => 'nullable|exists:rooms,id',
            'status' => 'required|in:planned,in_progress,completed,cancelled',
        ]);

        DB::table('maintenance_schedules')->insert(array_merge($validated, [
            'coordinator_user_id' => $request->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('create_maintenance_schedule', 'maintenance', null, $validated);

        return back()->with('success', "Jadwal pemeliharaan '{$validated['title']}' berhasil dibuat.");
    }

    public function storeMaintenanceChecklist(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'category' => 'required|string|max:100',
            'item_name' => 'required|string|max:150',
            'procedure_guide' => 'nullable|string|max:1000',
        ]);

        DB::table('maintenance_checklists')->insert(array_merge($validated, [
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        return back()->with('success', "Item checklist '{$validated['item_name']}' berhasil ditambahkan.");
    }

    public function storeMaintenanceResult(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'schedule_id' => 'required|exists:maintenance_schedules,id',
            'checklist_id' => 'required|exists:maintenance_checklists,id',
            'device_id' => 'nullable|exists:devices,id',
            'result' => 'required|in:pass,fail,warning',
            'findings' => 'nullable|string|max:1000',
            'recommendations' => 'nullable|string|max:1000',
        ]);

        DB::table('maintenance_task_results')->insert(array_merge($validated, [
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('record_maintenance_result', 'maintenance', null, $validated);

        return back()->with('success', 'Hasil pemeriksaan checklist pemeliharaan berhasil disimpan.');
    }

    public function storeBackupConfig(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_id' => 'required|exists:devices,id',
            'firmware_version' => 'nullable|string|max:100',
            'config_content' => 'required|string',
        ]);

        $device = DB::table('devices')->where('id', $validated['device_id'])->first();
        abort_if(! $device, 404);

        $safeName = preg_replace('/[^A-Za-z0-9_-]/', '_', $device->name);
        $filename = "{$safeName}_".now()->format('Ymd_His').'.cfg';
        $relativePath = "device_configs/{$filename}";

        Storage::disk('local')->put($relativePath, $validated['config_content']);

        DB::table('device_backup_configs')->insert([
            'device_id' => $device->id,
            'backup_filename' => $filename,
            'file_path' => $relativePath,
            'firmware_version' => $validated['firmware_version'] ?: 'Unknown',
            'created_by' => $request->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('backup_device_config', 'maintenance', null, ['device_id' => $device->id, 'filename' => $filename]);

        return back()->with('success', "Backup konfigurasi '{$filename}' untuk {$device->name} berhasil diarsipkan.");
    }
}
