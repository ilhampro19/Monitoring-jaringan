const STATUS_MAP = {
    online: { label: 'Online', badge: 'badge-success', dot: 'bg-emerald-500' },
    warning: { label: 'Peringatan', badge: 'badge-warning', dot: 'bg-amber-500' },
    offline: { label: 'Offline', badge: 'badge-danger', dot: 'bg-red-500' },
    maintenance: { label: 'Pemeliharaan', badge: 'badge-primary', dot: 'bg-primary-500' },
};

export default function StatusBadge({ status, className = '' }) {
    const config = STATUS_MAP[status?.toLowerCase()];

    if (!config) {
        return <span className={`badge badge-neutral capitalize ${className}`}>{status || 'Tidak diketahui'}</span>;
    }

    return (
        <span className={`badge ${config.badge} ${className}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
            {config.label}
        </span>
    );
}
