import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PageHeader from '@/Components/PageHeader';
import { Head, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Building2, Cable, Globe, KeyRound, Network, Plus, Server, ShieldCheck } from 'lucide-react';

export default function Index({
    vendors = [],
    buildings = [],
    rooms = [],
    serverRacks = [],
    rackUnits = [],
    categories = [],
    models = [],
    interfaces = [],
    connections = [],
    credentials = [],
    subnets = [],
    ipAllocations = [],
    devices = [],
}) {
    const { auth } = usePage().props;
    const canManage = ['admin', 'technician'].includes(auth.user.role);
    const isAdmin = auth.user.role === 'admin';
    const [tab, setTab] = useState('datacenter');

    const bldForm = useForm({ code: '', name: '', location_city: 'Jakarta Pusat', address: '' });
    const roomForm = useForm({ building_id: buildings[0]?.id || '', room_number: '', name: '', floor: 1, is_datacenter: true });
    const rackForm = useForm({ room_id: rooms[0]?.id || '', rack_number: '', name: '', total_units: 42, power_source: 'Dual UPS PDU' });
    const unitForm = useForm({ server_rack_id: serverRacks[0]?.id || '', unit_position: 1, device_id: devices[0]?.id || '', notes: '' });
    const vendorForm = useForm({ name: '', contact_person: '', phone: '', email: '', address: '' });
    const catForm = useForm({ code: '', name: '', description: '' });
    const modelForm = useForm({ vendor_id: vendors[0]?.id || '', category_id: categories[0]?.id || '', brand: '', model_name: '', specifications: '' });
    const ifForm = useForm({ device_id: devices[0]?.id || '', name: 'GigabitEthernet0/1', mac_address: '', ip_address: '', speed_mbps: 1000, status: 'up' });
    const connForm = useForm({ source_interface_id: interfaces[0]?.id || '', target_interface_id: interfaces[1]?.id || '', cable_type: 'Fiber Optic LC-LC', cable_label: '', length_meters: 10 });
    const credForm = useForm({ device_id: devices[0]?.id || '', protocol: 'snmp_v2c', port: 161, username: 'noc-readonly', secret: '' });
    const subnetForm = useForm({ network_address: '10.10.20.0', subnet_mask: '255.255.255.0', cidr: 24, gateway: '10.10.20.1', vlan_id: 'VLAN-20', description: '' });
    const ipForm = useForm({ subnet_id: subnets[0]?.id || '', ip_address: '', device_id: devices[0]?.id || '', allocation_type: 'static', assigned_to: '' });

    const tabs = [
        { id: 'datacenter', label: 'Gedung, Ruang & Rak', count: `${buildings.length}/${rooms.length}/${serverRacks.length}`, icon: Building2 },
        { id: 'catalog', label: 'Vendor & Katalog', count: `${vendors.length}/${models.length}`, icon: Server },
        { id: 'cabling', label: 'Interface & Kabel', count: `${interfaces.length}/${connections.length}`, icon: Cable },
        { id: 'ipam', label: 'IPAM Subnet & IP', count: `${subnets.length}/${ipAllocations.length}`, icon: Globe },
        { id: 'credentials', label: 'Kredensial Perangkat', count: credentials.length, icon: KeyRound },
    ];

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={Network}
                    title="Topologi Fisik & IPAM"
                    description="Inventori gedung, ruangan, rak server 42U, sambungan kabel, subnet VLAN, dan kredensial terenkripsi"
                />
            }
        >
            <Head title="Topologi & IPAM" />

            <div className="space-y-6">
                <div className="card overflow-hidden">
                    <div className="border-b border-slate-200 px-5">
                        <div className="tab-list border-b-0" role="tablist">
                            {tabs.map((t) => {
                                const Icon = t.icon;
                                const isActive = tab === t.id;

                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => setTab(t.id)}
                                        className={`tab ${isActive ? 'tab-active' : ''}`}
                                    >
                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                        {t.label}
                                        <span className="tab-count">{t.count}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="card-body">
                        {tab === 'datacenter' && (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="space-y-4">
                                    <h2 className="section-title">Gedung & Ruangan</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); bldForm.post(route('topology.buildings.store'), { onSuccess: () => bldForm.reset() }); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <input required placeholder="Kode gedung" value={bldForm.data.code} onChange={(e) => bldForm.setData('code', e.target.value)} className="form-input text-xs" />
                                            <input required placeholder="Nama gedung" value={bldForm.data.name} onChange={(e) => bldForm.setData('name', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={bldForm.processing} className="btn btn-sm btn-primary">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Gedung
                                            </button>
                                        </form>
                                    )}
                                    {canManage && buildings.length > 0 && (
                                        <form onSubmit={(e) => { e.preventDefault(); roomForm.post(route('topology.rooms.store'), { onSuccess: () => roomForm.reset('room_number', 'name') }); }} className="grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <select value={roomForm.data.building_id} onChange={(e) => roomForm.setData('building_id', e.target.value)} className="form-select text-xs">
                                                {buildings.map((b) => <option key={b.id} value={b.id}>{b.code}</option>)}
                                            </select>
                                            <input required placeholder="No. ruang" value={roomForm.data.room_number} onChange={(e) => roomForm.setData('room_number', e.target.value)} className="form-input text-xs" />
                                            <input required placeholder="Nama ruangan" value={roomForm.data.name} onChange={(e) => roomForm.setData('name', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={roomForm.processing} className="btn btn-sm btn-secondary">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Ruang
                                            </button>
                                        </form>
                                    )}
                                    <ul className="divide-y divide-slate-100 text-sm">
                                        {rooms.map((r) => (
                                            <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-semibold text-slate-900">{r.name} ({r.room_number})</p>
                                                    <p className="text-xs text-slate-500">{r.building_name} · Lantai {r.floor}</p>
                                                </div>
                                                {r.is_datacenter ? <span className="badge badge-primary">Data Center</span> : null}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="space-y-4">
                                    <h2 className="section-title">Rak Server & Alokasi Slot U</h2>
                                    {canManage && rooms.length > 0 && (
                                        <form onSubmit={(e) => { e.preventDefault(); rackForm.post(route('topology.racks.store'), { onSuccess: () => rackForm.reset('rack_number', 'name') }); }} className="grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <select value={rackForm.data.room_id} onChange={(e) => rackForm.setData('room_id', e.target.value)} className="form-select text-xs">
                                                {rooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                                            </select>
                                            <input required placeholder="No. rak (R-01)" value={rackForm.data.rack_number} onChange={(e) => rackForm.setData('rack_number', e.target.value)} className="form-input text-xs" />
                                            <input required placeholder="Nama rak" value={rackForm.data.name} onChange={(e) => rackForm.setData('name', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={rackForm.processing} className="btn btn-sm btn-primary">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Rak
                                            </button>
                                        </form>
                                    )}
                                    {canManage && serverRacks.length > 0 && (
                                        <form onSubmit={(e) => { e.preventDefault(); unitForm.post(route('topology.rack-units.store'), { onSuccess: () => unitForm.reset('notes') }); }} className="grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <select value={unitForm.data.server_rack_id} onChange={(e) => unitForm.setData('server_rack_id', e.target.value)} className="form-select text-xs">
                                                {serverRacks.map((rk) => <option key={rk.id} value={rk.id}>{rk.rack_number}</option>)}
                                            </select>
                                            <input type="number" min="1" max="42" placeholder="Slot U" value={unitForm.data.unit_position} onChange={(e) => unitForm.setData('unit_position', e.target.value)} className="form-input text-xs" />
                                            <select value={unitForm.data.device_id} onChange={(e) => unitForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                                <option value="">(Kosong)</option>
                                                {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                            </select>
                                            <button type="submit" disabled={unitForm.processing} className="btn btn-sm btn-secondary">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Slot U
                                            </button>
                                        </form>
                                    )}
                                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-sm">
                                        {rackUnits.map((u) => (
                                            <li key={u.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <span className="code-chip mr-2 font-semibold text-primary-700">{u.rack_number} · U{u.unit_position}</span>
                                                    <span className="font-semibold text-slate-900">{u.device_name || 'Slot Cadangan'}</span>
                                                </div>
                                                <span className="font-mono text-xs text-slate-500">{u.device_ip || u.notes || '—'}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {tab === 'catalog' && (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="space-y-4">
                                    <h2 className="section-title">Vendor & Kategori Perangkat</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); vendorForm.post(route('topology.vendors.store'), { onSuccess: () => vendorForm.reset() }); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <input required placeholder="Nama vendor" value={vendorForm.data.name} onChange={(e) => vendorForm.setData('name', e.target.value)} className="form-input text-xs" />
                                            <input placeholder="PIC / Email" value={vendorForm.data.contact_person} onChange={(e) => vendorForm.setData('contact_person', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={vendorForm.processing} className="btn btn-sm btn-primary">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Vendor
                                            </button>
                                        </form>
                                    )}
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); catForm.post(route('topology.categories.store'), { onSuccess: () => catForm.reset() }); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <input required placeholder="Kode (RTR/SW)" value={catForm.data.code} onChange={(e) => catForm.setData('code', e.target.value)} className="form-input text-xs" />
                                            <input required placeholder="Nama kategori" value={catForm.data.name} onChange={(e) => catForm.setData('name', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={catForm.processing} className="btn btn-sm btn-secondary">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Kategori
                                            </button>
                                        </form>
                                    )}
                                    <ul className="divide-y divide-slate-100 text-sm">
                                        {vendors.map((v) => (
                                            <li key={v.id} className="py-2.5">
                                                <p className="font-semibold text-slate-900">{v.name}</p>
                                                <p className="text-xs text-slate-500">{v.contact_person || '—'} · {v.phone || '—'} · {v.email || '—'}</p>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="space-y-4">
                                    <h2 className="section-title">Katalog Model Perangkat ({models.length})</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); modelForm.post(route('topology.models.store'), { onSuccess: () => modelForm.reset('brand', 'model_name', 'specifications') }); }} className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <input required placeholder="Merek (Cisco/Juniper/MikroTik)" value={modelForm.data.brand} onChange={(e) => modelForm.setData('brand', e.target.value)} className="form-input text-xs" />
                                            <input required placeholder="Model (Catalyst 9300)" value={modelForm.data.model_name} onChange={(e) => modelForm.setData('model_name', e.target.value)} className="form-input text-xs" />
                                            <select value={modelForm.data.vendor_id} onChange={(e) => modelForm.setData('vendor_id', e.target.value)} className="form-select text-xs">
                                                <option value="">— Pilih vendor —</option>
                                                {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                                            </select>
                                            <select value={modelForm.data.category_id} onChange={(e) => modelForm.setData('category_id', e.target.value)} className="form-select text-xs">
                                                <option value="">— Pilih kategori —</option>
                                                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                            </select>
                                            <button type="submit" disabled={modelForm.processing} className="btn btn-sm btn-primary col-span-2">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Tambah Model
                                            </button>
                                        </form>
                                    )}
                                    <ul className="divide-y divide-slate-100 text-sm">
                                        {models.map((m) => (
                                            <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-semibold text-slate-900">{m.brand} {m.model_name}</p>
                                                    <p className="text-xs text-slate-500">{m.specifications || '—'}</p>
                                                </div>
                                                <span className="badge badge-neutral">{m.category_name || '—'}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {tab === 'cabling' && (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="space-y-4">
                                    <h2 className="section-title">Port / Interface Perangkat ({interfaces.length})</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); ifForm.post(route('topology.interfaces.store'), { onSuccess: () => ifForm.reset('mac_address', 'ip_address') }); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <select value={ifForm.data.device_id} onChange={(e) => ifForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                                {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                            </select>
                                            <input required placeholder="Nama port (Gi0/1)" value={ifForm.data.name} onChange={(e) => ifForm.setData('name', e.target.value)} className="form-input text-xs" />
                                            <input type="number" placeholder="Speed Mbps" value={ifForm.data.speed_mbps} onChange={(e) => ifForm.setData('speed_mbps', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={ifForm.processing} className="btn btn-sm btn-primary col-span-3">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Tambah Interface
                                            </button>
                                        </form>
                                    )}
                                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-sm">
                                        {interfaces.map((i) => (
                                            <li key={i.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-semibold text-slate-900">
                                                        {i.device_name} · <span className="font-mono text-primary-700">{i.name}</span>
                                                    </p>
                                                    <p className="text-xs text-slate-500">{i.speed_mbps} Mbps · IP: {i.ip_address || '—'}</p>
                                                </div>
                                                <span className={`badge uppercase ${i.status === 'up' ? 'badge-success' : 'badge-danger'}`}>{i.status}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="space-y-4">
                                    <h2 className="section-title">Koneksi Kabel Topologi ({connections.length})</h2>
                                    {canManage && interfaces.length >= 2 && (
                                        <form onSubmit={(e) => { e.preventDefault(); connForm.post(route('topology.connections.store'), { onSuccess: () => connForm.reset('cable_label') }); }} className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <select value={connForm.data.source_interface_id} onChange={(e) => connForm.setData('source_interface_id', e.target.value)} className="form-select text-xs">
                                                {interfaces.map((i) => <option key={i.id} value={i.id}>{i.device_name} ({i.name})</option>)}
                                            </select>
                                            <select value={connForm.data.target_interface_id} onChange={(e) => connForm.setData('target_interface_id', e.target.value)} className="form-select text-xs">
                                                {interfaces.map((i) => <option key={i.id} value={i.id}>{i.device_name} ({i.name})</option>)}
                                            </select>
                                            <input placeholder="Tipe kabel" value={connForm.data.cable_type} onChange={(e) => connForm.setData('cable_type', e.target.value)} className="form-input text-xs" />
                                            <input placeholder="Label kabel" value={connForm.data.cable_label} onChange={(e) => connForm.setData('cable_label', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={connForm.processing} className="btn btn-sm btn-primary col-span-2">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Catat Sambungan Kabel
                                            </button>
                                        </form>
                                    )}
                                    <ul className="divide-y divide-slate-100 text-sm">
                                        {connections.map((c) => (
                                            <li key={c.id} className="py-2.5">
                                                <p className="font-semibold text-slate-900">
                                                    {c.source_device_name} ({c.source_interface_name}) → {c.target_device_name} ({c.target_interface_name})
                                                </p>
                                                <p className="text-xs text-slate-500">{c.cable_type} · Label: {c.cable_label || '—'} · {c.length_meters || '—'} m</p>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {tab === 'ipam' && (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="space-y-4">
                                    <h2 className="section-title">Blok Subnet VLAN ({subnets.length})</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); subnetForm.post(route('topology.subnets.store')); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <input required placeholder="Network (10.10.1.0)" value={subnetForm.data.network_address} onChange={(e) => subnetForm.setData('network_address', e.target.value)} className="form-input font-mono text-xs" />
                                            <input required placeholder="Gateway" value={subnetForm.data.gateway} onChange={(e) => subnetForm.setData('gateway', e.target.value)} className="form-input font-mono text-xs" />
                                            <input placeholder="VLAN ID" value={subnetForm.data.vlan_id} onChange={(e) => subnetForm.setData('vlan_id', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={subnetForm.processing} className="btn btn-sm btn-primary col-span-3">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Tambah Subnet
                                            </button>
                                        </form>
                                    )}
                                    <ul className="divide-y divide-slate-100 text-sm">
                                        {subnets.map((s) => (
                                            <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-mono font-semibold text-slate-900">{s.network_address}/{s.cidr}</p>
                                                    <p className="text-xs text-slate-500">Gateway: {s.gateway} · {s.description || '—'}</p>
                                                </div>
                                                <span className="badge badge-primary">{s.vlan_id || 'DEFAULT'}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="space-y-4">
                                    <h2 className="section-title">Alokasi Alamat IP ({ipAllocations.length})</h2>
                                    {canManage && subnets.length > 0 && (
                                        <form onSubmit={(e) => { e.preventDefault(); ipForm.post(route('topology.ip-allocations.store'), { onSuccess: () => ipForm.reset('ip_address', 'assigned_to') }); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <select value={ipForm.data.subnet_id} onChange={(e) => ipForm.setData('subnet_id', e.target.value)} className="form-select text-xs">
                                                {subnets.map((s) => <option key={s.id} value={s.id}>{s.network_address}/{s.cidr}</option>)}
                                            </select>
                                            <input required placeholder="Alamat IP" value={ipForm.data.ip_address} onChange={(e) => ipForm.setData('ip_address', e.target.value)} className="form-input font-mono text-xs" />
                                            <select value={ipForm.data.device_id} onChange={(e) => ipForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                                <option value="">— Perangkat —</option>
                                                {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                            </select>
                                            <button type="submit" disabled={ipForm.processing} className="btn btn-sm btn-primary col-span-3">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Alokasikan IP
                                            </button>
                                        </form>
                                    )}
                                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-sm">
                                        {ipAllocations.map((ip) => (
                                            <li key={ip.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-mono font-semibold text-slate-900">{ip.ip_address}</p>
                                                    <p className="text-xs text-slate-500">{ip.device_name || ip.assigned_to || '—'} · {ip.vlan_id || '—'}</p>
                                                </div>
                                                <span className="badge badge-neutral uppercase">{ip.allocation_type}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {tab === 'credentials' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h2 className="section-title">Brankas Kredensial Protokol Manajemen (AES-256)</h2>
                                    <span className="badge badge-success">
                                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                                        Secret tidak pernah ditampilkan kembali
                                    </span>
                                </div>
                                {isAdmin && (
                                    <form onSubmit={(e) => { e.preventDefault(); credForm.post(route('topology.credentials.store'), { onSuccess: () => credForm.reset('secret') }); }} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-5">
                                        <select value={credForm.data.device_id} onChange={(e) => credForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                            {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                        </select>
                                        <select value={credForm.data.protocol} onChange={(e) => credForm.setData('protocol', e.target.value)} className="form-select text-xs">
                                            <option value="snmp_v2c">SNMP v2c</option>
                                            <option value="snmp_v3">SNMP v3</option>
                                            <option value="ssh">SSH</option>
                                            <option value="api">REST API</option>
                                        </select>
                                        <input type="number" placeholder="Port" value={credForm.data.port} onChange={(e) => credForm.setData('port', e.target.value)} className="form-input text-xs" />
                                        <input placeholder="Username" value={credForm.data.username} onChange={(e) => credForm.setData('username', e.target.value)} className="form-input text-xs" />
                                        <input required type="password" placeholder="Secret / Community / Key" value={credForm.data.secret} onChange={(e) => credForm.setData('secret', e.target.value)} className="form-input text-xs" />
                                        <button type="submit" disabled={credForm.processing} className="btn btn-sm btn-primary sm:col-span-5">
                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            Simpan Kredensial Terenkripsi
                                        </button>
                                    </form>
                                )}
                                <div className="table-wrapper">
                                    <table className="data-table">
                                        <thead>
                                            <tr>
                                                <th scope="col">Perangkat</th>
                                                <th scope="col">Protokol</th>
                                                <th scope="col">Port</th>
                                                <th scope="col">Username</th>
                                                <th scope="col">Status Enkripsi</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {credentials.map((cr) => (
                                                <tr key={cr.id}>
                                                    <td className="font-semibold text-slate-900">{cr.device_name} <span className="font-mono text-xs font-normal text-slate-500">({cr.device_ip})</span></td>
                                                    <td className="font-mono text-xs uppercase text-primary-700">{cr.protocol}</td>
                                                    <td className="font-mono text-xs tabular-nums">{cr.port}</td>
                                                    <td>{cr.username || '—'}</td>
                                                    <td><span className="badge badge-success">Terenkripsi</span></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
