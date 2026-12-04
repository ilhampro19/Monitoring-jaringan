<?php

namespace App\Http\Controllers;

use App\Services\AuditTrailService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SlaReportController extends Controller
{
    public function index(Request $request): Response
    {
        $year = (int) $request->query('year', date('Y'));
        $month = (int) $request->query('month', date('n'));

        $this->ensureAndComputeMetrics($year, $month, false);

        $targets = DB::table('sla_targets')->orderBy('id')->get();

        $evaluations = DB::table('monthly_sla_evaluations')
            ->join('sla_targets', 'monthly_sla_evaluations.sla_target_id', '=', 'sla_targets.id')
            ->leftJoin('users as auditor', 'monthly_sla_evaluations.audited_by_user_id', '=', 'auditor.id')
            ->where('monthly_sla_evaluations.year', $year)
            ->where('monthly_sla_evaluations.month', $month)
            ->select([
                'monthly_sla_evaluations.*',
                'sla_targets.service_name',
                'sla_targets.target_uptime_percent',
                'sla_targets.max_mttr_minutes',
                'auditor.name as auditor_name',
            ])
            ->get();

        $executiveReports = DB::table('executive_reports')
            ->leftJoin('users as preparer', 'executive_reports.prepared_by_user_id', '=', 'preparer.id')
            ->leftJoin('users as approver', 'executive_reports.approved_by_user_id', '=', 'approver.id')
            ->select([
                'executive_reports.*',
                'preparer.name as prepared_by_name',
                'approver.name as approved_by_name',
            ])
            ->orderByDesc('executive_reports.created_at')
            ->limit(10)
            ->get();

        $kpis = DB::table('kpi_indicators')
            ->leftJoin('kpi_assessments', function ($join) use ($year, $month) {
                $join->on('kpi_indicators.id', '=', 'kpi_assessments.kpi_indicator_id')
                    ->where('kpi_assessments.year', '=', $year)
                    ->where('kpi_assessments.month', '=', $month);
            })
            ->select([
                'kpi_indicators.*',
                'kpi_assessments.actual_score',
                'kpi_assessments.justification',
            ])
            ->get();

        return Inertia::render('SlaReports/Index', [
            'year' => $year,
            'month' => $month,
            'targets' => $targets,
            'evaluations' => $evaluations,
            'executiveReports' => $executiveReports,
            'kpis' => $kpis,
        ]);
    }

    /**
     * Hitung ulang evaluasi SLA & KPI secara dinamis dari data aktual database.
     */
    public function recalculate(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canAudit(), 403, 'Hanya Admin, Auditor, atau Pimpinan yang dapat menghitung ulang evaluasi SLA.');

        $year = (int) $request->input('year', date('Y'));
        $month = (int) $request->input('month', date('n'));

        $this->ensureAndComputeMetrics($year, $month, true);

        AuditTrailService::log('recalculate_sla_kpi', 'sla', null, ['year' => $year, 'month' => $month]);

        return back()->with('success', "Evaluasi SLA & KPI periode {$month}/{$year} berhasil dihitung ulang dari data telemetri & tiket aktual.");
    }

    public function storeTarget(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageSystem(), 403, 'Hanya Administrator NOC yang dapat menambah standar target SLA.');

        $validated = $request->validate([
            'service_name' => 'required|string|max:150',
            'target_uptime_percent' => 'required|numeric|min:50|max:100',
            'max_mttr_minutes' => 'required|integer|min:5|max:10080',
            'description' => 'nullable|string|max:500',
        ]);

        DB::table('sla_targets')->insert(array_merge($validated, [
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('create_sla_target', 'sla', null, $validated);

        return back()->with('success', "Standar target SLA '{$validated['service_name']}' berhasil ditambahkan.");
    }

    public function storeExecutiveReport(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canAudit(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'report_title' => 'required|string|max:255',
            'report_type' => 'required|in:weekly_summary,monthly_performance,incident_postmortem,annual_audit',
            'period_start' => 'required|date',
            'period_end' => 'required|date|after_or_equal:period_start',
        ]);

        DB::table('executive_reports')->insert([
            'report_title' => $validated['report_title'],
            'report_type' => $validated['report_type'],
            'period_start' => $validated['period_start'],
            'period_end' => $validated['period_end'],
            'prepared_by_user_id' => $request->user()->id,
            'approval_status' => 'submitted',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('create_executive_report', 'sla', null, $validated);

        return back()->with('success', 'Laporan eksekutif berhasil diajukan untuk persetujuan Pimpinan (Irjen).');
    }

    public function reviewExecutiveReport(Request $request, int $id): RedirectResponse
    {
        abort_if(! $request->user()->isLeader(), 403, 'Hanya Pimpinan (Irjen) yang berwenang menyetujui atau meminta revisi laporan eksekutif.');

        $validated = $request->validate([
            'approval_status' => 'required|in:approved,revision',
        ]);

        DB::table('executive_reports')->where('id', $id)->update([
            'approval_status' => $validated['approval_status'],
            'approved_by_user_id' => $request->user()->id,
            'updated_at' => now(),
        ]);

        AuditTrailService::log('review_executive_report', 'sla', null, ['report_id' => $id, 'status' => $validated['approval_status']]);

        return back()->with('success', 'Status persetujuan laporan eksekutif berhasil diperbarui.');
    }

    public function print(Request $request)
    {
        $year = (int) $request->query('year', date('Y'));
        $month = (int) $request->query('month', date('n'));

        $targets = DB::table('sla_targets')->get();

        return view('reports.sla_pdf', compact('targets', 'year', 'month'));
    }

    /**
     * Hitung SLA & KPI secara dinamis dari monitoring_logs, daily_uptime_stats, network_outage_events, tickets, dan BMN.
     */
    protected function ensureAndComputeMetrics(int $year, int $month, bool $forceRecalculate): void
    {
        $targets = DB::table('sla_targets')->get();
        $auditorUser = DB::table('users')->where('role', 'auditor')->first();
        $adminUser = DB::table('users')->where('role', 'admin')->first();
        $leaderUser = DB::table('users')->where('role', 'leader')->first();

        // Hitung uptime aktual dari daily_uptime_stats atau fallback ke monitoring_logs periode tersebut
        $avgUptime = DB::table('daily_uptime_stats')
            ->whereYear('stat_date', $year)
            ->whereMonth('stat_date', $month)
            ->avg('uptime_percentage');

        if ($avgUptime === null) {
            $totalLogs = DB::table('monitoring_logs')
                ->whereYear('recorded_at', $year)
                ->whereMonth('recorded_at', $month)
                ->count();
            if ($totalLogs > 0) {
                $okLogs = DB::table('monitoring_logs')
                    ->whereYear('recorded_at', $year)
                    ->whereMonth('recorded_at', $month)
                    ->where('status', '!=', 'offline')
                    ->count();
                $avgUptime = ($okLogs / $totalLogs) * 100;
            } else {
                $avgUptime = 100.0;
            }
        }
        $achievedUptime = round((float) $avgUptime, 2);

        $totalDowntimeMinutes = (int) DB::table('network_outage_events')
            ->whereYear('down_started_at', $year)
            ->whereMonth('down_started_at', $month)
            ->sum('duration_minutes');

        // Hitung MTTR aktual dari tiket yang selesai (menit rata-rata dari created_at -> resolved_at)
        $resolvedTickets = DB::table('tickets')->whereNotNull('resolved_at')->get(['created_at', 'resolved_at']);
        $avgMttr = 0.0;
        if ($resolvedTickets->count() > 0) {
            $sumMinutes = 0;
            foreach ($resolvedTickets as $t) {
                $sumMinutes += max(1, \Illuminate\Support\Carbon::parse($t->created_at)->diffInMinutes(\Illuminate\Support\Carbon::parse($t->resolved_at)));
            }
            $avgMttr = round($sumMinutes / $resolvedTickets->count(), 1);
        }

        // Hitung rasio tiket selesai
        $totalTickets = DB::table('tickets')->count();
        $ticketResolutionPct = $totalTickets > 0
            ? round(($resolvedTickets->count() / $totalTickets) * 100, 1)
            : 100.0;

        // Hitung kepatuhan kondisi BMN
        $totalBmn = DB::table('bmn_asset_records')->count();
        $goodBmn = DB::table('bmn_asset_records')->where('physical_condition', 'baik')->count();
        $bmnCompliancePct = $totalBmn > 0 ? round(($goodBmn / $totalBmn) * 100, 1) : 100.0;

        // 1. Evaluasi SLA bulanan
        foreach ($targets as $t) {
            $exists = DB::table('monthly_sla_evaluations')
                ->where('sla_target_id', $t->id)
                ->where('year', $year)
                ->where('month', $month)
                ->exists();

            if (! $exists || $forceRecalculate) {
                $isCompliant = $achievedUptime >= (float) $t->target_uptime_percent;
                DB::table('monthly_sla_evaluations')->updateOrInsert(
                    ['sla_target_id' => $t->id, 'year' => $year, 'month' => $month],
                    [
                        'achieved_uptime_percent' => $achievedUptime,
                        'total_downtime_minutes' => $totalDowntimeMinutes,
                        'is_compliant' => $isCompliant,
                        'audit_notes' => $isCompliant
                            ? "Dihitung otomatis dari telemetri aktual: uptime {$achievedUptime}% memenuhi target {$t->target_uptime_percent}%."
                            : "Perhatian: uptime aktual {$achievedUptime}% di bawah target {$t->target_uptime_percent}% (downtime {$totalDowntimeMinutes} menit).",
                        'audited_by_user_id' => $auditorUser?->id ?? auth()->id(),
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );
            }
        }

        // 2. Indikator & Penilaian KPI dinamis
        $kpiDefs = [
            [
                'kpi_code' => 'IKU-TIK-01',
                'name' => 'Ketersediaan Jaringan Backbone Inti (Uptime)',
                'measurement_unit' => '%',
                'target_value' => 99.5,
                'score' => $achievedUptime,
                'justification' => "Dihitung dari log telemetri & daily_uptime_stats periode {$month}/{$year}.",
            ],
            [
                'kpi_code' => 'IKU-TIK-02',
                'name' => 'Mean Time to Repair (MTTR) Insiden Jaringan',
                'measurement_unit' => 'Menit',
                'target_value' => 60.0,
                'score' => $avgMttr,
                'justification' => "Rata-rata durasi penyelesaian dari {$resolvedTickets->count()} tiket terselesaikan.",
            ],
            [
                'kpi_code' => 'IKU-TIK-03',
                'name' => 'Tingkat Penyelesaian Tiket Work Order NOC',
                'measurement_unit' => '%',
                'target_value' => 90.0,
                'score' => $ticketResolutionPct,
                'justification' => "{$resolvedTickets->count()} dari {$totalTickets} tiket telah diselesaikan.",
            ],
            [
                'kpi_code' => 'IKU-TIK-04',
                'name' => 'Kepatuhan Kondisi Baik Aset BMN TIK',
                'measurement_unit' => '%',
                'target_value' => 95.0,
                'score' => $bmnCompliancePct,
                'justification' => "{$goodBmn} dari {$totalBmn} aset BMN TIK tercatat dalam kondisi baik.",
            ],
        ];

        foreach ($kpiDefs as $k) {
            DB::table('kpi_indicators')->updateOrInsert(
                ['kpi_code' => $k['kpi_code']],
                [
                    'name' => $k['name'],
                    'measurement_unit' => $k['measurement_unit'],
                    'target_value' => $k['target_value'],
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );

            $kpiId = DB::table('kpi_indicators')->where('kpi_code', $k['kpi_code'])->value('id');
            $assExists = DB::table('kpi_assessments')
                ->where('kpi_indicator_id', $kpiId)
                ->where('year', $year)
                ->where('month', $month)
                ->exists();

            if ((! $assExists || $forceRecalculate) && ($auditorUser?->id ?? $adminUser?->id ?? auth()->id())) {
                DB::table('kpi_assessments')->updateOrInsert(
                    ['kpi_indicator_id' => $kpiId, 'year' => $year, 'month' => $month],
                    [
                        'actual_score' => $k['score'],
                        'justification' => $k['justification'],
                        'evaluated_by_user_id' => $auditorUser?->id ?? $adminUser?->id ?? auth()->id(),
                        'updated_at' => now(),
                        'created_at' => now(),
                    ]
                );
            }
        }

        // 3. Auto-init executive_reports jika masih kosong dan ada user
        if (DB::table('executive_reports')->count() === 0 && ($adminUser?->id ?? auth()->id())) {
            DB::table('executive_reports')->insert([
                'report_title' => "Laporan Kinerja Jaringan & Evaluasi SLA Periode {$month}/{$year}",
                'report_type' => 'monthly_performance',
                'period_start' => now()->setDate($year, $month, 1)->startOfMonth()->toDateString(),
                'period_end' => now()->setDate($year, $month, 1)->endOfMonth()->toDateString(),
                'prepared_by_user_id' => $adminUser?->id ?? auth()->id(),
                'approved_by_user_id' => $leaderUser?->id,
                'approval_status' => $leaderUser ? 'approved' : 'submitted',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
}
