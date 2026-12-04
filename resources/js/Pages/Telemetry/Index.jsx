import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PageHeader from '@/Components/PageHeader';
import { Head, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Activity, Cpu, Gauge, Globe, Lock, Plus, Radio, Route as RouteIcon } from 'lucide-react';

export default function Index({
    pingTargets = [],
    snmpMetrics = [],
    trafficLogs = [],
    speedtests = [],
    dnsLogs = [],
    sslMonitors = [],
    portMonitors = [],
    dailyUptimes = [],
    outageEvents = [],
    traceroutes = [],
    devices = [],
    interfaces = [],
}) {
    const { auth } = usePage().props;
    const canManage = ['admin', 'technician'].includes(auth.user.role);
    const [tab, setTab] = useState('web');

    const targetForm = useForm({ device_id: devices[0]?.id || '', target_name: '', host_or_ip: 'itjen.kemendagri.go.id', interval_seconds: 60, timeout_ms: 2000 });
    const dnsForm = useForm({ domain_name: 'itjen.kemendagri.go.id', dns_server_ip: '8.8.8.8' });
    const sslForm = useForm({ domain_url: 'itjen.kemendagri.go.id' });
    const portForm = useForm({ device_id: devices[0]?.id || '', service_name: 'HTTPS', port_number: 443 });
    const traceForm = useForm({ device_id: devices[0]?.id || '', destination_host: 'itjen.kemendagri.go.id' });
    const snmpForm = useForm({ device_id: devices[0]?.id || '', cpu_usage_percent: 25, ram_usage_percent: 45, temperature_celsius: 39, uptime_seconds: 864000 });
    const trafficForm = useForm({ device_interface_id: interfaces[0]?.id || '', bytes_in: 125000000, bytes_out: 98000000, speed_in_mbps: 145.5, speed_out_mbps: 88.2 });
    const speedForm = useForm({ isp_name: 'Astinet Telkom Itjen Kemendagri', download_speed_mbps: 485.2, upload_speed_mbps: 460.8, ping_latency_ms: 8.4, server_location: 'Jakarta Core' });

    const tabs = [
        { id: 'web', label: 'Web DNS & SSL', count: `${dnsLogs.length}/${sslMonitors.length}`, icon: Globe },
        { id: 'ports', label: 'Port & Traceroute', count: `${portMonitors.length}/${traceroutes.length}`, icon: RouteIcon },
        { id: 'snmp', label: 'SNMP & Trafik', count: `${snmpMetrics.length}/${trafficLogs.length}`, icon: Cpu },
        { id: 'uptime', label: 'Uptime & Outage', count: `${dailyUptimes.length}/${outageEvents.length}`, icon: Activity },
        { id: 'speed', label: 'Speedtest ISP', count: speedtests.length, icon: Gauge },
    ];

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={Radio}
                    title="Telemetri & Diagnostik Web"
                    description="Pemantauan DNS, sertifikat SSL, port TCP, traceroute, metrik SNMP, trafik interface, dan speedtest ISP"
                />
            }
        >
            <Head title="Telemetri & Diagnostik" />

            <div className="space-y-6">
                <section className="card overflow-hidden">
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
                        {tab === 'web' && (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="space-y-4">
                                    <h2 className="section-title flex items-center gap-2">
                                        <Lock className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                                        Sertifikat SSL/HTTPS ({sslMonitors.length})
                                    </h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); sslForm.post(route('telemetry.ssl.check')); }} className="flex gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <input required placeholder="Domain (mis. itjen.kemendagri.go.id)" value={sslForm.data.domain_url} onChange={(e) => sslForm.setData('domain_url', e.target.value)} className="form-input flex-1 text-xs" />
                                            <button type="submit" disabled={sslForm.processing} className="btn btn-sm btn-success">Cek SSL</button>
                                        </form>
                                    )}
                                    <ul className="divide-y divide-slate-100 text-sm">
                                        {sslMonitors.map((s) => (
                                            <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-semibold text-slate-900">{s.domain_url}</p>
                                                    <p className="text-xs text-slate-500">Penerbit: {s.issuer || '—'} · Kedaluwarsa: {s.valid_until || '—'}</p>
                                                </div>
                                                <span className={`badge ${s.is_valid ? 'badge-success' : 'badge-danger'}`}>
                                                    {s.days_remaining !== null ? `${s.days_remaining} hari` : 'Offline'}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="space-y-4">
                                    <h2 className="section-title">Log Monitoring DNS ({dnsLogs.length})</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); dnsForm.post(route('telemetry.dns.check')); }} className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <input required placeholder="Domain" value={dnsForm.data.domain_name} onChange={(e) => dnsForm.setData('domain_name', e.target.value)} className="form-input text-xs" />
                                            <input required placeholder="DNS Server IP" value={dnsForm.data.dns_server_ip} onChange={(e) => dnsForm.setData('dns_server_ip', e.target.value)} className="form-input font-mono text-xs" />
                                            <button type="submit" disabled={dnsForm.processing} className="btn btn-sm btn-primary">Cek DNS</button>
                                        </form>
                                    )}
                                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-sm">
                                        {dnsLogs.map((d) => (
                                            <li key={d.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-semibold text-slate-900">
                                                        {d.domain_name} → <span className="font-mono text-primary-700">{d.resolved_ip || 'GAGAL'}</span>
                                                    </p>
                                                    <p className="text-xs text-slate-500">DNS: {d.dns_server_ip} · {d.checked_at}</p>
                                                </div>
                                                <span className="font-mono text-xs tabular-nums text-slate-600">{d.resolve_time_ms} ms</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {tab === 'ports' && (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="space-y-4">
                                    <h2 className="section-title">Monitor Layanan Port TCP ({portMonitors.length})</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); portForm.post(route('telemetry.port.check')); }} className="grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <select value={portForm.data.device_id} onChange={(e) => portForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                                {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                            </select>
                                            <input required placeholder="Layanan (HTTPS/SSH)" value={portForm.data.service_name} onChange={(e) => portForm.setData('service_name', e.target.value)} className="form-input text-xs" />
                                            <input required type="number" placeholder="Port" value={portForm.data.port_number} onChange={(e) => portForm.setData('port_number', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={portForm.processing} className="btn btn-sm btn-primary">Cek Port</button>
                                        </form>
                                    )}
                                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-sm">
                                        {portMonitors.map((p) => (
                                            <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-semibold text-slate-900">{p.device_name} · {p.service_name} (:{p.port_number})</p>
                                                    <p className="text-xs text-slate-500">{p.ip_address} · {p.response_time_ms ? `${p.response_time_ms} ms` : '—'}</p>
                                                </div>
                                                <span className={`badge uppercase ${p.status === 'open' ? 'badge-success' : 'badge-danger'}`}>{p.status}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="space-y-4">
                                    <h2 className="section-title">Diagnostik Traceroute ({traceroutes.length})</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); traceForm.post(route('telemetry.traceroute.run')); }} className="flex gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <input required placeholder="Host / IP tujuan" value={traceForm.data.destination_host} onChange={(e) => traceForm.setData('destination_host', e.target.value)} className="form-input flex-1 text-xs" />
                                            <button type="submit" disabled={traceForm.processing} className="btn btn-sm btn-primary">Jalankan Traceroute</button>
                                        </form>
                                    )}
                                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-sm">
                                        {traceroutes.map((tr) => (
                                            <li key={tr.id} className="py-2.5">
                                                <div className="flex items-center justify-between">
                                                    <p className="font-semibold text-slate-900">{tr.destination_host}</p>
                                                    <span className="badge badge-primary font-mono">{tr.total_hops} hops</span>
                                                </div>
                                                <p className="text-xs text-slate-500">{tr.executed_at}</p>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {tab === 'snmp' && (
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="space-y-4">
                                    <h2 className="section-title">Metrik SNMP CPU, RAM & Suhu ({snmpMetrics.length})</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); snmpForm.post(route('telemetry.snmp.store')); }} className="grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <select value={snmpForm.data.device_id} onChange={(e) => snmpForm.setData('device_id', e.target.value)} className="form-select text-xs">
                                                {devices.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                            </select>
                                            <input type="number" step="0.1" placeholder="CPU %" value={snmpForm.data.cpu_usage_percent} onChange={(e) => snmpForm.setData('cpu_usage_percent', e.target.value)} className="form-input text-xs" />
                                            <input type="number" step="0.1" placeholder="RAM %" value={snmpForm.data.ram_usage_percent} onChange={(e) => snmpForm.setData('ram_usage_percent', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={snmpForm.processing} className="btn btn-sm btn-primary">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Catat
                                            </button>
                                        </form>
                                    )}
                                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-sm">
                                        {snmpMetrics.map((m) => (
                                            <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-semibold text-slate-900">{m.device_name}</p>
                                                    <p className="text-xs text-slate-500">{m.polled_at}</p>
                                                </div>
                                                <div className="text-right font-mono text-xs tabular-nums text-slate-700">
                                                    CPU {m.cpu_usage_percent}% · RAM {m.ram_usage_percent}% · {m.temperature_celsius ?? '—'}°C
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="space-y-4">
                                    <h2 className="section-title">Trafik Bandwidth Interface ({trafficLogs.length})</h2>
                                    {canManage && interfaces.length > 0 && (
                                        <form onSubmit={(e) => { e.preventDefault(); trafficForm.post(route('telemetry.traffic.store')); }} className="grid grid-cols-4 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                                            <select value={trafficForm.data.device_interface_id} onChange={(e) => trafficForm.setData('device_interface_id', e.target.value)} className="form-select text-xs">
                                                {interfaces.map((i) => <option key={i.id} value={i.id}>{i.device_name} ({i.name})</option>)}
                                            </select>
                                            <input type="number" step="0.1" placeholder="In Mbps" value={trafficForm.data.speed_in_mbps} onChange={(e) => trafficForm.setData('speed_in_mbps', e.target.value)} className="form-input text-xs" />
                                            <input type="number" step="0.1" placeholder="Out Mbps" value={trafficForm.data.speed_out_mbps} onChange={(e) => trafficForm.setData('speed_out_mbps', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={trafficForm.processing} className="btn btn-sm btn-primary">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Catat
                                            </button>
                                        </form>
                                    )}
                                    <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-sm">
                                        {trafficLogs.map((t) => (
                                            <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                                                <div>
                                                    <p className="font-semibold text-slate-900">{t.device_name} · {t.interface_name}</p>
                                                    <p className="text-xs text-slate-500">{t.recorded_at}</p>
                                                </div>
                                                <span className="font-mono text-xs font-semibold tabular-nums text-primary-700">
                                                    IN {t.speed_in_mbps} / OUT {t.speed_out_mbps} Mbps
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        )}

                        {tab === 'uptime' && (
                            <div className="space-y-6">
                                <div className="space-y-3">
                                    <h2 className="section-title">Target Ping Terjadwal ({pingTargets.length})</h2>
                                    {canManage && (
                                        <form onSubmit={(e) => { e.preventDefault(); targetForm.post(route('telemetry.ping-targets.store'), { onSuccess: () => targetForm.reset('target_name') }); }} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-4">
                                            <input required placeholder="Nama target (Portal Itjen)" value={targetForm.data.target_name} onChange={(e) => targetForm.setData('target_name', e.target.value)} className="form-input text-xs" />
                                            <input required placeholder="Host / IP" value={targetForm.data.host_or_ip} onChange={(e) => targetForm.setData('host_or_ip', e.target.value)} className="form-input font-mono text-xs" />
                                            <input type="number" placeholder="Interval (detik)" value={targetForm.data.interval_seconds} onChange={(e) => targetForm.setData('interval_seconds', e.target.value)} className="form-input text-xs" />
                                            <button type="submit" disabled={targetForm.processing} className="btn btn-sm btn-primary">
                                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                                Target Ping
                                            </button>
                                        </form>
                                    )}
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                                        {pingTargets.map((pt) => (
                                            <div key={pt.id} className="rounded-lg border border-slate-200 bg-white p-3.5">
                                                <p className="text-sm font-semibold text-slate-900">{pt.target_name}</p>
                                                <p className="mt-0.5 font-mono text-xs text-primary-700">{pt.host_or_ip}</p>
                                                <p className="mt-1.5 text-xs text-slate-500">Interval: {pt.interval_seconds}d · Timeout: {pt.timeout_ms}ms</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                    <div className="space-y-3">
                                        <h2 className="section-title">Rekap Uptime Harian ({dailyUptimes.length})</h2>
                                        <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto text-sm">
                                            {dailyUptimes.map((u) => (
                                                <li key={u.id} className="flex items-center justify-between gap-3 py-2.5">
                                                    <div>
                                                        <p className="font-semibold text-slate-900">{u.device_name}</p>
                                                        <p className="text-xs text-slate-500">{u.stat_date} · Ping {u.successful_pings}/{u.total_pings}</p>
                                                    </div>
                                                    <span className="font-mono text-xs font-semibold tabular-nums text-emerald-700">
                                                        {u.uptime_percentage}% ({u.avg_latency_ms} ms)
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <div className="space-y-3">
                                        <h2 className="section-title">Riwayat Outage / Downtime ({outageEvents.length})</h2>
                                        <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto text-sm">
                                            {outageEvents.map((o) => (
                                                <li key={o.id} className="flex items-center justify-between gap-3 py-2.5">
                                                    <div>
                                                        <p className="font-semibold text-slate-900">{o.device_name}</p>
                                                        <p className="text-xs text-slate-500">{o.down_started_at} · {o.outage_reason || '—'}</p>
                                                    </div>
                                                    <span className={`badge ${o.down_recovered_at ? 'badge-neutral' : 'badge-danger'}`}>
                                                        {o.duration_minutes ? `${o.duration_minutes} menit` : 'Masih Down'}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}

                        {tab === 'speed' && (
                            <div className="space-y-4">
                                <h2 className="section-title">Riwayat Speedtest Bandwidth ISP ({speedtests.length})</h2>
                                {canManage && (
                                    <form onSubmit={(e) => { e.preventDefault(); speedForm.post(route('telemetry.speedtest.store')); }} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-5">
                                        <input required placeholder="Nama ISP" value={speedForm.data.isp_name} onChange={(e) => speedForm.setData('isp_name', e.target.value)} className="form-input text-xs" />
                                        <input required type="number" step="0.1" placeholder="Download Mbps" value={speedForm.data.download_speed_mbps} onChange={(e) => speedForm.setData('download_speed_mbps', e.target.value)} className="form-input text-xs" />
                                        <input required type="number" step="0.1" placeholder="Upload Mbps" value={speedForm.data.upload_speed_mbps} onChange={(e) => speedForm.setData('upload_speed_mbps', e.target.value)} className="form-input text-xs" />
                                        <input required type="number" step="0.1" placeholder="Ping ms" value={speedForm.data.ping_latency_ms} onChange={(e) => speedForm.setData('ping_latency_ms', e.target.value)} className="form-input text-xs" />
                                        <button type="submit" disabled={speedForm.processing} className="btn btn-sm btn-primary">
                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            Speedtest
                                        </button>
                                    </form>
                                )}
                                <div className="table-wrapper">
                                    <table className="data-table">
                                        <thead>
                                            <tr>
                                                <th scope="col">ISP</th>
                                                <th scope="col" className="text-right">Download</th>
                                                <th scope="col" className="text-right">Upload</th>
                                                <th scope="col" className="text-right">Ping</th>
                                                <th scope="col">Server</th>
                                                <th scope="col">Waktu</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {speedtests.map((s) => (
                                                <tr key={s.id}>
                                                    <td className="font-semibold text-slate-900">{s.isp_name}</td>
                                                    <td className="text-right font-mono text-xs font-semibold tabular-nums text-emerald-700">{s.download_speed_mbps} Mbps</td>
                                                    <td className="text-right font-mono text-xs font-semibold tabular-nums text-primary-700">{s.upload_speed_mbps} Mbps</td>
                                                    <td className="text-right font-mono text-xs tabular-nums">{s.ping_latency_ms} ms</td>
                                                    <td className="text-slate-600">{s.server_location || '—'}</td>
                                                    <td className="font-mono text-xs tabular-nums text-slate-500">{s.tested_at}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
