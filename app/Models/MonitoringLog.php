<?php

namespace App\Models;

use Database\Factories\MonitoringLogFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MonitoringLog extends Model
{
    /** @use HasFactory<MonitoringLogFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'device_id',
        'status',
        'latency',
        'packet_loss',
        'error_message',
        'recorded_at',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'latency' => 'float',
            'packet_loss' => 'float',
            'recorded_at' => 'datetime',
        ];
    }

    /**
     * Get the device that owns the monitoring log.
     */
    public function device(): BelongsTo
    {
        return $this->belongsTo(Device::class);
    }
}
