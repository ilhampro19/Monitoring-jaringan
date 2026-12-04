import PrimaryButton from '@/Components/PrimaryButton';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';

export default function VerifyEmail({ status }) {
    const { post, processing } = useForm({});

    const submit = (e) => {
        e.preventDefault();
        post(route('verification.send'));
    };

    return (
        <GuestLayout
            title="Verifikasi Alamat Email"
            description="Sebelum memulai, silakan verifikasi email kedinasan Anda melalui tautan yang telah kami kirim. Jika belum diterima, Anda dapat meminta tautan baru."
        >
            <Head title="Verifikasi Email" />

            {status === 'verification-link-sent' && (
                <div className="alert alert-success mb-5">
                    Tautan verifikasi baru telah dikirim ke alamat email yang Anda daftarkan.
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <PrimaryButton className="btn-lg w-full" disabled={processing}>
                    {processing ? 'Mengirim…' : 'Kirim Ulang Email Verifikasi'}
                </PrimaryButton>

                <div className="text-center">
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="link text-xs"
                    >
                        Keluar dari akun
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
