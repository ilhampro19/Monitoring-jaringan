import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PageHeader from '@/Components/PageHeader';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Building2, Check, Plus, Save, Shield, Sliders, Users } from 'lucide-react';

const ROLE_BADGE = {
    leader: { label: 'Pimpinan (Irjen)', cls: 'badge-gold' },
    admin: { label: 'Admin NOC', cls: 'badge-danger' },
    technician: { label: 'Teknisi Jaringan', cls: 'badge-primary' },
    auditor: { label: 'Auditor TIK', cls: 'badge-success' },
};

export default function Index({
    users = [],
    roles = [],
    permissions = [],
    rolePermissions = [],
    departments = [],
    jobPositions = [],
    configurations = [],
}) {
    const { auth } = usePage().props;
    const isAdmin = auth.user.role === 'admin';
    const [tab, setTab] = useState('users');

    const [editingUserId, setEditingUserId] = useState(null);
    const userForm = useForm({
        role: 'technician',
        nip: '',
        pangkat_golongan: '',
        department_id: '',
        position_id: '',
        office_phone: '',
        bio: '',
    });

    const deptForm = useForm({ code: '', name: '', leader_name: '', contact_email: '' });
    const posForm = useForm({ code: '', name: '', level: 'staff' });
    const cfgForm = useForm({ config_key: '', config_value: '', group_name: 'monitoring', description: '' });

    const startEditUser = (u) => {
        setEditingUserId(u.id);
        userForm.setData({
            role: u.role || 'technician',
            nip: u.nip || '',
            pangkat_golongan: u.pangkat_golongan || '',
            department_id: u.department_id || '',
            position_id: u.position_id || '',
            office_phone: u.office_phone || '',
            bio: '',
        });
    };

    const submitUserProfile = (e) => {
        e.preventDefault();
        userForm.patch(route('governance.users.update', editingUserId), {
            onSuccess: () => setEditingUserId(null),
        });
    };

    const hasPerm = (roleId, permId) =>
        rolePermissions.some((rp) => Number(rp.role_id) === Number(roleId) && Number(rp.permission_id) === Number(permId));

    const togglePerm = (roleId, permissionId) => {
        if (!isAdmin) {
            return;
        }
        router.post(route('governance.permissions.toggle'), { role_id: roleId, permission_id: permissionId }, { preserveScroll: true });
    };

    const tabs = [
        { id: 'users', label: 'Pegawai & Profil', count: users.length, icon: Users },
        { id: 'rbac', label: 'Matriks RBAC', count: permissions.length, icon: Shield },
        { id: 'org', label: 'Unit Kerja & Jabatan', count: `${departments.length}/${jobPositions.length}`, icon: Building2 },
        { id: 'config', label: 'Konfigurasi Global', count: configurations.length, icon: Sliders },
    ];

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={Shield}
                    title="Tata Kelola RBAC & Organisasi"
                    description="Pengelolaan hak akses peran, struktur unit kerja Itjen Kemendagri, profil pegawai, dan parameter global"
                />
            }
        >
            <Head title="Tata Kelola RBAC" />

            <div className="space-y-6">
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

                    {tab === 'users' && (
                        <div>
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">Nama & Email</th>
                                            <th scope="col">Peran</th>
                                            <th scope="col">NIP & Pangkat</th>
                                            <th scope="col">Unit Kerja & Jabatan</th>
                                            {isAdmin && <th scope="col" className="text-right">Aksi</th>}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users.map((u) => {
                                            const roleMeta = ROLE_BADGE[u.role] ?? { label: u.role, cls: 'badge-neutral' };

                                            return (
                                                <tr key={u.id}>
                                                    <td>
                                                        <p className="font-semibold text-slate-900">{u.name}</p>
                                                        <p className="text-xs text-slate-500">{u.email}</p>
                                                    </td>
                                                    <td>
                                                        <span className={`badge ${roleMeta.cls}`}>{roleMeta.label}</span>
                                                    </td>
                                                    <td className="text-xs text-slate-700">
                                                        <p className="font-mono">{u.nip || '—'}</p>
                                                        <p className="text-slate-500">{u.pangkat_golongan || '—'}</p>
                                                    </td>
                                                    <td className="text-xs text-slate-700">
                                                        <p>{u.department_name || u.unit_kerja || '—'}</p>
                                                        <p className="text-slate-500">{u.position_name || u.jabatan || '—'}</p>
                                                    </td>
                                                    {isAdmin && (
                                                        <td className="text-right">
                                                            <button type="button" onClick={() => startEditUser(u)} className="btn btn-sm btn-secondary">
                                                                Ubah Profil
                                                            </button>
                                                        </td>
                                                    )}
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {editingUserId && isAdmin && (
                                <form onSubmit={submitUserProfile} className="space-y-4 border-t border-slate-200 bg-primary-50/40 p-5">
                                    <h3 className="section-title">Ubah Peran & Profil Kedinasan (User #{editingUserId})</h3>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                        <select value={userForm.data.role} onChange={(e) => userForm.setData('role', e.target.value)} className="form-select text-xs">
                                            <option value="leader">Pimpinan (Irjen)</option>
                                            <option value="admin">Admin NOC</option>
                                            <option value="technician">Teknisi Jaringan</option>
                                            <option value="auditor">Auditor TIK</option>
                                        </select>
                                        <input type="text" placeholder="NIP Pegawai" value={userForm.data.nip} onChange={(e) => userForm.setData('nip', e.target.value)} className="form-input font-mono text-xs" />
                                        <input type="text" placeholder="Pangkat / Golongan (mis. Penata III/c)" value={userForm.data.pangkat_golongan} onChange={(e) => userForm.setData('pangkat_golongan', e.target.value)} className="form-input text-xs" />
                                        <select value={userForm.data.department_id} onChange={(e) => userForm.setData('department_id', e.target.value)} className="form-select text-xs">
                                            <option value="">— Pilih Unit Kerja —</option>
                                            {departments.map((d) => <option key={d.id} value={d.id}>{d.code} - {d.name}</option>)}
                                        </select>
                                        <select value={userForm.data.position_id} onChange={(e) => userForm.setData('position_id', e.target.value)} className="form-select text-xs">
                                            <option value="">— Pilih Jabatan —</option>
                                            {jobPositions.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                        </select>
                                        <input type="text" placeholder="Telepon kantor" value={userForm.data.office_phone} onChange={(e) => userForm.setData('office_phone', e.target.value)} className="form-input text-xs" />
                                    </div>
                                    <div className="flex gap-2">
                                        <button type="submit" disabled={userForm.processing} className="btn btn-sm btn-primary">
                                            {userForm.processing ? 'Menyimpan…' : 'Simpan Perubahan'}
                                        </button>
                                        <button type="button" onClick={() => setEditingUserId(null)} className="btn btn-sm btn-secondary">
                                            Batal
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    )}

                    {tab === 'rbac' && (
                        <div>
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                                <h2 className="section-title">Matriks Hak Akses Role & Permission</h2>
                                <span className="text-xs text-slate-500">
                                    {isAdmin ? 'Klik kotak untuk mengaktifkan atau menonaktifkan izin' : 'Mode Baca Saja'}
                                </span>
                            </div>
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">Modul</th>
                                            <th scope="col">Izin Akses</th>
                                            {roles.map((r) => (
                                                <th key={r.id} scope="col" className="text-center">{r.display_name}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {permissions.map((p) => (
                                            <tr key={p.id}>
                                                <td><span className="badge badge-neutral uppercase">{p.module}</span></td>
                                                <td>
                                                    <p className="font-mono text-xs font-semibold text-slate-900">{p.name}</p>
                                                    <p className="text-xs text-slate-500">{p.description}</p>
                                                </td>
                                                {roles.map((r) => {
                                                    const active = hasPerm(r.id, p.id);

                                                    return (
                                                        <td key={r.id} className="text-center">
                                                            <button
                                                                type="button"
                                                                disabled={!isAdmin}
                                                                onClick={() => togglePerm(r.id, p.id)}
                                                                aria-label={`${r.display_name} - ${p.name}`}
                                                                aria-pressed={active}
                                                                className={`inline-flex h-6 w-6 items-center justify-center rounded border transition ${
                                                                    active
                                                                        ? 'border-emerald-600 bg-emerald-600 text-white'
                                                                        : 'border-slate-300 bg-white text-transparent hover:border-slate-400'
                                                                } ${!isAdmin ? 'cursor-default opacity-75' : ''}`}
                                                            >
                                                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                                            </button>
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {tab === 'org' && (
                        <div className="card-body grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <div className="space-y-4">
                                <h2 className="section-title">Unit Kerja / Inspektorat ({departments.length})</h2>
                                {isAdmin && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            deptForm.post(route('governance.departments.store'), { onSuccess: () => deptForm.reset() });
                                        }}
                                        className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                                    >
                                        <input required placeholder="Kode (mis. SET-ITJEN)" value={deptForm.data.code} onChange={(e) => deptForm.setData('code', e.target.value)} className="form-input text-xs" />
                                        <input required placeholder="Nama unit kerja" value={deptForm.data.name} onChange={(e) => deptForm.setData('name', e.target.value)} className="form-input text-xs" />
                                        <input placeholder="Nama pimpinan unit" value={deptForm.data.leader_name} onChange={(e) => deptForm.setData('leader_name', e.target.value)} className="form-input text-xs" />
                                        <input type="email" placeholder="Email kontak" value={deptForm.data.contact_email} onChange={(e) => deptForm.setData('contact_email', e.target.value)} className="form-input text-xs" />
                                        <button type="submit" disabled={deptForm.processing} className="btn btn-sm btn-primary col-span-2">
                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            Tambah Unit Kerja
                                        </button>
                                    </form>
                                )}
                                <ul className="divide-y divide-slate-100 text-sm">
                                    {departments.map((d) => (
                                        <li key={d.id} className="py-2.5">
                                            <span className="code-chip mr-2 font-semibold text-primary-700">{d.code}</span>
                                            <span className="font-semibold text-slate-900">{d.name}</span>
                                            <p className="mt-0.5 text-xs text-slate-500">{d.leader_name || '—'} · {d.contact_email || '—'}</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div className="space-y-4">
                                <h2 className="section-title">Jabatan Kedinasan ({jobPositions.length})</h2>
                                {isAdmin && (
                                    <form
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            posForm.post(route('governance.positions.store'), { onSuccess: () => posForm.reset() });
                                        }}
                                        className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
                                    >
                                        <input required placeholder="Kode" value={posForm.data.code} onChange={(e) => posForm.setData('code', e.target.value)} className="form-input text-xs" />
                                        <input required placeholder="Nama jabatan" value={posForm.data.name} onChange={(e) => posForm.setData('name', e.target.value)} className="form-input text-xs" />
                                        <select value={posForm.data.level} onChange={(e) => posForm.setData('level', e.target.value)} className="form-select text-xs">
                                            <option value="executive">Pimpinan</option>
                                            <option value="manager">Manajerial</option>
                                            <option value="functional">Fungsional</option>
                                            <option value="staff">Pelaksana</option>
                                        </select>
                                        <button type="submit" disabled={posForm.processing} className="btn btn-sm btn-primary col-span-3">
                                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                            Tambah Jabatan
                                        </button>
                                    </form>
                                )}
                                <ul className="divide-y divide-slate-100 text-sm">
                                    {jobPositions.map((p) => (
                                        <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                                            <div>
                                                <span className="code-chip mr-2 font-semibold text-primary-700">{p.code}</span>
                                                <span className="font-semibold text-slate-900">{p.name}</span>
                                            </div>
                                            <span className="badge badge-neutral uppercase">{p.level}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    {tab === 'config' && (
                        <div className="card-body space-y-4">
                            <h2 className="section-title">Konfigurasi Global Aplikasi</h2>
                            {isAdmin && (
                                <form
                                    onSubmit={(e) => {
                                        e.preventDefault();
                                        cfgForm.post(route('governance.configurations.save'), { onSuccess: () => cfgForm.reset() });
                                    }}
                                    className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-4"
                                >
                                    <input required placeholder="config_key (mis. ping_warning_latency_ms)" value={cfgForm.data.config_key} onChange={(e) => cfgForm.setData('config_key', e.target.value)} className="form-input font-mono text-xs" />
                                    <input required placeholder="Nilai konfigurasi" value={cfgForm.data.config_value} onChange={(e) => cfgForm.setData('config_value', e.target.value)} className="form-input font-mono text-xs" />
                                    <input placeholder="Grup (monitoring/security)" value={cfgForm.data.group_name} onChange={(e) => cfgForm.setData('group_name', e.target.value)} className="form-input text-xs" />
                                    <input placeholder="Deskripsi" value={cfgForm.data.description} onChange={(e) => cfgForm.setData('description', e.target.value)} className="form-input text-xs" />
                                    <button type="submit" disabled={cfgForm.processing} className="btn btn-sm btn-primary sm:col-span-4">
                                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                                        Simpan / Perbarui Konfigurasi
                                    </button>
                                </form>
                            )}
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th scope="col">Kunci</th>
                                            <th scope="col">Nilai</th>
                                            <th scope="col">Grup</th>
                                            <th scope="col">Deskripsi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {configurations.map((c) => (
                                            <tr key={c.id}>
                                                <td className="font-mono text-xs font-semibold text-slate-900">{c.config_key}</td>
                                                <td className="font-mono text-xs font-semibold text-primary-700">{c.config_value}</td>
                                                <td><span className="badge badge-neutral uppercase">{c.group_name}</span></td>
                                                <td className="text-xs text-slate-600">{c.description || '—'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
