import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import DeviceTypeIcon from '@/Components/DeviceTypeIcon';
import EmptyState from '@/Components/EmptyState';
import PageHeader from '@/Components/PageHeader';
import StatCard from '@/Components/StatCard';
import StatusBadge from '@/Components/StatusBadge';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import {
    Activity,
    AlertTriangle,
    ArrowRight,
    CheckCircle2,
    ChevronRight,
    LayoutDashboard,
    Pause,
    Play,
    Plus,
    RefreshCw,
    Server,
    ShieldAlert,
    Wifi,
} from 'lucide-react';

const AUTO_PING_INTERVAL = 30;

function latencyTone(ms) {
    if (ms > 80) {
        return 'text-red-600';
    }
    if (ms > 50) {
        return 'text-amber-600';
    }
    return 'text-emerald-600';
}

export default function Dashboard({ stats, devices, recentAlerts }) {
    const { auth } = usePage().props;
    const user = auth.user;

    const [isPingingAll, setIsPingingAll] = useState(false);
    const [pingingDeviceId, setPingingDeviceId] = useState(null);
    const [autoPingEnabled, setAutoPingEnabled] = useState(true);
    const [secondsRemaining, setSecondsRemaining] = useState(AUTO_PING_INTERVAL);

    const isPingingRef = useRef(isPingingAll);
    isPingingRef.current = isPingingAll;

    useEffect(() => {
        if (!autoPingEnabled) {
            return;
        }
        const countdown = setInterval(() => {
            setSecondsRemaining((prev) => {
                if (prev <= 1) {
                    if (!isPingingRef.current) {
                        setIsPingingAll(true);
                        router.post(route('devices.ping-all'), {}, {
                            preserveScroll: true,
                            onFinish: () => setIsPingingAll(false),
                        });
                    }
                    return AUTO_PING_INTERVAL;
                }
                return prev - 1;
            });
        }, 1000);
        return () => clearInterval(countdown);
    }, [autoPingEnabled]);

    const handlePingAll = () => {
        setIsPingingAll(true);
        router.post(route('devices.ping-all'), {}, {
            preserveScroll: true,
            onFinish: () => setIsPingingAll(false),
        });
    };

    const handlePingSingle = (deviceId) => {
        setPingingDeviceId(deviceId);
        router.post(route('devices.ping', deviceId), {}, {
            preserveScroll: true,
            onFinish: () => setPingingDeviceId(null),
        });
    };

    const handleResolveAlert = (alertId) => {
        router.patch(route('alerts.resolve', alertId), {}, { preserveScroll: true });
    };

    const uptimePercent = stats.total_devices > 0
        ? Math.round((stats.online_devices / stats.total_devices) * 100)
        : 0;

    const hasIssues = stats.offline_devices > 0;

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={LayoutDashboard}
                    title="Dashboard Monitoring"
                    description="Ringkasan kondisi infrastruktur jaringan Itjen Kemendagri"
                    actions={
                        <>
                            <button
                                type="button"
                                onClick={() => setAutoPingEnabled(!autoPingEnabled)}
                                className="btn btn-sm btn-secondary"
                                aria-pressed={autoPingEnabled}
                                title={autoPingEnabled ? 'Jeda pemeriksaan otomatis' : 'Aktifkan pemeriksaan otomatis'}
                            >
                                {autoPingEnabled ? (
                                    <>
                                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span className="hidden sm:inline">Otomatis</span>
                                        <span className="font-mono tabular-nums text-slate-500">{secondsRemaining}d</span>
                                    </>
                                ) : (
                                    <>
                                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                                        <span className="hidden sm:inline">Otomatis: jeda</span>
                                    </>
                                )}
                            </button>
                            <button type="button" onClick={handlePingAll} disabled={isPingingAll} className="btn btn-sm btn-secondary">
                                <RefreshCw className={`h-3.5 w-3.5 ${isPingingAll ? 'animate-spin' : ''}`} aria-hidden="true" />
                                {isPingingAll ? 'Memeriksa…' : 'Ping Semua'}
                            </button>
                            {user?.canManageDevices && (
                                <Link href={route('devices.create')} className="btn btn-sm btn-primary">
                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span className="hidden sm:inline">Tambah Perangkat</span>
                                    <span className="sm:hidden">Tambah</span>
                                </Link>
                            )}
                        </>
                    }
                />
            }
        >
            <Head title="Dashboard" />

            <div className="space-y-6">
                {/* Ringkasan kondisi */}
                <div className={`alert ${hasIssues ? 'alert-danger' : 'alert-success'}`}>
                    {hasIssues ? (
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" aria-hidden="true" />
                    ) : (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" aria-hidden="true" />
                    )}
                    <div className="flex-1">
                        <p className="font-semibold">
                            {hasIssues
                                ? `${stats.offline_devices} perangkat mengalami gangguan`
                                : 'Seluruh perangkat beroperasi normal'}
                        </p>
                        <p className="mt-0.5 text-xs opacity-80">
                            {stats.online_devices} dari {stats.total_devices} perangkat online · ketersediaan {uptimePercent}%
                        </p>
                    </div>
                    {hasIssues && (
                        <Link href={route('devices.index')} className="btn btn-sm btn-danger-soft shrink-0">
                            Tinjau <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                    )}
                </div>

                {/* KPI */}
                <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                    <StatCard label="Total Perangkat" value={stats.total_devices} sub="Node terdaftar" icon={Server} tone="primary" />
                    <StatCard label="Online" value={stats.online_devices} sub={`${uptimePercent}% ketersediaan`} subTone="success" icon={CheckCircle2} tone="success" />
                    <StatCard
                        label="Offline / Gangguan"
                        value={stats.offline_devices}
                        sub={hasIssues ? 'Perlu penanganan' : 'Tidak ada gangguan'}
                        subTone={hasIssues ? 'danger' : 'success'}
                        icon={AlertTriangle}
                        tone={hasIssues ? 'danger' : 'neutral'}
                    />
                    <StatCard
                        label="Rata-rata Latensi"
                        value={stats.avg_latency ? `${stats.avg_latency} ms` : '—'}
                        sub="Ambang batas 80 ms"
                        subTone={stats.avg_latency > 80 ? 'danger' : stats.avg_latency > 50 ? 'warning' : 'neutral'}
                        icon={Wifi}
                        tone="gold"
                    />
                </div>

                {/* Peringatan aktif */}
                {recentAlerts && recentAlerts.length > 0 && (
                    <section className="card overflow-hidden border-red-200" aria-labelledby="judul-peringatan">
                        <div className="card-header border-red-100 bg-red-50/70">
                            <div className="flex items-center gap-2.5">
                                <ShieldAlert className="h-5 w-5 text-red-500" aria-hidden="true" />
                                <div>
                                    <h2 id="judul-peringatan" className="section-title text-red-900">{recentAlerts.length} Peringatan Aktif</h2>
                                    <p className="section-subtitle text-red-700/70">Gangguan yang belum diselesaikan</p>
                                </div>
                            </div>
                            <Link href={route('alerts.index')} className="btn btn-sm btn-ghost text-red-700 hover:bg-red-100 hover:text-red-800">
                                Kelola semua <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                        </div>
                        <ul className="divide-y divide-slate-100">
                            {recentAlerts.map((alert) => {
                                const isCritical = alert.severity === 'critical';

                                return (
                                    <li key={alert.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                                        <div className="flex min-w-0 items-start gap-3">
                                            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isCritical ? 'bg-red-500' : 'bg-amber-400'}`} aria-hidden="true" />
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <p className="text-sm font-semibold text-slate-900">{alert.title}</p>
                                                    <span className={`badge ${isCritical ? 'badge-danger' : 'badge-warning'}`}>
                                                        {isCritical ? 'Kritis' : 'Peringatan'}
                                                    </span>
                                                </div>
                                                <p className="mt-0.5 truncate text-xs text-slate-500">{alert.message}</p>
                                            </div>
                                        </div>
                                        {user?.canResolveAlerts && (
                                            <button type="button" onClick={() => handleResolveAlert(alert.id)} className="btn btn-sm btn-success-soft shrink-0">
                                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                Tandai selesai
                                            </button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}

                {/* Status perangkat */}
                <section className="card overflow-hidden" aria-labelledby="judul-perangkat">
                    <div className="card-header">
                        <div>
                            <h2 id="judul-perangkat" className="section-title">Status Real-time Perangkat</h2>
                            <p className="section-subtitle">Router, switch, dan server yang sedang dipantau</p>
                        </div>
                        <Link href={route('devices.index')} className="btn btn-sm btn-ghost text-primary-700">
                            Lihat semua <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                    </div>

                    {devices.length === 0 ? (
                        <EmptyState
                            icon={Server}
                            title="Belum ada perangkat"
                            description="Tambahkan perangkat jaringan untuk mulai memantau status dan latensinya."
                            action={
                                user?.canManageDevices && (
                                    <Link href={route('devices.create')} className="btn btn-primary">
                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                        Tambah Perangkat
                                    </Link>
                                )
                            }
                        />
                    ) : (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Perangkat</th>
                                        <th scope="col">Alamat IP</th>
                                        <th scope="col" className="hidden sm:table-cell">Lokasi</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="hidden md:table-cell">Latensi</th>
                                        <th scope="col" className="hidden lg:table-cell">Cek Terakhir</th>
                                        <th scope="col" className="text-right"><span className="sr-only">Aksi</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {devices.map((device) => (
                                        <tr key={device.id}>
                                            <td>
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                                                        <DeviceTypeIcon type={device.device_type} className="h-[18px] w-[18px]" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <Link href={route('devices.show', device.id)} className="font-semibold text-slate-900 hover:text-primary-700">
                                                            {device.name}
                                                        </Link>
                                                        <p className="text-xs capitalize text-slate-500">{device.device_type?.replace('_', ' ')}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td><span className="code-chip">{device.ip_address}</span></td>
                                            <td className="hidden text-slate-500 sm:table-cell">{device.location || '—'}</td>
                                            <td><StatusBadge status={device.status} /></td>
                                            <td className="hidden md:table-cell">
                                                {device.last_latency !== null && device.status !== 'offline' ? (
                                                    <span className={`font-mono text-xs font-semibold tabular-nums ${latencyTone(device.last_latency)}`}>
                                                        {device.last_latency} ms
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-300">—</span>
                                                )}
                                            </td>
                                            <td className="hidden text-xs tabular-nums text-slate-500 lg:table-cell">
                                                {device.last_seen_at ? new Date(device.last_seen_at).toLocaleTimeString('id-ID') : 'Belum pernah'}
                                            </td>
                                            <td>
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => handlePingSingle(device.id)}
                                                        disabled={pingingDeviceId === device.id}
                                                        className="btn btn-sm btn-secondary"
                                                    >
                                                        <Activity className={`h-3.5 w-3.5 ${pingingDeviceId === device.id ? 'animate-spin text-primary-600' : ''}`} aria-hidden="true" />
                                                        {pingingDeviceId === device.id ? 'Ping…' : 'Ping'}
                                                    </button>
                                                    <Link href={route('devices.show', device.id)} className="btn-icon" aria-label={`Detail ${device.name}`} title="Detail perangkat">
                                                        <ChevronRight className="h-4 w-4" />
                                                    </Link>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
