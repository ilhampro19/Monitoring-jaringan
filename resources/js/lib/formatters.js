export const ROLE_META = {
    leader: { label: 'Pimpinan (Irjen)', badge: 'badge-gold', dot: 'bg-gold-400' },
    admin: { label: 'Admin NOC', badge: 'badge-danger', dot: 'bg-red-400' },
    technician: { label: 'Teknisi Jaringan', badge: 'badge-primary', dot: 'bg-sky-400' },
    auditor: { label: 'Auditor TIK', badge: 'badge-success', dot: 'bg-emerald-400' },
    default: { label: 'Pegawai', badge: 'badge-neutral', dot: 'bg-slate-400' },
};

export function getRoleMeta(role) {
    return ROLE_META[role] ?? ROLE_META.default;
}

export function getInitials(name = '') {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();
}

export function formatRupiah(value) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(value ?? 0);
}

export function latencyTone(ms) {
    if (ms > 80) {
        return 'text-red-600';
    }
    if (ms > 50) {
        return 'text-amber-600';
    }
    return 'text-emerald-600';
}
