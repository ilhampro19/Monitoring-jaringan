import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PageHeader from '@/Components/PageHeader';
import StatCard from '@/Components/StatCard';
import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Activity, Database, FileSearch, HardDriveDownload, KeyRound, ShieldCheck } from 'lucide-react';

export default function Index({
    auditTrails = [],
    loginEvents = [],
    activitySessions = [],
    backups = [],
    stats = {},
}) {
    const { auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [tab, setTab] = useState('audit');
    const [backingUp, setBackingUp] = useState(false);

    const handleBackup = () => {
        setBackingUp(true);
        router.post(route('audit.backup'), {}, { onFinish: () => setBackingUp(false) });
    };

    const tabs = [
        { id: 'audit', label: 'Audit Trail', count: auditTrails.length, icon: FileSearch },
        { id: 'logins', label: 'Keamanan Login', count: loginEvents.length, icon: KeyRound },
        { id: 'sessions', label: 'Sesi Aktivitas', count: activitySessions.length, icon: Activity },
        { id: 'backups', label: 'Backup Database', count: backups.length, icon: Database },
    ];

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={ShieldCheck}
                    title="Audit & Keamanan Sistem"
                    description="Jejak kepatuhan perubahan sistem, percobaan login, sesi aktif, dan pencadangan basis data"
                    actions={
                        isAdmin && (
                            <button type="button" disabled={backingUp} onClick={handleBackup} className="btn btn-sm btn-success">
                                <HardDriveDownload className="h-3.5 w-3.5" aria-hidden="true" />
                                {backingUp ? 'Membuat Backup…' : 'Backup Database'}
                            </button>
                        )
                    }
                />
            }
        >
            <Head title="Audit & Keamanan" />

            <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    <StatCard label="Total Jejak Audit" value={stats.total_audits ?? 0} icon={FileSearch} tone="primary" />
                    <StatCard
                        label="Login Gagal"
                        value={stats.failed_logins ?? 0}
                        icon={KeyRound}
                        tone={(stats.failed_logins ?? 0) > 0 ? 'danger' : 'neutral'}
                    />
                    <StatCard label="Sesi Aktif" value={stats.active_sessions ?? 0} icon={Activity} tone="gold" />
                    <StatCard label="Backup Sukses" value={stats.total_backups ?? 0} icon={Database} tone="success" />
                </div>

                <section className="card overflow-hidden">
                    <div className="border-b border-slate-200 px-5">
                        <div className="tab-list border-b-0" role="tablist">
                            {tabs.map((t) => {
                                const Icon = t.icon;
                                const isActive = tab === t.id;

                                return (
                                    <button
                                        key={t.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={isActive}
                                        onClick={() => setTab(t.id)}
                                        className={`tab ${isActive ? 'tab-active' : ''}`}
                                    >
                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                        {t.label}
                                        <span className="tab-count">{t.count}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {tab === 'audit' && (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Waktu</th>
                                        <th scope="col">Pengguna</th>
                                        <th scope="col">Modul</th>
                                        <th scope="col">Aksi</th>
                                        <th scope="col">Alamat IP</th>
                                        <th scope="col">Detail</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {auditTrails.map((a) => (
                                        <tr key={a.id}>
                                            <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-500">{a.created_at}</td>
                                            <td className="font-semibold text-slate-900">{a.user_name || 'Sistem'}</td>
                                            <td><span className="badge badge-primary uppercase">{a.module_affected}</span></td>
                                            <td className="font-mono text-xs text-slate-800">{a.action_performed}</td>
                                            <td className="font-mono text-xs text-slate-500">{a.ip_address}</td>
                                            <td className="max-w-xs truncate text-xs text-slate-500">{a.new_values || a.old_values || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {tab === 'logins' && (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Waktu</th>
                                        <th scope="col">Email Percobaan</th>
                                        <th scope="col">Alamat IP</th>
                                        <th scope="col">Status</th>
                                        <th scope="col">Alasan Gagal</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loginEvents.map((e) => (
                                        <tr key={e.id}>
                                            <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-500">{e.attempted_at || e.created_at}</td>
                                            <td className="font-medium text-slate-900">{e.attempted_email}</td>
                                            <td className="font-mono text-xs text-slate-500">{e.ip_address}</td>
                                            <td>
                                                <span className={`badge ${e.is_successful ? 'badge-success' : 'badge-danger'}`}>
                                                    {e.is_successful ? 'Berhasil' : 'Gagal'}
                                                </span>
                                            </td>
                                            <td className="text-xs text-slate-500">{e.failure_reason || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {tab === 'sessions' && (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Pengguna</th>
                                        <th scope="col">Alamat IP</th>
                                        <th scope="col">Masuk</th>
                                        <th scope="col">Keluar</th>
                                        <th scope="col">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activitySessions.map((s) => (
                                        <tr key={s.id}>
                                            <td>
                                                <p className="font-semibold text-slate-900">{s.user_name}</p>
                                                <p className="text-xs text-slate-500">{s.user_email}</p>
                                            </td>
                                            <td className="font-mono text-xs text-slate-600">{s.ip_address}</td>
                                            <td className="font-mono text-xs tabular-nums text-slate-500">{s.login_at}</td>
                                            <td className="font-mono text-xs tabular-nums text-slate-500">{s.logout_at || '—'}</td>
                                            <td>
                                                <span className={`badge ${s.is_active ? 'badge-primary' : 'badge-neutral'}`}>
                                                    {s.is_active ? 'Aktif' : 'Selesai'}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {tab === 'backups' && (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Nama Berkas Backup</th>
                                        <th scope="col">Disk</th>
                                        <th scope="col" className="text-right">Ukuran</th>
                                        <th scope="col">Status</th>
                                        <th scope="col">Dipicu Oleh</th>
                                        <th scope="col">Waktu</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {backups.map((b) => (
                                        <tr key={b.id}>
                                            <td className="font-mono text-xs font-semibold text-slate-900">{b.backup_filename}</td>
                                            <td className="text-xs text-slate-500">{b.storage_disk}</td>
                                            <td className="text-right font-mono text-xs tabular-nums text-slate-600">{(Number(b.file_size_bytes) / 1024).toFixed(2)} KB</td>
                                            <td>
                                                <span className={`badge uppercase ${b.status === 'success' ? 'badge-success' : 'badge-danger'}`}>
                                                    {b.status === 'success' ? 'Sukses' : b.status}
                                                </span>
                                            </td>
                                            <td className="text-xs text-slate-700">{b.triggered_by_name || 'Penjadwal Otomatis'}</td>
                                            <td className="font-mono text-xs tabular-nums text-slate-500">{b.created_at}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
