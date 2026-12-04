import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import PageHeader from '@/Components/PageHeader';
import SlaExtendedPanel from '@/Components/Modules/SlaExtendedPanel';
import { Head } from '@inertiajs/react';
import {
    Award,
    CheckCircle2,
    FileCheck,
    FileText,
    Printer,
    ShieldCheck,
} from 'lucide-react';

const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export default function Index({ year, month, evaluations, executiveReports, kpis }) {
    return (
        <AuthenticatedLayout
            header={
                <PageHeader
                    icon={FileCheck}
                    title="Audit SLA & Laporan Eksekutif"
                    description="Evaluasi Service Level Agreement, capaian IKU jaringan, dan laporan berkala Pimpinan"
                    badge={<span className="badge badge-gold">{MONTH_NAMES[month - 1]} {year}</span>}
                    actions={
                        <a
                            href={route('sla.print', { year, month })}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-sm btn-primary"
                        >
                            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                            Cetak Laporan Audit (PDF)
                        </a>
                    }
                />
            }
        >
            <Head title="Audit SLA & Laporan Eksekutif" />

            <div className="space-y-6">
                {/* Target & Capaian SLA */}
                <section>
                    <h2 className="section-title mb-3 flex items-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-primary-700" aria-hidden="true" />
                        Target & Capaian Service Level Agreement (SLA)
                    </h2>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {evaluations.map((evalItem) => {
                            const isPassing = evalItem.achieved_uptime_percent >= evalItem.target_uptime_percent;

                            return (
                                <article key={evalItem.id} className="card p-5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h3 className="text-sm font-semibold text-slate-900">{evalItem.service_name}</h3>
                                            <p className="mt-0.5 text-xs text-slate-500">Target minimum: {evalItem.target_uptime_percent}% uptime</p>
                                        </div>
                                        <span className={`badge ${isPassing ? 'badge-success' : 'badge-danger'}`}>
                                            {isPassing ? 'Memenuhi Standar' : 'Tidak Patuh'}
                                        </span>
                                    </div>

                                    <div className="mt-4 flex items-baseline gap-2">
                                        <span className={`font-mono text-2xl font-bold tabular-nums ${isPassing ? 'text-emerald-700' : 'text-red-600'}`}>
                                            {evalItem.achieved_uptime_percent}%
                                        </span>
                                        <span className="text-xs font-medium text-slate-500">Realisasi Uptime</span>
                                    </div>

                                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className={`h-2 rounded-full ${isPassing ? 'bg-emerald-500' : 'bg-red-500'}`}
                                            style={{ width: `${Math.min(evalItem.achieved_uptime_percent, 100)}%` }}
                                        />
                                    </div>

                                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                                        <span>Total Downtime: <strong className="text-slate-800">{evalItem.total_downtime_minutes} menit</strong></span>
                                        <span>Auditor: {evalItem.auditor_name || 'Auditor TIK'}</span>
                                    </div>

                                    {evalItem.audit_notes && (
                                        <p className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs italic text-slate-600">
                                            "{evalItem.audit_notes}"
                                        </p>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                </section>

                {/* Indikator Kinerja Utama */}
                <section className="card overflow-hidden">
                    <div className="card-header">
                        <div className="flex items-center gap-2">
                            <Award className="h-4 w-4 text-gold-600" aria-hidden="true" />
                            <div>
                                <h2 className="section-title">Indikator Kinerja Utama (IKU / KPI) Jaringan</h2>
                                <p className="section-subtitle">Parameter penilaian performa operasional TIK Itjen Kemendagri</p>
                            </div>
                        </div>
                    </div>

                    <ul className="divide-y divide-slate-100">
                        {kpis.map((kpi) => (
                            <li key={kpi.id} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="code-chip font-semibold text-primary-700">{kpi.kpi_code}</span>
                                        <h3 className="text-sm font-semibold text-slate-900">{kpi.name}</h3>
                                    </div>
                                    <p className="mt-1 text-xs text-slate-500">Target minimum: {kpi.target_value}{kpi.measurement_unit}</p>
                                </div>

                                <div className="text-left sm:text-right">
                                    <span className="font-mono text-xl font-bold tabular-nums text-slate-900">
                                        {kpi.actual_score ?? kpi.target_value}{kpi.measurement_unit}
                                    </span>
                                    <p className="mt-0.5 text-xs font-semibold text-emerald-600">Tercapai sesuai target</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Arsip Laporan Eksekutif */}
                <section className="card overflow-hidden">
                    <div className="card-header">
                        <div>
                            <h2 className="section-title">Laporan Eksekutif untuk Pimpinan (Irjen)</h2>
                            <p className="section-subtitle">Dokumen rekapitulasi performa jaringan resmi berkala</p>
                        </div>
                    </div>

                    <ul className="divide-y divide-slate-100">
                        {executiveReports.map((report) => (
                            <li key={report.id} className="flex flex-col justify-between gap-4 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center">
                                <div className="flex items-start gap-3.5">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700 ring-1 ring-inset ring-primary-100">
                                        <FileText className="h-5 w-5" aria-hidden="true" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-semibold text-slate-900">{report.report_title}</h3>
                                        <p className="mt-0.5 text-xs text-slate-500">
                                            Periode: {report.period_start} s.d. {report.period_end} · Disusun oleh: {report.prepared_by_name}
                                        </p>
                                    </div>
                                </div>

                                <span className={`badge shrink-0 ${report.approval_status === 'approved' ? 'badge-success' : report.approval_status === 'revision' ? 'badge-warning' : 'badge-neutral'}`}>
                                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                    {report.approval_status === 'approved'
                                        ? 'Disetujui Pimpinan'
                                        : report.approval_status === 'revision'
                                            ? 'Perlu Revisi'
                                            : 'Menunggu Review'}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                <SlaExtendedPanel year={year} month={month} executiveReports={executiveReports} />
            </div>
        </AuthenticatedLayout>
    );
}
