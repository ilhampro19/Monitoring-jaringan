import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AlertExtendedPanel from '@/Components/Modules/AlertExtendedPanel';
import DeviceTypeIcon from '@/Components/DeviceTypeIcon';
import EmptyState from '@/Components/EmptyState';
import PageHeader from '@/Components/PageHeader';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Ticket,
    Wrench,
} from 'lucide-react';

const SEVERITY_MAP = {
    critical: { label: 'Kritis', badge: 'badge-danger', bar: 'border-l-red-500' },
    warning: { label: 'Peringatan', badge: 'badge-warning', bar: 'border-l-amber-400' },
    info: { label: 'Info', badge: 'badge-info', bar: 'border-l-sky-400' },
};

function SeverityBadge({ severity }) {
    const cfg = SEVERITY_MAP[severity] ?? { label: severity || 'Lainnya', badge: 'badge-neutral' };

    return <span className={`badge ${cfg.badge}`}>{cfg.label}</span>;
}

function StatusPill({ isOpen }) {
    return isOpen
        ? <span className="badge badge-danger">Aktif</span>
        : <span className="badge badge-success">Selesai</span>;
}

function severityBar(severity, status) {
    if (status === 'resolved') {
        return 'border-l-emerald-500';
    }

    return SEVERITY_MAP[severity]?.bar ?? 'border-l-primary-500';
}

export default function Index({
    alerts,
    filters,
    openCount,
    resolvedCount,
    severities = [],
    categories = [],
    rules = [],
    silences = [],
    escalations = [],
    acknowledgements = [],
    auditHistories = [],
    devices = [],
    escalationTargets = [],
}) {
    const { auth } = usePage().props;
    const user = auth.user;

    const [status, setStatus] = useState(filters?.status || 'open');
    const [severity, setSeverity] = useState(filters?.severity || 'all');

    const handleFilterChange = (newStatus, newSeverity) => {
        setStatus(newStatus);
        setSeverity(newSeverity);
        router.get(
            route('alerts.index'),
            { status: newStatus, severity: newSeverity !== 'all' ? newSeverity : undefined },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleResolve = (alertId) => {
        router.patch(route('alerts.resolve', alertId), {}, { preserveScroll: true });
    };

    const totalCount = openCount + resolvedCount;

    const tabs = [
        { key: 'open', label: 'Aktif', count: openCount },
        { key: 'resolved', label: 'Terselesaikan', count: resolvedCount },
        { key: 'all', label: 'Semua', count: totalCount },
    ];

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={AlertTriangle}
                    title="Peringatan & Insiden Jaringan"
                    description="Pemantauan gangguan host, latensi kritis, dan tindak lanjut insiden NOC"
                    actions={
                        <div className="flex items-center gap-2">
                            <label htmlFor="severity-filter" className="text-xs font-medium text-slate-500">Tingkat:</label>
                            <select
                                id="severity-filter"
                                value={severity}
                                onChange={(e) => handleFilterChange(status, e.target.value)}
                                className="form-select py-1.5 text-xs sm:w-36"
                            >
                                <option value="all">Semua</option>
                                <option value="critical">Kritis</option>
                                <option value="warning">Peringatan</option>
                                <option value="info">Info</option>
                            </select>
                        </div>
                    }
                />
            }
        >
            <Head title="Peringatan & Insiden" />

            <div className="space-y-6">
                <section className="card overflow-hidden">
                    {/* Tab status */}
                    <div className="flex flex-wrap items-center justify-between border-b border-slate-200 px-4">
                        <div className="tab-list border-b-0" role="tablist" aria-label="Filter status peringatan">
                            {tabs.map((t) => {
                                const isActive = status === t.key;

                                return (
                                    <button
                                        key={t.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => handleFilterChange(t.key, severity)}
                                        className={`tab ${isActive ? 'tab-active' : ''}`}
                                    >
                                        {t.label}
                                        <span className="tab-count tabular-nums">{t.count}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <span className="py-2 text-xs tabular-nums text-slate-500">{alerts.total} data</span>
                    </div>

                    {alerts.data.length === 0 ? (
                        <EmptyState
                            icon={CheckCircle2}
                            title={status === 'open' ? 'Tidak ada gangguan aktif' : 'Tidak ada data insiden'}
                            description={
                                status === 'open'
                                    ? 'Seluruh node jaringan beroperasi normal dan dalam batas toleransi.'
                                    : 'Belum ada riwayat insiden yang sesuai dengan filter ini.'
                            }
                        />
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {alerts.data.map((alert) => {
                                const isOpen = alert.status === 'open';
                                const isCritical = alert.severity === 'critical';

                                return (
                                    <li
                                        key={alert.id}
                                        className={`flex flex-col gap-4 border-l-4 px-5 py-4 transition-colors hover:bg-slate-50/60 sm:flex-row sm:items-start ${severityBar(alert.severity, alert.status)}`}
                                    >
                                        <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                            isOpen
                                                ? isCritical ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'
                                                : 'bg-emerald-50 text-emerald-600'
                                        }`}>
                                            {isOpen ? (
                                                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                                            ) : (
                                                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                                            )}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="mb-1 flex flex-wrap items-center gap-2">
                                                <h3 className="text-sm font-semibold text-slate-900">{alert.title}</h3>
                                                <SeverityBadge severity={alert.severity} />
                                                <StatusPill isOpen={isOpen} />
                                            </div>

                                            {alert.device && (
                                                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                                    <DeviceTypeIcon type={alert.device.device_type} className="h-3.5 w-3.5" />
                                                    <Link href={route('devices.show', alert.device.id)} className="link font-medium">
                                                        {alert.device.name}
                                                    </Link>
                                                    <span className="code-chip">{alert.device.ip_address}</span>
                                                    {alert.device.location && <span>{alert.device.location}</span>}
                                                </div>
                                            )}

                                            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">{alert.message}</p>

                                            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                                    {new Date(alert.created_at).toLocaleString('id-ID', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </span>
                                                {alert.resolved_at && (
                                                    <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                                                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Selesai {new Date(alert.resolved_at).toLocaleString('id-ID', {
                                                            day: 'numeric',
                                                            month: 'short',
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        })}
                                                        {alert.resolved_by_user && ` · ${alert.resolved_by_user.name}`}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {isOpen && user?.canResolveAlerts && (
                                            <div className="flex shrink-0 flex-row gap-2 self-start sm:flex-col">
                                                {!alert.ticket_number ? (
                                                    <Link
                                                        href={route('tickets.index', {
                                                            create_from_alert: alert.id,
                                                            device_id: alert.device_id,
                                                            title: `Investigasi: ${alert.title}`,
                                                            description: `Alert Otomatis NOC:\n${alert.message}`,
                                                        })}
                                                        className="btn btn-sm btn-primary"
                                                    >
                                                        <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Buat Tiket
                                                    </Link>
                                                ) : alert.ticket_status !== 'Resolved' ? (
                                                    <Link href={route('tickets.index', { status: 'all' })} className="btn btn-sm btn-gold">
                                                        <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Tiket #{alert.ticket_number}
                                                    </Link>
                                                ) : (
                                                    <button type="button" onClick={() => handleResolve(alert.id)} className="btn btn-sm btn-success">
                                                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                        Tutup Insiden
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}

                    {alerts.links && alerts.links.length > 3 && (
                        <nav className="flex items-center justify-center gap-1 border-t border-slate-100 px-5 py-4" aria-label="Navigasi halaman">
                            {alerts.links.map((link, i) => (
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

                <AlertExtendedPanel
                    alertsData={alerts?.data || []}
                    severities={severities}
                    categories={categories}
                    rules={rules}
                    silences={silences}
                    escalations={escalations}
                    acknowledgements={acknowledgements}
                    auditHistories={auditHistories}
                    devices={devices}
                    escalationTargets={escalationTargets}
                />
            </div>
        </AuthenticatedLayout>
    );
}
