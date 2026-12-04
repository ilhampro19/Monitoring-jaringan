<?php

namespace App\Http\Controllers;

use App\Services\AuditTrailService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TopologyController extends Controller
{
    /**
     * Halaman Topologi Fisik, Rak Server, Katalog Perangkat, Interface/Kabel, Kredensial & IPAM.
     */
    public function index(): Response
    {
        $vendors = DB::table('vendors')->orderBy('name')->get();
        $buildings = DB::table('buildings')->orderBy('code')->get();
        $rooms = DB::table('rooms')
            ->join('buildings', 'rooms.building_id', '=', 'buildings.id')
            ->select(['rooms.*', 'buildings.name as building_name', 'buildings.code as building_code'])
            ->orderBy('buildings.code')
            ->orderBy('rooms.floor')
            ->get();

        $serverRacks = DB::table('server_racks')
            ->join('rooms', 'server_racks.room_id', '=', 'rooms.id')
            ->join('buildings', 'rooms.building_id', '=', 'buildings.id')
            ->select([
                'server_racks.*',
                'rooms.name as room_name',
                'buildings.name as building_name',
            ])
            ->orderBy('server_racks.rack_number')
            ->get();

        $rackUnits = DB::table('rack_units')
            ->join('server_racks', 'rack_units.server_rack_id', '=', 'server_racks.id')
            ->leftJoin('devices', 'rack_units.device_id', '=', 'devices.id')
            ->select([
                'rack_units.*',
                'server_racks.rack_number',
                'server_racks.name as rack_name',
                'devices.name as device_name',
                'devices.ip_address as device_ip',
                'devices.status as device_status',
            ])
            ->orderBy('server_racks.rack_number')
            ->orderBy('rack_units.unit_position')
            ->get();

        $categories = DB::table('device_categories')->orderBy('code')->get();
        $models = DB::table('device_models')
            ->leftJoin('vendors', 'device_models.vendor_id', '=', 'vendors.id')
            ->leftJoin('device_categories', 'device_models.category_id', '=', 'device_categories.id')
            ->select([
                'device_models.*',
                'vendors.name as vendor_name',
                'device_categories.name as category_name',
            ])
            ->orderBy('device_models.brand')
            ->get();

        $interfaces = DB::table('device_interfaces')
            ->join('devices', 'device_interfaces.device_id', '=', 'devices.id')
            ->select([
                'device_interfaces.*',
                'devices.name as device_name',
                'devices.ip_address as device_ip',
            ])
            ->orderBy('devices.name')
            ->orderBy('device_interfaces.name')
            ->get();

        $connections = DB::table('device_connections')
            ->join('device_interfaces as src_if', 'device_connections.source_interface_id', '=', 'src_if.id')
            ->join('devices as src_dev', 'src_if.device_id', '=', 'src_dev.id')
            ->join('device_interfaces as tgt_if', 'device_connections.target_interface_id', '=', 'tgt_if.id')
            ->join('devices as tgt_dev', 'tgt_if.device_id', '=', 'tgt_dev.id')
            ->select([
                'device_connections.*',
                'src_dev.name as source_device_name',
                'src_if.name as source_interface_name',
                'tgt_dev.name as target_device_name',
                'tgt_if.name as target_interface_name',
            ])
            ->orderByDesc('device_connections.id')
            ->get();

        // Kredensial hanya mengirim metadata (tanpa membuka secret mentah ke frontend)
        $credentials = DB::table('device_credentials')
            ->join('devices', 'device_credentials.device_id', '=', 'devices.id')
            ->select([
                'device_credentials.id',
                'device_credentials.device_id',
                'device_credentials.protocol',
                'device_credentials.port',
                'device_credentials.username',
                'device_credentials.created_at',
                'devices.name as device_name',
                'devices.ip_address as device_ip',
            ])
            ->orderByDesc('device_credentials.id')
            ->get();

        $subnets = DB::table('ip_subnets')->orderBy('network_address')->get();
        $ipAllocations = DB::table('ip_allocations')
            ->join('ip_subnets', 'ip_allocations.subnet_id', '=', 'ip_subnets.id')
            ->leftJoin('devices', 'ip_allocations.device_id', '=', 'devices.id')
            ->select([
                'ip_allocations.*',
                'ip_subnets.network_address',
                'ip_subnets.cidr',
                'ip_subnets.vlan_id',
                'devices.name as device_name',
            ])
            ->orderBy('ip_allocations.ip_address')
            ->get();

        $devices = DB::table('devices')->select('id', 'name', 'ip_address', 'device_type', 'status')->orderBy('name')->get();

        return Inertia::render('Topology/Index', [
            'vendors' => $vendors,
            'buildings' => $buildings,
            'rooms' => $rooms,
            'serverRacks' => $serverRacks,
            'rackUnits' => $rackUnits,
            'categories' => $categories,
            'models' => $models,
            'interfaces' => $interfaces,
            'connections' => $connections,
            'credentials' => $credentials,
            'subnets' => $subnets,
            'ipAllocations' => $ipAllocations,
            'devices' => $devices,
        ]);
    }

    public function storeVendor(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'name' => 'required|string|max:150',
            'contact_person' => 'nullable|string|max:100',
            'phone' => 'nullable|string|max:25',
            'email' => 'nullable|email|max:150',
            'address' => 'nullable|string|max:500',
        ]);

        DB::table('vendors')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('create_vendor', 'topology', null, $validated);

        return back()->with('success', "Vendor '{$validated['name']}' berhasil ditambahkan.");
    }

    public function storeBuilding(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'code' => 'required|string|max:30|unique:buildings,code',
            'name' => 'required|string|max:150',
            'location_city' => 'required|string|max:100',
            'address' => 'nullable|string|max:500',
        ]);

        DB::table('buildings')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('create_building', 'topology', null, $validated);

        return back()->with('success', "Gedung '{$validated['name']}' berhasil ditambahkan.");
    }

    public function storeRoom(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'building_id' => 'required|exists:buildings,id',
            'room_number' => 'required|string|max:50',
            'name' => 'required|string|max:150',
            'floor' => 'required|integer|min:1|max:50',
            'is_datacenter' => 'boolean',
        ]);

        DB::table('rooms')->insert(array_merge($validated, [
            'is_datacenter' => (bool) ($validated['is_datacenter'] ?? false),
            'created_at' => now(),
            'updated_at' => now(),
        ]));
        AuditTrailService::log('create_room', 'topology', null, $validated);

        return back()->with('success', "Ruangan '{$validated['name']}' berhasil ditambahkan.");
    }

    public function storeServerRack(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'room_id' => 'required|exists:rooms,id',
            'rack_number' => 'required|string|max:50|unique:server_racks,rack_number',
            'name' => 'required|string|max:150',
            'total_units' => 'required|integer|min:6|max:60',
            'power_source' => 'nullable|string|max:150',
        ]);

        DB::table('server_racks')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('create_server_rack', 'topology', null, $validated);

        return back()->with('success', "Rak Server '{$validated['rack_number']}' berhasil didaftarkan.");
    }

    public function storeRackUnit(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'server_rack_id' => 'required|exists:server_racks,id',
            'unit_position' => 'required|integer|min:1|max:60',
            'device_id' => 'nullable|exists:devices,id',
            'notes' => 'nullable|string|max:255',
        ]);

        DB::table('rack_units')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('assign_rack_unit', 'topology', null, $validated);

        return back()->with('success', "Slot U{$validated['unit_position']} berhasil dialokasikan.");
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'code' => 'required|string|max:30|unique:device_categories,code',
            'name' => 'required|string|max:150',
            'description' => 'nullable|string|max:500',
        ]);

        DB::table('device_categories')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('create_device_category', 'topology', null, $validated);

        return back()->with('success', "Kategori perangkat '{$validated['name']}' berhasil ditambahkan.");
    }

    public function storeModel(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'vendor_id' => 'nullable|exists:vendors,id',
            'category_id' => 'nullable|exists:device_categories,id',
            'brand' => 'required|string|max:100',
            'model_name' => 'required|string|max:150',
            'specifications' => 'nullable|string|max:255',
        ]);

        DB::table('device_models')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('create_device_model', 'topology', null, $validated);

        return back()->with('success', "Model '{$validated['brand']} {$validated['model_name']}' berhasil ditambahkan.");
    }

    public function storeInterface(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_id' => 'required|exists:devices,id',
            'name' => 'required|string|max:100',
            'mac_address' => 'nullable|string|max:30',
            'ip_address' => 'nullable|string|max:45',
            'speed_mbps' => 'required|integer|min:10|max:400000',
            'status' => 'required|in:up,down,disabled',
        ]);

        DB::table('device_interfaces')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('create_device_interface', 'topology', null, $validated);

        return back()->with('success', "Interface '{$validated['name']}' berhasil ditambahkan.");
    }

    public function storeConnection(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'source_interface_id' => 'required|exists:device_interfaces,id|different:target_interface_id',
            'target_interface_id' => 'required|exists:device_interfaces,id',
            'cable_type' => 'required|string|max:100',
            'cable_label' => 'nullable|string|max:100',
            'length_meters' => 'nullable|integer|min:1|max:50000',
        ]);

        DB::table('device_connections')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('create_device_connection', 'topology', null, $validated);

        return back()->with('success', 'Koneksi kabel topologi antar interface berhasil dicatat.');
    }

    public function storeCredential(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageSystem(), 403, 'Hanya Administrator NOC yang berwenang menyimpan kredensial perangkat.');

        $validated = $request->validate([
            'device_id' => 'required|exists:devices,id',
            'protocol' => 'required|in:snmp_v2c,snmp_v3,ssh,telnet,api',
            'port' => 'required|integer|min:1|max:65535',
            'username' => 'nullable|string|max:100',
            'secret' => 'required|string|max:500',
        ]);

        DB::table('device_credentials')->insert([
            'device_id' => $validated['device_id'],
            'protocol' => $validated['protocol'],
            'port' => $validated['port'],
            'username' => $validated['username'],
            'encrypted_secret' => Crypt::encryptString($validated['secret']),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('store_device_credential', 'security', null, [
            'device_id' => $validated['device_id'],
            'protocol' => $validated['protocol'],
            'port' => $validated['port'],
        ]);

        return back()->with('success', 'Kredensial protokol manajemen berhasil disimpan secara terenkripsi.');
    }

    public function storeSubnet(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'network_address' => 'required|ip',
            'subnet_mask' => 'required|ip',
            'cidr' => 'required|integer|min:8|max:32',
            'gateway' => 'required|ip',
            'vlan_id' => 'nullable|string|max:30',
            'description' => 'nullable|string|max:255',
        ]);

        DB::table('ip_subnets')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('create_ip_subnet', 'ipam', null, $validated);

        return back()->with('success', "Subnet {$validated['network_address']}/{$validated['cidr']} berhasil ditambahkan.");
    }

    public function storeIpAllocation(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'subnet_id' => 'required|exists:ip_subnets,id',
            'ip_address' => 'required|ip',
            'device_id' => 'nullable|exists:devices,id',
            'allocation_type' => 'required|in:static,dhcp_reserved,dynamic',
            'assigned_to' => 'nullable|string|max:150',
        ]);

        DB::table('ip_allocations')->insert(array_merge($validated, ['created_at' => now(), 'updated_at' => now()]));
        AuditTrailService::log('allocate_ip_address', 'ipam', null, $validated);

        return back()->with('success', "Alokasi IP {$validated['ip_address']} berhasil disimpan.");
    }
}
