<?php

namespace App\Http\Controllers;

use App\Services\AuditTrailService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class ProcurementController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->query('status', 'all');

        $query = DB::table('procurement_recommendations')
            ->join('devices', 'procurement_recommendations.device_id', '=', 'devices.id')
            ->leftJoin('bmn_asset_records', 'devices.id', '=', 'bmn_asset_records.device_id')
            ->leftJoin('users as submitter', 'procurement_recommendations.submitted_by_user_id', '=', 'submitter.id')
            ->select([
                'procurement_recommendations.*',
                'devices.name as device_name',
                'devices.ip_address as device_ip',
                'devices.device_type',
                'devices.location',
                'bmn_asset_records.bmn_code',
                'bmn_asset_records.procurement_year as old_bmn_year',
                'submitter.name as submitter_name',
            ]);

        if ($status !== 'all') {
            $query->where('procurement_recommendations.status', $status);
        }

        $recommendations = $query->orderByDesc('procurement_recommendations.created_at')->paginate(10)->withQueryString();

        $devices = DB::table('devices')->select('id', 'name', 'ip_address')->get();

        $pendingCount = DB::table('procurement_recommendations')->where('status', 'pending_review')->count();
        $approvedCount = DB::table('procurement_recommendations')->where('status', 'approved_by_irjen')->count();
        $totalCost = DB::table('procurement_recommendations')->where('status', 'approved_by_irjen')->sum('estimated_cost');

        return Inertia::render('Procurement/Index', [
            'recommendations' => $recommendations,
            'filters' => [
                'status' => $status,
            ],
            'devices' => $devices,
            'stats' => [
                'pending_count' => $pendingCount,
                'approved_count' => $approvedCount,
                'total_approved_cost' => $totalCost,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Hanya Admin NOC dan Teknisi yang berwenang mengajukan usulan peremajaan.');

        $validated = $request->validate([
            'device_id' => 'required|exists:devices,id',
            'proposed_fiscal_year' => 'required|integer|min:2025|max:2035',
            'justification_reason' => 'required|string',
            'estimated_cost' => 'required|numeric|min:0',
            'priority' => 'required|in:urgent,high,medium',
        ]);

        $id = DB::table('procurement_recommendations')->insertGetId([
            'device_id' => $validated['device_id'],
            'proposed_fiscal_year' => $validated['proposed_fiscal_year'],
            'justification_reason' => $validated['justification_reason'],
            'estimated_cost' => $validated['estimated_cost'],
            'priority' => $validated['priority'],
            'submitted_by_user_id' => $request->user()->id,
            'status' => 'pending_review',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('submit_procurement', 'procurement', null, array_merge($validated, ['id' => $id]));

        return redirect()->route('procurement.index')->with('success', 'Usulan peremajaan perangkat berhasil diajukan ke Pimpinan.');
    }

    public function approve(Request $request, int $id): RedirectResponse
    {
        abort_if(! $request->user()->isLeader(), 403, 'Hanya Pimpinan (Irjen) yang berwenang memberikan persetujuan anggaran.');

        DB::table('procurement_recommendations')->where('id', $id)->update([
            'status' => 'approved_by_irjen',
            'updated_at' => now(),
        ]);

        AuditTrailService::log('approve_procurement', 'procurement', null, ['id' => $id, 'status' => 'approved_by_irjen']);

        return redirect()->route('procurement.index')->with('success', 'Usulan pengadaan berhasil DISETUJUI oleh Irjen Kemendagri.');
    }

    public function reject(Request $request, int $id): RedirectResponse
    {
        abort_if(! $request->user()->isLeader(), 403, 'Hanya Pimpinan (Irjen) yang berwenang menolak atau menunda usulan.');

        DB::table('procurement_recommendations')->where('id', $id)->update([
            'status' => 'rejected',
            'updated_at' => now(),
        ]);

        AuditTrailService::log('reject_procurement', 'procurement', null, ['id' => $id, 'status' => 'rejected']);

        return redirect()->route('procurement.index')->with('success', 'Usulan pengadaan ditolak / ditunda untuk evaluasi lanjutan.');
    }
}
