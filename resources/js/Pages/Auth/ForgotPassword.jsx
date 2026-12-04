import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Mail } from 'lucide-react';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <GuestLayout
            title="Lupa Kata Sandi"
            description="Masukkan email kedinasan Anda. Tautan pengaturan ulang kata sandi akan dikirim ke kotak masuk Anda."
        >
            <Head title="Lupa Kata Sandi" />

            {status && <div className="alert alert-success mb-5">{status}</div>}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <InputLabel htmlFor="email" value="Email kedinasan" required />
                    <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                        <TextInput
                            id="email"
                            type="email"
                            name="email"
                            value={data.email}
                            placeholder="nama@kemendagri.go.id"
                            className={`py-2.5 pl-10 ${errors.email ? 'form-input-error' : ''}`}
                            isFocused
                            required
                            onChange={(e) => setData('email', e.target.value)}
                        />
                    </div>
                    <InputError message={errors.email} />
                </div>

                <PrimaryButton className="btn-lg w-full" disabled={processing}>
                    {processing ? 'Mengirim tautan…' : 'Kirim Tautan Reset Sandi'}
                </PrimaryButton>

                <div className="text-center">
                    <Link href={route('login')} className="link inline-flex items-center gap-1.5 text-xs">
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Kembali ke halaman masuk
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
