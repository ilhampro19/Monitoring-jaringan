<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class NotificationDispatcherService
{
    /**
     * Dispatch notification to a single channel and log to alert_dispatch_logs.
     *
     * @return array{status: string, payload: array<string, mixed>}
     */
    public function sendToChannel(object $channel, string $title, string $message, ?int $alertId = null): array
    {
        $status = 'sent';
        $payload = [
            'mode' => 'simulated',
            'channel' => $channel->channel_type,
            'target' => $channel->destination_target,
            'title' => $title,
            'message' => $message,
            'timestamp' => now()->toISOString(),
        ];

        try {
            // Real webhook delivery when destination is a valid HTTP(S) URL outside testing
            if (
                $channel->channel_type === 'webhook'
                && filter_var($channel->destination_target, FILTER_VALIDATE_URL)
                && ! app()->environment('testing')
            ) {
                $response = Http::timeout(4)->post($channel->destination_target, [
                    'source' => 'ItjenMonitor NOC Kemendagri',
                    'alert_id' => $alertId,
                    'title' => $title,
                    'message' => $message,
                    'sent_at' => now()->toISOString(),
                ]);

                $status = $response->successful() ? 'sent' : 'failed';
                $payload['mode'] = 'live_webhook';
                $payload['http_status'] = $response->status();
            } elseif (
                $channel->channel_type === 'telegram'
                && ($botToken = $this->getConfig('telegram_bot_token'))
                && ! app()->environment('testing')
            ) {
                $response = Http::timeout(4)->post("https://api.telegram.org/bot{$botToken}/sendMessage", [
                    'chat_id' => $channel->destination_target,
                    'text' => "[ItjenMonitor NOC]\n{$title}\n{$message}",
                ]);

                $status = $response->successful() ? 'sent' : 'failed';
                $payload['mode'] = 'live_telegram';
                $payload['http_status'] = $response->status();
            } else {
                $payload['http_status'] = 200;
                $payload['info'] = "Notifikasi tercatat dan disimulasikan ke {$channel->destination_target}";
            }
        } catch (\Throwable $e) {
            $status = 'failed';
            $payload['error'] = $e->getMessage();
        }

        DB::table('alert_dispatch_logs')->insert([
            'alert_id' => $alertId,
            'channel_id' => $channel->id,
            'status' => $status,
            'response_payload' => json_encode($payload),
            'dispatched_at' => now(),
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return [
            'status' => $status,
            'payload' => $payload,
        ];
    }

    /**
     * Broadcast an alert to all active channels.
     */
    public function broadcastAlert(int $alertId, string $title, string $message): int
    {
        $channels = DB::table('alert_notification_channels')
            ->where('is_active', true)
            ->get();

        $count = 0;
        foreach ($channels as $channel) {
            $this->sendToChannel($channel, $title, $message, $alertId);
            $count++;
        }

        return $count;
    }

    protected function getConfig(string $key): ?string
    {
        try {
            $val = DB::table('system_configurations')->where('config_key', $key)->value('config_value');

            return $val ? trim((string) $val) : null;
        } catch (\Throwable) {
            return null;
        }
    }
}
