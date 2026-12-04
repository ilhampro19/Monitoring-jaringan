<?php

namespace App\Http\Controllers;

use App\Services\AuditTrailService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class TicketController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'all');
        $priority = $request->query('priority', 'all');

        $query = DB::table('tickets')
            ->leftJoin('devices', 'tickets.device_id', '=', 'devices.id')
            ->leftJoin('ticket_categories', 'tickets.category_id', '=', 'ticket_categories.id')
            ->leftJoin('ticket_priorities', 'tickets.priority_id', '=', 'ticket_priorities.id')
            ->leftJoin('ticket_statuses', 'tickets.status_id', '=', 'ticket_statuses.id')
            ->leftJoin('users as creator', 'tickets.created_by', '=', 'creator.id')
            ->leftJoin('ticket_assignments', 'tickets.id', '=', 'ticket_assignments.ticket_id')
            ->leftJoin('users as technician', 'ticket_assignments.technician_user_id', '=', 'technician.id')
            ->select([
                'tickets.*',
                'devices.name as device_name',
                'devices.ip_address as device_ip',
                'ticket_categories.name as category_name',
                'ticket_priorities.name as priority_name',
                'ticket_priorities.badge_color as priority_color',
                'ticket_statuses.name as status_name',
                'creator.name as creator_name',
                'technician.name as technician_name',
            ]);

        if ($status !== 'all') {
            $query->where('ticket_statuses.name', $status);
        }

        if ($priority !== 'all') {
            $query->where('ticket_priorities.name', $priority);
        }

        $tickets = $query->orderByDesc('tickets.created_at')->paginate(10)->withQueryString();
        $ticketIds = collect($tickets->items())->pluck('id')->all();

        $commentsByTicket = DB::table('ticket_comments')
            ->join('users', 'ticket_comments.user_id', '=', 'users.id')
            ->whereIn('ticket_comments.ticket_id', $ticketIds)
            ->select(['ticket_comments.*', 'users.name as user_name', 'users.role as user_role'])
            ->orderBy('ticket_comments.created_at')
            ->get()
            ->groupBy('ticket_id');

        $attachmentsByTicket = DB::table('ticket_attachments')
            ->whereIn('ticket_id', $ticketIds)
            ->orderByDesc('id')
            ->get()
            ->groupBy('ticket_id');

        $workLogsByTicket = DB::table('ticket_work_logs')
            ->join('users', 'ticket_work_logs.technician_user_id', '=', 'users.id')
            ->whereIn('ticket_work_logs.ticket_id', $ticketIds)
            ->select(['ticket_work_logs.*', 'users.name as technician_name'])
            ->orderByDesc('ticket_work_logs.id')
            ->get()
            ->groupBy('ticket_id');

        $feedbacksByTicket = DB::table('ticket_feedbacks')
            ->join('users', 'ticket_feedbacks.reviewer_user_id', '=', 'users.id')
            ->whereIn('ticket_feedbacks.ticket_id', $ticketIds)
            ->select(['ticket_feedbacks.*', 'users.name as reviewer_name'])
            ->orderByDesc('ticket_feedbacks.id')
            ->get()
            ->groupBy('ticket_id');

        $solutionsByTicket = DB::table('ticket_solutions')
            ->join('users', 'ticket_solutions.resolved_by_user_id', '=', 'users.id')
            ->whereIn('ticket_solutions.ticket_id', $ticketIds)
            ->select(['ticket_solutions.*', 'users.name as resolved_by_name'])
            ->get()
            ->groupBy('ticket_id');

        $devices = DB::table('devices')->select('id', 'name', 'ip_address')->get();
        $categories = DB::table('ticket_categories')->get();
        $priorities = DB::table('ticket_priorities')->get();
        $technicians = DB::table('users')->where('role', 'technician')->select('id', 'name')->get();

        $openCount = DB::table('tickets')
            ->join('ticket_statuses', 'tickets.status_id', '=', 'ticket_statuses.id')
            ->where('ticket_statuses.name', '!=', 'Resolved')
            ->count();

        $resolvedCount = DB::table('tickets')
            ->join('ticket_statuses', 'tickets.status_id', '=', 'ticket_statuses.id')
            ->where('ticket_statuses.name', 'Resolved')
            ->count();

        return Inertia::render('Tickets/Index', [
            'tickets' => $tickets,
            'filters' => [
                'status' => $status,
                'priority' => $priority,
            ],
            'prefill' => [
                'alert_id' => $request->query('create_from_alert'),
                'device_id' => $request->query('device_id'),
                'title' => $request->query('title'),
                'description' => $request->query('description'),
            ],
            'devices' => $devices,
            'categories' => $categories,
            'priorities' => $priorities,
            'technicians' => $technicians,
            'openCount' => $openCount,
            'resolvedCount' => $resolvedCount,
            'ticketDetails' => [
                'comments' => $commentsByTicket,
                'attachments' => $attachmentsByTicket,
                'workLogs' => $workLogsByTicket,
                'feedbacks' => $feedbacksByTicket,
                'solutions' => $solutionsByTicket,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Hanya Admin NOC dan Teknisi yang berwenang membuat tiket kerja.');

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'device_id' => 'nullable|exists:devices,id',
            'alert_id' => 'nullable|exists:network_alerts,id',
            'category_id' => 'nullable|exists:ticket_categories,id',
            'priority_id' => 'nullable|exists:ticket_priorities,id',
            'assigned_to' => 'nullable|exists:users,id',
        ]);

        $statusId = DB::table('ticket_statuses')->where('name', 'Open')->value('id') ?? 1;

        $ticketNumber = 'TKT-'.date('Ymd').'-'.str_pad((string) (DB::table('tickets')->count() + 1), 4, '0', STR_PAD_LEFT);

        $ticketId = DB::table('tickets')->insertGetId([
            'ticket_number' => $ticketNumber,
            'title' => $validated['title'],
            'description' => $validated['description'],
            'device_id' => $validated['device_id'] ?? null,
            'alert_id' => $validated['alert_id'] ?? null,
            'category_id' => $validated['category_id'] ?? 1,
            'priority_id' => $validated['priority_id'] ?? 1,
            'status_id' => $statusId,
            'created_by' => $request->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        if (! empty($validated['assigned_to'])) {
            DB::table('ticket_assignments')->insert([
                'ticket_id' => $ticketId,
                'technician_user_id' => $validated['assigned_to'],
                'assigned_by_user_id' => $request->user()->id,
                'assigned_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        AuditTrailService::log('create_ticket', 'tickets', null, ['ticket_id' => $ticketId, 'ticket_number' => $ticketNumber]);

        return redirect()->route('tickets.index')->with('success', "Tiket kerja {$ticketNumber} berhasil diterbitkan.");
    }

    public function resolve(Request $request, int $ticket): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Hanya Admin NOC dan Teknisi yang dapat menyelesaikan tiket.');

        $validated = $request->validate([
            'root_cause' => 'required|string|max:255',
            'action_taken' => 'required|string',
            'preventive_recommendation' => 'nullable|string',
            'minutes_spent' => 'nullable|integer|min:1|max:10000',
        ]);

        $resolvedStatusId = DB::table('ticket_statuses')->where('name', 'Resolved')->value('id') ?? 4;

        $ticketRow = DB::table('tickets')->where('id', $ticket)->first();
        abort_if(! $ticketRow, 404);

        DB::table('tickets')->where('id', $ticket)->update([
            'status_id' => $resolvedStatusId,
            'resolved_at' => now(),
            'updated_at' => now(),
        ]);

        DB::table('ticket_solutions')->insert([
            'ticket_id' => $ticket,
            'root_cause' => $validated['root_cause'],
            'action_taken' => $validated['action_taken'],
            'preventive_recommendation' => $validated['preventive_recommendation'] ?? null,
            'resolved_by_user_id' => $request->user()->id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        if (! empty($validated['minutes_spent'])) {
            DB::table('ticket_work_logs')->insert([
                'ticket_id' => $ticket,
                'technician_user_id' => $request->user()->id,
                'minutes_spent' => (int) $validated['minutes_spent'],
                'work_summary' => $validated['action_taken'],
                'logged_at' => now(),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        if ($ticketRow->alert_id) {
            DB::table('network_alerts')->where('id', $ticketRow->alert_id)->update([
                'status' => 'resolved',
                'resolved_at' => now(),
                'resolved_by' => $request->user()->id,
                'updated_at' => now(),
            ]);
            AuditTrailService::logAlertHistory($ticketRow->alert_id, 'Resolved', "Diselesaikan melalui tiket {$ticketRow->ticket_number}");
        }

        AuditTrailService::log('resolve_ticket', 'tickets', null, ['ticket_id' => $ticket, 'root_cause' => $validated['root_cause']]);

        return redirect()->route('tickets.index')->with('success', "Tiket {$ticketRow->ticket_number} telah diselesaikan beserta catatan analisis akar masalah.");
    }

    public function storeComment(Request $request, int $ticket): RedirectResponse
    {
        abort_if(! DB::table('tickets')->where('id', $ticket)->exists(), 404);

        $validated = $request->validate([
            'comment' => 'required|string|max:2000',
            'is_internal_only' => 'boolean',
        ]);

        DB::table('ticket_comments')->insert([
            'ticket_id' => $ticket,
            'user_id' => $request->user()->id,
            'comment' => $validated['comment'],
            'is_internal_only' => (bool) ($validated['is_internal_only'] ?? true),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return back()->with('success', 'Komentar koordinasi berhasil ditambahkan ke tiket.');
    }

    public function storeAttachment(Request $request, int $ticket): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Hanya Admin/Teknisi yang dapat mengunggah lampiran bukti fisik.');
        abort_if(! DB::table('tickets')->where('id', $ticket)->exists(), 404);

        $validated = $request->validate([
            'attachment' => 'required|file|max:5120|mimes:jpg,jpeg,png,pdf,txt,log',
        ]);

        $file = $validated['attachment'];
        $path = $file->store('ticket_attachments', 'public');

        DB::table('ticket_attachments')->insert([
            'ticket_id' => $ticket,
            'file_path' => $path,
            'original_filename' => $file->getClientOriginalName(),
            'file_type' => $file->getClientMimeType() ?: $file->extension(),
            'file_size_kb' => max(1, (int) ceil($file->getSize() / 1024)),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('upload_ticket_attachment', 'tickets', null, ['ticket_id' => $ticket, 'filename' => $file->getClientOriginalName()]);

        return back()->with('success', 'Lampiran bukti penanganan berhasil diunggah.');
    }

    public function storeWorkLog(Request $request, int $ticket): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Hanya Admin/Teknisi yang dapat mencatat log jam kerja.');
        abort_if(! DB::table('tickets')->where('id', $ticket)->exists(), 404);

        $validated = $request->validate([
            'minutes_spent' => 'required|integer|min:1|max:10000',
            'work_summary' => 'required|string|max:1000',
        ]);

        DB::table('ticket_work_logs')->insert([
            'ticket_id' => $ticket,
            'technician_user_id' => $request->user()->id,
            'minutes_spent' => $validated['minutes_spent'],
            'work_summary' => $validated['work_summary'],
            'logged_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return back()->with('success', "Log durasi kerja ({$validated['minutes_spent']} menit) berhasil dicatat.");
    }

    public function storeFeedback(Request $request, int $ticket): RedirectResponse
    {
        abort_if(! $request->user()->canAudit(), 403, 'Hanya Pimpinan, Auditor, atau Admin yang dapat memberikan penilaian tiket.');
        abort_if(! DB::table('tickets')->where('id', $ticket)->exists(), 404);

        $validated = $request->validate([
            'rating_stars' => 'required|integer|min:1|max:5',
            'feedback_notes' => 'nullable|string|max:1000',
        ]);

        DB::table('ticket_feedbacks')->insert([
            'ticket_id' => $ticket,
            'reviewer_user_id' => $request->user()->id,
            'rating_stars' => $validated['rating_stars'],
            'feedback_notes' => $validated['feedback_notes'] ?? null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('submit_ticket_feedback', 'tickets', null, ['ticket_id' => $ticket, 'rating_stars' => $validated['rating_stars']]);

        return back()->with('success', 'Penilaian & umpan balik tiket berhasil disimpan.');
    }

    public function print(int $id)
    {
        $ticket = DB::table('tickets')
            ->leftJoin('devices', 'tickets.device_id', '=', 'devices.id')
            ->leftJoin('ticket_categories', 'tickets.category_id', '=', 'ticket_categories.id')
            ->leftJoin('ticket_priorities', 'tickets.priority_id', '=', 'ticket_priorities.id')
            ->leftJoin('ticket_statuses', 'tickets.status_id', '=', 'ticket_statuses.id')
            ->leftJoin('users as creator', 'tickets.created_by', '=', 'creator.id')
            ->leftJoin('ticket_assignments', 'tickets.id', '=', 'ticket_assignments.ticket_id')
            ->leftJoin('users as technician', 'ticket_assignments.technician_user_id', '=', 'technician.id')
            ->select([
                'tickets.*',
                'devices.name as device_name',
                'devices.ip_address as device_ip',
                'devices.location as device_location',
                'ticket_categories.name as category_name',
                'ticket_priorities.name as priority_name',
                'ticket_statuses.name as status_name',
                'creator.name as creator_name',
                'technician.name as technician_name',
            ])
            ->where('tickets.id', $id)
            ->first();

        abort_if(! $ticket, 404);

        $solution = DB::table('ticket_solutions')
            ->leftJoin('users', 'ticket_solutions.resolved_by_user_id', '=', 'users.id')
            ->select('ticket_solutions.*', 'users.name as resolver_name')
            ->where('ticket_id', $id)
            ->first();

        return view('reports.ticket_pdf', compact('ticket', 'solution'));
    }
}
