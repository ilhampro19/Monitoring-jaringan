const ICON_TONES = {
    primary: 'text-primary-600',
    success: 'text-emerald-600',
    warning: 'text-amber-600',
    danger: 'text-red-600',
    gold: 'text-gold-600',
    neutral: 'text-slate-400',
};

const SUB_TONES = {
    primary: 'text-primary-700',
    success: 'text-emerald-600',
    warning: 'text-amber-600',
    danger: 'text-red-600',
    gold: 'text-gold-700',
    neutral: 'text-slate-500',
};

export default function StatCard({ label, value, sub, subTone = 'neutral', icon: Icon, tone = 'primary', className = '' }) {
    return (
        <div className={`card p-5 ${className}`}>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="eyebrow truncate">{label}</p>
                    <p className="mt-2 text-2xl font-bold leading-none tracking-tight text-slate-900 tabular-nums">{value}</p>
                    {sub && <p className={`mt-2 text-xs font-medium ${SUB_TONES[subTone] ?? SUB_TONES.neutral}`}>{sub}</p>}
                </div>
                {Icon && <Icon className={`h-5 w-5 shrink-0 ${ICON_TONES[tone] ?? ICON_TONES.primary}`} aria-hidden="true" />}
            </div>
        </div>
    );
}
