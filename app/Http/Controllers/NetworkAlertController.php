<?php

namespace App\Http\Controllers;

use App\Models\NetworkAlert;
use App\Services\AuditTrailService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class NetworkAlertController extends Controller
{
    /**
     * Display a listing of network alerts, rules, silences, escalations, and audit histories.
     */
    public function index(Request $request): Response
    {
        $query = NetworkAlert::with(['device', 'resolvedByUser'])
            ->select('network_alerts.*')
            ->selectSub(function ($q) {
                $q->from('tickets')
                    ->whereColumn('tickets.alert_id', 'network_alerts.id')
                    ->select('tickets.ticket_number')
                    ->limit(1);
            }, 'ticket_number')
            ->selectSub(function ($q) {
                $q->from('tickets')
                    ->join('ticket_statuses', 'tickets.status_id', '=', 'ticket_statuses.id')
                    ->whereColumn('tickets.alert_id', 'network_alerts.id')
                    ->select('ticket_statuses.name')
                    ->limit(1);
            }, 'ticket_status')
            ->selectSub(function ($q) {
                $q->from('alert_acknowledgements')
                    ->join('users', 'alert_acknowledgements.acknowledged_by', '=', 'users.id')
                    ->whereColumn('alert_acknowledgements.alert_id', 'network_alerts.id')
                    ->orderByDesc('alert_acknowledgements.id')
                    ->select('users.name')
                    ->limit(1);
            }, 'acknowledged_by_name');

        $status = $request->input('status', 'open');
        if ($status !== 'all') {
            $query->where('status', $status);
        }

        if ($severity = $request->input('severity')) {
            if ($severity !== 'all') {
                $query->where('severity', $severity);
            }
        }

        $alerts = $query->latest()->paginate(15)->withQueryString();

        $severities = DB::table('alert_severities')->orderByDesc('level_weight')->get();
        $categories = DB::table('alert_categories')->orderBy('name')->get();
        $rules = DB::table('alert_rules')
            ->leftJoin('alert_categories', 'alert_rules.category_id', '=', 'alert_categories.id')
            ->leftJoin('alert_severities', 'alert_rules.severity_id', '=', 'alert_severities.id')
            ->select([
                'alert_rules.*',
                'alert_categories.name as category_name',
                'alert_severities.name as severity_name',
                'alert_severities.color_badge',
            ])
            ->orderByDesc('alert_rules.id')
            ->get();

        $silences = DB::table('alert_silences')
            ->leftJoin('devices', 'alert_silences.device_id', '=', 'devices.id')
            ->leftJoin('users', 'alert_silences.created_by', '=', 'users.id')
            ->select([
                'alert_silences.*',
                'devices.name as device_name',
                'users.name as creator_name',
            ])
            ->orderByDesc('alert_silences.id')
            ->get();

        $escalations = DB::table('alert_escalations')
            ->join('network_alerts', 'alert_escalations.alert_id', '=', 'network_alerts.id')
            ->leftJoin('users', 'alert_escalations.escalated_to_user_id', '=', 'users.id')
            ->select([
                'alert_escalations.*',
                'network_alerts.title as alert_title',
                'users.name as escalated_to_name',
            ])
            ->orderByDesc('alert_escalations.id')
            ->limit(25)
            ->get();

        $acknowledgements = DB::table('alert_acknowledgements')
            ->join('network_alerts', 'alert_acknowledgements.alert_id', '=', 'network_alerts.id')
            ->join('users', 'alert_acknowledgements.acknowledged_by', '=', 'users.id')
            ->select([
                'alert_acknowledgements.*',
                'network_alerts.title as alert_title',
                'users.name as acknowledged_by_name',
            ])
            ->orderByDesc('alert_acknowledgements.id')
            ->limit(25)
            ->get();

        $auditHistories = DB::table('alert_audit_histories')
            ->join('network_alerts', 'alert_audit_histories.alert_id', '=', 'network_alerts.id')
            ->leftJoin('users', 'alert_audit_histories.user_id', '=', 'users.id')
            ->select([
                'alert_audit_histories.*',
                'network_alerts.title as alert_title',
                'users.name as actor_name',
            ])
            ->orderByDesc('alert_audit_histories.id')
            ->limit(30)
            ->get();

        $devices = DB::table('devices')->select('id', 'name', 'ip_address')->orderBy('name')->get();
        $escalationTargets = DB::table('users')
            ->whereIn('role', ['admin', 'leader'])
            ->select('id', 'name', 'role')
            ->orderBy('name')
            ->get();

        return Inertia::render('Alerts/Index', [
            'alerts' => $alerts,
            'filters' => [
                'status' => $status,
                'severity' => $request->input('severity', 'all'),
            ],
            'openCount' => NetworkAlert::open()->count(),
            'resolvedCount' => NetworkAlert::resolved()->count(),
            'severities' => $severities,
            'categories' => $categories,
            'rules' => $rules,
            'silences' => $silences,
            'escalations' => $escalations,
            'acknowledgements' => $acknowledgements,
            'auditHistories' => $auditHistories,
            'devices' => $devices,
            'escalationTargets' => $escalationTargets,
        ]);
    }

    /**
     * Mark an alert as resolved.
     */
    public function resolve(NetworkAlert $alert): RedirectResponse
    {
        abort_if(! auth()->user()->canResolveAlerts(), 403, 'Anda tidak memiliki hak akses untuk menyelesaikan insiden.');

        $alert->update([
            'status' => 'resolved',
            'resolved_at' => now(),
            'resolved_by' => auth()->id(),
        ]);

        AuditTrailService::logAlertHistory($alert->id, 'Resolved', 'Insiden ditandai selesai oleh '.auth()->user()->name);
        AuditTrailService::log('resolve_alert', 'alerts', null, ['alert_id' => $alert->id, 'title' => $alert->title]);

        return back()->with('success', "Insiden '{$alert->title}' berhasil ditandai sebagai terselesaikan.");
    }

    /**
     * Acknowledge alert by operator/technician (alert_acknowledgements).
     */
    public function acknowledge(Request $request, NetworkAlert $alert): RedirectResponse
    {
        abort_if(! $request->user()->canResolveAlerts(), 403, 'Hanya Admin/Teknisi yang dapat meng-acknowledge insiden.');

        $validated = $request->validate([
            'acknowledgement_note' => 'nullable|string|max:500',
        ]);

        DB::table('alert_acknowledgements')->insert([
            'alert_id' => $alert->id,
            'acknowledged_by' => $request->user()->id,
            'acknowledgement_note' => $validated['acknowledgement_note'] ?: 'Sedang ditindaklanjuti oleh tim NOC.',
            'acknowledged_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::logAlertHistory($alert->id, 'Acknowledged', $validated['acknowledgement_note'] ?? 'Direspons tim NOC');
        AuditTrailService::log('acknowledge_alert', 'alerts', null, ['alert_id' => $alert->id]);

        return back()->with('success', "Insiden '{$alert->title}' berhasil di-acknowledge.");
    }

    /**
     * Escalate alert to coordinator/leader (alert_escalations).
     */
    public function escalate(Request $request, NetworkAlert $alert): RedirectResponse
    {
        abort_if(! $request->user()->canResolveAlerts(), 403, 'Hanya Admin/Teknisi yang dapat melakukan eskalasi insiden.');

        $validated = $request->validate([
            'escalation_level' => 'required|integer|min:1|max:5',
            'escalated_to_user_id' => 'nullable|exists:users,id',
            'action_taken' => 'required|string|max:255',
        ]);

        DB::table('alert_escalations')->insert([
            'alert_id' => $alert->id,
            'escalation_level' => $validated['escalation_level'],
            'escalated_to_user_id' => $validated['escalated_to_user_id'] ?? null,
            'action_taken' => $validated['action_taken'],
            'escalated_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::logAlertHistory($alert->id, 'Escalated', "Eskalasi Level {$validated['escalation_level']}: {$validated['action_taken']}");
        AuditTrailService::log('escalate_alert', 'alerts', null, array_merge($validated, ['alert_id' => $alert->id]));

        return back()->with('success', "Insiden '{$alert->title}' berhasil dieskalasikan.");
    }

    /**
     * Create a new alert rule (alert_rules).
     */
    public function storeRule(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'rule_name' => 'required|string|max:150',
            'category_id' => 'nullable|exists:alert_categories,id',
            'severity_id' => 'nullable|exists:alert_severities,id',
            'metric_target' => 'required|string|max:50',
            'comparison_operator' => 'required|in:>,<,>=,<=,=,!=',
            'threshold_value' => 'required|numeric',
            'consecutive_occurrences' => 'required|integer|min:1|max:20',
        ]);

        DB::table('alert_rules')->insert(array_merge($validated, [
            'is_enabled' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('create_alert_rule', 'alerts', null, $validated);

        return back()->with('success', "Aturan alert '{$validated['rule_name']}' berhasil disimpan.");
    }

    /**
     * Toggle an alert rule active status.
     */
    public function toggleRule(Request $request, int $id): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $rule = DB::table('alert_rules')->where('id', $id)->first();
        abort_if(! $rule, 404);

        DB::table('alert_rules')->where('id', $id)->update([
            'is_enabled' => ! $rule->is_enabled,
            'updated_at' => now(),
        ]);

        return back()->with('success', "Status aturan '{$rule->rule_name}' diperbarui.");
    }

    /**
     * Create alert category (alert_categories).
     */
    public function storeCategory(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'name' => 'required|string|max:100|unique:alert_categories,name',
            'description' => 'nullable|string|max:300',
        ]);

        DB::table('alert_categories')->insert(array_merge($validated, [
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        return back()->with('success', "Kategori alert '{$validated['name']}' berhasil ditambahkan.");
    }

    /**
     * Create alert silence window during maintenance (alert_silences).
     */
    public function storeSilence(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_id' => 'nullable|exists:devices,id',
            'reason' => 'required|string|max:255',
            'starts_at' => 'required|date',
            'ends_at' => 'required|date|after:starts_at',
        ]);

        DB::table('alert_silences')->insert([
            'device_id' => $validated['device_id'] ?? null,
            'created_by' => $request->user()->id,
            'reason' => $validated['reason'],
            'starts_at' => $validated['starts_at'],
            'ends_at' => $validated['ends_at'],
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('create_alert_silence', 'alerts', null, $validated);

        return back()->with('success', 'Jadwal mute alert (maintenance window) berhasil diaktifkan.');
    }
}
