export default function PageHeader({ title, description, badge, actions }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="min-w-0">
                <div className="flex items-center gap-2">
                    <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">{title}</h1>
                    {badge}
                </div>
                {description && <p className="hidden truncate text-xs text-slate-500 sm:block">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}
