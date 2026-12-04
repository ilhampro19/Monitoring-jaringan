const STATUS_MAP = {
    online: { label: 'Online', badge: 'badge-success', dot: 'bg-emerald-500', pulse: true },
    warning: { label: 'Peringatan', badge: 'badge-warning', dot: 'bg-amber-500' },
    offline: { label: 'Offline', badge: 'badge-danger', dot: 'bg-red-500' },
    maintenance: { label: 'Pemeliharaan', badge: 'badge-primary', dot: 'bg-primary-500' },
};

/**
 * Label status perangkat dengan indikator titik berwarna.
 * Warna tidak menjadi satu-satunya penanda — teks status selalu ditampilkan.
 */
export default function StatusBadge({ status, className = '' }) {
    const config = STATUS_MAP[status?.toLowerCase()];

    if (!config) {
        return <span className={`badge badge-neutral capitalize ${className}`}>{status || 'Tidak diketahui'}</span>;
    }

    return (
        <span className={`badge ${config.badge} ${className}`}>
            <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                {config.pulse && <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${config.dot}`} />}
                <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${config.dot}`} />
            </span>
            {config.label}
        </span>
    );
}
