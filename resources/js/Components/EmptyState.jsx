/**
 * Tampilan kosong (empty state) yang informatif dengan ajakan bertindak opsional.
 */
export default function EmptyState({ icon: Icon, title, description, action, className = '' }) {
    return (
        <div className={`flex flex-col items-center justify-center px-6 py-14 text-center ${className}`}>
            {Icon && (
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
            )}
            <p className="text-sm font-semibold text-slate-700">{title}</p>
            {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
