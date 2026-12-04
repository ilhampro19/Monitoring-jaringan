import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout
            title="Pendaftaran Akun Kedinasan"
            description="Lengkapi data diri Anda untuk membuat akun Portal NOC Itjen Kemendagri."
        >
            <Head title="Daftar Akun" />

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <InputLabel htmlFor="name" value="Nama lengkap" required />
                    <TextInput
                        id="name"
                        name="name"
                        value={data.name}
                        className={errors.name ? 'form-input-error' : ''}
                        autoComplete="name"
                        isFocused
                        required
                        onChange={(e) => setData('name', e.target.value)}
                    />
                    <InputError message={errors.name} />
                </div>

                <div>
                    <InputLabel htmlFor="email" value="Email kedinasan" required />
                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        placeholder="nama@kemendagri.go.id"
                        className={errors.email ? 'form-input-error' : ''}
                        autoComplete="username"
                        required
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <InputError message={errors.email} />
                </div>

                <div>
                    <InputLabel htmlFor="password" value="Kata sandi" required />
                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className={errors.password ? 'form-input-error' : ''}
                        autoComplete="new-password"
                        required
                        onChange={(e) => setData('password', e.target.value)}
                    />
                    <InputError message={errors.password} />
                </div>

                <div>
                    <InputLabel htmlFor="password_confirmation" value="Konfirmasi kata sandi" required />
                    <TextInput
                        id="password_confirmation"
                        type="password"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        className={errors.password_confirmation ? 'form-input-error' : ''}
                        autoComplete="new-password"
                        required
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                    />
                    <InputError message={errors.password_confirmation} />
                </div>

                <PrimaryButton className="btn-lg mt-2 w-full" disabled={processing}>
                    {processing ? 'Mendaftarkan…' : 'Daftar'}
                </PrimaryButton>

                <p className="text-center text-xs text-slate-500">
                    Sudah memiliki akun?{' '}
                    <Link href={route('login')} className="link">
                        Masuk di sini
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}
