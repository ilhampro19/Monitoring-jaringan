import ApplicationLogo from '@/Components/ApplicationLogo';
import Dropdown from '@/Components/Dropdown';
import Modal from '@/Components/Modal';
import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import {
    AlertTriangle,
    Bell,
    Boxes,
    CheckCircle2,
    ChevronDown,
    ClipboardCheck,
    Clock,
    FileCheck,
    LayoutDashboard,
    LogOut,
    Menu,
    Network,
    Radio,
    ScrollText,
    Server,
    Shield,
    ShieldCheck,
    Ticket,
    User as UserIcon,
    Wrench,
    X,
    XCircle,
} from 'lucide-react';

/* ─────────────────────────────────────────────────────────────
 * Konfigurasi peran & navigasi
 * ───────────────────────────────────────────────────────────── */

const ROLE_INFO = {
    leader: { label: 'Pimpinan (Irjen)', badge: 'badge-gold', dot: 'bg-gold-400' },
    admin: { label: 'Admin NOC', badge: 'badge-danger', dot: 'bg-red-400' },
    technician: { label: 'Teknisi Jaringan', badge: 'badge-primary', dot: 'bg-sky-400' },
    auditor: { label: 'Auditor TIK', badge: 'badge-success', dot: 'bg-emerald-400' },
    default: { label: 'Pegawai', badge: 'badge-neutral', dot: 'bg-slate-400' },
};

/** Item navigasi yang tersedia. `label` dapat disesuaikan per peran. */
const NAV = {
    dashboard: { route: 'dashboard', active: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    devices: { route: 'devices.index', active: 'devices.*', icon: Server, label: 'Perangkat' },
    topology: { route: 'topology.index', active: 'topology.*', icon: Network, label: 'Topologi & IPAM' },
    telemetry: { route: 'telemetry.index', active: 'telemetry.*', icon: Radio, label: 'Telemetri & Web' },
    logs: { route: 'logs.index', active: 'logs.*', icon: ScrollText, label: 'Log Monitoring' },
    alerts: { route: 'alerts.index', active: 'alerts.*', icon: AlertTriangle, label: 'Peringatan & Insiden' },
    notifications: { route: 'notifications.index', active: 'notifications.*', icon: Bell, label: 'Kanal Notifikasi' },
    tickets: { route: 'tickets.index', active: 'tickets.*', icon: Ticket, label: 'Tiket Gangguan' },
    bmn: { route: 'bmn.index', active: 'bmn.*', icon: Boxes, label: 'Inventaris BMN TIK' },
    procurement: { route: 'procurement.index', active: 'procurement.*', icon: ClipboardCheck, label: 'Usulan Pengadaan' },
    sla: { route: 'sla.index', active: 'sla.*', icon: FileCheck, label: 'Audit & SLA' },
    governance: { route: 'governance.index', active: 'governance.*', icon: Shield, label: 'Tata Kelola RBAC' },
    audit: { route: 'audit.index', active: 'audit.*', icon: ShieldCheck, label: 'Audit & Keamanan' },
};

/**
 * Susunan menu per peran, dikelompokkan agar mudah dipindai.
 * Format item: kunci NAV atau [kunci NAV, label khusus].
 */
const MENU_BY_ROLE = {
    leader: [
        { title: 'Ringkasan', items: [['dashboard', 'Dashboard Eksekutif']] },
        { title: 'Keputusan & Laporan', items: [['procurement', 'Persetujuan Pengadaan'], ['sla', 'Laporan Audit & SLA'], ['bmn', 'Status Aset BMN TIK']] },
        { title: 'Pemantauan', items: ['telemetry', ['alerts', 'Pantau Insiden NOC']] },
        { title: 'Tata Kelola', items: ['audit', 'governance'] },
    ],
    auditor: [
        { title: 'Ringkasan', items: [['dashboard', 'Dashboard Kepatuhan']] },
        { title: 'Audit', items: [['bmn', 'Audit Aset BMN TIK'], ['sla', 'Evaluasi SLA & Kinerja'], ['procurement', 'Riwayat Pengadaan'], ['alerts', 'Temuan Insiden']] },
        { title: 'Infrastruktur', items: ['telemetry', 'topology', ['logs', 'Log Diagnostik']] },
        { title: 'Tata Kelola', items: ['audit', 'governance'] },
    ],
    technician: [
        { title: 'Ringkasan', items: ['dashboard'] },
        { title: 'Pemantauan', items: [['devices', 'Perangkat & Ping'], 'topology', 'telemetry', ['logs', 'Log Latensi']] },
        { title: 'Operasional', items: [['tickets', 'Tiket Kerja'], ['alerts', 'Alert & Gangguan'], 'notifications'] },
        { title: 'Aset', items: [['bmn', 'Inventaris BMN & PM']] },
    ],
    admin: [
        { title: 'Ringkasan', items: ['dashboard'] },
        { title: 'Pemantauan', items: ['devices', 'topology', 'telemetry', 'logs'] },
        { title: 'Operasional', items: ['alerts', 'tickets', 'notifications'] },
        { title: 'Aset & Pengadaan', items: ['bmn', 'procurement', 'sla'] },
        { title: 'Tata Kelola', items: ['governance', 'audit'] },
    ],
};

function buildMenu(role) {
    const groups = MENU_BY_ROLE[role] ?? MENU_BY_ROLE.admin;

    return groups.map((group) => ({
        title: group.title,
        items: group.items.map((entry) => {
            const [key, label] = Array.isArray(entry) ? entry : [entry, null];

            return { ...NAV[key], key, label: label ?? NAV[key].label };
        }),
    }));
}

/* ─────────────────────────────────────────────────────────────
 * Komponen kecil
 * ───────────────────────────────────────────────────────────── */

function LiveClock() {
    const [now, setNow] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="hidden items-center gap-2 text-slate-500 lg:flex" aria-label="Waktu saat ini">
            <Clock className="h-4 w-4" aria-hidden="true" />
            <div className="leading-tight">
                <p className="font-mono text-xs font-semibold tabular-nums text-slate-800">
                    {now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} WIB
                </p>
                <p className="text-[11px]">
                    {now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
            </div>
        </div>
    );
}

function UserAvatar({ user, size = 'h-8 w-8', textSize = 'text-xs', ring = 'ring-white/10' }) {
    if (user.avatar) {
        return <img src={`/storage/${user.avatar}`} alt="" className={`${size} shrink-0 rounded-full object-cover ring-2 ${ring}`} />;
    }

    const initials = user.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    return (
        <div className={`${size} ${textSize} flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-primary-800 font-bold text-white ring-2 ${ring}`}>
            {initials}
        </div>
    );
}

function FlashToast({ flash }) {
    const [visible, setVisible] = useState({ success: false, error: false });

    useEffect(() => {
        setVisible({ success: Boolean(flash?.success), error: Boolean(flash?.error) });

        if (flash?.success) {
            const timer = setTimeout(() => setVisible((v) => ({ ...v, success: false })), 5000);
            return () => clearTimeout(timer);
        }
    }, [flash?.success, flash?.error]);

    const toasts = [
        visible.success && { type: 'success', message: flash.success, Icon: CheckCircle2, tone: 'border-emerald-200 text-emerald-900', icon: 'text-emerald-500', bar: 'bg-emerald-500' },
        visible.error && { type: 'error', message: flash.error, Icon: XCircle, tone: 'border-red-200 text-red-900', icon: 'text-red-500', bar: 'bg-red-500' },
    ].filter(Boolean);

    return (
        <div className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-end gap-2 sm:left-auto sm:right-6 sm:w-96" aria-live="polite" role="status">
            {toasts.map(({ type, message, Icon, tone, icon, bar }) => (
                <div key={type} className={`pointer-events-auto relative flex w-full animate-slide-in-right items-start gap-3 overflow-hidden rounded-xl border bg-white py-3 pl-4 pr-3 shadow-lg ${tone}`}>
                    <span className={`absolute inset-y-0 left-0 w-1 ${bar}`} aria-hidden="true" />
                    <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${icon}`} aria-hidden="true" />
                    <p className="flex-1 text-sm font-medium">{message}</p>
                    <button
                        type="button"
                        onClick={() => setVisible((v) => ({ ...v, [type]: false }))}
                        className="btn-icon -my-1 h-7 w-7"
                        aria-label="Tutup notifikasi"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>
            ))}
        </div>
    );
}

/* ─────────────────────────────────────────────────────────────
 * Layout utama
 * ───────────────────────────────────────────────────────────── */

export default function AuthenticatedLayout({ header, children }) {
    const { auth, flash } = usePage().props;
    const user = auth.user;
    const roleInfo = ROLE_INFO[user.role] ?? ROLE_INFO.default;
    const menu = buildMenu(user.role);

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [confirmingLogout, setConfirmingLogout] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    // Tutup sidebar mobile dengan tombol Escape & kunci scroll body saat terbuka
    useEffect(() => {
        if (!sidebarOpen) {
            return;
        }

        const onKey = (e) => e.key === 'Escape' && setSidebarOpen(false);
        document.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [sidebarOpen]);

    const handleLogout = () => {
        setLoggingOut(true);
        router.post(route('logout'), {}, {
            onFinish: () => {
                setLoggingOut(false);
                setConfirmingLogout(false);
            },
        });
    };

    const sidebar = (
        <div className="flex h-full flex-col">
            {/* Brand */}
            <div className="relative px-5 pb-5 pt-6">
                <Link href={route('dashboard')} className="flex items-center gap-3 rounded-lg focus-visible:ring-offset-primary-950" onClick={() => setSidebarOpen(false)}>
                    <ApplicationLogo className="h-11 w-11 shrink-0 drop-shadow" />
                    <div className="min-w-0 leading-tight">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-300">Inspektorat Jenderal</p>
                        <p className="text-sm font-bold text-white">Kementerian Dalam Negeri</p>
                        <p className="mt-0.5 text-[11px] text-primary-200/70">Portal NOC · Pemantauan Jaringan</p>
                    </div>
                </Link>
            </div>

            <div className="mx-5 h-px bg-gradient-to-r from-gold-500/50 via-white/10 to-transparent" aria-hidden="true" />

            {/* Navigasi */}
            <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Navigasi utama">
                {menu.map((group) => (
                    <div key={group.title}>
                        <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-300/60">{group.title}</p>
                        <ul className="space-y-0.5">
                            {group.items.map((item) => {
                                const Icon = item.icon;
                                const isActive = route().current(item.active);

                                return (
                                    <li key={item.key}>
                                        <Link
                                            href={route(item.route)}
                                            onClick={() => setSidebarOpen(false)}
                                            aria-current={isActive ? 'page' : undefined}
                                            className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition focus-visible:ring-offset-primary-950 ${
                                                isActive
                                                    ? 'bg-white/10 text-white'
                                                    : 'text-primary-100/75 hover:bg-white/5 hover:text-white'
                                            }`}
                                        >
                                            {isActive && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-gold-400" aria-hidden="true" />}
                                            <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-gold-300' : 'text-primary-300/70 group-hover:text-primary-100'}`} aria-hidden="true" />
                                            <span className="truncate">{item.label}</span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ))}
            </nav>

            {/* Profil singkat */}
            <div className="border-t border-white/10 p-3">
                <div className="flex items-center gap-3 rounded-lg px-2 py-2">
                    <UserAvatar user={user} size="h-9 w-9" />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                        <p className="flex items-center gap-1.5 truncate text-[11px] text-primary-200/80">
                            <span className={`h-1.5 w-1.5 rounded-full ${roleInfo.dot}`} aria-hidden="true" />
                            {roleInfo.label}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setSidebarOpen(false);
                            setConfirmingLogout(true);
                        }}
                        className="rounded-lg p-2 text-primary-200/70 transition hover:bg-white/10 hover:text-red-300 focus-visible:ring-offset-primary-950"
                        aria-label="Keluar dari aplikasi"
                        title="Keluar"
                    >
                        <LogOut className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-slate-50">
            <a href="#konten-utama" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-800 focus:shadow-lg">
                Lewati ke konten utama
            </a>

            {/* Sidebar desktop */}
            <aside className="sticky top-0 z-40 hidden h-screen w-64 shrink-0 flex-col bg-primary-950 lg:flex">
                <div className="h-1 bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600" aria-hidden="true" />
                {sidebar}
            </aside>

            {/* Sidebar mobile */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
                    <div className="absolute inset-0 animate-fade-in bg-slate-900/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
                    <aside className="relative flex h-full w-72 max-w-[85%] animate-slide-in-right flex-col bg-primary-950 shadow-2xl">
                        <div className="h-1 bg-gradient-to-r from-gold-600 via-gold-400 to-gold-600" aria-hidden="true" />
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(false)}
                            className="absolute right-3 top-4 rounded-lg p-2 text-primary-200 transition hover:bg-white/10 hover:text-white"
                            aria-label="Tutup menu"
                        >
                            <X className="h-5 w-5" />
                        </button>
                        {sidebar}
                    </aside>
                </div>
            )}

            {/* Area utama */}
            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
                    <div className="flex min-h-16 items-center gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
                        <button
                            type="button"
                            className="btn-icon -ml-1 lg:hidden"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Buka menu navigasi"
                        >
                            <Menu className="h-5 w-5" />
                        </button>

                        <div className="min-w-0 flex-1">{header}</div>

                        <div className="flex shrink-0 items-center gap-4">
                            <LiveClock />
                            <div className="hidden h-8 w-px bg-slate-200 lg:block" aria-hidden="true" />

                            <Dropdown>
                                <Dropdown.Trigger>
                                    <button
                                        type="button"
                                        className="flex items-center gap-2 rounded-full p-0.5 pr-2 transition hover:bg-slate-100"
                                        aria-label="Menu akun"
                                    >
                                        <UserAvatar user={user} ring="ring-slate-100" />
                                        <span className="hidden max-w-[140px] truncate text-sm font-semibold text-slate-800 md:block">{user.name.split(' ')[0]}</span>
                                        <ChevronDown className="hidden h-4 w-4 text-slate-400 md:block" aria-hidden="true" />
                                    </button>
                                </Dropdown.Trigger>

                                <Dropdown.Content align="right" width="64" contentClasses="overflow-hidden rounded-xl bg-white py-1">
                                    <div className="border-b border-slate-100 px-4 py-3">
                                        <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                                        <span className={`badge mt-2 ${roleInfo.badge}`}>{roleInfo.label}</span>
                                    </div>
                                    <Dropdown.Link href={route('profile.edit')} className="flex items-center gap-2.5">
                                        <UserIcon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                                        Profil Saya
                                    </Dropdown.Link>
                                    <div className="border-t border-slate-100">
                                        <button
                                            type="button"
                                            onClick={() => setConfirmingLogout(true)}
                                            className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-red-600 transition hover:bg-red-50"
                                        >
                                            <LogOut className="h-4 w-4" aria-hidden="true" />
                                            Keluar
                                        </button>
                                    </div>
                                </Dropdown.Content>
                            </Dropdown>
                        </div>
                    </div>
                </header>

                <main id="konten-utama" className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
                    {children}
                </main>

                <footer className="border-t border-slate-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
                    <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-1 text-xs text-slate-500 sm:flex-row">
                        <span>© {new Date().getFullYear()} Inspektorat Jenderal Kementerian Dalam Negeri Republik Indonesia</span>
                        <span className="flex items-center gap-1.5">
                            <span className="relative flex h-2 w-2" aria-hidden="true">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                            </span>
                            Sistem beroperasi normal · Portal NOC v2.0
                        </span>
                    </div>
                </footer>
            </div>

            <FlashToast flash={flash} />

            {/* Konfirmasi keluar */}
            <Modal show={confirmingLogout} onClose={() => setConfirmingLogout(false)} maxWidth="sm">
                <div className="p-6 text-center">
                    <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 ring-1 ring-inset ring-red-100">
                        <LogOut className="h-5 w-5 text-red-600" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">Keluar dari Portal NOC?</h3>
                    <p className="mt-1.5 text-sm text-slate-500">Sesi Anda akan diakhiri. Anda perlu masuk kembali untuk mengakses sistem.</p>
                    <div className="mt-6 grid grid-cols-2 gap-3">
                        <button type="button" onClick={() => setConfirmingLogout(false)} className="btn btn-secondary">
                            Batal
                        </button>
                        <button type="button" onClick={handleLogout} disabled={loggingOut} className="btn btn-danger">
                            {loggingOut ? 'Memproses…' : 'Ya, Keluar'}
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
