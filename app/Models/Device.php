<?php

namespace App\Models;

use Database\Factories\DeviceFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Device extends Model
{
    /** @use HasFactory<DeviceFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'ip_address',
        'mac_address',
        'device_type',
        'location',
        'status',
        'check_interval',
        'last_seen_at',
        'last_latency',
        'description',
        'is_active',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'last_seen_at' => 'datetime',
            'last_latency' => 'float',
            'check_interval' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Get all monitoring logs for this device.
     */
    public function monitoringLogs(): HasMany
    {
        return $this->hasMany(MonitoringLog::class);
    }

    /**
     * Get the latest monitoring log for this device.
     */
    public function latestLog(): HasOne
    {
        return $this->hasOne(MonitoringLog::class)->latestOfMany('recorded_at');
    }

    /**
     * Get all network alerts for this device.
     */
    public function networkAlerts(): HasMany
    {
        return $this->hasMany(NetworkAlert::class);
    }

    /**
     * Scope a query to only include active devices.
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope a query to only include online devices.
     */
    public function scopeOnline(Builder $query): Builder
    {
        return $query->where('status', 'online');
    }

    /**
     * Scope a query to only include offline devices.
     */
    public function scopeOffline(Builder $query): Builder
    {
        return $query->where('status', 'offline');
    }
}
