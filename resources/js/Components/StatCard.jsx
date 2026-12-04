const TONES = {
    primary: 'bg-primary-50 text-primary-700 ring-primary-100',
    success: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    warning: 'bg-amber-50 text-amber-600 ring-amber-100',
    danger: 'bg-red-50 text-red-600 ring-red-100',
    gold: 'bg-gold-50 text-gold-700 ring-gold-100',
    neutral: 'bg-slate-100 text-slate-600 ring-slate-200',
};

const SUB_TONES = {
    primary: 'text-primary-700',
    success: 'text-emerald-600',
    warning: 'text-amber-600',
    danger: 'text-red-600',
    gold: 'text-gold-700',
    neutral: 'text-slate-500',
};

/**
 * Kartu ringkasan angka (KPI).
 *
 * @param {{ label: string, value: any, sub?: string, subTone?: keyof SUB_TONES, icon?: any, tone?: keyof TONES }} props
 */
export default function StatCard({ label, value, sub, subTone = 'neutral', icon: Icon, tone = 'primary', className = '' }) {
    return (
        <div className={`card p-5 ${className}`}>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="eyebrow truncate">{label}</p>
                    <p className="mt-2 text-2xl font-bold leading-none tracking-tight text-slate-900 tabular-nums">{value}</p>
                    {sub && <p className={`mt-2 text-xs font-medium ${SUB_TONES[subTone] ?? SUB_TONES.neutral}`}>{sub}</p>}
                </div>
                {Icon && (
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${TONES[tone] ?? TONES.primary}`}>
                        <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                )}
            </div>
        </div>
    );
}
