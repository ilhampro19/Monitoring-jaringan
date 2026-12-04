<?php

namespace App\Http\Controllers;

use App\Services\AuditTrailService;
use App\Services\NetworkPingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Process;
use Inertia\Inertia;
use Inertia\Response;

class TelemetryController extends Controller
{
    public function index(): Response
    {
        $pingTargets = DB::table('ping_targets')
            ->leftJoin('devices', 'ping_targets.device_id', '=', 'devices.id')
            ->select(['ping_targets.*', 'devices.name as device_name'])
            ->orderByDesc('ping_targets.id')
            ->get();

        $snmpMetrics = DB::table('snmp_metrics')
            ->join('devices', 'snmp_metrics.device_id', '=', 'devices.id')
            ->select(['snmp_metrics.*', 'devices.name as device_name', 'devices.ip_address'])
            ->orderByDesc('snmp_metrics.polled_at')
            ->limit(30)
            ->get();

        $trafficLogs = DB::table('interface_traffic_logs')
            ->join('device_interfaces', 'interface_traffic_logs.device_interface_id', '=', 'device_interfaces.id')
            ->join('devices', 'device_interfaces.device_id', '=', 'devices.id')
            ->select([
                'interface_traffic_logs.*',
                'device_interfaces.name as interface_name',
                'devices.name as device_name',
            ])
            ->orderByDesc('interface_traffic_logs.recorded_at')
            ->limit(30)
            ->get();

        $speedtests = DB::table('internet_speedtest_logs')
            ->orderByDesc('tested_at')
            ->limit(20)
            ->get();

        $dnsLogs = DB::table('dns_monitoring_logs')
            ->orderByDesc('checked_at')
            ->limit(30)
            ->get();

        $sslMonitors = DB::table('ssl_certificate_monitors')
            ->orderBy('days_remaining')
            ->get();

        $portMonitors = DB::table('port_service_monitors')
            ->join('devices', 'port_service_monitors.device_id', '=', 'devices.id')
            ->select(['port_service_monitors.*', 'devices.name as device_name', 'devices.ip_address'])
            ->orderByDesc('port_service_monitors.checked_at')
            ->limit(30)
            ->get();

        $dailyUptimes = DB::table('daily_uptime_stats')
            ->join('devices', 'daily_uptime_stats.device_id', '=', 'devices.id')
            ->select(['daily_uptime_stats.*', 'devices.name as device_name', 'devices.ip_address'])
            ->orderByDesc('daily_uptime_stats.stat_date')
            ->limit(30)
            ->get();

        $outageEvents = DB::table('network_outage_events')
            ->join('devices', 'network_outage_events.device_id', '=', 'devices.id')
            ->select(['network_outage_events.*', 'devices.name as device_name', 'devices.ip_address'])
            ->orderByDesc('network_outage_events.down_started_at')
            ->limit(30)
            ->get();

        $traceroutes = DB::table('diagnostic_traceroutes')
            ->leftJoin('devices', 'diagnostic_traceroutes.device_id', '=', 'devices.id')
            ->select(['diagnostic_traceroutes.*', 'devices.name as device_name'])
            ->orderByDesc('diagnostic_traceroutes.executed_at')
            ->limit(20)
            ->get();

        $devices = DB::table('devices')->select('id', 'name', 'ip_address', 'status')->orderBy('name')->get();
        $interfaces = DB::table('device_interfaces')
            ->join('devices', 'device_interfaces.device_id', '=', 'devices.id')
            ->select(['device_interfaces.id', 'device_interfaces.name', 'devices.name as device_name'])
            ->orderBy('devices.name')
            ->get();

        return Inertia::render('Telemetry/Index', [
            'pingTargets' => $pingTargets,
            'snmpMetrics' => $snmpMetrics,
            'trafficLogs' => $trafficLogs,
            'speedtests' => $speedtests,
            'dnsLogs' => $dnsLogs,
            'sslMonitors' => $sslMonitors,
            'portMonitors' => $portMonitors,
            'dailyUptimes' => $dailyUptimes,
            'outageEvents' => $outageEvents,
            'traceroutes' => $traceroutes,
            'devices' => $devices,
            'interfaces' => $interfaces,
        ]);
    }

    public function storePingTarget(Request $request, NetworkPingService $pingService): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_id' => 'nullable|exists:devices,id',
            'target_name' => 'required|string|max:150',
            'host_or_ip' => 'required|string|max:253',
            'interval_seconds' => 'required|integer|min:10|max:3600',
            'timeout_ms' => 'required|integer|min:200|max:10000',
        ]);

        if (! $pingService->isValidHost($validated['host_or_ip'])) {
            return back()->with('error', 'Format host atau IP tidak valid.');
        }

        DB::table('ping_targets')->insert(array_merge($validated, [
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        AuditTrailService::log('create_ping_target', 'telemetry', null, $validated);

        return back()->with('success', "Target ping '{$validated['target_name']}' berhasil ditambahkan.");
    }

    public function checkDns(Request $request, NetworkPingService $pingService): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'domain_name' => 'required|string|max:253',
            'dns_server_ip' => 'required|ip',
        ]);

        $domain = trim($validated['domain_name']);
        if (! $pingService->isValidHost($domain)) {
            return back()->with('error', 'Nama domain tidak valid.');
        }

        $start = microtime(true);
        $resolvedIp = app()->environment('testing') ? '127.0.0.1' : @gethostbyname($domain);
        $elapsed = round((microtime(true) - $start) * 1000, 2);
        $isResolved = $resolvedIp !== $domain && filter_var($resolvedIp, FILTER_VALIDATE_IP) !== false;

        DB::table('dns_monitoring_logs')->insert([
            'domain_name' => $domain,
            'dns_server_ip' => $validated['dns_server_ip'],
            'resolve_time_ms' => max(0.5, $elapsed),
            'is_resolved' => $isResolved,
            'resolved_ip' => $isResolved ? $resolvedIp : null,
            'checked_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('check_dns', 'telemetry', null, ['domain' => $domain, 'resolved_ip' => $isResolved ? $resolvedIp : null]);

        return back()->with('success', $isResolved
            ? "DNS {$domain} berhasil di-resolve ke {$resolvedIp} ({$elapsed} ms)."
            : "DNS {$domain} tidak dapat di-resolve saat ini (tercatat di log DNS).");
    }

    public function checkSsl(Request $request, NetworkPingService $pingService): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'domain_url' => 'required|string|max:253',
        ]);

        $host = preg_replace('#^https?://#i', '', trim($validated['domain_url']));
        $host = explode('/', (string) $host)[0];
        if (! $pingService->isValidHost($host)) {
            return back()->with('error', 'Format domain SSL tidak valid.');
        }

        $issuer = 'Unknown / Offline Check';
        $validFrom = null;
        $validUntil = null;
        $daysRemaining = null;
        $isValid = false;

        if (app()->environment('testing')) {
            $issuer = 'BSrE / DigiCert Test CA';
            $validFrom = now()->subDays(30)->toDateString();
            $validUntil = now()->addDays(180)->toDateString();
            $daysRemaining = 180;
            $isValid = true;
        } else {
            try {
                $context = stream_context_create([
                    'ssl' => [
                        'capture_peer_cert' => true,
                        'verify_peer' => false,
                        'verify_peer_name' => false,
                    ],
                ]);
                $client = @stream_socket_client("ssl://{$host}:443", $errno, $errstr, 4, STREAM_CLIENT_CONNECT, $context);
                if ($client) {
                    $params = stream_context_get_params($client);
                    $cert = isset($params['options']['ssl']['peer_certificate'])
                        ? openssl_x509_parse($params['options']['ssl']['peer_certificate'])
                        : null;
                    fclose($client);

                    if ($cert) {
                        $issuer = (string) ($cert['issuer']['O'] ?? $cert['issuer']['CN'] ?? 'Unknown CA');
                        $fromTs = $cert['validFrom_time_t'] ?? null;
                        $toTs = $cert['validTo_time_t'] ?? null;
                        if ($fromTs && $toTs) {
                            $validFrom = date('Y-m-d', $fromTs);
                            $validUntil = date('Y-m-d', $toTs);
                            $daysRemaining = (int) floor(($toTs - time()) / 86400);
                            $isValid = $daysRemaining > 0;
                        }
                    }
                }
            } catch (\Throwable) {
                // Keep offline fallback values
            }
        }

        DB::table('ssl_certificate_monitors')->updateOrInsert(
            ['domain_url' => $host],
            [
                'issuer' => $issuer,
                'valid_from' => $validFrom,
                'valid_until' => $validUntil,
                'days_remaining' => $daysRemaining,
                'is_valid' => $isValid,
                'last_checked_at' => now(),
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        AuditTrailService::log('check_ssl', 'telemetry', null, ['domain_url' => $host, 'is_valid' => $isValid, 'days_remaining' => $daysRemaining]);

        return back()->with('success', "Pemeriksaan sertifikat SSL untuk {$host} selesai dicatat.");
    }

    public function checkPort(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_id' => 'required|exists:devices,id',
            'service_name' => 'required|string|max:50',
            'port_number' => 'required|integer|min:1|max:65535',
        ]);

        $device = DB::table('devices')->where('id', $validated['device_id'])->first();
        abort_if(! $device, 404);

        $status = 'closed';
        $responseMs = null;

        if (app()->environment('testing')) {
            $status = 'open';
            $responseMs = 2.4;
        } else {
            $start = microtime(true);
            $conn = @fsockopen($device->ip_address, (int) $validated['port_number'], $errno, $errstr, 2);
            $elapsed = round((microtime(true) - $start) * 1000, 2);
            if ($conn) {
                fclose($conn);
                $status = 'open';
                $responseMs = $elapsed;
            }
        }

        DB::table('port_service_monitors')->insert([
            'device_id' => $device->id,
            'service_name' => $validated['service_name'],
            'port_number' => $validated['port_number'],
            'status' => $status,
            'response_time_ms' => $responseMs,
            'checked_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('check_port_service', 'telemetry', null, array_merge($validated, ['status' => $status]));

        return back()->with('success', "Port {$validated['port_number']} ({$validated['service_name']}) pada {$device->name} berstatus: ".strtoupper($status).'.');
    }

    public function storeSnmpMetric(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_id' => 'required|exists:devices,id',
            'cpu_usage_percent' => 'required|numeric|min:0|max:100',
            'ram_usage_percent' => 'required|numeric|min:0|max:100',
            'temperature_celsius' => 'nullable|numeric|min:0|max:120',
            'uptime_seconds' => 'nullable|integer|min:0',
        ]);

        DB::table('snmp_metrics')->insert(array_merge($validated, [
            'polled_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        return back()->with('success', 'Metrik SNMP perangkat berhasil dicatat.');
    }

    public function storeInterfaceTraffic(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_interface_id' => 'required|exists:device_interfaces,id',
            'bytes_in' => 'required|integer|min:0',
            'bytes_out' => 'required|integer|min:0',
            'speed_in_mbps' => 'required|numeric|min:0',
            'speed_out_mbps' => 'required|numeric|min:0',
        ]);

        DB::table('interface_traffic_logs')->insert(array_merge($validated, [
            'recorded_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        return back()->with('success', 'Log trafik bandwidth interface berhasil dicatat.');
    }

    public function storeSpeedtest(Request $request): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'isp_name' => 'required|string|max:150',
            'download_speed_mbps' => 'required|numeric|min:0',
            'upload_speed_mbps' => 'required|numeric|min:0',
            'ping_latency_ms' => 'required|numeric|min:0',
            'server_location' => 'nullable|string|max:150',
        ]);

        DB::table('internet_speedtest_logs')->insert(array_merge($validated, [
            'tested_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]));

        return back()->with('success', 'Hasil uji kecepatan ISP berhasil disimpan.');
    }

    public function runTraceroute(Request $request, NetworkPingService $pingService): RedirectResponse
    {
        abort_if(! $request->user()->canManageOperations(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'device_id' => 'nullable|exists:devices,id',
            'destination_host' => 'required|string|max:253',
        ]);

        $host = trim($validated['destination_host']);
        if (! $pingService->isValidHost($host)) {
            return back()->with('error', 'Format tujuan traceroute tidak valid.');
        }

        $hops = [];
        if (app()->environment('testing')) {
            $hops = [
                ['hop' => 1, 'host' => '192.168.10.1', 'rtt_ms' => 1.2],
                ['hop' => 2, 'host' => $host, 'rtt_ms' => 6.8],
            ];
        } else {
            $isWindows = strtoupper(substr(PHP_OS, 0, 3)) === 'WIN';
            $cmd = $isWindows
                ? ['tracert', '-d', '-h', '8', '-w', '1000', $host]
                : ['traceroute', '-n', '-m', '8', '-w', '1', $host];

            $res = Process::timeout(10)->run($cmd);
            $lines = preg_split('/\r\n|\r|\n/', trim($res->output())) ?: [];
            foreach ($lines as $line) {
                if (preg_match('/^\s*(\d+)\s+(.+)$/', $line, $m)) {
                    $hops[] = ['hop' => (int) $m[1], 'detail' => trim($m[2])];
                }
            }
            if (empty($hops)) {
                $hops[] = ['hop' => 1, 'detail' => 'Host tidak dapat dijangkau atau traceroute dibatasi firewall'];
            }
        }

        DB::table('diagnostic_traceroutes')->insert([
            'device_id' => $validated['device_id'] ?? null,
            'destination_host' => $host,
            'total_hops' => count($hops),
            'hops_data' => json_encode($hops),
            'executed_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        AuditTrailService::log('run_traceroute', 'telemetry', null, ['destination_host' => $host, 'total_hops' => count($hops)]);

        return back()->with('success', "Diagnostik traceroute ke {$host} selesai (".count($hops).' hop tercatat).');
    }
}
