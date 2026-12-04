<?php

namespace App\Http\Controllers;

use App\Services\AuditTrailService;
use App\Services\NotificationDispatcherService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class NotificationChannelController extends Controller
{
    public function index(): Response
    {
        $channels = DB::table('alert_notification_channels')->orderByDesc('id')->get();
        $logs = DB::table('alert_dispatch_logs')
            ->leftJoin('alert_notification_channels', 'alert_dispatch_logs.channel_id', '=', 'alert_notification_channels.id')
            ->leftJoin('network_alerts', 'alert_dispatch_logs.alert_id', '=', 'network_alerts.id')
            ->select([
                'alert_dispatch_logs.*',
                'alert_notification_channels.channel_name',
                'alert_notification_channels.channel_type',
                'network_alerts.title as alert_title',
            ])
            ->orderByDesc('alert_dispatch_logs.id')
            ->limit(20)
            ->get();

        return Inertia::render('Notifications/Index', [
            'channels' => $channels,
            'logs' => $logs,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Hanya Admin NOC dan Teknisi yang berwenang menambah kanal notifikasi.');

        $validated = $request->validate([
            'channel_name' => 'required|string|max:100',
            'channel_type' => 'required|in:telegram,whatsapp,email,webhook',
            'destination_target' => 'required|string|max:255',
        ]);

        DB::table('alert_notification_channels')->insert([
            'channel_name' => $validated['channel_name'],
            'channel_type' => $validated['channel_type'],
            'destination_target' => $validated['destination_target'],
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('create_notification_channel', 'notifications', null, $validated);

        return back()->with('success', "Kanal notifikasi '{$validated['channel_name']}' berhasil ditambahkan.");
    }

    public function testSend(Request $request, int $id, NotificationDispatcherService $dispatcher): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Hanya Admin NOC dan Teknisi yang berwenang menguji kirim notifikasi.');

        $channel = DB::table('alert_notification_channels')->where('id', $id)->first();
        abort_if(! $channel, 404);

        $dummyAlert = DB::table('network_alerts')->first();

        $result = $dispatcher->sendToChannel(
            $channel,
            'Uji Koneksi Kanal Notifikasi NOC Itjen',
            "Pesan uji kirim dari ItjenMonitor oleh {$request->user()->name}",
            $dummyAlert?->id
        );

        AuditTrailService::log('test_notification_channel', 'notifications', null, [
            'channel_id' => $id,
            'status' => $result['status'],
        ]);

        return back()->with('success', "Pengujian notifikasi ke {$channel->channel_name} selesai dengan status: ".strtoupper($result['status']).'.');
    }
}
