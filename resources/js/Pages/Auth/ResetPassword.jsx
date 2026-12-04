import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, useForm } from '@inertiajs/react';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout
            title="Atur Ulang Kata Sandi"
            description="Buat kata sandi baru yang kuat untuk akun kedinasan Anda."
        >
            <Head title="Atur Ulang Kata Sandi" />

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <InputLabel htmlFor="email" value="Email kedinasan" required />
                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className={errors.email ? 'form-input-error' : ''}
                        autoComplete="username"
                        required
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <InputError message={errors.email} />
                </div>

                <div>
                    <InputLabel htmlFor="password" value="Kata sandi baru" required />
                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className={errors.password ? 'form-input-error' : ''}
                        autoComplete="new-password"
                        isFocused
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
                    {processing ? 'Menyimpan…' : 'Simpan Kata Sandi Baru'}
                </PrimaryButton>
            </form>
        </GuestLayout>
    );
}
