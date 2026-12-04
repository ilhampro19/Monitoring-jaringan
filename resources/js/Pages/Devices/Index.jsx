import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmDialog from '@/Components/ConfirmDialog';
import DeviceTypeIcon from '@/Components/DeviceTypeIcon';
import EmptyState from '@/Components/EmptyState';
import PageHeader from '@/Components/PageHeader';
import StatusBadge from '@/Components/StatusBadge';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Activity,
    Edit,
    Eye,
    MapPin,
    Plus,
    RefreshCw,
    Search,
    Server,
    Trash2,
} from 'lucide-react';

export default function Index({ devices, filters }) {
    const { auth } = usePage().props;
    const user = auth.user;

    const [search, setSearch] = useState(filters?.search || '');
    const [status, setStatus] = useState(filters?.status || 'all');
    const [type, setType] = useState(filters?.type || 'all');
    const [isPingingAll, setIsPingingAll] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState({
        show: false,
        device: null,
        processing: false,
    });
    const [pingingDeviceId, setPingingDeviceId] = useState(null);

    const handleFilterChange = (newSearch, newStatus, newType) => {
        router.get(
            route('devices.index'),
            {
                search: newSearch,
                status: newStatus !== 'all' ? newStatus : undefined,
                type: newType !== 'all' ? newType : undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        handleFilterChange(search, status, type);
    };

    const handlePingSingle = (deviceId) => {
        setPingingDeviceId(deviceId);
        router.post(route('devices.ping', deviceId), {}, {
            preserveScroll: true,
            onFinish: () => setPingingDeviceId(null),
        });
    };

    const handlePingAll = () => {
        setIsPingingAll(true);
        router.post(route('devices.ping-all'), {}, {
            preserveScroll: true,
            onFinish: () => setIsPingingAll(false),
        });
    };

    const handleDelete = (device) => {
        setDeleteConfirm({ show: true, device, processing: false });
    };

    const confirmDeleteAction = () => {
        if (!deleteConfirm.device) {
            return;
        }
        setDeleteConfirm((prev) => ({ ...prev, processing: true }));
        router.delete(route('devices.destroy', deleteConfirm.device.id), {
            onFinish: () => setDeleteConfirm({ show: false, device: null, processing: false }),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={Server}
                    title="Perangkat Jaringan"
                    description="Manajemen host, router, switch, firewall, dan server node Itjen Kemendagri"
                    actions={
                        <>
                            <button type="button" onClick={handlePingAll} disabled={isPingingAll} className="btn btn-sm btn-secondary">
                                <RefreshCw className={`h-3.5 w-3.5 ${isPingingAll ? 'animate-spin text-primary-600' : ''}`} aria-hidden="true" />
                                {isPingingAll ? 'Memeriksa…' : 'Ping Semua'}
                            </button>
                            {user?.canManageDevices && (
                                <Link href={route('devices.create')} className="btn btn-sm btn-primary">
                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                    Tambah Perangkat
                                </Link>
                            )}
                        </>
                    }
                />
            }
        >
            <Head title="Perangkat Jaringan" />

            <div className="space-y-6">
                {/* Bar Pencarian & Filter */}
                <div className="card p-4">
                    <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                            <input
                                type="text"
                                placeholder="Cari nama perangkat, alamat IP, atau lokasi…"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="form-input pl-9"
                            />
                        </div>

                        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                            <select
                                aria-label="Filter status perangkat"
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    handleFilterChange(search, e.target.value, type);
                                }}
                                className="form-select sm:w-40"
                            >
                                <option value="all">Semua Status</option>
                                <option value="online">Online</option>
                                <option value="warning">Peringatan</option>
                                <option value="offline">Offline</option>
                            </select>

                            <select
                                aria-label="Filter tipe perangkat"
                                value={type}
                                onChange={(e) => {
                                    setType(e.target.value);
                                    handleFilterChange(search, status, e.target.value);
                                }}
                                className="form-select sm:w-44"
                            >
                                <option value="all">Semua Tipe</option>
                                <option value="router">Router</option>
                                <option value="switch">Switch</option>
                                <option value="server">Server</option>
                                <option value="access_point">Access Point</option>
                                <option value="firewall">Firewall</option>
                            </select>

                            <button type="submit" className="btn btn-primary">
                                Cari
                            </button>
                        </div>
                    </form>
                </div>

                {/* Daftar Kartu Perangkat */}
                {devices.data.length === 0 ? (
                    <div className="card">
                        <EmptyState
                            icon={Server}
                            title="Tidak ada perangkat ditemukan"
                            description="Sesuaikan kata kunci pencarian atau tambahkan perangkat jaringan baru."
                            action={
                                user?.canManageDevices && (
                                    <Link href={route('devices.create')} className="btn btn-primary">
                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                        Tambah Perangkat
                                    </Link>
                                )
                            }
                        />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {devices.data.map((device) => (
                            <article
                                key={device.id}
                                className="card flex flex-col justify-between p-5 transition hover:border-slate-300 hover:shadow-card-hover"
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 items-center gap-3">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                                                <DeviceTypeIcon type={device.device_type} />
                                            </div>
                                            <div className="min-w-0">
                                                <Link
                                                    href={route('devices.show', device.id)}
                                                    className="block truncate text-sm font-semibold text-slate-900 transition hover:text-primary-700"
                                                >
                                                    {device.name}
                                                </Link>
                                                <p className="text-xs capitalize text-slate-500">{device.device_type?.replace('_', ' ')}</p>
                                            </div>
                                        </div>
                                        <StatusBadge status={device.status} />
                                    </div>

                                    <dl className="mt-4 space-y-2 text-xs">
                                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                            <dt className="text-slate-500">Alamat IP</dt>
                                            <dd><span className="code-chip">{device.ip_address}</span></dd>
                                        </div>
                                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                            <dt className="text-slate-500">Lokasi</dt>
                                            <dd className="flex items-center gap-1 text-slate-700">
                                                <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                                <span className="max-w-[180px] truncate">{device.location || 'Belum diatur'}</span>
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                            <dt className="text-slate-500">Latensi terkini</dt>
                                            <dd className={`font-mono font-semibold tabular-nums ${
                                                device.last_latency !== null && device.status !== 'offline'
                                                    ? device.last_latency > 80
                                                        ? 'text-red-600'
                                                        : device.last_latency > 50
                                                            ? 'text-amber-600'
                                                            : 'text-emerald-600'
                                                    : 'text-slate-400'
                                            }`}>
                                                {device.last_latency !== null && device.status !== 'offline' ? `${device.last_latency} ms` : '—'}
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <dt className="text-slate-500">Terakhir dicek</dt>
                                            <dd className="tabular-nums text-slate-600">
                                                {device.last_seen_at ? new Date(device.last_seen_at).toLocaleTimeString('id-ID') : 'Belum pernah'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                                    <button
                                        type="button"
                                        onClick={() => handlePingSingle(device.id)}
                                        disabled={pingingDeviceId === device.id}
                                        className="btn btn-sm btn-secondary"
                                    >
                                        <Activity className={`h-3.5 w-3.5 ${pingingDeviceId === device.id ? 'animate-spin text-primary-600' : ''}`} aria-hidden="true" />
                                        {pingingDeviceId === device.id ? 'Memeriksa…' : 'Uji Ping'}
                                    </button>

                                    <div className="flex items-center gap-1">
                                        <Link
                                            href={route('devices.show', device.id)}
                                            className="btn-icon"
                                            aria-label={`Detail ${device.name}`}
                                            title="Detail perangkat"
                                        >
                                            <Eye className="h-4 w-4" />
                                        </Link>

                                        {user?.canManageDevices && (
                                            <>
                                                <Link
                                                    href={route('devices.edit', device.id)}
                                                    className="btn-icon"
                                                    aria-label={`Ubah ${device.name}`}
                                                    title="Ubah perangkat"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(device)}
                                                    className="btn-icon hover:bg-red-50 hover:text-red-600"
                                                    aria-label={`Hapus ${device.name}`}
                                                    title="Hapus perangkat"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                {/* Paginasi */}
                {devices.links && devices.links.length > 3 && (
                    <nav className="flex items-center justify-center gap-1 pt-2" aria-label="Navigasi halaman">
                        {devices.links.map((link, i) => (
                            <Link
                                key={i}
                                href={link.url || '#'}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                    link.active
                                        ? 'bg-primary-700 text-white shadow-sm'
                                        : link.url
                                            ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                            : 'cursor-not-allowed bg-transparent text-slate-300'
                                }`}
                            />
                        ))}
                    </nav>
                )}
            </div>

            <ConfirmDialog
                show={deleteConfirm.show}
                title="Hapus Perangkat Jaringan"
                message={`Apakah Anda yakin ingin menghapus perangkat '${deleteConfirm.device?.name}' (${deleteConfirm.device?.ip_address}) dari sistem pemantauan?`}
                type="danger"
                confirmText="Ya, Hapus Perangkat"
                onConfirm={confirmDeleteAction}
                onClose={() => setDeleteConfirm({ show: false, device: null, processing: false })}
                processing={deleteConfirm.processing}
            />
        </AuthenticatedLayout>
    );
}
