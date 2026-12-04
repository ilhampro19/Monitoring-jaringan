import { Link } from '@inertiajs/react';

export default function Pagination({ links, className = '' }) {
    if (!links || links.length <= 3) {
        return null;
    }

    return (
        <nav className={`flex items-center justify-center gap-1 ${className}`} aria-label="Navigasi halaman">
            {links.map((link, i) => (
                <Link
                    key={i}
                    href={link.url || '#'}
                    dangerouslySetInnerHTML={{ __html: link.label }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        link.active
                            ? 'bg-primary-700 text-white'
                            : link.url
                                ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                : 'cursor-not-allowed text-slate-300'
                    }`}
                />
            ))}
        </nav>
    );
}
