import Modal from '@/Components/Modal';
import { useForm, usePage } from '@inertiajs/react';
import { Clock, MessageSquare, Paperclip, Star, X } from 'lucide-react';

export default function TicketDetailModal({ ticket, details = {}, onClose }) {
    const { auth } = usePage().props;
    const role = auth.user.role;
    const canOperate = ['admin', 'technician'].includes(role);
    const canReview = ['admin', 'auditor', 'leader'].includes(role);

    const commentForm = useForm({ comment: '', is_internal_only: true });
    const workLogForm = useForm({ minutes_spent: 30, work_summary: '' });
    const attachForm = useForm({ attachment: null });
    const feedbackForm = useForm({ rating_stars: 5, feedback_notes: '' });

    if (!ticket) {
        return null;
    }

    const comments = details.comments?.[ticket.id] || [];
    const attachments = details.attachments?.[ticket.id] || [];
    const workLogs = details.workLogs?.[ticket.id] || [];
    const feedbacks = details.feedbacks?.[ticket.id] || [];
    const solutions = details.solutions?.[ticket.id] || [];

    return (
        <Modal show={Boolean(ticket)} onClose={onClose} maxWidth="2xl">
            <div className="max-h-[85vh] space-y-5 overflow-y-auto p-6">
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                        <span className="code-chip font-semibold text-primary-700">{ticket.ticket_number}</span>
                        <h3 className="mt-1.5 text-base font-bold text-slate-900">{ticket.title}</h3>
                        <p className="mt-1 text-sm text-slate-600">{ticket.description}</p>
                    </div>
                    <button type="button" onClick={onClose} className="btn-icon" aria-label="Tutup detail tiket">
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {solutions.length > 0 && (
                    <div className="alert alert-success flex-col items-stretch gap-1">
                        <p className="font-semibold">Solusi & Akar Masalah ({solutions[0].resolved_by_name})</p>
                        <p className="text-xs"><strong>Akar Masalah:</strong> {solutions[0].root_cause}</p>
                        <p className="text-xs"><strong>Tindakan:</strong> {solutions[0].action_taken}</p>
                    </div>
                )}

                {/* Komentar */}
                <div className="space-y-2.5">
                    <h4 className="section-title flex items-center gap-1.5">
                        <MessageSquare className="h-4 w-4 text-primary-700" aria-hidden="true" />
                        Diskusi Koordinasi ({comments.length})
                    </h4>
                    <div className="max-h-36 space-y-1.5 overflow-y-auto">
                        {comments.map((c) => (
                            <div key={c.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                                <span className="font-semibold text-slate-900">{c.user_name}</span>:{' '}
                                <span className="text-slate-700">{c.comment}</span>
                            </div>
                        ))}
                    </div>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            commentForm.post(route('tickets.comments.store', ticket.id), { onSuccess: () => commentForm.reset('comment') });
                        }}
                        className="flex gap-2"
                    >
                        <input
                            required
                            placeholder="Tulis catatan koordinasi…"
                            value={commentForm.data.comment}
                            onChange={(e) => commentForm.setData('comment', e.target.value)}
                            className="form-input flex-1 text-xs"
                        />
                        <button type="submit" disabled={commentForm.processing} className="btn btn-sm btn-primary">Kirim</button>
                    </form>
                </div>

                {/* Work Logs & Lampiran */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div className="space-y-2.5">
                        <h4 className="section-title flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-gold-600" aria-hidden="true" />
                            Log Jam Kerja ({workLogs.length})
                        </h4>
                        <div className="space-y-1.5">
                            {workLogs.map((w) => (
                                <div key={w.id} className="rounded-lg border border-gold-200 bg-gold-50/50 p-2.5 text-xs">
                                    <p className="font-semibold text-slate-900">{w.technician_name} · {w.minutes_spent} menit</p>
                                    <p className="text-slate-600">{w.work_summary}</p>
                                </div>
                            ))}
                        </div>
                        {canOperate && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    workLogForm.post(route('tickets.work-logs.store', ticket.id), { onSuccess: () => workLogForm.reset('work_summary') });
                                }}
                                className="space-y-2"
                            >
                                <input type="number" min="1" required placeholder="Durasi (menit)" value={workLogForm.data.minutes_spent} onChange={(e) => workLogForm.setData('minutes_spent', e.target.value)} className="form-input text-xs" />
                                <input required placeholder="Ringkasan pekerjaan" value={workLogForm.data.work_summary} onChange={(e) => workLogForm.setData('work_summary', e.target.value)} className="form-input text-xs" />
                                <button type="submit" disabled={workLogForm.processing} className="btn btn-sm btn-secondary w-full">Catat Jam Kerja</button>
                            </form>
                        )}
                    </div>

                    <div className="space-y-2.5">
                        <h4 className="section-title flex items-center gap-1.5">
                            <Paperclip className="h-4 w-4 text-primary-600" aria-hidden="true" />
                            Lampiran Bukti ({attachments.length})
                        </h4>
                        <div className="space-y-1.5">
                            {attachments.map((a) => (
                                <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                                    <span className="truncate font-medium text-slate-800">{a.original_filename}</span>
                                    <span className="shrink-0 font-mono text-slate-500">{a.file_size_kb} KB</span>
                                </div>
                            ))}
                        </div>
                        {canOperate && (
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    attachForm.post(route('tickets.attachments.store', ticket.id), { forceFormData: true, onSuccess: () => attachForm.reset() });
                                }}
                                className="space-y-2"
                            >
                                <input type="file" required onChange={(e) => attachForm.setData('attachment', e.target.files[0])} className="w-full text-xs text-slate-600" />
                                <button type="submit" disabled={attachForm.processing} className="btn btn-sm btn-secondary w-full">Unggah Bukti</button>
                            </form>
                        )}
                    </div>
                </div>

                {/* Penilaian Auditor / Pimpinan */}
                <div className="space-y-2.5 border-t border-slate-100 pt-4">
                    <h4 className="section-title flex items-center gap-1.5">
                        <Star className="h-4 w-4 text-gold-500" aria-hidden="true" />
                        Penilaian Auditor / Pimpinan ({feedbacks.length})
                    </h4>
                    <div className="space-y-1.5">
                        {feedbacks.map((f) => (
                            <div key={f.id} className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                                <span className="font-bold text-gold-600">{'★'.repeat(f.rating_stars)}</span> ·{' '}
                                <span className="font-semibold text-slate-900">{f.reviewer_name}</span>: {f.feedback_notes || '—'}
                            </div>
                        ))}
                    </div>
                    {canReview && (
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                feedbackForm.post(route('tickets.feedback.store', ticket.id), { onSuccess: () => feedbackForm.reset('feedback_notes') });
                            }}
                            className="flex flex-wrap gap-2 sm:flex-nowrap"
                        >
                            <select value={feedbackForm.data.rating_stars} onChange={(e) => feedbackForm.setData('rating_stars', e.target.value)} className="form-select text-xs sm:w-32">
                                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Bintang</option>)}
                            </select>
                            <input placeholder="Catatan evaluasi…" value={feedbackForm.data.feedback_notes} onChange={(e) => feedbackForm.setData('feedback_notes', e.target.value)} className="form-input flex-1 text-xs" />
                            <button type="submit" disabled={feedbackForm.processing} className="btn btn-sm btn-success">Simpan Penilaian</button>
                        </form>
                    )}
                </div>
            </div>
        </Modal>
    );
}
