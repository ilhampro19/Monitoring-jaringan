import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import Modal from '@/Components/Modal';
import PageHeader from '@/Components/PageHeader';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { useRef, useState } from 'react';
import {
    AlertTriangle,
    Briefcase,
    Building2,
    Camera,
    CheckCircle2,
    Eye,
    EyeOff,
    Lock,
    Mail,
    Phone,
    Shield,
    Trash2,
    User,
    Wrench,
} from 'lucide-react';

const ROLE_MAP = {
    leader: { label: 'Pimpinan (Irjen)', badge: 'badge-gold', icon: Shield },
    admin: { label: 'Admin NOC', badge: 'badge-danger', icon: Shield },
    technician: { label: 'Teknisi Jaringan', badge: 'badge-primary', icon: Wrench },
    auditor: { label: 'Auditor TIK', badge: 'badge-success', icon: Eye },
    viewer: { label: 'Pegawai', badge: 'badge-neutral', icon: Eye },
};

function RoleBadge({ role }) {
    const { label, badge, icon: Icon } = ROLE_MAP[role] ?? ROLE_MAP.viewer;

    return (
        <span className={`badge ${badge}`}>
            <Icon className="h-3 w-3" aria-hidden="true" />
            {label}
        </span>
    );
}

function AvatarCard({ user }) {
    const initials = user.name
        .split(' ')
        .filter(Boolean)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    const avatarUrl = user.avatar ? `/storage/${user.avatar}` : null;

    return (
        <div className="card flex flex-col items-center p-6 text-center">
            <div className="mb-4">
                {avatarUrl ? (
                    <img src={avatarUrl} alt={user.name} className="h-20 w-20 rounded-2xl border border-slate-200 object-cover shadow-sm" />
                ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-600 to-primary-900 text-2xl font-bold text-white shadow-sm">
                        {initials}
                    </div>
                )}
            </div>

            <h2 className="text-base font-bold text-slate-900">{user.name}</h2>
            {user.jabatan && <p className="mt-0.5 text-sm text-slate-600">{user.jabatan}</p>}
            {user.unit_kerja && <p className="mt-0.5 text-xs text-slate-500">{user.unit_kerja}</p>}

            <div className="mt-3">
                <RoleBadge role={user.role} />
            </div>

            <div className="mt-5 w-full space-y-2.5 border-t border-slate-100 pt-4 text-left text-sm text-slate-600">
                <div className="flex items-center gap-2.5">
                    <Mail className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{user.email}</span>
                </div>
                {user.phone && (
                    <div className="flex items-center gap-2.5">
                        <Phone className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>{user.phone}</span>
                    </div>
                )}
            </div>
        </div>
    );
}

function UpdateProfileForm({ mustVerifyEmail }) {
    const { auth } = usePage().props;
    const user = auth.user;
    const fileRef = useRef();
    const [preview, setPreview] = useState(null);

    const { data, setData, post, errors, processing, recentlySuccessful } = useForm({
        _method: 'PATCH',
        name: user.name ?? '',
        email: user.email ?? '',
        phone: user.phone ?? '',
        jabatan: user.jabatan ?? '',
        unit_kerja: user.unit_kerja ?? '',
        avatar: null,
    });

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) {
            return;
        }
        setData('avatar', file);
        setPreview(URL.createObjectURL(file));
    };

    const submit = (e) => {
        e.preventDefault();
        post(route('profile.update'));
    };

    const initials = user.name.split(' ').filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    const currentAvatar = preview ?? (user.avatar ? `/storage/${user.avatar}` : null);

    return (
        <section className="card overflow-hidden">
            <div className="card-header">
                <div>
                    <h3 className="section-title">Informasi Profil</h3>
                    <p className="section-subtitle">Perbarui nama, email kedinasan, nomor telepon, jabatan, dan foto profil Anda.</p>
                </div>
            </div>

            <form onSubmit={submit} encType="multipart/form-data">
                <div className="card-body space-y-5">
                    {recentlySuccessful && (
                        <div className="alert alert-success">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                            <span>Profil berhasil diperbarui.</span>
                        </div>
                    )}

                    <div>
                        <span className="form-label">Foto profil</span>
                        <div className="flex items-center gap-4">
                            {currentAvatar ? (
                                <img src={currentAvatar} alt="Pratinjau foto profil" className="h-14 w-14 rounded-xl border border-slate-200 object-cover" />
                            ) : (
                                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary-900 text-lg font-bold text-white">
                                    {initials}
                                </div>
                            )}
                            <div>
                                <button type="button" onClick={() => fileRef.current.click()} className="btn btn-sm btn-secondary">
                                    <Camera className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
                                    {user.avatar ? 'Ganti Foto' : 'Unggah Foto'}
                                </button>
                                <p className="form-hint">Format JPG, PNG, atau WebP. Maksimal 2 MB.</p>
                            </div>
                            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                        </div>
                        <InputError message={errors.avatar} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="name" className="form-label form-label-required">Nama lengkap</label>
                            <div className="relative">
                                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                <input id="name" type="text" value={data.name} onChange={(e) => setData('name', e.target.value)}
                                    className={`form-input pl-10 ${errors.name ? 'form-input-error' : ''}`} placeholder="Nama lengkap" required />
                            </div>
                            <InputError message={errors.name} />
                        </div>
                        <div>
                            <label htmlFor="email" className="form-label form-label-required">Email kedinasan</label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                <input id="email" type="email" value={data.email} onChange={(e) => setData('email', e.target.value)}
                                    className={`form-input pl-10 ${errors.email ? 'form-input-error' : ''}`} placeholder="nama@kemendagri.go.id" required />
                            </div>
                            <InputError message={errors.email} />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="phone" className="form-label">Nomor telepon</label>
                        <div className="relative">
                            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                            <input id="phone" type="text" value={data.phone} onChange={(e) => setData('phone', e.target.value)}
                                className={`form-input pl-10 ${errors.phone ? 'form-input-error' : ''}`} placeholder="08xx-xxxx-xxxx" />
                        </div>
                        <InputError message={errors.phone} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="jabatan" className="form-label">Jabatan</label>
                            <div className="relative">
                                <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                <input id="jabatan" type="text" value={data.jabatan} onChange={(e) => setData('jabatan', e.target.value)}
                                    className={`form-input pl-10 ${errors.jabatan ? 'form-input-error' : ''}`} placeholder="Staf IT / Teknisi Jaringan" />
                            </div>
                            <InputError message={errors.jabatan} />
                        </div>
                        <div>
                            <label htmlFor="unit_kerja" className="form-label">Unit kerja</label>
                            <div className="relative">
                                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                                <input id="unit_kerja" type="text" value={data.unit_kerja} onChange={(e) => setData('unit_kerja', e.target.value)}
                                    className={`form-input pl-10 ${errors.unit_kerja ? 'form-input-error' : ''}`} placeholder="Inspektorat Jenderal" />
                            </div>
                            <InputError message={errors.unit_kerja} />
                        </div>
                    </div>

                    {mustVerifyEmail && user.email_verified_at === null && (
                        <div className="alert alert-warning">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                            <p>
                                Email Anda belum diverifikasi.{' '}
                                <Link href={route('verification.send')} method="post" as="button" className="link font-semibold">
                                    Kirim ulang tautan verifikasi.
                                </Link>
                            </p>
                        </div>
                    )}
                </div>

                <div className="card-footer">
                    <button type="submit" disabled={processing} className="btn btn-primary">
                        {processing ? 'Menyimpan…' : 'Simpan Perubahan'}
                    </button>
                </div>
            </form>
        </section>
    );
}

function PasswordInput({ id, label, value, onChange, refProp, show, setShow, placeholder, error, autoComplete }) {
    return (
        <div>
            <label htmlFor={id} className="form-label">{label}</label>
            <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                    id={id}
                    type={show ? 'text' : 'password'}
                    ref={refProp}
                    value={value}
                    onChange={onChange}
                    autoComplete={autoComplete}
                    className={`form-input pl-10 pr-11 ${error ? 'form-input-error' : ''}`}
                    placeholder={placeholder}
                />
                <button
                    type="button"
                    onClick={() => setShow((v) => !v)}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                    aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                >
                    {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
            </div>
            <InputError message={error} />
        </div>
    );
}

function ChangePasswordForm() {
    const pwRef = useRef();
    const currRef = useRef();
    const [showCurr, setShowCurr] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConf, setShowConf] = useState(false);

    const { data, setData, put, errors, processing, recentlySuccessful, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errs) => {
                if (errs.password) {
                    reset('password', 'password_confirmation');
                    pwRef.current?.focus();
                }
                if (errs.current_password) {
                    reset('current_password');
                    currRef.current?.focus();
                }
            },
        });
    };

    return (
        <section className="card overflow-hidden">
            <div className="card-header">
                <div>
                    <h3 className="section-title">Ganti Kata Sandi</h3>
                    <p className="section-subtitle">Gunakan kata sandi yang kuat dan unik untuk menjaga keamanan akun kedinasan.</p>
                </div>
            </div>

            <form onSubmit={submit}>
                <div className="card-body space-y-4">
                    {recentlySuccessful && (
                        <div className="alert alert-success">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                            <span>Kata sandi berhasil diperbarui.</span>
                        </div>
                    )}

                    <PasswordInput
                        id="current_password"
                        label="Kata sandi saat ini"
                        value={data.current_password}
                        onChange={(e) => setData('current_password', e.target.value)}
                        refProp={currRef}
                        show={showCurr}
                        setShow={setShowCurr}
                        placeholder="Masukkan kata sandi saat ini"
                        error={errors.current_password}
                        autoComplete="current-password"
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <PasswordInput
                            id="password"
                            label="Kata sandi baru"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            refProp={pwRef}
                            show={showNew}
                            setShow={setShowNew}
                            placeholder="Minimal 8 karakter"
                            error={errors.password}
                            autoComplete="new-password"
                        />
                        <PasswordInput
                            id="password_confirmation"
                            label="Konfirmasi kata sandi baru"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            show={showConf}
                            setShow={setShowConf}
                            placeholder="Ulangi kata sandi baru"
                            error={errors.password_confirmation}
                            autoComplete="new-password"
                        />
                    </div>
                </div>

                <div className="card-footer">
                    <button type="submit" disabled={processing} className="btn btn-primary">
                        {processing ? 'Menyimpan…' : 'Perbarui Kata Sandi'}
                    </button>
                </div>
            </form>
        </section>
    );
}

function DeleteAccountSection() {
    const [showModal, setShowModal] = useState(false);
    const [showPw, setShowPw] = useState(false);
    const pwRef = useRef();

    const { data, setData, delete: destroy, processing, errors, reset, clearErrors } = useForm({ password: '' });

    const closeModal = () => {
        setShowModal(false);
        clearErrors();
        reset();
    };

    const confirm = (e) => {
        e.preventDefault();
        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => pwRef.current?.focus(),
            onFinish: () => reset(),
        });
    };

    return (
        <section className="card border-red-200 p-6">
            <h3 className="section-title text-red-700">Hapus Akun</h3>
            <p className="mt-1 text-sm text-slate-500">
                Setelah akun dihapus, seluruh data Anda akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="mt-4">
                <button type="button" onClick={() => setShowModal(true)} className="btn btn-sm btn-danger-soft">
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus Akun Saya
                </button>
            </div>

            <Modal show={showModal} onClose={closeModal} maxWidth="md">
                <form onSubmit={confirm} className="p-6">
                    <h4 className="text-base font-bold text-slate-900">Konfirmasi Penghapusan Akun</h4>
                    <p className="mt-1.5 text-sm text-slate-500">
                        Masukkan kata sandi Anda untuk mengonfirmasi penghapusan akun secara permanen.
                    </p>
                    <div className="mt-4">
                        <PasswordInput
                            id="delete_account_password"
                            label="Kata sandi"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            refProp={pwRef}
                            show={showPw}
                            setShow={setShowPw}
                            placeholder="Masukkan kata sandi akun"
                            error={errors.password}
                            autoComplete="current-password"
                        />
                    </div>
                    <div className="mt-6 flex justify-end gap-2">
                        <button type="button" onClick={closeModal} className="btn btn-secondary">Batal</button>
                        <button type="submit" disabled={processing} className="btn btn-danger">
                            {processing ? 'Menghapus…' : 'Ya, Hapus Akun'}
                        </button>
                    </div>
                </form>
            </Modal>
        </section>
    );
}

export default function Edit({ mustVerifyEmail, status }) {
    const { auth } = usePage().props;
    const user = auth.user;

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={User}
                    title="Profil Saya"
                    description="Kelola data kedinasan dan keamanan akun Anda"
                />
            }
        >
            <Head title="Profil Saya" />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[290px_1fr]">
                <div className="space-y-4">
                    <AvatarCard user={user} />

                    <div className="card space-y-3 p-5">
                        <p className="eyebrow">Informasi Akun</p>
                        <dl className="space-y-2.5 text-sm">
                            <div className="flex items-center justify-between gap-2">
                                <dt className="text-slate-500">Peran</dt>
                                <dd><RoleBadge role={user.role} /></dd>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <dt className="text-slate-500">Status</dt>
                                <dd><span className="badge badge-success">Aktif</span></dd>
                            </div>
                            {user.created_at && (
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-slate-500">Bergabung</dt>
                                    <dd className="font-medium text-slate-700">
                                        {new Date(user.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}
                                    </dd>
                                </div>
                            )}
                        </dl>
                    </div>
                </div>

                <div className="space-y-6">
                    <UpdateProfileForm mustVerifyEmail={mustVerifyEmail} status={status} />
                    <ChangePasswordForm />
                    <DeleteAccountSection />
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
