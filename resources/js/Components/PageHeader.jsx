/**
 * Header halaman standar: judul, deskripsi singkat, ikon, dan area aksi.
 * Dipakai sebagai prop `header` pada AuthenticatedLayout.
 */
export default function PageHeader({ title, description, icon: Icon, badge, actions }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 items-center gap-3">
                {Icon && (
                    <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700 ring-1 ring-inset ring-primary-100 sm:flex">
                        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </div>
                )}
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">{title}</h1>
                        {badge}
                    </div>
                    {description && <p className="hidden truncate text-xs text-slate-500 sm:block">{description}</p>}
                </div>
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}
