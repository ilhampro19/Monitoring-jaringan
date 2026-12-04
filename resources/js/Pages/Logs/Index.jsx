import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DeviceTypeIcon from '@/Components/DeviceTypeIcon';
import EmptyState from '@/Components/EmptyState';
import PageHeader from '@/Components/PageHeader';
import StatusBadge from '@/Components/StatusBadge';
import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Filter, ScrollText } from 'lucide-react';

export default function Index({ logs, devices, filters }) {
    const [deviceId, setDeviceId] = useState(filters?.device_id || 'all');
    const [status, setStatus] = useState(filters?.status || 'all');

    const handleFilterChange = (newDevice, newStatus) => {
        router.get(
            route('logs.index'),
            {
                device_id: newDevice !== 'all' ? newDevice : undefined,
                status: newStatus !== 'all' ? newStatus : undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={ScrollText}
                    title="Log Monitoring Latensi"
                    description="Rekaman hasil ping diagnostik, waktu respons, dan packet loss perangkat"
                    badge={<span className="badge badge-neutral tabular-nums">{logs.total} rekaman</span>}
                />
            }
        >
            <Head title="Log Monitoring" />

            <div className="space-y-6">
                {/* Bar Filter */}
                <div className="card flex flex-wrap items-center gap-3 p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                        <Filter className="h-4 w-4 text-slate-400" aria-hidden="true" />
                        Filter:
                    </div>

                    <select
                        aria-label="Filter perangkat"
                        value={deviceId}
                        onChange={(e) => {
                            setDeviceId(e.target.value);
                            handleFilterChange(e.target.value, status);
                        }}
                        className="form-select sm:w-64"
                    >
                        <option value="all">Semua Perangkat</option>
                        {devices.map((device) => (
                            <option key={device.id} value={device.id}>
                                {device.name} ({device.ip_address})
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter status log"
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            handleFilterChange(deviceId, e.target.value);
                        }}
                        className="form-select sm:w-44"
                    >
                        <option value="all">Semua Status</option>
                        <option value="online">Online</option>
                        <option value="warning">Peringatan</option>
                        <option value="offline">Offline</option>
                    </select>
                </div>

                {/* Tabel Log */}
                <section className="card overflow-hidden">
                    {logs.data.length > 0 ? (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Waktu Pencatatan</th>
                                        <th scope="col">Perangkat</th>
                                        <th scope="col">Status</th>
                                        <th scope="col">Latensi</th>
                                        <th scope="col">Packet Loss</th>
                                        <th scope="col">Keterangan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.data.map((log) => (
                                        <tr key={log.id}>
                                            <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-600">
                                                {new Date(log.recorded_at).toLocaleString('id-ID')}
                                            </td>
                                            <td className="whitespace-nowrap">
                                                {log.device ? (
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                                                            <DeviceTypeIcon type={log.device.device_type} className="h-4 w-4" />
                                                        </div>
                                                        <div>
                                                            <Link href={route('devices.show', log.device.id)} className="font-semibold text-slate-900 hover:text-primary-700">
                                                                {log.device.name}
                                                            </Link>
                                                            <div className="font-mono text-[11px] text-slate-400">{log.device.ip_address}</div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs italic text-slate-400">Perangkat dihapus</span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap">
                                                <StatusBadge status={log.status} />
                                            </td>
                                            <td className="whitespace-nowrap font-mono text-xs tabular-nums">
                                                {log.latency !== null ? (
                                                    <span className={`font-semibold ${log.latency > 80 ? 'text-red-600' : log.latency > 50 ? 'text-amber-600' : 'text-emerald-700'}`}>
                                                        {log.latency} ms
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-300">—</span>
                                                )}
                                            </td>
                                            <td className="whitespace-nowrap font-mono text-xs tabular-nums">
                                                {log.packet_loss > 0 ? (
                                                    <span className="font-semibold text-red-600">{log.packet_loss}%</span>
                                                ) : (
                                                    <span className="text-slate-400">0%</span>
                                                )}
                                            </td>
                                            <td className="max-w-xs truncate text-xs text-slate-600">
                                                {log.error_message || 'Koneksi normal tanpa paket hilang'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <EmptyState
                            icon={ScrollText}
                            title="Tidak ada riwayat log"
                            description="Tidak ada rekaman monitoring yang sesuai dengan filter yang dipilih."
                        />
                    )}

                    {logs.links && logs.links.length > 3 && (
                        <nav className="flex items-center justify-center gap-1 border-t border-slate-100 px-5 py-4" aria-label="Navigasi halaman">
                            {logs.links.map((link, i) => (
                                <Link
                                    key={i}
                                    href={link.url || '#'}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                        link.active
                                            ? 'bg-primary-700 text-white shadow-sm'
                                            : link.url
                                                ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                : 'cursor-not-allowed text-slate-300'
                                    }`}
                                />
                            ))}
                        </nav>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
