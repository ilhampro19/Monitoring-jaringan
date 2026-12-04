import ApplicationLogo from '@/Components/ApplicationLogo';
import InputError from '@/Components/InputError';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Eye, EyeOff, Lock, LogIn, Mail, ShieldCheck } from 'lucide-react';

/* Akun demo — hanya tampil saat APP_ENV bukan production. */
const DEMO_ACCOUNTS = [
    { role: 'leader', title: 'Pimpinan (Irjen)', email: 'irjen@kemendagri.go.id', badge: 'badge-gold' },
    { role: 'admin', title: 'Admin NOC', email: 'admin@monitoring.local', badge: 'badge-danger' },
    { role: 'technician', title: 'Teknisi Jaringan', email: 'teknisi@monitoring.local', badge: 'badge-primary' },
    { role: 'auditor', title: 'Auditor TIK', email: 'auditor@kemendagri.go.id', badge: 'badge-success' },
];

const CAPABILITIES = [
    'Pemantauan status perangkat, latensi ICMP, dan ketersediaan layanan',
    'Penanganan insiden, tiket gangguan, dan eskalasi tim NOC',
    'Inventaris aset BMN TIK, garansi vendor, dan jadwal pemeliharaan',
    'Evaluasi SLA dan laporan kepatuhan berkala untuk pimpinan',
];

export default function Login({ status }) {
    const { app } = usePage().props;
    const showDemoAccounts = Boolean(app?.showDemoAccounts);

    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const [showPassword, setShowPassword] = useState(false);

    const fillDemoAccount = (account) => {
        setData((prev) => ({ ...prev, email: account.email, password: 'password' }));
    };

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), { onFinish: () => reset('password') });
    };

    return (
        <div className="flex min-h-screen bg-white">
            <Head title="Masuk" />

            {/* Panel identitas instansi */}
            <aside className="hidden w-[44%] max-w-xl flex-col justify-between border-t-2 border-gold-500 bg-primary-950 px-12 py-10 text-white lg:flex">
                <div className="flex items-center gap-4">
                    <ApplicationLogo className="h-12 w-12" />
                    <div className="leading-tight">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gold-300">Inspektorat Jenderal</p>
                        <p className="text-lg font-bold">Kementerian Dalam Negeri</p>
                        <p className="text-xs text-primary-200/75">Republik Indonesia</p>
                    </div>
                </div>

                <div className="max-w-md">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gold-300">Network Operations Center</p>
                    <h1 className="mt-2 text-2xl font-bold leading-snug tracking-tight">
                        Portal Pemantauan Infrastruktur Jaringan Itjen Kemendagri
                    </h1>
                    <p className="mt-3 text-sm leading-relaxed text-primary-100/75">
                        Sistem terpusat untuk memantau kesehatan jaringan, menangani gangguan operasional, dan menyusun laporan kinerja TIK.
                    </p>

                    <ul className="mt-7 space-y-2.5 border-t border-white/10 pt-6 text-sm text-primary-100/80">
                        {CAPABILITIES.map((item) => (
                            <li key={item} className="flex items-start gap-2.5">
                                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" aria-hidden="true" />
                                <span>{item}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="text-xs text-primary-200/60">
                    © {new Date().getFullYear()} Inspektorat Jenderal Kementerian Dalam Negeri RI.
                </p>
            </aside>

            {/* Panel formulir */}
            <main className="flex flex-1 flex-col border-t-2 border-gold-500 bg-slate-50 lg:border-t-0">
                <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
                    <div className="w-full max-w-md">
                        <div className="mb-8 flex items-center gap-3 lg:hidden">
                            <ApplicationLogo className="h-11 w-11" />
                            <div className="leading-tight">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">Inspektorat Jenderal</p>
                                <p className="text-base font-bold text-slate-900">Kementerian Dalam Negeri</p>
                                <p className="text-xs text-slate-500">Portal NOC</p>
                            </div>
                        </div>

                        <div className="card p-6 sm:p-8">
                            <div className="mb-6">
                                <h2 className="text-xl font-bold tracking-tight text-slate-900">Masuk ke Portal NOC</h2>
                                <p className="mt-1 text-sm text-slate-500">Gunakan akun kedinasan Anda untuk melanjutkan.</p>
                            </div>

                            {status && <div className="alert alert-success mb-5">{status}</div>}

                            <form onSubmit={submit} className="space-y-5" noValidate>
                                <div>
                                    <label htmlFor="email" className="form-label">Email kedinasan</label>
                                    <div className="relative">
                                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                        <input
                                            id="email"
                                            type="email"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            placeholder="nama@kemendagri.go.id"
                                            autoComplete="username"
                                            autoFocus
                                            required
                                            aria-invalid={Boolean(errors.email)}
                                            aria-describedby={errors.email ? 'email-error' : undefined}
                                            className={`form-input py-2.5 pl-10 ${errors.email ? 'form-input-error' : ''}`}
                                        />
                                    </div>
                                    <InputError id="email-error" message={errors.email} />
                                </div>

                                <div>
                                    <div className="mb-1.5 flex items-center justify-between">
                                        <label htmlFor="password" className="text-sm font-medium text-slate-700">Kata sandi</label>
                                        <Link href={route('password.request')} className="link text-xs">
                                            Lupa kata sandi?
                                        </Link>
                                    </div>
                                    <div className="relative">
                                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                        <input
                                            id="password"
                                            type={showPassword ? 'text' : 'password'}
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            placeholder="Masukkan kata sandi"
                                            autoComplete="current-password"
                                            required
                                            aria-invalid={Boolean(errors.password)}
                                            className={`form-input py-2.5 pl-10 pr-11 ${errors.password ? 'form-input-error' : ''}`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((v) => !v)}
                                            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                        >
                                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    <InputError message={errors.password} />
                                </div>

                                <label htmlFor="remember" className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-slate-600">
                                    <input
                                        id="remember"
                                        type="checkbox"
                                        checked={data.remember}
                                        onChange={(e) => setData('remember', e.target.checked)}
                                        className="form-checkbox"
                                    />
                                    Ingat saya di perangkat ini
                                </label>

                                <button type="submit" disabled={processing} className="btn btn-primary btn-lg w-full">
                                    {processing ? (
                                        <>
                                            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                            </svg>
                                            Memverifikasi…
                                        </>
                                    ) : (
                                        <>
                                            <LogIn className="h-4 w-4" aria-hidden="true" />
                                            Masuk
                                        </>
                                    )}
                                </button>
                            </form>

                            {showDemoAccounts && (
                                <div className="mt-6 border-t border-dashed border-slate-200 pt-5">
                                    <div className="mb-3 flex items-center justify-between">
                                        <p className="eyebrow">Akun demo</p>
                                        <span className="badge badge-warning">Non-produksi</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        {DEMO_ACCOUNTS.map((account) => {
                                            const isSelected = data.email === account.email;

                                            return (
                                                <button
                                                    key={account.role}
                                                    type="button"
                                                    onClick={() => fillDemoAccount(account)}
                                                    aria-pressed={isSelected}
                                                    className={`rounded-lg border p-2.5 text-left transition ${
                                                        isSelected
                                                            ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500'
                                                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                                                    }`}
                                                >
                                                    <span className={`badge ${account.badge}`}>{account.title}</span>
                                                    <p className="mt-1.5 truncate font-mono text-[11px] text-slate-500" title={account.email}>
                                                        {account.email}
                                                    </p>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <p className="form-hint text-center">
                                        Kata sandi default: <span className="font-mono font-semibold text-slate-700">password</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="mt-5 flex items-start gap-2.5 px-1 text-xs leading-relaxed text-slate-500">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                            <p>
                                Sistem ini hanya untuk personel Itjen Kemendagri yang berwenang. Seluruh aktivitas dicatat sesuai ketentuan yang berlaku.
                            </p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
