import { router, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Plus, RefreshCw, RotateCcw } from 'lucide-react';

export default function SlaExtendedPanel({ year, month, executiveReports = [] }) {
    const { auth } = usePage().props;
    const role = auth.user.role;
    const isAdmin = role === 'admin';
    const isLeader = role === 'leader';
    const canAudit = ['admin', 'auditor', 'leader'].includes(role);

    const targetForm = useForm({ service_name: '', target_uptime_percent: 99.5, max_mttr_minutes: 45, description: '' });
    const reportForm = useForm({
        report_title: `Laporan Evaluasi SLA & Kinerja Jaringan ${month}/${year}`,
        report_type: 'monthly_performance',
        period_start: `${year}-${String(month).padStart(2, '0')}-01`,
        period_end: `${year}-${String(month).padStart(2, '0')}-28`,
    });

    return (
        <div className="space-y-6">
            {canAudit && (
                <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
                    <div>
                        <h3 className="section-title">Kalkulasi SLA & KPI Otomatis dari Telemetri Aktual</h3>
                        <p className="section-subtitle">Hitung ulang persentase uptime, downtime, MTTR tiket, dan kepatuhan BMN langsung dari basis data.</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => router.post(route('sla.recalculate'), { year, month }, { preserveScroll: true })}
                        className="btn btn-sm btn-primary"
                    >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Hitung Ulang SLA & KPI
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {isAdmin && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            targetForm.post(route('sla.targets.store'), { onSuccess: () => targetForm.reset('service_name', 'description') });
                        }}
                        className="card space-y-3 p-5"
                    >
                        <h4 className="section-title">Tambah Standar Target SLA Layanan</h4>
                        <div className="grid grid-cols-2 gap-3">
                            <input required placeholder="Nama layanan (mis. Portal Web Itjen)" value={targetForm.data.service_name} onChange={(e) => targetForm.setData('service_name', e.target.value)} className="form-input col-span-2 text-xs" />
                            <input required type="number" step="0.1" placeholder="Target Uptime (%)" value={targetForm.data.target_uptime_percent} onChange={(e) => targetForm.setData('target_uptime_percent', e.target.value)} className="form-input text-xs" />
                            <input required type="number" placeholder="Maks. MTTR (menit)" value={targetForm.data.max_mttr_minutes} onChange={(e) => targetForm.setData('max_mttr_minutes', e.target.value)} className="form-input text-xs" />
                        </div>
                        <button type="submit" disabled={targetForm.processing} className="btn btn-sm btn-primary">
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Simpan Target SLA
                        </button>
                    </form>
                )}

                {canAudit && (
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            reportForm.post(route('sla.executive-reports.store'));
                        }}
                        className="card space-y-3 p-5"
                    >
                        <h4 className="section-title">Ajukan Laporan Eksekutif ke Irjen</h4>
                        <div className="grid grid-cols-2 gap-3">
                            <input required value={reportForm.data.report_title} onChange={(e) => reportForm.setData('report_title', e.target.value)} className="form-input col-span-2 text-xs" />
                            <input required type="date" value={reportForm.data.period_start} onChange={(e) => reportForm.setData('period_start', e.target.value)} className="form-input text-xs" />
                            <input required type="date" value={reportForm.data.period_end} onChange={(e) => reportForm.setData('period_end', e.target.value)} className="form-input text-xs" />
                        </div>
                        <button type="submit" disabled={reportForm.processing} className="btn btn-sm btn-gold">
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Ajukan Laporan
                        </button>
                    </form>
                )}
            </div>

            {isLeader && executiveReports.some((r) => r.approval_status !== 'approved') && (
                <section className="card border-gold-200 bg-gold-50/50 p-5 space-y-3">
                    <h4 className="section-title text-gold-900">Laporan Eksekutif Menunggu Persetujuan Pimpinan (Irjen)</h4>
                    <div className="space-y-2">
                        {executiveReports.filter((r) => r.approval_status !== 'approved').map((r) => (
                            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gold-200 bg-white p-3 text-sm">
                                <span className="font-semibold text-slate-900">{r.report_title}</span>
                                <div className="flex gap-2">
                                    <button type="button" onClick={() => router.patch(route('sla.executive-reports.review', r.id), { approval_status: 'approved' })} className="btn btn-sm btn-success">
                                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                        Setujui
                                    </button>
                                    <button type="button" onClick={() => router.patch(route('sla.executive-reports.review', r.id), { approval_status: 'revision' })} className="btn btn-sm btn-secondary">
                                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                                        Revisi
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
