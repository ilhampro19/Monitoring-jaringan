import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import EmptyState from '@/Components/EmptyState';
import Modal from '@/Components/Modal';
import PageHeader from '@/Components/PageHeader';
import TicketDetailModal from '@/Components/Modules/TicketDetailModal';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    CheckCircle2,
    Plus,
    Printer,
    Ticket,
    User,
    Wrench,
} from 'lucide-react';

export default function Index({
    tickets,
    filters,
    prefill,
    devices,
    categories,
    priorities,
    technicians,
    openCount,
    resolvedCount,
    ticketDetails = {},
}) {
    const { auth } = usePage().props;
    const user = auth.user;

    const [isCreateOpen, setIsCreateOpen] = useState(Boolean(prefill?.title));
    const [resolveTicket, setResolveTicket] = useState(null);
    const [detailTicket, setDetailTicket] = useState(null);

    const createForm = useForm({
        title: prefill?.title || '',
        description: prefill?.description || '',
        device_id: prefill?.device_id || '',
        alert_id: prefill?.alert_id || '',
        category_id: categories[0]?.id || '',
        priority_id: priorities[0]?.id || '',
        assigned_to: technicians[0]?.id || '',
    });

    const resolveForm = useForm({
        root_cause: '',
        action_taken: '',
        preventive_recommendation: '',
    });

    const handleCreateSubmit = (e) => {
        e.preventDefault();
        createForm.post(route('tickets.store'), {
            onSuccess: () => {
                setIsCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const handleResolveSubmit = (e) => {
        e.preventDefault();
        if (!resolveTicket) {
            return;
        }
        resolveForm.patch(route('tickets.resolve', resolveTicket.id), {
            onSuccess: () => {
                setResolveTicket(null);
                resolveForm.reset();
            },
        });
    };

    const handleFilterChange = (status, priority) => {
        router.get(
            route('tickets.index'),
            {
                status: status !== 'all' ? status : undefined,
                priority: priority !== 'all' ? priority : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={Ticket}
                    title="Tiket Gangguan"
                    description="Penugasan teknisi, investigasi akar masalah, dan penyelesaian insiden jaringan"
                    actions={
                        ['admin', 'technician'].includes(user.role) && (
                            <button type="button" onClick={() => setIsCreateOpen(true)} className="btn btn-sm btn-primary">
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                Buat Tiket Baru
                            </button>
                        )
                    }
                />
            }
        >
            <Head title="Tiket Gangguan" />

            <div className="space-y-6">
                {/* Kartu Filter Status */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <button
                        type="button"
                        onClick={() => handleFilterChange('all', filters.priority)}
                        className={`card p-5 text-left transition ${
                            filters.status === 'all' ? 'border-primary-500 ring-2 ring-primary-500/20' : 'hover:border-slate-300'
                        }`}
                    >
                        <p className="eyebrow">Total Tiket Masuk</p>
                        <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">{tickets.total}</p>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleFilterChange('Open', filters.priority)}
                        className={`card p-5 text-left transition ${
                            filters.status === 'Open' ? 'border-red-500 ring-2 ring-red-500/20' : 'hover:border-slate-300'
                        }`}
                    >
                        <p className="eyebrow">Dalam Pengerjaan</p>
                        <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-600">{openCount}</p>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleFilterChange('Resolved', filters.priority)}
                        className={`card p-5 text-left transition ${
                            filters.status === 'Resolved' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'hover:border-slate-300'
                        }`}
                    >
                        <p className="eyebrow">Tuntas Diselesaikan</p>
                        <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-600">{resolvedCount}</p>
                    </button>
                </div>

                {/* Daftar Tiket */}
                <section className="card overflow-hidden">
                    {tickets.data.length > 0 ? (
                        <div className="table-wrapper">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th scope="col">No. Tiket & Masalah</th>
                                        <th scope="col">Perangkat Terkait</th>
                                        <th scope="col">Prioritas</th>
                                        <th scope="col">Teknisi</th>
                                        <th scope="col">Status</th>
                                        <th scope="col" className="text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {tickets.data.map((ticket) => {
                                        const isResolved = ticket.status_name === 'Resolved';
                                        const priorityBadge = ticket.priority_color === 'red'
                                            ? 'badge-danger'
                                            : ticket.priority_color === 'amber'
                                                ? 'badge-warning'
                                                : 'badge-primary';

                                        return (
                                            <tr key={ticket.id}>
                                                <td>
                                                    <span className="code-chip font-semibold text-primary-700">{ticket.ticket_number}</span>
                                                    <p className="mt-1 font-semibold text-slate-900">{ticket.title}</p>
                                                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{ticket.description}</p>
                                                    <span className="mt-1 inline-block text-[11px] text-slate-400">
                                                        Diterbitkan: {new Date(ticket.created_at).toLocaleString('id-ID')}
                                                    </span>
                                                </td>

                                                <td className="whitespace-nowrap text-xs">
                                                    {ticket.device_name ? (
                                                        <div>
                                                            <p className="font-semibold text-slate-900">{ticket.device_name}</p>
                                                            <p className="font-mono text-[11px] text-slate-400">{ticket.device_ip}</p>
                                                        </div>
                                                    ) : (
                                                        <span className="italic text-slate-400">Umum / ISP</span>
                                                    )}
                                                </td>

                                                <td className="whitespace-nowrap">
                                                    <span className={`badge ${priorityBadge}`}>{ticket.priority_name || 'Normal'}</span>
                                                </td>

                                                <td className="whitespace-nowrap text-xs">
                                                    <div className="flex items-center gap-1.5">
                                                        <User className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                                                        <span className="font-medium text-slate-800">
                                                            {ticket.technician_name || 'Belum ditugaskan'}
                                                        </span>
                                                    </div>
                                                </td>

                                                <td className="whitespace-nowrap">
                                                    <span className={`badge ${isResolved ? 'badge-success' : 'badge-warning'}`}>
                                                        {isResolved ? 'Selesai' : ticket.status_name}
                                                    </span>
                                                </td>

                                                <td className="whitespace-nowrap text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button type="button" onClick={() => setDetailTicket(ticket)} className="btn btn-sm btn-secondary">
                                                            Detail
                                                        </button>

                                                        <a
                                                            href={route('tickets.print', ticket.id)}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="btn btn-sm btn-ghost"
                                                            title="Cetak Berita Acara Resmi"
                                                        >
                                                            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                                                            Cetak BA
                                                        </a>

                                                        {!isResolved && ['admin', 'technician'].includes(user.role) ? (
                                                            <button type="button" onClick={() => setResolveTicket(ticket)} className="btn btn-sm btn-success">
                                                                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                                                                Input Solusi
                                                            </button>
                                                        ) : isResolved ? (
                                                            <span className="inline-flex items-center gap-1 px-2 text-xs font-semibold text-emerald-600">
                                                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                                                Tuntas
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <EmptyState
                            icon={Ticket}
                            title="Tidak ada tiket gangguan"
                            description="Belum ada tiket gangguan pada filter yang dipilih."
                        />
                    )}

                    {tickets.links && tickets.links.length > 3 && (
                        <nav className="flex items-center justify-center gap-1 border-t border-slate-100 px-5 py-4" aria-label="Navigasi halaman">
                            {tickets.links.map((link, i) => (
                                <Link
                                    key={i}
                                    href={link.url || '#'}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                                        link.active
                                            ? 'bg-primary-700 text-white shadow-sm'
                                            : link.url
                                                ? 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                : 'cursor-not-allowed text-slate-300'
                                    }`}
                                />
                            ))}
                        </nav>
                    )}
                </section>
            </div>

            {/* Modal Buat Tiket */}
            <Modal show={isCreateOpen} onClose={() => setIsCreateOpen(false)} maxWidth="lg">
                <form onSubmit={handleCreateSubmit} className="p-6">
                    <div className="mb-5 border-b border-slate-100 pb-4">
                        <h3 className="text-base font-bold text-slate-900">Terbitkan Tiket Gangguan Baru</h3>
                        <p className="mt-0.5 text-xs text-slate-500">Delegasikan penanganan insiden jaringan kepada teknisi lapangan.</p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label htmlFor="ticket_title" className="form-label form-label-required">Judul gangguan</label>
                            <input
                                id="ticket_title"
                                type="text"
                                required
                                value={createForm.data.title}
                                onChange={(e) => createForm.setData('title', e.target.value)}
                                placeholder="Contoh: Router Ruang Server tidak merespons"
                                className="form-input"
                            />
                        </div>

                        <div>
                            <label htmlFor="ticket_device" className="form-label">Perangkat terkait (opsional)</label>
                            <select
                                id="ticket_device"
                                value={createForm.data.device_id}
                                onChange={(e) => createForm.setData('device_id', e.target.value)}
                                className="form-select"
                            >
                                <option value="">— Umum / ISP —</option>
                                {devices.map((d) => (
                                    <option key={d.id} value={d.id}>{d.name} ({d.ip_address})</option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div>
                                <label htmlFor="ticket_priority" className="form-label">Prioritas</label>
                                <select
                                    id="ticket_priority"
                                    value={createForm.data.priority_id}
                                    onChange={(e) => createForm.setData('priority_id', e.target.value)}
                                    className="form-select"
                                >
                                    {priorities.map((p) => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label htmlFor="ticket_assignee" className="form-label">Tugaskan ke teknisi</label>
                                <select
                                    id="ticket_assignee"
                                    value={createForm.data.assigned_to}
                                    onChange={(e) => createForm.setData('assigned_to', e.target.value)}
                                    className="form-select"
                                >
                                    <option value="">— Pilih teknisi —</option>
                                    {technicians.map((t) => (
                                        <option key={t.id} value={t.id}>{t.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="ticket_description" className="form-label form-label-required">Deskripsi & indikasi gangguan</label>
                            <textarea
                                id="ticket_description"
                                required
                                rows={3}
                                value={createForm.data.description}
                                onChange={(e) => createForm.setData('description', e.target.value)}
                                placeholder="Jelaskan detail anomali, kode error, atau laporan pegawai…"
                                className="form-textarea"
                            />
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
                        <button type="button" onClick={() => setIsCreateOpen(false)} className="btn btn-secondary">
                            Batal
                        </button>
                        <button type="submit" disabled={createForm.processing} className="btn btn-primary">
                            {createForm.processing ? 'Menyimpan…' : 'Terbitkan Tiket'}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Modal Input Solusi */}
            <Modal show={Boolean(resolveTicket)} onClose={() => setResolveTicket(null)} maxWidth="lg">
                <form onSubmit={handleResolveSubmit} className="p-6">
                    <div className="mb-5 border-b border-slate-100 pb-4">
                        <h3 className="text-base font-bold text-slate-900">Penyelesaian Tiket & Input Solusi</h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-primary-700">{resolveTicket?.ticket_number}</span> · {resolveTicket?.title}
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <label htmlFor="root_cause" className="form-label form-label-required">Penyebab utama (Root Cause)</label>
                            <input
                                id="root_cause"
                                type="text"
                                required
                                value={resolveForm.data.root_cause}
                                onChange={(e) => resolveForm.setData('root_cause', e.target.value)}
                                placeholder="Contoh: Kabel patch cord rusak / port switch overload"
                                className="form-input"
                            />
                        </div>

                        <div>
                            <label htmlFor="action_taken" className="form-label form-label-required">Tindakan perbaikan</label>
                            <textarea
                                id="action_taken"
                                required
                                rows={3}
                                value={resolveForm.data.action_taken}
                                onChange={(e) => resolveForm.setData('action_taken', e.target.value)}
                                placeholder="Jelaskan langkah teknis: penggantian kabel, restart layanan, konfigurasi port…"
                                className="form-textarea"
                            />
                        </div>

                        <div>
                            <label htmlFor="preventive_recommendation" className="form-label">Rekomendasi pencegahan</label>
                            <textarea
                                id="preventive_recommendation"
                                rows={2}
                                value={resolveForm.data.preventive_recommendation}
                                onChange={(e) => resolveForm.setData('preventive_recommendation', e.target.value)}
                                placeholder="Rekomendasi agar insiden serupa tidak berulang…"
                                className="form-textarea"
                            />
                        </div>
                    </div>

                    <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
                        <button type="button" onClick={() => setResolveTicket(null)} className="btn btn-secondary">
                            Batal
                        </button>
                        <button type="submit" disabled={resolveForm.processing} className="btn btn-success">
                            {resolveForm.processing ? 'Menyimpan…' : 'Simpan & Selesaikan'}
                        </button>
                    </div>
                </form>
            </Modal>

            <TicketDetailModal
                ticket={detailTicket}
                details={ticketDetails}
                onClose={() => setDetailTicket(null)}
            />
        </AuthenticatedLayout>
    );
}
