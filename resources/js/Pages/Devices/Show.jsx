import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmDialog from '@/Components/ConfirmDialog';
import EmptyState from '@/Components/EmptyState';
import PageHeader from '@/Components/PageHeader';
import StatCard from '@/Components/StatCard';
import StatusBadge from '@/Components/StatusBadge';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Activity,
    ArrowLeft,
    CheckCircle2,
    Clock,
    Cpu,
    Edit,
    MapPin,
    ScrollText,
    Server,
    ShieldAlert,
    Trash2,
    Wifi,
} from 'lucide-react';

export default function Show({ device }) {
    const { auth } = usePage().props;
    const user = auth.user;

    const [isPinging, setIsPinging] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handlePing = () => {
        setIsPinging(true);
        router.post(route('devices.ping', device.id), {}, {
            preserveScroll: true,
            onFinish: () => setIsPinging(false),
        });
    };

    const confirmDelete = () => {
        setIsDeleting(true);
        router.delete(route('devices.destroy', device.id), {
            onFinish: () => {
                setIsDeleting(false);
                setIsDeleteOpen(false);
            },
        });
    };

    const handleResolveAlert = (alertId) => {
        router.patch(route('alerts.resolve', alertId), {}, { preserveScroll: true });
    };

    const hasLatency = device.last_latency !== null && device.status !== 'offline';

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={Server}
                    title={device.name}
                    description={`${device.ip_address} · ${device.device_type?.replace('_', ' ')}`}
                    badge={<StatusBadge status={device.status} />}
                    actions={
                        <>
                            <Link href={route('devices.index')} className="btn btn-sm btn-secondary">
                                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                                Kembali
                            </Link>
                            <button type="button" onClick={handlePing} disabled={isPinging} className="btn btn-sm btn-secondary">
                                <Activity className={`h-3.5 w-3.5 ${isPinging ? 'animate-spin text-primary-600' : ''}`} aria-hidden="true" />
                                {isPinging ? 'Memeriksa…' : 'Uji Ping'}
                            </button>
                            {user?.canManageDevices && (
                                <>
                                    <Link href={route('devices.edit', device.id)} className="btn btn-sm btn-primary">
                                        <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                                        Ubah
                                    </Link>
                                    <button type="button" onClick={() => setIsDeleteOpen(true)} className="btn btn-sm btn-danger-soft">
                                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                        Hapus
                                    </button>
                                </>
                            )}
                        </>
                    }
                />
            }
        >
            <Head title={`Detail ${device.name}`} />

            <div className="space-y-6">
                {/* Ringkasan informasi perangkat */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <StatCard
                        label="Latensi Terkini"
                        value={hasLatency ? `${device.last_latency} ms` : 'Tidak terjangkau'}
                        sub="ICMP echo reply"
                        subTone={hasLatency ? (device.last_latency > 80 ? 'danger' : device.last_latency > 50 ? 'warning' : 'success') : 'danger'}
                        icon={Wifi}
                        tone={hasLatency ? 'success' : 'danger'}
                    />
                    <StatCard
                        label="Lokasi Node"
                        value={device.location || 'Belum diatur'}
                        sub="Penempatan fisik perangkat"
                        icon={MapPin}
                        tone="primary"
                    />
                    <StatCard
                        label="Interval Pengecekan"
                        value={`${device.check_interval} dtk`}
                        sub="Frekuensi polling diagnostik"
                        icon={Clock}
                        tone="gold"
                    />
                    <StatCard
                        label="MAC Address"
                        value={device.mac_address || '—'}
                        sub="Identitas perangkat keras"
                        icon={Cpu}
                        tone="neutral"
                    />
                </div>

                {device.description && (
                    <section className="card p-5">
                        <p className="eyebrow mb-2">Deskripsi & Catatan Teknis</p>
                        <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{device.description}</p>
                    </section>
                )}

                {/* Riwayat Peringatan */}
                {device.network_alerts && device.network_alerts.length > 0 && (
                    <section className="card overflow-hidden">
                        <div className="card-header">
                            <div className="flex items-center gap-2">
                                <ShieldAlert className="h-4 w-4 text-amber-500" aria-hidden="true" />
                                <h2 className="section-title">Riwayat Peringatan Host</h2>
                            </div>
                            <span className="badge badge-neutral">{device.network_alerts.length} kejadian</span>
                        </div>
                        <ul className="divide-y divide-slate-100">
                            {device.network_alerts.map((alert) => (
                                <li key={alert.id} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`badge ${alert.severity === 'critical' ? 'badge-danger' : 'badge-warning'}`}>
                                                {alert.severity === 'critical' ? 'Kritis' : 'Peringatan'}
                                            </span>
                                            <span className="text-sm font-semibold text-slate-900">{alert.title}</span>
                                            <span className="text-xs text-slate-400">· {new Date(alert.created_at).toLocaleString('id-ID')}</span>
                                        </div>
                                        <p className="mt-1 text-xs text-slate-600">{alert.message}</p>
                                    </div>
                                    {alert.status === 'open' ? (
                                        user?.canResolveAlerts && (
                                            <button type="button" onClick={() => handleResolveAlert(alert.id)} className="btn btn-sm btn-success-soft shrink-0 self-end sm:self-center">
                                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                Tandai Selesai
                                            </button>
                                        )
                                    ) : (
                                        <span className="badge badge-success shrink-0 self-end sm:self-center">
                                            Selesai {alert.resolved_at ? `(${new Date(alert.resolved_at).toLocaleTimeString('id-ID')})` : ''}
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {/* Riwayat Diagnostik */}
                <section className="card overflow-hidden">
                    <div className="card-header">
                        <div>
                            <h2 className="section-title">Riwayat Diagnostik Latensi</h2>
                            <p className="section-subtitle">25 pencatatan status ping dan waktu respons terakhir</p>
                        </div>
                    </div>

                    {device.monitoring_logs && device.monitoring_logs.length > 0 ? (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Waktu Pencatatan</th>
                                        <th scope="col">Status Host</th>
                                        <th scope="col">Latensi</th>
                                        <th scope="col">Packet Loss</th>
                                        <th scope="col">Keterangan</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {device.monitoring_logs.map((log) => (
                                        <tr key={log.id}>
                                            <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-600">
                                                {new Date(log.recorded_at).toLocaleString('id-ID')}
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
                                            <td className="text-xs text-slate-600">
                                                {log.error_message || 'Koneksi normal (OK)'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <EmptyState
                            icon={ScrollText}
                            title="Belum ada log pemantauan"
                            description="Jalankan uji ping untuk mulai mencatat riwayat latensi perangkat ini."
                        />
                    )}
                </section>
            </div>

            <ConfirmDialog
                show={isDeleteOpen}
                title="Hapus Perangkat Jaringan"
                message={`Apakah Anda yakin ingin menghapus perangkat '${device.name}' (${device.ip_address}) secara permanen dari sistem pemantauan?`}
                type="danger"
                confirmText="Ya, Hapus Perangkat"
                onConfirm={confirmDelete}
                onClose={() => setIsDeleteOpen(false)}
                processing={isDeleting}
            />
        </AuthenticatedLayout>
    );
}
