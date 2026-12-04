import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import EmptyState from '@/Components/EmptyState';
import InputError from '@/Components/InputError';
import Modal from '@/Components/Modal';
import PageHeader from '@/Components/PageHeader';
import { Head, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Bell,
    CheckCircle2,
    Clock,
    Globe,
    Mail,
    MessageSquare,
    Plus,
    Radio,
    Send,
    XCircle,
} from 'lucide-react';

const CHANNEL_STYLE = {
    telegram: { icon: Send, iconCls: 'text-sky-600', badge: 'badge-info', label: 'Telegram' },
    whatsapp: { icon: MessageSquare, iconCls: 'text-emerald-600', badge: 'badge-success', label: 'WhatsApp' },
    email: { icon: Mail, iconCls: 'text-primary-700', badge: 'badge-primary', label: 'Email' },
    webhook: { icon: Globe, iconCls: 'text-gold-700', badge: 'badge-gold', label: 'Webhook' },
};

export default function Index({ channels = [], logs = [] }) {
    const { auth } = usePage().props;
    const user = auth.user;

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [testingId, setTestingId] = useState(null);

    const { data, setData, post, processing, errors, reset } = useForm({
        channel_name: '',
        channel_type: 'telegram',
        destination_target: '',
    });

    const { post: postTest, processing: testProcessing } = useForm();

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('notifications.store'), {
            onSuccess: () => {
                setIsAddModalOpen(false);
                reset();
            },
        });
    };

    const handleTestSend = (channelId) => {
        setTestingId(channelId);
        postTest(route('notifications.test', channelId), {
            onFinish: () => setTestingId(null),
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={Bell}
                    title="Kanal Notifikasi"
                    description="Konfigurasi saluran peringatan otomatis dan riwayat pengiriman notifikasi gangguan"
                    actions={
                        ['admin', 'technician'].includes(user.role) && (
                            <button type="button" onClick={() => setIsAddModalOpen(true)} className="btn btn-sm btn-primary">
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                Tambah Kanal
                            </button>
                        )
                    }
                />
            }
        >
            <Head title="Kanal Notifikasi" />

            <div className="space-y-6">
                {/* Daftar Saluran */}
                <section>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="section-title flex items-center gap-2">
                            <Radio className="h-4 w-4 text-primary-700" aria-hidden="true" />
                            Saluran Aktif ({channels.length})
                        </h2>
                        <span className="text-xs text-slate-500">Siaga insiden 24/7</span>
                    </div>

                    {channels.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {channels.map((ch) => {
                                const style = CHANNEL_STYLE[ch.channel_type] ?? CHANNEL_STYLE.webhook;
                                const Icon = style.icon;

                                return (
                                    <article key={ch.id} className="card flex flex-col justify-between p-5 transition hover:border-slate-300">
                                        <div>
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                                                        <Icon className={`h-5 w-5 ${style.iconCls}`} aria-hidden="true" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-sm font-semibold text-slate-900">{ch.channel_name}</h3>
                                                        <span className={`badge mt-1 ${style.badge}`}>{style.label}</span>
                                                    </div>
                                                </div>
                                                <span className="badge badge-success">Aktif</span>
                                            </div>

                                            <div className="mt-4 border-t border-slate-100 pt-3">
                                                <p className="eyebrow">Tujuan / Target</p>
                                                <p className="mt-1 truncate font-mono text-xs font-semibold text-slate-800" title={ch.destination_target}>
                                                    {ch.destination_target}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3">
                                            <span className="font-mono text-xs text-slate-400">#{ch.id}</span>
                                            <button
                                                type="button"
                                                onClick={() => handleTestSend(ch.id)}
                                                disabled={testProcessing && testingId === ch.id}
                                                className="btn btn-sm btn-secondary"
                                            >
                                                <Send className={`h-3.5 w-3.5 text-primary-600 ${testingId === ch.id ? 'animate-spin' : ''}`} aria-hidden="true" />
                                                {testingId === ch.id ? 'Mengirim…' : 'Uji Kirim'}
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="card">
                            <EmptyState
                                icon={Bell}
                                title="Belum ada kanal notifikasi"
                                description="Tambahkan Telegram Bot, WhatsApp Gateway, Email, atau Webhook untuk menerima peringatan otomatis."
                            />
                        </div>
                    )}
                </section>

                {/* Riwayat Pengiriman */}
                <section className="card overflow-hidden">
                    <div className="card-header">
                        <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-primary-700" aria-hidden="true" />
                            <div>
                                <h2 className="section-title">Riwayat Pengiriman Notifikasi (15 Terakhir)</h2>
                                <p className="section-subtitle">Jejak audit transmisi pesan darurat ke tim teknis dan pimpinan</p>
                            </div>
                        </div>
                    </div>

                    {logs.length > 0 ? (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Waktu Transmisi</th>
                                        <th scope="col">Kanal</th>
                                        <th scope="col">Insiden / Pesan</th>
                                        <th scope="col">Status</th>
                                        <th scope="col">Respon Gateway</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {logs.map((log) => {
                                        let payload = null;
                                        try {
                                            payload = typeof log.response_payload === 'string' ? JSON.parse(log.response_payload) : log.response_payload;
                                        } catch {
                                            payload = null;
                                        }

                                        return (
                                            <tr key={log.id}>
                                                <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-600">
                                                    {log.dispatched_at ? new Date(log.dispatched_at).toLocaleString('id-ID') : '—'}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    <p className="text-sm font-semibold text-slate-900">{log.channel_name || 'Kanal Terhapus'}</p>
                                                    <span className="font-mono text-[11px] uppercase text-slate-400">{log.channel_type}</span>
                                                </td>
                                                <td className="text-sm font-medium text-slate-800">
                                                    {log.alert_title || 'Uji Coba Transmisi Kanal NOC'}
                                                </td>
                                                <td className="whitespace-nowrap">
                                                    {log.status === 'sent' ? (
                                                        <span className="badge badge-success">
                                                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                                            Berhasil
                                                        </span>
                                                    ) : (
                                                        <span className="badge badge-danger">
                                                            <XCircle className="h-3 w-3" aria-hidden="true" />
                                                            Gagal
                                                        </span>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className="code-chip max-w-md truncate">
                                                        {payload?.message || log.response_payload || 'OK (200)'}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <EmptyState
                            icon={Send}
                            title="Belum ada riwayat pengiriman"
                            description='Klik "Uji Kirim" pada salah satu kanal di atas untuk menguji transmisi.'
                        />
                    )}
                </section>
            </div>

            <Modal show={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} maxWidth="md">
                <form onSubmit={handleSubmit} className="p-6">
                    <div className="mb-5 border-b border-slate-100 pb-4">
                        <h3 className="text-base font-bold text-slate-900">Tambah Kanal Notifikasi</h3>
                        <p className="mt-0.5 text-xs text-slate-500">Hubungkan bot atau gateway siaga insiden jaringan</p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label htmlFor="channel_name" className="form-label form-label-required">Nama kanal</label>
                            <input
                                id="channel_name"
                                type="text"
                                value={data.channel_name}
                                onChange={(e) => setData('channel_name', e.target.value)}
                                placeholder="Contoh: Telegram Siaga NOC Itjen"
                                className="form-input"
                                required
                            />
                            <InputError message={errors.channel_name} />
                        </div>

                        <div>
                            <label htmlFor="channel_type" className="form-label form-label-required">Jenis kanal</label>
                            <select
                                id="channel_type"
                                value={data.channel_type}
                                onChange={(e) => setData('channel_type', e.target.value)}
                                className="form-select"
                            >
                                <option value="telegram">Telegram Bot (@bot / Channel ID)</option>
                                <option value="whatsapp">WhatsApp Gateway (Nomor / Grup WA)</option>
                                <option value="email">Email Kedinasan (SMTP / Distribusi)</option>
                                <option value="webhook">Webhook API Endpoint (HTTP POST)</option>
                            </select>
                            <InputError message={errors.channel_type} />
                        </div>

                        <div>
                            <label htmlFor="destination_target" className="form-label form-label-required">Target tujuan</label>
                            <input
                                id="destination_target"
                                type="text"
                                value={data.destination_target}
                                onChange={(e) => setData('destination_target', e.target.value)}
                                placeholder="Contoh: @itjen_noc_bot atau +628123456789"
                                className="form-input"
                                required
                            />
                            <InputError message={errors.destination_target} />
                            <p className="form-hint">Masukkan username bot, tautan webhook, email, atau nomor telepon penerima.</p>
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
                        <button type="button" onClick={() => setIsAddModalOpen(false)} className="btn btn-secondary">
                            Batal
                        </button>
                        <button type="submit" disabled={processing} className="btn btn-primary">
                            {processing ? 'Menyimpan…' : 'Simpan Kanal'}
                        </button>
                    </div>
                </form>
            </Modal>
        </AuthenticatedLayout>
    );
}
