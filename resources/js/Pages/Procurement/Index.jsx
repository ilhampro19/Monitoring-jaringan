import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ConfirmDialog from '@/Components/ConfirmDialog';
import EmptyState from '@/Components/EmptyState';
import Modal from '@/Components/Modal';
import PageHeader from '@/Components/PageHeader';
import StatCard from '@/Components/StatCard';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Check,
    CheckCircle2,
    ClipboardCheck,
    Clock,
    DollarSign,
    Plus,
    X,
} from 'lucide-react';

const PRIORITY_MAP = {
    urgent: { label: 'Mendesak', badge: 'badge-danger' },
    high: { label: 'Tinggi', badge: 'badge-warning' },
    medium: { label: 'Sedang', badge: 'badge-primary' },
};

export default function Index({ recommendations, devices, stats }) {
    const { auth } = usePage().props;
    const user = auth.user;

    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [confirmState, setConfirmState] = useState({
        show: false,
        title: '',
        message: '',
        type: 'danger',
        confirmText: 'Konfirmasi',
        onConfirm: () => {},
        processing: false,
    });

    const form = useForm({
        device_id: devices[0]?.id || '',
        proposed_fiscal_year: new Date().getFullYear() + 1,
        estimated_cost: '',
        priority: 'high',
        justification_reason: '',
    });

    const handleCreateSubmit = (e) => {
        e.preventDefault();
        form.post(route('procurement.store'), {
            onSuccess: () => {
                setIsCreateOpen(false);
                form.reset();
            },
        });
    };

    const handleApprove = (id) => {
        setConfirmState({
            show: true,
            title: 'Persetujuan Usulan Peremajaan BMN',
            message: 'Apakah Anda yakin ingin menyetujui usulan peremajaan perangkat BMN ini untuk dialokasikan pada tahun anggaran mendatang?',
            type: 'success',
            confirmText: 'Ya, Setujui Usulan',
            onConfirm: () => {
                setConfirmState((prev) => ({ ...prev, processing: true }));
                router.patch(route('procurement.approve', id), {}, {
                    onFinish: () => setConfirmState((prev) => ({ ...prev, show: false, processing: false })),
                });
            },
        });
    };

    const handleReject = (id) => {
        setConfirmState({
            show: true,
            title: 'Penolakan / Penundaan Usulan BMN',
            message: 'Apakah Anda yakin ingin menolak atau menunda usulan pengadaan perangkat BMN ini?',
            type: 'danger',
            confirmText: 'Tolak Usulan',
            onConfirm: () => {
                setConfirmState((prev) => ({ ...prev, processing: true }));
                router.patch(route('procurement.reject', id), {}, {
                    onFinish: () => setConfirmState((prev) => ({ ...prev, show: false, processing: false })),
                });
            },
        });
    };

    const formatRupiah = (val) =>
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);

    const isLeader = user.role === 'leader';
    const canSubmit = ['admin', 'technician'].includes(user.role);

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={ClipboardCheck}
                    title={isLeader ? 'Persetujuan Pengadaan BMN' : 'Usulan Peremajaan Perangkat'}
                    description="Alur disposisi peremajaan perangkat jaringan usang menuju persetujuan Pimpinan (Irjen)"
                    actions={
                        canSubmit && (
                            <button type="button" onClick={() => setIsCreateOpen(true)} className="btn btn-sm btn-primary">
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                Ajukan Usulan Baru
                            </button>
                        )
                    }
                />
            }
        >
            <Head title="Pengadaan & Peremajaan BMN" />

            <div className="space-y-6">
                {/* Ringkasan KPI */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatCard
                        label="Menunggu Persetujuan Irjen"
                        value={`${stats.pending_count} Usulan`}
                        sub="Perlu peninjauan & disposisi pimpinan"
                        subTone="warning"
                        icon={Clock}
                        tone="warning"
                    />
                    <StatCard
                        label="Disetujui Irjen"
                        value={`${stats.approved_count} Usulan`}
                        sub="Masuk rencana DIPA tahun anggaran"
                        subTone="success"
                        icon={CheckCircle2}
                        tone="success"
                    />
                    <StatCard
                        label="Estimasi Anggaran Disetujui"
                        value={formatRupiah(stats.total_approved_cost)}
                        sub="Rencana Kebutuhan BMN TIK"
                        icon={DollarSign}
                        tone="gold"
                    />
                </div>

                {/* Tabel Usulan */}
                <section className="card overflow-hidden">
                    {recommendations.data.length > 0 ? (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Perangkat Diusulkan</th>
                                        <th scope="col">Tahun Anggaran</th>
                                        <th scope="col">Prioritas</th>
                                        <th scope="col" className="text-right">Estimasi Biaya</th>
                                        <th scope="col">Justifikasi</th>
                                        <th scope="col">Status</th>
                                        {isLeader && <th scope="col" className="text-right">Keputusan Irjen</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {recommendations.data.map((item) => {
                                        const isPending = item.status === 'pending_review';
                                        const isApproved = item.status === 'approved_by_irjen';
                                        const prio = PRIORITY_MAP[item.priority] ?? { label: item.priority, badge: 'badge-neutral' };

                                        return (
                                            <tr key={item.id}>
                                                <td>
                                                    <p className="font-semibold text-slate-900">{item.device_name}</p>
                                                    <p className="font-mono text-xs text-slate-400">{item.device_ip}</p>
                                                    <span className="text-[11px] text-slate-500">
                                                        Kode BMN: {item.bmn_code || '3.05.02.01.001'} (TA {item.old_bmn_year || '2023'})
                                                    </span>
                                                </td>

                                                <td className="whitespace-nowrap font-semibold text-slate-800">
                                                    TA {item.proposed_fiscal_year}
                                                </td>

                                                <td className="whitespace-nowrap">
                                                    <span className={`badge ${prio.badge}`}>{prio.label}</span>
                                                </td>

                                                <td className="whitespace-nowrap text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                                                    {formatRupiah(item.estimated_cost)}
                                                </td>

                                                <td className="max-w-xs text-xs text-slate-600">
                                                    <p className="line-clamp-2">{item.justification_reason}</p>
                                                    <span className="mt-1 block text-[11px] text-slate-400">
                                                        Pengusul: {item.submitter_name}
                                                    </span>
                                                </td>

                                                <td className="whitespace-nowrap">
                                                    <span className={`badge ${isApproved ? 'badge-success' : isPending ? 'badge-warning' : 'badge-danger'}`}>
                                                        {isApproved ? 'Disetujui Irjen' : isPending ? 'Menunggu Tinjauan' : 'Ditolak / Ditunda'}
                                                    </span>
                                                </td>

                                                {isLeader && (
                                                    <td className="whitespace-nowrap text-right">
                                                        {isPending ? (
                                                            <div className="flex items-center justify-end gap-1.5">
                                                                <button type="button" onClick={() => handleApprove(item.id)} className="btn btn-sm btn-success">
                                                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    Setujui
                                                                </button>
                                                                <button type="button" onClick={() => handleReject(item.id)} className="btn btn-sm btn-danger-soft">
                                                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                                                    Tolak
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="text-xs text-slate-400">Selesai diputuskan</span>
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <EmptyState
                            icon={ClipboardCheck}
                            title="Belum ada usulan peremajaan"
                            description="Usulan pengadaan atau peremajaan perangkat BMN yang diajukan akan muncul di sini."
                        />
                    )}
                </section>
            </div>

            {/* Modal Ajukan Usulan */}
            <Modal show={isCreateOpen} onClose={() => setIsCreateOpen(false)} maxWidth="lg">
                <form onSubmit={handleCreateSubmit} className="p-6">
                    <div className="mb-5 border-b border-slate-100 pb-4">
                        <h3 className="text-base font-bold text-slate-900">Ajukan Usulan Peremajaan Perangkat</h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Usulan akan diteruskan kepada Pimpinan (Irjen) untuk persetujuan anggaran tahun mendatang.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label htmlFor="proc_device" className="form-label form-label-required">Perangkat yang diusulkan</label>
                            <select
                                id="proc_device"
                                required
                                value={form.data.device_id}
                                onChange={(e) => form.setData('device_id', e.target.value)}
                                className="form-select"
                            >
                                {devices.map((d) => (
                                    <option key={d.id} value={d.id}>{d.name} ({d.ip_address})</option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="proc_year" className="form-label form-label-required">Tahun anggaran</label>
                                <input
                                    id="proc_year"
                                    type="number"
                                    required
                                    value={form.data.proposed_fiscal_year}
                                    onChange={(e) => form.setData('proposed_fiscal_year', e.target.value)}
                                    className="form-input"
                                />
                            </div>

                            <div>
                                <label htmlFor="proc_priority" className="form-label">Tingkat urgensi</label>
                                <select
                                    id="proc_priority"
                                    value={form.data.priority}
                                    onChange={(e) => form.setData('priority', e.target.value)}
                                    className="form-select"
                                >
                                    <option value="urgent">Mendesak (Kritis / Sering Down)</option>
                                    <option value="high">Tinggi (Umur BMN &gt; 5 Tahun)</option>
                                    <option value="medium">Sedang (Peningkatan Kapasitas)</option>
                                </select>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="proc_cost" className="form-label form-label-required">Estimasi anggaran (Rp)</label>
                            <input
                                id="proc_cost"
                                type="number"
                                required
                                placeholder="Contoh: 45000000"
                                value={form.data.estimated_cost}
                                onChange={(e) => form.setData('estimated_cost', e.target.value)}
                                className="form-input font-mono"
                            />
                            {form.data.estimated_cost && !Number.isNaN(Number(form.data.estimated_cost)) && Number(form.data.estimated_cost) > 0 && (
                                <p className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                                    Terbaca: <span className="badge badge-primary font-mono">{formatRupiah(form.data.estimated_cost)}</span>
                                </p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="proc_reason" className="form-label form-label-required">Alasan justifikasi teknis</label>
                            <textarea
                                id="proc_reason"
                                required
                                rows={3}
                                placeholder="Jelaskan frekuensi kerusakan, kelangkaan suku cadang, keterbatasan kapasitas, dsb…"
                                value={form.data.justification_reason}
                                onChange={(e) => form.setData('justification_reason', e.target.value)}
                                className="form-textarea"
                            />
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
                        <button type="button" onClick={() => setIsCreateOpen(false)} className="btn btn-secondary">
                            Batal
                        </button>
                        <button type="submit" disabled={form.processing} className="btn btn-primary">
                            {form.processing ? 'Mengirim…' : 'Kirim Usulan ke Pimpinan'}
                        </button>
                    </div>
                </form>
            </Modal>

            <ConfirmDialog
                show={confirmState.show}
                title={confirmState.title}
                message={confirmState.message}
                type={confirmState.type}
                confirmText={confirmState.confirmText}
                onConfirm={confirmState.onConfirm}
                onClose={() => setConfirmState((prev) => ({ ...prev, show: false }))}
                processing={confirmState.processing}
            />
        </AuthenticatedLayout>
    );
}
