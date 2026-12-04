import { useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { FileCode, Key, Package, Plus, Shield, Wrench } from 'lucide-react';

export default function BmnExtendedPanel({
    warranties = [],
    licenses = [],
    spareParts = [],
    sparePartUsages = [],
    maintenanceSchedules = [],
    maintenanceChecklists = [],
    maintenanceResults = [],
    backupConfigs = [],
    devices = [],
    vendors = [],
    rooms = [],
    tickets = [],
}) {
    const { auth } = usePage().props;
    const canManage = ['admin', 'technician'].includes(auth.user.role);
    const [tab, setTab] = useState('licenses');

    const warForm = useForm({ device_id: devices[0]?.id || '', contract_number: '', vendor_id: vendors[0]?.id || '', start_date: '2026-01-01', end_date: '2028-12-31', sla_response_time: '4 Jam Onsite' });
    const licForm = useForm({ device_id: devices[0]?.id || '', license_name: '', license_key: '', expires_at: '2027-12-31', auto_renewal: true });
    const partForm = useForm({ part_code: '', part_name: '', stock_quantity: 10, min_stock_alert: 3, unit: 'pcs' });
    const usageForm = useForm({ spare_part_id: spareParts[0]?.id || '', ticket_id: tickets[0]?.id || '', device_id: devices[0]?.id || '', quantity_used: 1, purpose: 'Penggantian komponen rusak' });
    const schedForm = useForm({ title: '', recurrence: 'monthly', scheduled_date: new Date().toISOString().slice(0, 10), target_room_id: rooms[0]?.id || '', status: 'planned' });
    const checkForm = useForm({ category: 'Hardware & Kebersihan', item_name: '', procedure_guide: '' });
    const resForm = useForm({ schedule_id: maintenanceSchedules[0]?.id || '', checklist_id: maintenanceChecklists[0]?.id || '', device_id: devices[0]?.id || '', result: 'pass', findings: '', recommendations: '' });
    const cfgForm = useForm({ device_id: devices[0]?.id || '', firmware_version: 'v17.9.4', config_content: '! Backup Konfigurasi Perangkat Itjen Kemendagri\nhostname CORE-ITJEN\n' });

    const tabs = [
        { id: 'licenses', label: 'Garansi & Lisensi', count: `${warranties.length}/${licenses.length}`, icon: Key },
        { id: 'spareparts', label: 'Suku Cadang', count: `${spareParts.length}/${sparePartUsages.length}`, icon: Package },
        { id: 'maintenance', label: 'Pemeliharaan Preventif', count: `${maintenanceSchedules.length}/${maintenanceResults.length}`, icon: Wrench },
        { id: 'configs', label: 'Backup Konfigurasi', count: backupConfigs.length, icon: FileCode },
    ];

    return (
        <section className="card overflow-hidden">
            <div className="card-header">
                <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-primary-700" aria-hidden="true" />
                    <div>
                        <h2 className="section-title">Siklus Hidup BMN, Suku Cadang, Pemeliharaan & Backup Konfigurasi</h2>
                        <p className="section-subtitle">Kelola kontrak garansi vendor, lisensi firmware, stok suku cadang, jadwal pemeliharaan rutin, dan arsip konfigurasi</p>
                    </div>
                </div>
            </div>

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
                {tab === 'licenses' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="space-y-3">
                            <p className="eyebrow">Kontrak Garansi Perangkat ({warranties.length})</p>
                            {canManage && (
                                <form onSubmit={(e) => { e.preventDefault(); warForm.post(route('bmn.warranties.store'), { onSuccess: () => warForm.reset('contract_number') }); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <select value={warForm.data.device_id} onChange={(e) => warForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                        {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                    <input required placeholder="No. Kontrak" value={warForm.data.contract_number} onChange={(e) => warForm.setData('contract_number', e.target.value)} className="form-input text-xs" />
                                    <input required type="date" value={warForm.data.end_date} onChange={(e) => warForm.setData('end_date', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={warForm.processing} className="btn btn-sm btn-primary col-span-3">
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        Tambah Garansi
                                    </button>
                                </form>
                            )}
                            <ul className="divide-y divide-slate-100 text-sm">
                                {warranties.map((w) => (
                                    <li key={w.id} className="flex items-center justify-between gap-3 py-2.5">
                                        <div>
                                            <p className="font-semibold text-slate-900">{w.device_name} · {w.contract_number}</p>
                                            <p className="text-xs text-slate-500">{w.vendor_name || '—'} · SLA: {w.sla_response_time}</p>
                                        </div>
                                        <span className="font-mono text-xs font-semibold text-emerald-700">s.d. {w.end_date}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="space-y-3">
                            <p className="eyebrow">Lisensi Perangkat Lunak & Firewall ({licenses.length})</p>
                            {canManage && (
                                <form onSubmit={(e) => { e.preventDefault(); licForm.post(route('bmn.licenses.store'), { onSuccess: () => licForm.reset('license_name', 'license_key') }); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <select value={licForm.data.device_id} onChange={(e) => licForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                        {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                    <input required placeholder="Nama lisensi" value={licForm.data.license_name} onChange={(e) => licForm.setData('license_name', e.target.value)} className="form-input text-xs" />
                                    <input type="date" value={licForm.data.expires_at} onChange={(e) => licForm.setData('expires_at', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={licForm.processing} className="btn btn-sm btn-primary col-span-3">
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        Tambah Lisensi
                                    </button>
                                </form>
                            )}
                            <ul className="divide-y divide-slate-100 text-sm">
                                {licenses.map((l) => (
                                    <li key={l.id} className="flex items-center justify-between gap-3 py-2.5">
                                        <div>
                                            <p className="font-semibold text-slate-900">{l.license_name}</p>
                                            <p className="text-xs text-slate-500">{l.device_name} · Kunci: {l.license_key || 'Terdaftar'}</p>
                                        </div>
                                        <span className="font-mono text-xs font-semibold text-primary-700">{l.expires_at || 'Perpetual'}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                {tab === 'spareparts' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="space-y-3">
                            <p className="eyebrow">Stok Suku Cadang ({spareParts.length})</p>
                            {canManage && (
                                <form onSubmit={(e) => { e.preventDefault(); partForm.post(route('bmn.spare-parts.store'), { onSuccess: () => partForm.reset('part_code', 'part_name') }); }} className="grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <input required placeholder="Kode" value={partForm.data.part_code} onChange={(e) => partForm.setData('part_code', e.target.value)} className="form-input text-xs" />
                                    <input required placeholder="Nama part" value={partForm.data.part_name} onChange={(e) => partForm.setData('part_name', e.target.value)} className="form-input text-xs" />
                                    <input required type="number" placeholder="Stok" value={partForm.data.stock_quantity} onChange={(e) => partForm.setData('stock_quantity', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={partForm.processing} className="btn btn-sm btn-primary">
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        Stok
                                    </button>
                                </form>
                            )}
                            <ul className="divide-y divide-slate-100 text-sm">
                                {spareParts.map((sp) => (
                                    <li key={sp.id} className="flex items-center justify-between gap-3 py-2.5">
                                        <div>
                                            <p className="font-semibold text-slate-900">
                                                <span className="code-chip mr-2">{sp.part_code}</span>
                                                {sp.part_name}
                                            </p>
                                            <p className="text-xs text-slate-500">Batas minimum: {sp.min_stock_alert} {sp.unit}</p>
                                        </div>
                                        <span className={`badge ${sp.stock_quantity <= sp.min_stock_alert ? 'badge-danger' : 'badge-success'}`}>
                                            {sp.stock_quantity} {sp.unit}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="space-y-3">
                            <p className="eyebrow">Riwayat Pemakaian Suku Cadang ({sparePartUsages.length})</p>
                            {canManage && spareParts.length > 0 && (
                                <form onSubmit={(e) => { e.preventDefault(); usageForm.post(route('bmn.spare-parts.usage')); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <select value={usageForm.data.spare_part_id} onChange={(e) => usageForm.setData('spare_part_id', e.target.value)} className="form-select text-xs">
                                        {spareParts.map((sp) => <option key={sp.id} value={sp.id}>{sp.part_name} ({sp.stock_quantity})</option>)}
                                    </select>
                                    <input required type="number" min="1" value={usageForm.data.quantity_used} onChange={(e) => usageForm.setData('quantity_used', e.target.value)} className="form-input text-xs" />
                                    <input required placeholder="Keperluan" value={usageForm.data.purpose} onChange={(e) => usageForm.setData('purpose', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={usageForm.processing} className="btn btn-sm btn-gold col-span-3">Catat Pemakaian Suku Cadang</button>
                                </form>
                            )}
                            <ul className="divide-y divide-slate-100 text-sm">
                                {sparePartUsages.map((u) => (
                                    <li key={u.id} className="py-2.5">
                                        <p className="font-semibold text-slate-900">{u.part_name} (-{u.quantity_used} {u.unit}) · {u.device_name || '—'}</p>
                                        <p className="text-xs text-slate-500">{u.purpose} · Oleh: {u.used_by_name}</p>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                {tab === 'maintenance' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <div className="space-y-3">
                            <p className="eyebrow">Jadwal & Daftar Periksa ({maintenanceSchedules.length}/{maintenanceChecklists.length})</p>
                            {canManage && (
                                <form onSubmit={(e) => { e.preventDefault(); schedForm.post(route('bmn.maintenance.schedules.store'), { onSuccess: () => schedForm.reset('title') }); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <input required placeholder="Judul jadwal PM" value={schedForm.data.title} onChange={(e) => schedForm.setData('title', e.target.value)} className="form-input text-xs" />
                                    <input required type="date" value={schedForm.data.scheduled_date} onChange={(e) => schedForm.setData('scheduled_date', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={schedForm.processing} className="btn btn-sm btn-primary">
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        Jadwal
                                    </button>
                                </form>
                            )}
                            {canManage && (
                                <form onSubmit={(e) => { e.preventDefault(); checkForm.post(route('bmn.maintenance.checklists.store'), { onSuccess: () => checkForm.reset('item_name', 'procedure_guide') }); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <input required placeholder="Kategori" value={checkForm.data.category} onChange={(e) => checkForm.setData('category', e.target.value)} className="form-input text-xs" />
                                    <input required placeholder="Item periksa" value={checkForm.data.item_name} onChange={(e) => checkForm.setData('item_name', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={checkForm.processing} className="btn btn-sm btn-secondary">
                                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                        Checklist
                                    </button>
                                </form>
                            )}
                            <ul className="divide-y divide-slate-100 text-sm">
                                {maintenanceSchedules.map((s) => (
                                    <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                                        <div>
                                            <p className="font-semibold text-slate-900">{s.title}</p>
                                            <p className="text-xs text-slate-500">{s.scheduled_date} · {s.recurrence} · {s.room_name || 'Data Center'}</p>
                                        </div>
                                        <span className="badge badge-primary uppercase">{s.status}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="space-y-3">
                            <p className="eyebrow">Hasil Pemeriksaan ({maintenanceResults.length})</p>
                            {canManage && maintenanceSchedules.length > 0 && maintenanceChecklists.length > 0 && (
                                <form onSubmit={(e) => { e.preventDefault(); resForm.post(route('bmn.maintenance.results.store'), { onSuccess: () => resForm.reset('findings', 'recommendations') }); }} className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                    <select value={resForm.data.schedule_id} onChange={(e) => resForm.setData('schedule_id', e.target.value)} className="form-select text-xs">
                                        {maintenanceSchedules.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                                    </select>
                                    <select value={resForm.data.checklist_id} onChange={(e) => resForm.setData('checklist_id', e.target.value)} className="form-select text-xs">
                                        {maintenanceChecklists.map((c) => <option key={c.id} value={c.id}>{c.item_name}</option>)}
                                    </select>
                                    <select value={resForm.data.result} onChange={(e) => resForm.setData('result', e.target.value)} className="form-select text-xs">
                                        <option value="pass">Lulus (Normal)</option>
                                        <option value="warning">Peringatan</option>
                                        <option value="fail">Gagal</option>
                                    </select>
                                    <input placeholder="Temuan" value={resForm.data.findings} onChange={(e) => resForm.setData('findings', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={resForm.processing} className="btn btn-sm btn-success col-span-2">Simpan Hasil Pemeriksaan</button>
                                </form>
                            )}
                            <ul className="divide-y divide-slate-100 text-sm">
                                {maintenanceResults.map((r) => (
                                    <li key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                                        <div>
                                            <p className="font-semibold text-slate-900">{r.checklist_item} · {r.device_name || '—'}</p>
                                            <p className="text-xs text-slate-500">{r.schedule_title} · {r.findings || 'Normal'}</p>
                                        </div>
                                        <span className={`badge uppercase ${r.result === 'pass' ? 'badge-success' : r.result === 'fail' ? 'badge-danger' : 'badge-warning'}`}>
                                            {r.result}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                )}

                {tab === 'configs' && (
                    <div className="space-y-4">
                        {canManage && (
                            <form onSubmit={(e) => { e.preventDefault(); cfgForm.post(route('bmn.config-backups.store')); }} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                    <select value={cfgForm.data.device_id} onChange={(e) => cfgForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                        {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                    <input placeholder="Versi firmware" value={cfgForm.data.firmware_version} onChange={(e) => cfgForm.setData('firmware_version', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={cfgForm.processing} className="btn btn-sm btn-primary">Arsipkan Backup Konfigurasi</button>
                                </div>
                                <textarea rows={3} required value={cfgForm.data.config_content} onChange={(e) => cfgForm.setData('config_content', e.target.value)} className="form-textarea font-mono text-xs" />
                            </form>
                        )}
                        <ul className="divide-y divide-slate-100 text-sm">
                            {backupConfigs.map((b) => (
                                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                                    <div>
                                        <p className="font-mono text-xs font-semibold text-slate-900">{b.backup_filename}</p>
                                        <p className="text-xs text-slate-500">{b.device_name} · FW: {b.firmware_version || '—'} · Oleh: {b.creator_name}</p>
                                    </div>
                                    <span className="font-mono text-xs tabular-nums text-slate-400">{b.created_at}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
        </section>
    );
}
