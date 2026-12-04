<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 33. ping_targets
        Schema::create('ping_targets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->nullable()->constrained('devices')->nullOnDelete();
            $table->string('target_name');
            $table->string('host_or_ip');
            $table->integer('interval_seconds')->default(60);
            $table->integer('timeout_ms')->default(2000);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // 34. snmp_metrics
        Schema::create('snmp_metrics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->float('cpu_usage_percent')->nullable();
            $table->float('ram_usage_percent')->nullable();
            $table->float('temperature_celsius')->nullable();
            $table->bigInteger('uptime_seconds')->nullable();
            $table->timestamp('polled_at');
            $table->timestamps();
        });

        // 35. interface_traffic_logs
        Schema::create('interface_traffic_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_interface_id')->constrained('device_interfaces')->cascadeOnDelete();
            $table->bigInteger('bytes_in')->default(0);
            $table->bigInteger('bytes_out')->default(0);
            $table->float('speed_in_mbps')->default(0);
            $table->float('speed_out_mbps')->default(0);
            $table->timestamp('recorded_at');
            $table->timestamps();
        });

        // 36. internet_speedtest_logs
        Schema::create('internet_speedtest_logs', function (Blueprint $table) {
            $table->id();
            $table->string('isp_name')->default('Astinet Telkom / Kemendagri');
            $table->float('download_speed_mbps');
            $table->float('upload_speed_mbps');
            $table->float('ping_latency_ms');
            $table->string('server_location')->nullable();
            $table->timestamp('tested_at');
            $table->timestamps();
        });

        // 37. dns_monitoring_logs
        Schema::create('dns_monitoring_logs', function (Blueprint $table) {
            $table->id();
            $table->string('domain_name'); // e.g. itjen.kemendagri.go.id
            $table->string('dns_server_ip');
            $table->float('resolve_time_ms');
            $table->boolean('is_resolved')->default(true);
            $table->string('resolved_ip')->nullable();
            $table->timestamp('checked_at');
            $table->timestamps();
        });

        // 38. ssl_certificate_monitors
        Schema::create('ssl_certificate_monitors', function (Blueprint $table) {
            $table->id();
            $table->string('domain_url');
            $table->string('issuer')->nullable();
            $table->date('valid_from')->nullable();
            $table->date('valid_until')->nullable();
            $table->integer('days_remaining')->nullable();
            $table->boolean('is_valid')->default(true);
            $table->timestamp('last_checked_at');
            $table->timestamps();
        });

        // 39. port_service_monitors
        Schema::create('port_service_monitors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->string('service_name'); // HTTP, SSH, Database, DNS
            $table->integer('port_number');
            $table->enum('status', ['open', 'closed', 'filtered'])->default('open');
            $table->float('response_time_ms')->nullable();
            $table->timestamp('checked_at');
            $table->timestamps();
        });

        // 40. daily_uptime_stats
        Schema::create('daily_uptime_stats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->date('stat_date');
            $table->float('uptime_percentage')->default(100.0);
            $table->integer('total_pings')->default(0);
            $table->integer('successful_pings')->default(0);
            $table->integer('failed_pings')->default(0);
            $table->float('avg_latency_ms')->default(0);
            $table->timestamps();
            $table->unique(['device_id', 'stat_date']);
        });

        // 41. network_outage_events
        Schema::create('network_outage_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->constrained('devices')->cascadeOnDelete();
            $table->timestamp('down_started_at');
            $table->timestamp('down_recovered_at')->nullable();
            $table->integer('duration_minutes')->nullable();
            $table->string('outage_reason')->nullable();
            $table->timestamps();
        });

        // 42. diagnostic_traceroutes
        Schema::create('diagnostic_traceroutes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('device_id')->nullable()->constrained('devices')->nullOnDelete();
            $table->string('destination_host');
            $table->integer('total_hops');
            $table->json('hops_data')->nullable(); // detail per hop
            $table->timestamp('executed_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('diagnostic_traceroutes');
        Schema::dropIfExists('network_outage_events');
        Schema::dropIfExists('daily_uptime_stats');
        Schema::dropIfExists('port_service_monitors');
        Schema::dropIfExists('ssl_certificate_monitors');
        Schema::dropIfExists('dns_monitoring_logs');
        Schema::dropIfExists('internet_speedtest_logs');
        Schema::dropIfExists('interface_traffic_logs');
        Schema::dropIfExists('snmp_metrics');
        Schema::dropIfExists('ping_targets');
    }
};
