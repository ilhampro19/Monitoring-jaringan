import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import InputError from '@/Components/InputError';
import PageHeader from '@/Components/PageHeader';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Server } from 'lucide-react';

export default function Edit({ device }) {
    const { data, setData, put, processing, errors } = useForm({
        name: device.name || '',
        ip_address: device.ip_address || '',
        mac_address: device.mac_address || '',
        device_type: device.device_type || 'router',
        location: device.location || '',
        check_interval: device.check_interval || 60,
        description: device.description || '',
    });

    const submit = (e) => {
        e.preventDefault();
        put(route('devices.update', device.id));
    };

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={Server}
                    title={`Ubah Perangkat: ${device.name}`}
                    description="Perbarui parameter dan konfigurasi pemantauan node"
                    actions={
                        <Link href={route('devices.show', device.id)} className="btn btn-sm btn-secondary">
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            Kembali
                        </Link>
                    }
                />
            }
        >
            <Head title={`Ubah ${device.name}`} />

            <div className="max-w-2xl">
                <form onSubmit={submit} className="card overflow-hidden">
                    <div className="card-header">
                        <div>
                            <h2 className="section-title">Konfigurasi Perangkat</h2>
                            <p className="section-subtitle">Ubah rincian host dan interval pengecekan ICMP</p>
                        </div>
                    </div>

                    <div className="card-body space-y-5">
                        <div>
                            <label htmlFor="name" className="form-label form-label-required">Nama perangkat</label>
                            <input
                                id="name"
                                type="text"
                                value={data.name}
                                className={`form-input ${errors.name ? 'form-input-error' : ''}`}
                                onChange={(e) => setData('name', e.target.value)}
                                required
                            />
                            <InputError message={errors.name} />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="ip_address" className="form-label form-label-required">Alamat IP</label>
                                <input
                                    id="ip_address"
                                    type="text"
                                    value={data.ip_address}
                                    className={`form-input font-mono ${errors.ip_address ? 'form-input-error' : ''}`}
                                    onChange={(e) => setData('ip_address', e.target.value)}
                                    required
                                />
                                <InputError message={errors.ip_address} />
                            </div>

                            <div>
                                <label htmlFor="mac_address" className="form-label">
                                    MAC Address <span className="font-normal text-slate-400">(opsional)</span>
                                </label>
                                <input
                                    id="mac_address"
                                    type="text"
                                    value={data.mac_address}
                                    className={`form-input font-mono ${errors.mac_address ? 'form-input-error' : ''}`}
                                    onChange={(e) => setData('mac_address', e.target.value)}
                                />
                                <InputError message={errors.mac_address} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="device_type" className="form-label form-label-required">Tipe perangkat</label>
                                <select
                                    id="device_type"
                                    value={data.device_type}
                                    onChange={(e) => setData('device_type', e.target.value)}
                                    className={`form-select ${errors.device_type ? 'form-input-error' : ''}`}
                                    required
                                >
                                    <option value="router">Router</option>
                                    <option value="switch">Switch</option>
                                    <option value="server">Server</option>
                                    <option value="access_point">Access Point</option>
                                    <option value="firewall">Firewall</option>
                                    <option value="workstation">Workstation</option>
                                    <option value="other">Lainnya</option>
                                </select>
                                <InputError message={errors.device_type} />
                            </div>

                            <div>
                                <label htmlFor="check_interval" className="form-label form-label-required">Interval ping (detik)</label>
                                <input
                                    id="check_interval"
                                    type="number"
                                    min="5"
                                    max="3600"
                                    value={data.check_interval}
                                    className={`form-input ${errors.check_interval ? 'form-input-error' : ''}`}
                                    onChange={(e) => setData('check_interval', parseInt(e.target.value, 10))}
                                    required
                                />
                                <InputError message={errors.check_interval} />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="location" className="form-label">Lokasi fisik / gedung</label>
                            <input
                                id="location"
                                type="text"
                                value={data.location}
                                className={`form-input ${errors.location ? 'form-input-error' : ''}`}
                                onChange={(e) => setData('location', e.target.value)}
                            />
                            <InputError message={errors.location} />
                        </div>

                        <div>
                            <label htmlFor="description" className="form-label">Deskripsi & catatan teknis</label>
                            <textarea
                                id="description"
                                rows={3}
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                className={`form-textarea resize-none ${errors.description ? 'form-input-error' : ''}`}
                            />
                            <InputError message={errors.description} />
                        </div>
                    </div>

                    <div className="card-footer">
                        <Link href={route('devices.show', device.id)} className="btn btn-secondary">
                            Batal
                        </Link>
                        <button type="submit" disabled={processing} className="btn btn-primary">
                            {processing ? 'Menyimpan…' : 'Simpan Perubahan'}
                        </button>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
