<?php

namespace App\Console\Commands;

use App\Services\NetworkPingService;
use Illuminate\Console\Command;

class RunNetworkMonitoring extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'network:monitor';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Jalankan pemeriksaan berkala (Ping & Telemetri) untuk seluruh perangkat host NOC';

    /**
     * Execute the console command.
     */
    public function handle(NetworkPingService $pingService): int
    {
        $this->info('Memulai pemantauan host jaringan NOC Itjen Kemendagri...');

        $results = $pingService->pingAllDevices();

        $this->table(
            ['ID', 'Host', 'IP Address', 'Status', 'Latensi (ms)'],
            $results->map(fn ($r) => [
                $r['device_id'],
                $r['device_name'],
                $r['ip_address'],
                $r['status'],
                $r['latency'] ? $r['latency'] . ' ms' : '—',
            ])
        );

        $this->info("Pemeriksaan selesai. Total {$results->count()} perangkat berhasil dipantau.");

        return Command::SUCCESS;
    }
}
