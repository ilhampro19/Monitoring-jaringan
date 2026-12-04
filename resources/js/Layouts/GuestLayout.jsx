import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link } from '@inertiajs/react';

/**
 * Layout untuk halaman tamu (lupa sandi, reset sandi, verifikasi email, dll).
 */
export default function GuestLayout({ title, description, children }) {
    return (
        <div className="flex min-h-screen flex-col bg-slate-50">
            <div className="h-1 bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600" aria-hidden="true" />

            <div className="flex flex-1 flex-col items-center justify-center px-5 py-10">
                <Link href="/" className="mb-8 flex items-center gap-3 rounded-lg">
                    <ApplicationLogo className="h-12 w-12" />
                    <div className="leading-tight">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">Inspektorat Jenderal</p>
                        <p className="text-base font-bold text-slate-900">Kementerian Dalam Negeri</p>
                        <p className="text-xs text-slate-500">Portal NOC</p>
                    </div>
                </Link>

                <div className="card w-full max-w-md p-6 sm:p-8">
                    {title && (
                        <div className="mb-6">
                            <h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>
                            {description && <p className="mt-1 text-sm leading-relaxed text-slate-500">{description}</p>}
                        </div>
                    )}
                    {children}
                </div>

                <p className="mt-8 text-center text-xs text-slate-500">
                    © {new Date().getFullYear()} Inspektorat Jenderal Kementerian Dalam Negeri RI
                </p>
            </div>
        </div>
    );
}
